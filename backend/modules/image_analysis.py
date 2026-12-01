"""
Image Analysis Module
-----------------------
Uses OpenAI CLIP (openai/clip-vit-base-patch32) to measure how consistent an
accompanying image is with the article/claim text - the core signal behind
"out-of-context image" misinformation (see NewsCLIPpings dataset in the
research notes). Returns a 0-1 consistency score plus the raw cosine
similarity so the fusion engine can weight it.

Falls back to a neutral 0.5 score (with a clear "unavailable" flag) if
Config.LOAD_HEAVY_MODELS is False or the model can't be loaded.
"""

import io
from config import Config

_CLIP_MODEL = None
_CLIP_PROCESSOR = None
_MODEL_NAME = "openai/clip-vit-base-patch32"


def _load_clip():
    global _CLIP_MODEL, _CLIP_PROCESSOR
    if _CLIP_MODEL is not None:
        return _CLIP_MODEL, _CLIP_PROCESSOR
    if not Config.LOAD_HEAVY_MODELS:
        return None, None
    try:
        from transformers import CLIPModel, CLIPProcessor
        _CLIP_MODEL = CLIPModel.from_pretrained(_MODEL_NAME)
        _CLIP_PROCESSOR = CLIPProcessor.from_pretrained(_MODEL_NAME)
    except Exception as e:
        print(f"[image_analysis] CLIP unavailable, skipping image-text scoring: {e}")
        _CLIP_MODEL, _CLIP_PROCESSOR = False, False
    return (_CLIP_MODEL or None), (_CLIP_PROCESSOR or None)


def analyze_image_text_consistency(image_bytes: bytes, claim_text: str) -> dict:
    if not image_bytes or not claim_text:
        return {
            "consistency_score": 0.5,
            "available": False,
            "reason": "no_image_or_text_supplied",
        }

    model, processor = _load_clip()
    if not model:
        return {
            "consistency_score": 0.5,
            "available": False,
            "reason": "clip_model_not_loaded",
        }

    try:
        import torch
        from PIL import Image

        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        inputs = processor(
            text=[claim_text[:300]], images=img, return_tensors="pt", padding=True, truncation=True
        )
        with torch.no_grad():
            outputs = model(**inputs)
            logits_per_image = outputs.logits_per_image  # cosine sim * temperature
            probs = logits_per_image.softmax(dim=1)
            # For a single caption, use raw cosine similarity, normalized to 0-1
            image_embeds = outputs.image_embeds / outputs.image_embeds.norm(dim=-1, keepdim=True)
            text_embeds = outputs.text_embeds / outputs.text_embeds.norm(dim=-1, keepdim=True)
            cosine_sim = float((image_embeds @ text_embeds.T).item())

        consistency = max(0.0, min(1.0, (cosine_sim + 1) / 2))  # map [-1,1] -> [0,1]

        return {
            "consistency_score": round(consistency, 4),
            "raw_cosine_similarity": round(cosine_sim, 4),
            "available": True,
            "reason": None,
        }
    except Exception as e:
        return {
            "consistency_score": 0.5,
            "available": False,
            "reason": f"inference_error: {e}",
        }
