import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../api/client';
import BrandCard from '../components/BrandCard';

export default function ExploreBrandsPage() {
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBrands = async (q = '') => {
    setLoading(true);
    try {
      const { data } = await api.get('/brands', { params: q ? { search: q } : {} });
      setBrands(data.brands || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBrands();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadBrands(search);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-terracotta font-bold">Verified Home Kitchens</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso">Explore Homemade Pickle Brands</h1>
          <p className="text-clay text-sm mt-1">Click any brand to visit their dedicated storefront and explore their authentic pickle varieties.</p>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2 w-full md:w-80">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-clay absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand or city..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-beige text-sm focus:outline-none focus:border-sage"
            />
          </div>
          <button type="submit" className="px-4 py-2.5 rounded-xl bg-sage text-white text-sm font-semibold hover:bg-sage-dark">
            Filter
          </button>
        </form>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
        </div>
      ) : brands.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige p-12 text-center text-clay">
          No verified pickle brands matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {brands.map((brand) => (
            <BrandCard key={brand.id} brand={brand} />
          ))}
        </div>
      )}
    </div>
  );
}
