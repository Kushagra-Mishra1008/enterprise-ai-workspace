from typing import TypedDict, Optional
from langgraph.graph import StateGraph, END
from app.services.rag_service import llm, _load_pdf_text
from app.services.storage_service import file_exists


class WorkflowState(TypedDict):
    filename: str
    user_id: int
    target_language: str
    full_text: Optional[str]
    summary: Optional[str]
    translated_summary: Optional[str]
    sop: Optional[str]


def load_document_node(state: WorkflowState) -> dict:
    """Downloads the PDF from B2 (via the shared helper) and extracts its text once, so every later step reuses it."""
    if not file_exists(state["user_id"], state["filename"]):
        raise FileNotFoundError(f"File '{state['filename']}' not found.")

    documents = _load_pdf_text(state["user_id"], state["filename"])
    full_text = "\n\n".join(doc.page_content for doc in documents)
    return {"full_text": full_text}


def summarize_node(state: WorkflowState) -> dict:
    prompt = f"""Summarize the following document clearly and concisely, capturing the main points and key takeaways.

Document:
{state["full_text"]}

Summary:"""
    response = llm.invoke(prompt)
    return {"summary": response.content}


def translate_node(state: WorkflowState) -> dict:
    prompt = f"""Translate the following summary into {state["target_language"]}. Preserve the original meaning and structure as closely as possible.

Summary:
{state["summary"]}

Translation:"""
    response = llm.invoke(prompt)
    return {"translated_summary": response.content}


def sop_node(state: WorkflowState) -> dict:
    prompt = f"""Convert the following translated summary into a Standard Operating Procedure (SOP) format,
written in the same language it's already in. Include a brief purpose statement, then clear numbered steps,
and any important notes or warnings.

Translated summary:
{state["translated_summary"]}

SOP:"""
    response = llm.invoke(prompt)
    return {"sop": response.content}


def _build_graph():
    graph = StateGraph(WorkflowState)
    graph.add_node("load_document", load_document_node)
    graph.add_node("summarize", summarize_node)
    graph.add_node("translate", translate_node)
    graph.add_node("sop", sop_node)

    graph.set_entry_point("load_document")
    graph.add_edge("load_document", "summarize")
    graph.add_edge("summarize", "translate")
    graph.add_edge("translate", "sop")
    graph.add_edge("sop", END)

    return graph.compile()


workflow_graph = _build_graph()


def run_summarize_translate_sop(filename: str, user_id: int, target_language: str) -> dict:
    result = workflow_graph.invoke({
        "filename": filename,
        "user_id": user_id,
        "target_language": target_language,
    })

    return {
        "filename": filename,
        "target_language": target_language,
        "summary": result["summary"],
        "translated_summary": result["translated_summary"],
        "sop": result["sop"],
    }