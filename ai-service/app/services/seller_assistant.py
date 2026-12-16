from typing import Dict, Any, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI

from app.config import settings
from app.db import get_connection
from app.schemas import SellerAssistantResponse


def fetch_seller_private_context(seller_id: int) -> Dict[str, Any]:
    """Fetch ONLY this seller's own brand, products, orders, and reviews."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT b.name AS brand_name, b.location, b.description, s.verification_status
                FROM sellers s
                JOIN brands b ON b.seller_id = s.id
                WHERE s.id = %s
                """,
                (seller_id,),
            )
            brand = cur.fetchone() or {}

            cur.execute(
                """
                SELECT name, category, price::float, weight, available_quantity, spice_level,
                       availability_status, sales_count
                FROM products
                WHERE seller_id = %s
                ORDER BY sales_count DESC
                """,
                (seller_id,),
            )
            products = cur.fetchall()

            cur.execute(
                """
                SELECT COUNT(*)::int AS total_orders,
                       COUNT(*) FILTER (WHERE status = 'Delivered')::int AS delivered_orders,
                       COUNT(*) FILTER (WHERE status IN ('Order Placed', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery'))::int AS pending_orders,
                       COALESCE(SUM(total_amount) FILTER (WHERE status != 'Cancelled'), 0)::float AS revenue
                FROM seller_orders
                WHERE seller_id = %s
                """,
                (seller_id,),
            )
            sales = cur.fetchone() or {}

            cur.execute(
                """
                SELECT p.name AS product_name, r.rating, r.comment
                FROM reviews r
                JOIN products p ON p.id = r.product_id
                WHERE p.seller_id = %s
                ORDER BY r.created_at DESC
                LIMIT 5
                """,
                (seller_id,),
            )
            reviews = cur.fetchall()

    return {"brand": brand, "products": products, "sales": sales, "reviews": reviews}


def run_seller_assistant(
    seller_id: int,
    prompt_text: str,
    task_type: str = "general",
    product_context: Optional[Dict[str, Any]] = None,
) -> SellerAssistantResponse:
    ctx = fetch_seller_private_context(seller_id)
    brand = ctx["brand"]
    sales = ctx["sales"]
    products = ctx["products"]
    reviews = ctx["reviews"]

    summary_context = (
        f"Brand: {brand.get('brand_name', 'Your Brand')} ({brand.get('location', '')})\n"
        f"Sales Summary: Total Orders={sales.get('total_orders', 0)}, "
        f"Delivered={sales.get('delivered_orders', 0)}, Pending={sales.get('pending_orders', 0)}, "
        f"Revenue=₹{sales.get('revenue', 0):.2f}\n"
        f"Products ({len(products)}): "
        + "; ".join(
            f"{p['name']} ({p['category']}, ₹{p['price']:.0f}/{p['weight']}, stock={p['available_quantity']}, sold={p['sales_count']})"
            for p in products
        )
        + "\nRecent Customer Reviews: "
        + ("; ".join(f"{r['product_name']} ({r['rating']}/5): {r['comment']}" for r in reviews) or "No reviews yet")
    )
    if product_context:
        summary_context += f"\nSelected Product Context: {product_context}"

    if settings.has_gemini:
        try:
            llm = ChatGoogleGenerativeAI(
                model=settings.GEMINI_MODEL,
                google_api_key=settings.GEMINI_API_KEY,
                temperature=0.4,
            )
            chat_prompt = ChatPromptTemplate.from_messages([
                (
                    "system",
                    "You are an encouraging, practical AI business assistant for a home-based women entrepreneur selling homemade pickles. "
                    "Use ONLY the provided seller-specific business data. Never invent sales numbers or expose any other seller's data. "
                    "Keep advice simple, warm, and actionable (e.g., product descriptions, WhatsApp/Instagram promo captions, customer reply drafts, or sales insights).",
                ),
                (
                    "human",
                    "Task Type: {task_type}\nSeller Business Data:\n{context}\n\nSeller Request: {prompt}",
                ),
            ])
            res = (chat_prompt | llm).invoke(
                {"task_type": task_type, "context": summary_context, "prompt": prompt_text}
            )
            return SellerAssistantResponse(
                reply=str(res.content),
                task_type=task_type,
                pipeline_mode="langchain-gemini",
            )
        except Exception as exc:
            print("Gemini seller assistant fallback triggered:", exc)

    # Grounded local fallback using actual DB stats
    top_prod = products[0]["name"] if products else "your homemade pickles"
    low_stock = [p["name"] for p in products if p["available_quantity"] <= 5]
    if task_type == "description":
        reply = (
            f"Draft Product Description for {brand.get('brand_name', 'your kitchen')}:\n\n"
            f"Prepared in small batches in {brand.get('location', 'Kerala')}, our homemade pickle is slow-cured using "
            f"carefully roasted spices and traditional cold-pressed oil. Zero artificial preservatives — just pure home-cooked warmth in every spoon!"
        )
    elif task_type == "marketing":
        reply = (
            f"Promotional WhatsApp / Instagram Caption for {brand.get('brand_name')}:\n\n"
            f"Craving authentic homemade taste? Try {top_prod} from {brand.get('brand_name')}! "
            f"Freshly packed in {brand.get('location', 'our home kitchen')} with 100% transparent ingredients. Order online today!"
        )
    elif task_type == "customer_reply":
        reply = (
            f"Warm Customer Reply Template:\n\n"
            f"Thank you so much for supporting {brand.get('brand_name')}! Every jar is prepared fresh in our home kitchen. "
            f"Please always use a dry spoon and feel free to reach out anytime!"
        )
    else:
        low_note = f" Low-stock alert: {', '.join(low_stock)}." if low_stock else ""
        reply = (
            f"Business Snapshot for {brand.get('brand_name')}:\n"
            f"• Total Orders: {sales.get('total_orders', 0)} (Delivered: {sales.get('delivered_orders', 0)}, Pending: {sales.get('pending_orders', 0)})\n"
            f"• Total Revenue: ₹{sales.get('revenue', 0):.2f}\n"
            f"• Top Seller: {top_prod}.{low_note}\n\n"
            f"Tip: Add a 10–15% limited-time festival offer on slower-moving jars or highlight your authentic ingredients to boost conversions!"
        )

    return SellerAssistantResponse(
        reply=reply,
        task_type=task_type,
        pipeline_mode="grounded-local-assistant",
    )
