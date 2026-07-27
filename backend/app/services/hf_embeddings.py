import requests
from langchain_core.embeddings import Embeddings


class HFRouterEmbeddings(Embeddings):
    """
    A minimal embeddings class that calls Hugging Face's hosted Inference
    API directly over HTTP, instead of using langchain_huggingface (whose
    import chain pulls in PyTorch/sentence-transformers — hundreds of MB
    we don't need, since nothing runs locally here).
    """

    def __init__(self, api_token: str, model: str = "sentence-transformers/all-MiniLM-L6-v2"):
        self.api_token = api_token
        self.url = f"https://router.huggingface.co/hf-inference/models/{model}/pipeline/feature-extraction"

    def _embed(self, texts: list[str]) -> list[list[float]]:
        response = requests.post(
            self.url,
            headers={"Authorization": f"Bearer {self.api_token}"},
            json={"inputs": texts},
        )
        response.raise_for_status()
        return response.json()

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return self._embed(texts)

    def embed_query(self, text: str) -> list[float]:
        return self._embed([text])[0]