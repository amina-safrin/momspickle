from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field


class IngredientStandardizeRequest(BaseModel):
    transcript: str = Field(..., min_length=1)
    language: str = "auto"


class StandardizedIngredientItem(BaseModel):
    original_input: str
    standardized_name: str
    malayalam_name: Optional[str] = None
    ingredient_id: Optional[int] = None
    category: str = "Ingredient"
    confidence: float = 0.0
    is_uncertain: bool = False
    match_reason: str = ""


class IngredientStandardizeResponse(BaseModel):
    transcript: str
    ingredients: List[StandardizedIngredientItem]
    uncertain_count: int
    pipeline_mode: str


class BuyerDiscoverRequest(BaseModel):
    query: str = Field(..., min_length=1)
    history: List[Dict[str, str]] = []


class RecommendedProduct(BaseModel):
    id: int
    name: str
    brand_name: str
    brand_slug: str
    category: str
    price: float
    discounted_price: float
    discount_percentage: float
    weight: str
    spice_level: str
    primary_image: Optional[str] = None
    ingredients: List[str] = []
    link: str


class BuyerDiscoverResponse(BaseModel):
    answer: str
    products: List[RecommendedProduct]
    language_detected: str
    pipeline_mode: str


class SellerAssistantRequest(BaseModel):
    seller_id: int
    prompt: str = Field(..., min_length=1)
    task_type: str = "general"
    product_context: Optional[Dict[str, Any]] = None


class SellerAssistantResponse(BaseModel):
    reply: str
    task_type: str
    pipeline_mode: str
