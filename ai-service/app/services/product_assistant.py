import re
from typing import List, Dict, Any
from langchain_core.documents import Document
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI

from app.config import settings
from app.db import get_connection
from app.services.embeddings import compute_multilingual_embedding, cosine_similarity, transliterate_malayalam_to_phonetic
from app.schemas import BuyerDiscoverResponse, RecommendedProduct

# Bilingual/Manglish keyword hints to aid semantic retrieval across languages
QUERY_EXPANSIONS = {
    "മാങ്ങ": "mango raw mango manga",
    "manga": "mango raw mango",
    "നാരങ്ങ": "lemon lime naranga",
    "naranga": "lemon lime",
    "വെളുത്തുള്ളി": "garlic veluthulli",
    "veluthulli": "garlic",
    "മീൻ": "fish king fish neymeen meen",
    "meen": "fish king fish neymeen",
    "ചെമ്മീൻ": "prawn prawns chemmeen",
    "chemmeen": "prawn prawns",
    "കോഴി": "chicken kozhi",
    "kozhi": "chicken",
    "നല്ലെണ്ണ": "sesame oil nallenna gingelly",
    "nallenna": "sesame oil gingelly",
    "വെളിച്ചെണ്ണ": "coconut oil velichenna",
    "velichenna": "coconut oil",
    "എരിവ്": "spicy extra spicy hot chilli",
    "erivu": "spicy extra spicy hot",
    "എരിവില്ലാത്ത": "mild",
    "നെല്ലിക്ക": "gooseberry nellikka",
    "nellika": "gooseberry",
    "ഈന്തപ്പഴം": "dates",
}


def detect_language(text: str) -> str:
    if any("\u0d00" <= ch <= "\u0d7f" for ch in text):
        return "Malayalam"
    manglish_markers = ("manga", "naranga", "veluthulli", "nallenna", "meen", "chemmeen", "kozhi", "erivu", "achar", "venam", "undo")
    low = text.lower()
    if any(m in low for m in manglish_markers):
        return "Manglish"
    return "English"


