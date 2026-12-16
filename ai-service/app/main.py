from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import (
    IngredientStandardizeRequest,
    IngredientStandardizeResponse,
    BuyerDiscoverRequest,
    BuyerDiscoverResponse,
    SellerAssistantRequest,
    SellerAssistantResponse,
)
from app.services.ingredient_rag import sync_ingredient_embeddings, standardize_ingredients_rag
from app.services.product_assistant import discover_products_rag
from app.services.seller_assistant import run_seller_assistant
from app.services.stt import transcribe_audio_bytes


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        sync_ingredient_embeddings()
        print("Ingredient KB vector embeddings synchronized with PostgreSQL.")
    except Exception as exc:
        print("Note: Could not sync ingredient embeddings at startup (will retry on request):", exc)
    yield


app = FastAPI(
    title="Amma's Kitchens - AI & RAG Service",
    description="LangChain + RAG Service for Multilingual Voice Ingredient Standardization, Product Discovery & Seller Assistance",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "pickle-marketplace-ai"}


@app.post("/ai/ingredients/sync-embeddings")
def sync_kb():
    try:
        sync_ingredient_embeddings()
        return {"status": "synced"}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/ai/ingredients/standardize", response_model=IngredientStandardizeResponse)
def standardize_ingredients(payload: IngredientStandardizeRequest):
    try:
        return standardize_ingredients_rag(payload.transcript, payload.language)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Ingredient standardization failed: {exc}")


@app.post("/ai/stt/transcribe")
async def stt_transcribe(
    audio: UploadFile = File(...),
    language: str = Form("auto"),
):
    try:
        content = await audio.read()
        if not content:
            raise HTTPException(status_code=400, detail="Empty audio recording.")
        return transcribe_audio_bytes(content, audio.filename or "recording.webm", language)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Speech transcription failed: {exc}")


@app.post("/ai/buyer/discover", response_model=BuyerDiscoverResponse)
def buyer_discover(payload: BuyerDiscoverRequest):
    try:
        return discover_products_rag(payload.query, payload.history)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Product discovery failed: {exc}")


@app.post("/ai/seller/assistant", response_model=SellerAssistantResponse)
def seller_assistant(payload: SellerAssistantRequest):
    try:
        return run_seller_assistant(
            seller_id=payload.seller_id,
            prompt_text=payload.prompt,
            task_type=payload.task_type,
            product_context=payload.product_context,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Seller assistant failed: {exc}")
