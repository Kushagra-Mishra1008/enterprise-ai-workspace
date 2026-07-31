import os
import re
import tempfile
import chromadb
from dotenv import load_dotenv
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.services.hf_embeddings import HFRouterEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_groq import ChatGroq
from app.services.storage_service import file_exists, download_file

load_dotenv()

# Embeddings now run on Hugging Face's hosted servers instead of loading
# the model (and PyTorch) into this process — keeps memory usage low,
# which matters on free-tier hosting with limited RAM.
embedding_model = HFRouterEmbeddings(
    api_token=os.getenv("HUGGINGFACEHUB_API_TOKEN"),
)

llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0)

# Chroma Cloud client — one client created at startup and reused everywhere.
chroma_client = chromadb.CloudClient(
    tenant=os.getenv("CHROMA_TENANT"),
    database=os.getenv("CHROMA_DATABASE"),
    api_key=os.getenv("CHROMA_API_KEY"),
)


def _sanitize_for_collection_name(filename: str) -> str:
    """
    ChromaDB collection names must be 3-512 characters from [a-zA-Z0-9._-],
    starting and ending with an alphanumeric character. Filenames can contain
    spaces, parentheses, etc. — this swaps every disallowed character to an
    underscore (which IS allowed) so any filename produces a valid name.
    """
    sanitized = filename.replace(".", "_")
    sanitized = re.sub(r"[^a-zA-Z0-9._-]", "_", sanitized)
    return sanitized


def _load_pdf_text(user_id: int, filename: str) -> str:
    """
    Downloads the PDF from B2 to a temporary local file (PyPDFLoader needs
    an actual file path, not just bytes in memory), reads its text, then
    deletes the temp file — B2 stays the permanent home, this is just a
    brief local copy used only for processing.
    """
    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        tmp_path = tmp.name

    try:
        download_file(user_id, filename, tmp_path)
        loader = PyPDFLoader(tmp_path)
        documents = loader.load()
        return documents
    finally:
        os.remove(tmp_path)


def get_or_create_vectorstore(filename: str, user_id: int) -> Chroma:
    """
    If this document has already been embedded (collection already has
    vectors in it on Chroma Cloud), just connect to it. If not, download
    it from B2, embed it, and upload the vectors to Chroma Cloud.
    """
    collection_name = f"user_{user_id}_doc_{_sanitize_for_collection_name(filename)}"

    existing_collection = chroma_client.get_or_create_collection(name=collection_name)

    if existing_collection.count() > 0:
        print(f"  Loading existing embeddings for '{filename}' from Chroma Cloud...")
        return Chroma(
            client=chroma_client,
            collection_name=collection_name,
            embedding_function=embedding_model,
        )
    else:
        print(f"  First time processing '{filename}' — embedding and uploading to Chroma Cloud...")
        documents = _load_pdf_text(user_id, filename)

        splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150)
        chunks = splitter.split_documents(documents)

        vectorstore = Chroma.from_documents(
            documents=chunks,
            embedding=embedding_model,
            collection_name=collection_name,
            client=chroma_client,
        )
        return vectorstore


def get_answer(filename: str, question: str, user_id: int) -> dict:
    if not file_exists(user_id, filename):
        raise FileNotFoundError(f"File '{filename}' not found.")

    vectorstore = get_or_create_vectorstore(filename, user_id)

    results_with_scores = vectorstore.similarity_search_with_score(question, k=4)
    relevant_chunks = [doc for doc, score in results_with_scores]
    context_text = "\n\n---\n\n".join(doc.page_content for doc in relevant_chunks)

    prompt = f"""Answer the question based only on the following context. If the answer isn't in the context, say so.

Context:
{context_text}

Question: {question}

Answer:"""

    response = llm.invoke(prompt)

    return {
        "question": question,
        "answer": response.content,
        "chunks_used": len(relevant_chunks),
        "source_pages": list(set(doc.metadata.get("page", "?") for doc in relevant_chunks)),
    }


def generate_document_output(filename: str, user_id: int, mode: str, target_language: str = None) -> dict:
    if not file_exists(user_id, filename):
        raise FileNotFoundError(f"File '{filename}' not found.")

    documents = _load_pdf_text(user_id, filename)
    full_text = "\n\n".join(doc.page_content for doc in documents)

    if mode == "summarize":
        prompt = f"""Summarize the following document clearly and concisely, capturing the main points and key takeaways.

Document:
{full_text}

Summary:"""

    elif mode == "translate":
        if not target_language:
            raise ValueError("target_language is required for translate mode.")
        prompt = f"""Translate the following document into {target_language}. Preserve the original meaning and structure as closely as possible.

Document:
{full_text}

Translation:"""

    elif mode == "sop":
        prompt = f"""Convert the following document into a Standard Operating Procedure (SOP) format. Include a brief purpose statement, then clear numbered steps, and any important notes or warnings.

Document:
{full_text}

SOP:"""

    else:
        raise ValueError(f"Unknown mode: {mode}")

    response = llm.invoke(prompt)

    return {
        "mode": mode,
        "filename": filename,
        "result": response.content,
    }