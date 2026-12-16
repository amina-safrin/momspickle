import React, { useEffect, useState } from 'react';
import { Tag } from 'lucide-react';
import api from '../api/client';
import ProductCard from '../components/ProductCard';

export default function OffersPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOffers = async () => {
      try {
        const { data } = await api.get('/products', { params: { discountedOnly: 'true' } });
        setProducts(data.products || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadOffers();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-terracotta-light/70 border border-terracotta/25 rounded-3xl p-6 sm:p-8 mb-8 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-terracotta text-white flex items-center justify-center shrink-0">
          <Tag className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-serif text-3xl font-bold text-espresso">Special Discounts & Kitchen Offers</h1>
          <p className="text-sm text-clay mt-1">Seller-specific discounts directly from individual home kitchens. Limited-time offers are marked on each jar.</p>
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-terracotta border-t-transparent" />
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-beige p-12 text-center text-clay">
          No active discount offers right now. Check back soon!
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
