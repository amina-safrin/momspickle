import json
import re
from difflib import SequenceMatcher
from typing import List, Dict, Any, Tuple
from langchain_core.documents import Document
from langchain_core.retrievers import BaseRetriever
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from langchain_google_genai import ChatGoogleGenerativeAI
from pydantic import Field

from app.config import settings
from app.db import get_connection, has_pgvector
from app.services.embeddings import (
    compute_multilingual_embedding,
    cosine_similarity,
    phonetic_signature,
    transliterate_malayalam_to_phonetic,
)
from app.schemas import StandardizedIngredientItem, IngredientStandardizeResponse


def sync_ingredient_embeddings():
    """Ensure every ingredient row in PostgreSQL has a stored multilingual embedding."""
    with get_connection() as conn:
        use_vec = has_pgvector(conn)
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT i.id, i.standard_name, i.malayalam_name, i.category,
                       COALESCE(ARRAY_AGG(ia.alias_name) FILTER (WHERE ia.alias_name IS NOT NULL), '{}') AS aliases
                FROM ingredients i
                LEFT JOIN ingredient_aliases ia ON ia.ingredient_id = i.id
                GROUP BY i.id
                """
            )
            rows = cur.fetchall()
            for row in rows:
                alias_str = ", ".join(row["aliases"] or [])
                doc_text = f"{row['standard_name']} | {row['malayalam_name'] or ''} | {alias_str} | {row['category']}"
                emb = compute_multilingual_embedding(doc_text)
                if use_vec:
                    vec_literal = "[" + ",".join(str(x) for x in emb) + "]"
                    cur.execute(
                        "UPDATE ingredients SET embedding = %s::vector, embedding_json = %s::jsonb WHERE id = %s",
                        (vec_literal, json.dumps(emb), row["id"]),
                    )
                else:
                    cur.execute(
                        "UPDATE ingredients SET embedding_json = %s::jsonb WHERE id = %s",
                        (json.dumps(emb), row["id"]),
                    )
        conn.commit()


class PostgresIngredientRetriever(BaseRetriever):
    """LangChain Retriever backed by PostgreSQL + pgvector (or JSONB vector cosine fallback)."""

    top_k: int = Field(default=5)

    def _get_relevant_documents(self, query_text: str, **kwargs) -> List[Document]:
        q_emb = compute_multilingual_embedding(query_text)
        q_phon = phonetic_signature(query_text)
        q_lower = query_text.lower().strip()

        with get_connection() as conn:
            use_vec = has_pgvector(conn)
            with conn.cursor() as cur:
                if use_vec:
                    vec_literal = "[" + ",".join(str(x) for x in q_emb) + "]"
                    cur.execute(
                        """
                        SELECT i.id, i.standard_name, i.malayalam_name, i.category,
                               COALESCE(ARRAY_AGG(ia.alias_name) FILTER (WHERE ia.alias_name IS NOT NULL), '{}') AS aliases,
                               1 - (i.embedding <=> %s::vector) AS vec_score
                        FROM ingredients i
                        LEFT JOIN ingredient_aliases ia ON ia.ingredient_id = i.id
                        WHERE i.embedding IS NOT NULL
                        GROUP BY i.id
                        ORDER BY i.embedding <=> %s::vector ASC
                        LIMIT 25
                        """,
                        (vec_literal, vec_literal),
                    )
                    candidates = cur.fetchall()
                else:
                    cur.execute(
                        """
                        SELECT i.id, i.standard_name, i.malayalam_name, i.category, i.embedding_json,
                               COALESCE(ARRAY_AGG(ia.alias_name) FILTER (WHERE ia.alias_name IS NOT NULL), '{}') AS aliases
                        FROM ingredients i
                        LEFT JOIN ingredient_aliases ia ON ia.ingredient_id = i.id
                        GROUP BY i.id
                        """
                    )
                    candidates = cur.fetchall()

        scored: List[Tuple[float, Dict[str, Any]]] = []
        for row in candidates:
            aliases = list(row.get("aliases") or [])
            names = [row["standard_name"]] + ([row["malayalam_name"]] if row.get("malayalam_name") else []) + aliases

            best_lex = 0.0
            for candidate_name in names:
                c_low = candidate_name.lower().strip()
                c_phon = phonetic_signature(candidate_name)
                if q_lower == c_low or (q_phon and q_phon == c_phon):
                    best_lex = max(best_lex, 1.0)
                else:
                    ratio_raw = SequenceMatcher(None, q_lower, c_low).ratio()
                    ratio_phon = SequenceMatcher(None, q_phon, c_phon).ratio() if q_phon and c_phon else 0.0
                    best_lex = max(best_lex, ratio_raw, ratio_phon)

            if "vec_score" in row and row["vec_score"] is not None:
                vec_score = float(row["vec_score"])
            else:
                emb = row.get("embedding_json") or compute_multilingual_embedding(
                    f"{row['standard_name']} | {row.get('malayalam_name') or ''} | {', '.join(aliases)}"
                )
                vec_score = cosine_similarity(q_emb, emb)

            combined = 0.65 * best_lex + 0.35 * max(0.0, vec_score)
            scored.append((combined, row))

        scored.sort(key=lambda x: x[0], reverse=True)
        docs = []
        for score, row in scored[: self.top_k]:
            content = (
                f"Standard Name: {row['standard_name']} | "
                f"Malayalam: {row.get('malayalam_name') or 'N/A'} | "
                f"Category: {row.get('category') or 'Spice'} | "
                f"Aliases: {', '.join(row.get('aliases') or [])}"
            )
            docs.append(
                Document(
                    page_content=content,
                    metadata={
                        "ingredient_id": row["id"],
                        "standard_name": row["standard_name"],
                        "malayalam_name": row.get("malayalam_name"),
                        "category": row.get("category") or "Spice",
                        "aliases": list(row.get("aliases") or []),
                        "score": round(score, 4),
                    },
                )
            )
        return docs


def split_transcript_into_items(transcript: str) -> List[str]:
    """Split spoken ingredient transcript (Malayalam/English/Manglish) without discarding words."""
    # Replace common Malayalam/English conjunctions used in speech
    cleaned = re.sub(r"\s+(and|pinne|piNNe|then|with|പിന്നെ|കൂടാതെ)\s+", ",", transcript, flags=re.IGNORECASE)
    parts = re.split(r"[,;\n/|•]+", cleaned)
    tokens = [p.strip(" .:-") for p in parts if p.strip(" .:-")]
    # If speaker gave a space-separated phrase with no commas and > 3 words, ask LLM or split carefully
    if len(tokens) == 1 and len(tokens[0].split()) > 3:
        # Keep multi-word ingredients intact only if Gemini splits them; otherwise split on spaces if > 4 words
        return tokens
    return tokens


def standardize_ingredients_rag(transcript: str, language: str = "auto") -> IngredientStandardizeResponse:
    retriever = PostgresIngredientRetriever(top_k=5)
    raw_items = split_transcript_into_items(transcript)

    # If Gemini is available and transcript had no commas (single long sentence), let Gemini extract individual items first
    if settings.has_gemini:
        try:
            llm = ChatGoogleGenerativeAI(
                model=settings.GEMINI_MODEL,
                google_api_key=settings.GEMINI_API_KEY,
                temperature=0.0,
            )
            if len(raw_items) == 1 and len(raw_items[0].split()) > 2:
                extract_prompt = ChatPromptTemplate.from_messages([
                    (
                        "system",
                        "You split spoken pickle ingredient transcripts (Malayalam, English, or Manglish) into exact individual spoken ingredient phrases. "
                        "Preserve every spoken item verbatim in order. Do NOT invent ingredients and do NOT drop unknown words. "
                        "Return ONLY a JSON object: {{\"items\": [\"...\"]}}.",
                    ),
                    ("human", "Transcript ({language}): {transcript}"),
                ])
                extracted = (extract_prompt | llm | JsonOutputParser()).invoke(
                    {"transcript": transcript, "language": language}
                )
                if isinstance(extracted, dict) and isinstance(extracted.get("items"), list) and extracted["items"]:
                    raw_items = [str(x).strip() for x in extracted["items"] if str(x).strip()]
        except Exception as exc:
            print("Gemini split fallback triggered:", exc)

    # Retrieve top matching KB candidates for every spoken item using LangChain Retriever
    item_candidates = []
    for raw_item in raw_items:
        docs = retriever.invoke(raw_item)
        item_candidates.append((raw_item, docs))

    # Contextual standardization using Gemini + RAG docs when API key is configured
    if settings.has_gemini:
        try:
            llm = ChatGoogleGenerativeAI(
                model=settings.GEMINI_MODEL,
                google_api_key=settings.GEMINI_API_KEY,
                temperature=0.0,
            )
            kb_context_lines = []
            for idx, (raw_item, docs) in enumerate(item_candidates, 1):
                cands = "; ".join(
                    f"[id={d.metadata['ingredient_id']}] {d.metadata['standard_name']} "
                    f"(ml: {d.metadata['malayalam_name']}, aliases: {', '.join(d.metadata['aliases'][:6])}, score: {d.metadata['score']})"
                    for d in docs
                )
                kb_context_lines.append(f"{idx}. Spoken: \"{raw_item}\" -> KB Candidates: {cands}")

            rag_prompt = ChatPromptTemplate.from_messages([
                (
                    "system",
                    "You are an ingredient standardization expert for an Indian homemade pickle marketplace supporting English, Malayalam, and Manglish. "
                    "Given each spoken ingredient and retrieved Knowledge Base candidates:\n"
                    "RULES:\n"
                    "1. NEVER invent ingredients not present in the spoken list.\n"
                    "2. NEVER drop or discard any spoken word.\n"
                    "3. Preserve 'original_input' exactly as spoken.\n"
                    "4. If the spoken ingredient clearly matches a KB candidate (even with Manglish/Malayalam spelling differences), map it to that KB candidate's exact standard_name and ingredient_id, and set is_uncertain=false.\n"
                    "5. If the spoken ingredient is ambiguous, gibberish, or not confidently matched in KB candidates, set is_uncertain=true, keep standardized_name as a clean title-cased version of original_input (or closest candidate with low confidence), and set ingredient_id=null.\n"
                    "Return ONLY valid JSON: {{\"results\": [{{\"original_input\": str, \"standardized_name\": str, \"malayalam_name\": str|null, \"ingredient_id\": int|null, \"category\": str, \"confidence\": float, \"is_uncertain\": bool, \"match_reason\": str}}]}}",
                ),
                ("human", "Language hint: {language}\nItems & Retrieved KB Context:\n{context}"),
            ])

            parsed = (rag_prompt | llm | JsonOutputParser()).invoke(
                {"language": language, "context": "\n".join(kb_context_lines)}
            )
            raw_results = parsed.get("results", []) if isinstance(parsed, dict) else []
            if raw_results:
                items = []
                for idx, res_item in enumerate(raw_results):
                    orig = res_item.get("original_input") or (raw_items[idx] if idx < len(raw_items) else "")
                    items.append(
                        StandardizedIngredientItem(
                            original_input=orig,
                            standardized_name=res_item.get("standardized_name") or orig.title(),
                            malayalam_name=res_item.get("malayalam_name"),
                            ingredient_id=res_item.get("ingredient_id"),
                            category=res_item.get("category") or "Ingredient",
                            confidence=float(res_item.get("confidence") or 0.0),
                            is_uncertain=bool(res_item.get("is_uncertain")),
                            match_reason=res_item.get("match_reason") or "LangChain + Gemini RAG match",
                        )
                    )
                return IngredientStandardizeResponse(
                    transcript=transcript,
                    ingredients=items,
                    uncertain_count=sum(1 for it in items if it.is_uncertain),
                    pipeline_mode="langchain-rag-gemini",
                )
        except Exception as exc:
            print("Gemini RAG standardization fallback triggered:", exc)

    # Deterministic LangChain RAG Vector+Phonetic synthesis (works cleanly even offline / without API key)
    items: List[StandardizedIngredientItem] = []
    for raw_item, docs in item_candidates:
        best = docs[0] if docs else None
        score = float(best.metadata["score"]) if best else 0.0
        if best and score >= 0.62:
            items.append(
                StandardizedIngredientItem(
                    original_input=raw_item,
                    standardized_name=best.metadata["standard_name"],
                    malayalam_name=best.metadata.get("malayalam_name"),
                    ingredient_id=best.metadata["ingredient_id"],
                    category=best.metadata.get("category") or "Spice",
                    confidence=round(min(1.0, score), 2),
                    is_uncertain=False,
                    match_reason=f"Matched KB ({transliterate_malayalam_to_phonetic(raw_item)})",
                )
            )
        else:
            suggestion = best.metadata["standard_name"] if best and score >= 0.45 else raw_item.strip().title()
            items.append(
                StandardizedIngredientItem(
                    original_input=raw_item,
                    standardized_name=suggestion,
                    malayalam_name=best.metadata.get("malayalam_name") if best and score >= 0.45 else None,
                    ingredient_id=None,
                    category="Unverified",
                    confidence=round(score, 2),
                    is_uncertain=True,
                    match_reason="Low similarity — flagged for seller confirmation",
                )
            )

    return IngredientStandardizeResponse(
        transcript=transcript,
        ingredients=items,
        uncertain_count=sum(1 for it in items if it.is_uncertain),
        pipeline_mode="langchain-pgvector-rag-local",
    )
