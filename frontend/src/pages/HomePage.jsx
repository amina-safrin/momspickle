import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ShieldCheck, Mic, HeartHandshake, Tag } from 'lucide-react';
import api from '../api/client';
import BrandCard from '../components/BrandCard';
import ProductCard from '../components/ProductCard';

const CATEGORIES = [
  'Mango Pickle',
  'Lemon Pickle',
  'Garlic Pickle',
  'Chilli Pickle',
  'Mixed Vegetable Pickle',
  'Fish Pickle',
  'Prawn Pickle',
  'Chicken Pickle',
  'Other Traditional Pickles',
];

export default function HomePage({ onOpenAiChat }) {
  const [brands, setBrands] = useState([]);
  const [highlights, setHighlights] = useState({ bestSellers: [], newlyAdded: [], specialOffers: [] });
  const [allPickles, setAllPickles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [bRes, hRes, pRes] = await Promise.all([
          api.get('/brands'),
          api.get('/products/highlights'),
          api.get('/products?limit=8'),
        ]);
        setBrands(bRes.data.brands || []);
        setHighlights(hRes.data);
        setAllPickles(pRes.data.products || []);
      } catch (err) {
        console.error('Failed to load homepage:', err);
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, []);

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-beige via-cream to-spice-light/60 border-b border-beige">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20 grid md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sage-light text-sage-dark text-xs font-bold tracking-wide uppercase">
              <HeartHandshake className="w-4 h-4" /> Empowering Home-Based Women Entrepreneurs
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-espresso leading-[1.12]">
              Homemade Goodness, Delivered to Your Doorstep.
            </h1>
            <p className="text-base sm:text-lg text-clay max-w-xl leading-relaxed">
              Discover authentic homemade pickles prepared with love by small home-based entrepreneurs. Explore unique regional brands, pure ingredients, and traditional recipes.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/pickles"
                className="px-6 py-3.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white font-semibold text-sm shadow-warm inline-flex items-center gap-2 transition"
              >
                Shop Now <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/brands"
                className="px-6 py-3.5 rounded-full bg-white border border-beige hover:border-sage text-espresso font-semibold text-sm transition"
              >
                Explore Brands
              </Link>
              {onOpenAiChat && (
                <button
                  onClick={onOpenAiChat}
                  className="px-5 py-3.5 rounded-full bg-sage-light text-sage-dark hover:bg-sage hover:text-white font-semibold text-sm inline-flex items-center gap-2 transition"
                >
                  <Sparkles className="w-4 h-4" /> Ask AI Picker
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg text-xs text-clay">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sage shrink-0" />
                <span>Seller-Confirmed Ingredients</span>
              </div>
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-terracotta shrink-0" />
                <span>Malayalam & English AI</span>
              </div>
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-spice shrink-0" />
                <span>Direct Brand Storefronts</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 grid grid-cols-2 gap-4">
            <div className="bg-white p-3 rounded-3xl shadow-warm border border-beige -rotate-2">
              <img src="/uploads/seed/pickle-mango.svg" alt="Kanni Mango Pickle" className="rounded-2xl w-full" />
              <p className="font-serif font-semibold text-sm text-center mt-2 text-espresso">Kanni Mango</p>
            </div>
            <div className="bg-white p-3 rounded-3xl shadow-warm border border-beige translate-y-6 rotate-2">
              <img src="/uploads/seed/pickle-prawn.svg" alt="Chemmeen Pickle" className="rounded-2xl w-full" />
              <p className="font-serif font-semibold text-sm text-center mt-2 text-espresso">Malabar Chemmeen</p>
            </div>
          </div>
        </div>
      </section>

      {/* Category Quick Pills */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              to={`/pickles?category=${encodeURIComponent(cat)}`}
              className="shrink-0 px-4 py-2 rounded-full bg-white border border-beige hover:border-terracotta hover:text-terracotta text-xs font-semibold text-espresso transition"
            >
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="max-w-7xl mx-auto px-4 py-20 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 py-12">
          {/* Featured Brands */}
          <section>
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-xs uppercase tracking-widest text-terracotta font-bold">Meet the Makers</p>
                <h2 className="font-serif text-3xl font-bold text-espresso">Featured Home Kitchen Brands</h2>
              </div>
              <Link to="/brands" className="text-sm font-semibold text-sage hover:text-sage-dark flex items-center gap-1">
                All Brands <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {brands.slice(0, 4).map((brand) => (
                <BrandCard key={brand.id} brand={brand} />
              ))}
            </div>
          </section>

          {/* Special Discounts and Offers */}
          {highlights.specialOffers.length > 0 && (
            <section className="bg-terracotta-light/60 border border-terracotta/20 rounded-3xl p-6 sm:p-8">
              <div className="flex items-end justify-between mb-6">
                <div>
                  <p className="text-xs uppercase tracking-widest text-terracotta font-bold">Limited-Time Kitchen Deals</p>
                  <h2 className="font-serif text-3xl font-bold text-espresso">Special Discounts & Offers</h2>
                </div>
                <Link to="/offers" className="text-sm font-semibold text-terracotta hover:text-terracotta-dark flex items-center gap-1">
                  View All Offers <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {highlights.specialOffers.slice(0, 4).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          )}

          {/* Best-Selling Pickles */}
          <section>
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-xs uppercase tracking-widest text-sage font-bold">Customer Favorites</p>
                <h2 className="font-serif text-3xl font-bold text-espresso">Best-Selling Pickles</h2>
              </div>
              <Link to="/pickles?sort=bestselling" className="text-sm font-semibold text-sage hover:text-sage-dark flex items-center gap-1">
                Explore All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {highlights.bestSellers.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>

          {/* Explore Pickle Varieties */}
          <section>
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-xs uppercase tracking-widest text-spice font-bold">Curated Varieties</p>
                <h2 className="font-serif text-3xl font-bold text-espresso">Explore Pickle Varieties</h2>
              </div>
              <Link to="/pickles" className="text-sm font-semibold text-sage hover:text-sage-dark flex items-center gap-1">
                Browse Marketplace <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {allPickles.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>

          {/* Newly Added Products */}
          <section>
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-xs uppercase tracking-widest text-clay font-bold">Fresh Off the Kitchen</p>
                <h2 className="font-serif text-3xl font-bold text-espresso">Newly Added Pickles</h2>
              </div>
              <Link to="/pickles?sort=newest" className="text-sm font-semibold text-sage hover:text-sage-dark flex items-center gap-1">
                See Latest <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {highlights.newlyAdded.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
