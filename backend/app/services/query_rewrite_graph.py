from typing import TypedDict, Optional, List
from langgraph.graph import StateGraph, END
from app.services.rag_service import get_or_create_vectorstore, llm
from app.services.storage_service import file_exists


class RagState(TypedDict):
    filename: str
    user_id: int
    question: str
    rewritten_query: Optional[str]
    answer: Optional[str]
    chunks_used: Optional[int]
    source_pages: Optional[List]


def rewrite_query_node(state: RagState) -> dict:
    """
    Takes the user's raw question and asks the LLM to rephrase/expand it —
    adding likely synonyms and alternate phrasing — so retrieval is more
    likely to match the document's actual wording, even if the user's
    words don't literally appear in the text.
    """
    question = state["question"]

    prompt = f"""Rewrite the following question to improve document search retrieval.
Add likely synonyms or alternate phrasing a document might use, while preserving
the original meaning. Return ONLY the rewritten query, nothing else.

Original question: {question}

Rewritten query:"""

    response = llm.invoke(prompt)
    rewritten = response.content.strip()
    return {"rewritten_query": rewritten}


def retrieve_and_answer_node(state: RagState) -> dict:
    """
    Uses the rewritten query to search Chroma Cloud (better recall), but asks
    the LLM to answer the user's ORIGINAL question using that retrieved
    context — so the answer stays focused on what was actually asked.
    """
    vectorstore = get_or_create_vectorstore(state["filename"], state["user_id"])

    search_query = state.get("rewritten_query") or state["question"]
    results_with_scores = vectorstore.similarity_search_with_score(search_query, k=4)
    relevant_chunks = [doc for doc, score in results_with_scores]
    context_text = "\n\n---\n\n".join(doc.page_content for doc in relevant_chunks)

    prompt = f"""Answer the question based only on the following context. If the answer isn't in the context, say so.

Context:
{context_text}

Question: {state["question"]}

Answer:"""

    response = llm.invoke(prompt)

    return {
        "answer": response.content,
        "chunks_used": len(relevant_chunks),
        "source_pages": list(set(doc.metadata.get("page", "?") for doc in relevant_chunks)),
    }


def _build_graph():
    graph = StateGraph(RagState)
    graph.add_node("rewrite_query", rewrite_query_node)
    graph.add_node("retrieve_and_answer", retrieve_and_answer_node)
    graph.set_entry_point("rewrite_query")
    graph.add_edge("rewrite_query", "retrieve_and_answer")
    graph.add_edge("retrieve_and_answer", END)
    return graph.compile()


rag_graph = _build_graph()


def get_answer_with_rewrite(filename: str, question: str, user_id: int) -> dict:
    if not file_exists(user_id, filename):
        raise FileNotFoundError(f"File '{filename}' not found.")

    result = rag_graph.invoke({
        "filename": filename,
        "user_id": user_id,
        "question": question,
    })

    return {
        "question": question,
        "rewritten_query": result.get("rewritten_query"),
        "answer": result["answer"],
        "chunks_used": result["chunks_used"],
        "source_pages": result["source_pages"],
    }