def fetch_available_products_with_ingredients() -> List[Dict[str, Any]]:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT p.id, p.name, p.description, p.category, p.price::float, p.weight, p.spice_level,
                       p.available_quantity, p.sales_count,
                       b.name AS brand_name, b.slug AS brand_slug, b.location AS brand_location,
                       (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
                       COALESCE((
                         SELECT MAX(d.discount_percentage)::float
                         FROM discounts d
                         WHERE d.is_active = TRUE
                           AND (d.product_id = p.id OR (d.product_id IS NULL AND d.seller_id = p.seller_id))
                           AND (d.starts_at IS NULL OR d.starts_at <= NOW())
                           AND (d.ends_at IS NULL OR d.ends_at >= NOW())
                       ), 0.0) AS discount_percentage,
                       COALESCE(
                         ARRAY_AGG(pi2.standardized_name ORDER BY pi2.sort_order)
                         FILTER (WHERE pi2.is_confirmed = TRUE),
                         '{}'
                       ) AS ingredients,
                       COALESCE(
                         ARRAY_AGG(COALESCE(pi2.malayalam_name, '') || ' ' || pi2.original_input)
                         FILTER (WHERE pi2.is_confirmed = TRUE),
                         '{}'
                       ) AS ingredient_variants
                FROM products p
                JOIN brands b ON b.id = p.brand_id
                JOIN sellers s ON s.id = p.seller_id
                JOIN users u ON u.id = s.user_id
                LEFT JOIN product_ingredients pi2 ON pi2.product_id = p.id
                WHERE p.availability_status = 'available'
                  AND p.available_quantity > 0
                  AND b.is_active = TRUE
                  AND s.verification_status = 'approved'
                  AND u.is_active = TRUE
                GROUP BY p.id, b.id
                ORDER BY p.sales_count DESC
                """
            )
            return cur.fetchall()


def retrieve_matching_products(user_query: str, all_products: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    expanded = user_query.lower()
    phonetic_q = transliterate_malayalam_to_phonetic(user_query)
    for k, v in QUERY_EXPANSIONS.items():
        if k in expanded:
            expanded += " " + v

    # Handle explicit exclusion like "without garlic" / "no garlic" / "garlic free"
    excluded_terms = []
    for match in re.finditer(r"(?:without|no|free of|exclude|illatha)\s+([a-zA-Z]+)", expanded):
        excluded_terms.append(match.group(1).lower())
    if "garlic-free" in expanded or "garlic free" in expanded:
        excluded_terms.append("garlic")

    q_vec = compute_multilingual_embedding(f"{expanded} {phonetic_q}")
    q_words = [w for w in re.findall(r"\w+", expanded) if len(w) >= 3 and w not in {"show", "find", "want", "which", "brands", "sell", "pickles", "pickle", "containing", "with", "without", "homemade"}]

    scored = []
    for p in all_products:
        ings_lower = " ".join(p.get("ingredients") or []).lower()
        variants_lower = " ".join(p.get("ingredient_variants") or []).lower()
        haystack = f"{p['name']} {p['brand_name']} {p['category']} {p['spice_level']} {p['description']} {ings_lower} {variants_lower}".lower()

        # Hard exclusion filter (e.g., "without garlic")
        if any(ex in ings_lower or ex in p["name"].lower() for ex in excluded_terms):
            continue

        p_vec = compute_multilingual_embedding(haystack)
        sim = cosine_similarity(q_vec, p_vec)

        keyword_hits = sum(1 for w in q_words if w in haystack)
        # Boost direct ingredient/category/spice matches
        bonus = keyword_hits * 0.28
        if "spicy" in expanded and p["spice_level"].lower() in ("spicy", "extra spicy"):
            bonus += 0.2
        if "mild" in expanded and p["spice_level"].lower() == "mild":
            bonus += 0.2
        if "discount" in expanded or "offer" in expanded:
            if p["discount_percentage"] > 0:
                bonus += 0.3

        total_score = sim + bonus
        scored.append((total_score, keyword_hits, p))

    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    # Prefer products that either matched keywords or scored highest semantically
    if any(x[1] > 0 for x in scored):
        top = [x[2] for x in scored if x[1] > 0][:5]
    elif excluded_terms:
        top = [x[2] for x in scored][:5]
    else:
        top = [x[2] for x in scored[:4]]
    return top


def discover_products_rag(user_query: str, history: List[Dict[str, str]] = None) -> BuyerDiscoverResponse:
    lang = detect_language(user_query)
    all_products = fetch_available_products_with_ingredients()
    matched = retrieve_matching_products(user_query, all_products)

    recommended: List[RecommendedProduct] = []
    for p in matched:
        price = float(p["price"])
        pct = float(p["discount_percentage"] or 0.0)
        disc_price = round(price * (1 - pct / 100), 2)
        recommended.append(
            RecommendedProduct(
                id=p["id"],
                name=p["name"],
                brand_name=p["brand_name"],
                brand_slug=p["brand_slug"],
                category=p["category"],
                price=price,
                discounted_price=disc_price,
                discount_percentage=pct,
                weight=p["weight"],
                spice_level=p["spice_level"],
                primary_image=p.get("primary_image"),
                ingredients=list(p.get("ingredients") or []),
                link=f"/products/{p['id']}",
            )
        )

    context_lines = []
    for r in recommended:
        ing_text = ", ".join(r.ingredients) if r.ingredients else "Not listed"
        price_str = f"₹{r.discounted_price:.0f} (Original ₹{r.price:.0f}, {r.discount_percentage:.0f}% OFF)" if r.discount_percentage > 0 else f"₹{r.price:.0f}"
        context_lines.append(
            f"- Product ID {r.id}: {r.name} | Brand: {r.brand_name} | Category: {r.category} | "
            f"Spice: {r.spice_level} | Weight: {r.weight} | Price: {price_str} | "
            f"Ingredients: {ing_text} | Link: {r.link}"
        )

    if settings.has_gemini:
        try:
            llm = ChatGoogleGenerativeAI(
                model=settings.GEMINI_MODEL,
                google_api_key=settings.GEMINI_API_KEY,
                temperature=0.2,
            )
            prompt = ChatPromptTemplate.from_messages([
                (
                    "system",
                    "You are a warm, helpful shopping assistant for an Indian homemade pickle marketplace. "
                    "Understand English, Malayalam, and Manglish queries naturally. "
                    "STRICT GROUNDING RULES:\n"
                    "1. ONLY recommend products present in the Retrieved Available Products list below.\n"
                    "2. NEVER invent products, brands, prices, ingredients, or availability.\n"
                    "3. If no retrieved product fits the user's request, honestly say no currently available pickle matches that exact requirement.\n"
                    "4. Keep your answer concise, friendly, and mention exact prices and brand names from the context.",
                ),
                (
                    "human",
                    "Customer Query ({lang}): {query}\n\nRetrieved Available Products:\n{context}",
                ),
            ])
            msg = (prompt | llm).invoke(
                {
                    "lang": lang,
                    "query": user_query,
                    "context": "\n".join(context_lines) if context_lines else "No matching available products found.",
                }
            )
            return BuyerDiscoverResponse(
                answer=str(msg.content),
                products=recommended,
                language_detected=lang,
                pipeline_mode="langchain-rag-gemini",
            )
        except Exception as exc:
            print("Gemini buyer assistant fallback triggered:", exc)

    if not recommended:
        answer = "I couldn't find any currently available pickles matching those exact requirements in our marketplace right now."
    else:
        names = ", ".join(f"{r.name} by {r.brand_name} (₹{r.discounted_price:.0f})" for r in recommended[:3])
        answer = (
            f"Here are authentic homemade pickles available right now matching your request: {names}. "
            f"Click any product card below to view full seller-confirmed ingredients and order."
        )

    return BuyerDiscoverResponse(
        answer=answer,
        products=recommended,
        language_detected=lang,
        pipeline_mode="langchain-rag-local",
    )
