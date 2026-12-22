"""Local ONNX models: the embedder and the cross-encoder reranker."""

from functools import lru_cache

from fastembed import TextEmbedding
from fastembed.rerank.cross_encoder import TextCrossEncoder

from .config import settings


def load(model_class, name: str):
    """Use the downloaded copy if there is one, so startup doesn't need the network."""
    try:
        return model_class(name, cache_dir=settings.model_cache, local_files_only=True)
    except Exception:
        return model_class(name, cache_dir=settings.model_cache)


@lru_cache
def embedder() -> TextEmbedding:
    return load(TextEmbedding, settings.embed_model)


@lru_cache
def reranker() -> TextCrossEncoder:
    return load(TextCrossEncoder, settings.rerank_model)


if __name__ == "__main__":  # run at build time, so the models ship with the deployment
    embedder()
    reranker()
