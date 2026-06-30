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

def get_or_create_vectorstore(filename: str) -> Chroma:
    """
    If this document has already been embedded, load it from disk.
    If not, embed it now and save it to disk for next time.
    """
    collection_name = f"doc_{filename.replace('.', '_')}"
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
        pdf_path = os.path.join(UPLOAD_DIR, filename)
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


def get_answer(filename: str, question: str) -> dict:
    pdf_path = os.path.join(UPLOAD_DIR, filename)

    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"File '{filename}' not found in data folder.")

    vectorstore = get_or_create_vectorstore(filename)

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