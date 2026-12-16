import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import api from '../api/client';
import ProductCard from '../components/ProductCard';

const CATEGORIES = [
  'All',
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

const SPICE_LEVELS = ['All', 'Mild', 'Medium', 'Spicy', 'Extra Spicy'];

export default function AllPicklesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [spiceLevel, setSpiceLevel] = useState(searchParams.get('spiceLevel') || 'All');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  useEffect(() => {
    setQ(searchParams.get('q') || '');
    setCategory(searchParams.get('category') || 'All');
    setSort(searchParams.get('sort') || 'newest');
  }, [searchParams]);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/products', {
          params: { q, category, spiceLevel, sort },
        });
        setProducts(data.products || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [q, category, spiceLevel, sort]);

  const applyFilter = (e) => {
    e.preventDefault();
    const next = {};
    if (q.trim()) next.q = q.trim();
    if (category !== 'All') next.category = category;
    if (spiceLevel !== 'All') next.spiceLevel = spiceLevel;
    if (sort !== 'newest') next.sort = sort;
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-terracotta font-bold">Marketplace</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso">All Homemade Pickles</h1>
        <p className="text-sm text-clay mt-1">Search by pickle name, brand, or ingredient (including Malayalam/Manglish names like Manga, Nallenna, Uluva).</p>
      </div>

      {/* Filter Bar */}
      <form onSubmit={applyFilter} className="bg-white rounded-2xl border border-beige p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-clay absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pickle, brand, or ingredient..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-cream border border-beige text-sm focus:outline-none focus:border-sage"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-cream border border-beige text-sm"
        >
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={spiceLevel}
          onChange={(e) => setSpiceLevel(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-cream border border-beige text-sm"
        >
          {SPICE_LEVELS.map((s) => <option key={s} value={s}>{s === 'All' ? 'All Spice Levels' : s}</option>)}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-cream border border-beige text-sm"
        >
          <option value="newest">Newly Added</option>
          <option value="bestselling">Best Selling</option>
          <option value="rating">Top Rated</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </form>

      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige p-12 text-center space-y-2">
          <SlidersHorizontal className="w-8 h-8 text-clay mx-auto" />
          <p className="font-serif text-xl font-semibold text-espresso">No pickles matched your filters</p>
          <p className="text-sm text-clay">Try clearing your search or choosing another category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
