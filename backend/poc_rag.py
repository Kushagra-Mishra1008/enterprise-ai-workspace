"""
Phase 0 Proof-of-Concept: Minimal RAG Pipeline
Load PDF -> Chunk -> Embed -> Store in ChromaDB -> Retrieve -> Ask Groq -> Get Answer

Run with: python poc_rag.py
"""

import os
from dotenv import load_dotenv

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import SentenceTransformerEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_groq import ChatGroq

# --- 0. Load environment variables (GROQ_API_KEY) ---
load_dotenv()

if not os.getenv("GROQ_API_KEY"):
    raise ValueError("GROQ_API_KEY not found. Did you create the .env file?")

PDF_PATH = "data/sample.pdf"

print("Step 1: Loading PDF...")
loader = PyPDFLoader(PDF_PATH)
documents = loader.load()
print(f"  Loaded {len(documents)} pages.")

print("Step 2: Splitting into chunks...")
splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=150,
)
chunks = splitter.split_documents(documents)
print(f"  Created {len(chunks)} chunks.")

print("Step 3: Creating embeddings + storing in ChromaDB (this may take a minute the first time)...")
embedding_model = SentenceTransformerEmbeddings(model_name="all-MiniLM-L6-v2")
vectorstore = Chroma.from_documents(
    documents=chunks,
    embedding=embedding_model,
    collection_name="poc_collection",
)
print("  Stored in ChromaDB.")

print("Step 4: Setting up retriever + LLM...")
retriever = vectorstore.as_retriever(search_kwargs={"k": 4})
llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0)

# --- The actual question we're testing ---
question = "What architecture does this paper propose?"

print(f"Step 5: Retrieving relevant chunks for question: '{question}'")

# Use similarity_search_with_score directly on the vectorstore so we can see
# HOW relevant each chunk actually is, not just trust the retriever blindly.
results_with_scores = vectorstore.similarity_search_with_score(question, k=4)

print(f"  Retrieved {len(results_with_scores)} chunks.\n")
print("  --- DEBUG: Retrieved chunks (lower score = more similar, for Chroma's default distance) ---")
for i, (doc, score) in enumerate(results_with_scores):
    page = doc.metadata.get("page", "?")
    preview = doc.page_content[:200].replace("\n", " ")
    print(f"\n  [{i+1}] score={score:.4f} | page={page}")
    print(f"      {preview}...")
print("\n  --- END DEBUG ---\n")

relevant_chunks = [doc for doc, score in results_with_scores]

context_text = "\n\n---\n\n".join(doc.page_content for doc in relevant_chunks)

print("Step 6: Asking the LLM with retrieved context...")
prompt = f"""Answer the question based only on the following context. If the answer isn't in the context, say so.

Context:
{context_text}

Question: {question}

Answer:"""

response = llm.invoke(prompt)

print("\n" + "=" * 60)
print("ANSWER:")
print("=" * 60)
print(response.content)
print("=" * 60)