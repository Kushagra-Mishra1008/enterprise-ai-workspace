import os
from dotenv import load_dotenv
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import SentenceTransformerEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_groq import ChatGroq

load_dotenv()

# Initialize embedding model and LLM once, reuse across requests
embedding_model = SentenceTransformerEmbeddings(model_name="all-MiniLM-L6-v2")
llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0)

UPLOAD_DIR = "data"
CHROMA_DIR = "chroma_store"  # where embeddings get saved to disk

def get_or_create_vectorstore(filename: str, user_id: int) -> Chroma:
    """
    If this document has already been embedded, load it from disk.
    If not, embed it now and save it to disk for next time.
    """
    collection_name = f"user_{user_id}_doc_{filename.replace('.', '_')}"
    persist_path = os.path.join(CHROMA_DIR, collection_name)

    if os.path.exists(persist_path):
        # Already embedded — just load from disk, skip all the heavy work
        print(f"  Loading existing embeddings for '{filename}' from disk...")
        return Chroma(
            collection_name=collection_name,
            embedding_function=embedding_model,
            persist_directory=persist_path,
        )
    else:
        # First time seeing this document — embed and save
        print(f"  First time processing '{filename}' — embedding and saving to disk...")
        pdf_path = os.path.join(UPLOAD_DIR, str(user_id), filename)
        loader = PyPDFLoader(pdf_path)
        documents = loader.load()

        splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150)
        chunks = splitter.split_documents(documents)

        vectorstore = Chroma.from_documents(
            documents=chunks,
            embedding=embedding_model,
            collection_name=collection_name,
            persist_directory=persist_path,
        )
        return vectorstore


def get_answer(filename: str, question: str, user_id: int) -> dict:
    pdf_path = os.path.join(UPLOAD_DIR, str(user_id), filename)

    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"File '{filename}' not found in data folder.")

    vectorstore = get_or_create_vectorstore(filename, user_id)

    # Retrieve relevant chunks
    results_with_scores = vectorstore.similarity_search_with_score(question, k=4)
    relevant_chunks = [doc for doc, score in results_with_scores]
    context_text = "\n\n---\n\n".join(doc.page_content for doc in relevant_chunks)

    # Ask the LLM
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
    pdf_path = os.path.join(UPLOAD_DIR, str(user_id), filename)

    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"File '{filename}' not found in data folder.")

    loader = PyPDFLoader(pdf_path)
    documents = loader.load()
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