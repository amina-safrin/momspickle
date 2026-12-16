# Amma's Pantry — AI-Powered Multi-Vendor Homemade Pickle Marketplace

A full-stack multi-vendor e-commerce platform built for home-based pickle makers (mothers and women entrepreneurs) to establish their own unique digital brands, upload homemade pickle varieties with AI voice-based ingredient standardization, and sell directly to customers.

## Architecture

- **Frontend (`frontend/`)**: React.js + Vite + Tailwind CSS + React Router + Axios
- **Backend (`backend/`)**: Node.js + Express.js + PostgreSQL (`pg`) + JWT + `bcryptjs` + `multer` (with optional Cloudinary upload & local `/uploads` fallback)
- **AI & RAG Microservice (`ai-service/`)**: Python + FastAPI + LangChain + Gemini API (`langchain-google-genai`) + PostgreSQL (`pgvector` when installed, JSONB vector similarity fallback otherwise) + `faster-whisper` speech-to-text fallback

## Core Features

1. **Three Dedicated Role Interfaces**:
   - **Buyer Marketplace**: Hero discovery, featured home-kitchen brands, individual brand storefronts, pickle catalog with search & filters, seller-confirmed ingredients on product details, multi-vendor cart & checkout (splits orders into per-seller suborders), order tracking, and reviews.
   - **Seller Dashboard**: Brand storefront management, product & multi-image upload, **Voice-Based Ingredient Entry & RAG Standardization** (supports English, Malayalam, and Manglish with explicit seller confirmation before publishing), order management (isolated per seller), discounts, review replies, and private **AI Business Assistant**.
   - **Admin Control Center**: Marketplace analytics, seller verification & FSSAI compliance review (approve, suspend, reject), brand/product/order/customer management, discount monitoring, and review moderation.

2. **AI & RAG Capabilities**:
   - **Multilingual Voice Ingredient Standardization**: Web Speech API (`en-IN` / `ml-IN`) + `faster-whisper` audio fallback -> LangChain Retriever over PostgreSQL `ingredients` & `ingredient_aliases` -> Gemini contextual standardization. Preserves original spoken entries, never invents or drops words, flags uncertain items, and requires seller confirmation.
   - **Buyer AI Discovery Assistant**: Natural-language search across English, Malayalam, and Manglish (including negative filters like *"without garlic"* and ingredient filters like *"containing sesame oil"*). Only recommends real available database products.
   - **Seller Business Assistant**: Grounded strictly in the authenticated seller's own sales, products, and reviews.

---

## Setup Instructions

### 1. Environment Variables
Copy `.env.example` to `.env` in the project root and fill in your PostgreSQL credentials and Gemini API key:

```bash
cp .env.example .env
```

Key variables in `.env`:
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DATABASE_URL`
- `JWT_SECRET`
- `GEMINI_API_KEY` (optional for local RAG mode; required for full Gemini LLM generation)
- `CLOUDINARY_*` (optional; falls back to `backend/uploads/` if omitted)

### 2. PostgreSQL Database & Seed Data
Ensure PostgreSQL is running and create the database (e.g., `pickle_marketplace`):

```sql
CREATE DATABASE pickle_marketplace;
-- Optional (recommended for native vector indexing):
-- CREATE EXTENSION IF NOT EXISTS vector;
```

Install backend packages and initialize the schema + seed data:

```bash
cd backend
npm install
npm run seed
```

### 3. Start the AI Microservice (FastAPI + LangChain)
```bash
cd ai-service
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

### 4. Start the Express Backend
```bash
cd backend
npm run dev
```

### 5. Start the React Frontend
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Demo Accounts (from `npm run seed`)

| Role | Email | Password | Notes |
|---|---|---|---|
| **Customer (Buyer)** | `ananya@buyer.in` | `Buyer@123` | Has order history & saved Kochi address |
| **Seller (Approved)** | `amma@pickles.in` | `Seller@123` | *Amma's Traditional Pickles* |
| **Seller (Approved)** | `malabar@pickles.in` | `Seller@123` | *Malabar Taste House* |
| **Seller (Pending Review)** | `pending@pickles.in` | `Seller@123` | *Travancore Spice Jar* (for Admin verification testing) |
| **Admin** | `admin@ammaskitchen.in` | `Admin@123` | Full marketplace & FSSAI verification control |
