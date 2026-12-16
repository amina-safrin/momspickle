import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, Star, ShieldCheck, ArrowLeft } from 'lucide-react';
import api from '../api/client';
import ProductCard from '../components/ProductCard';

export default function BrandStorePage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadBrand = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/brands/${slug}`);
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Brand store could not be loaded.');
      } finally {
        setLoading(false);
      }
    };
    loadBrand();
  }, [slug]);

  if (loading) {
    return (
      <div className="py-24 flex justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif text-2xl font-bold text-espresso">{error || 'Brand Not Found'}</h1>
        <Link to="/brands" className="inline-flex items-center gap-2 text-sage font-semibold">
          <ArrowLeft className="w-4 h-4" /> Back to Explore Brands
        </Link>
      </div>
    );
  }

  const { brand, products, reviews } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Brand Store Header */}
      <div className="bg-white rounded-3xl border border-beige p-6 sm:p-10 shadow-warm">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
          <img
            src={brand.logo_url || '/uploads/seed/brand-default.svg'}
            alt={brand.name}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border border-beige bg-beige/40 shrink-0"
          />
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sage-light text-sage-dark text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified Homemade Brand
              </span>
              {brand.fssai_number && (
                <span className="text-xs text-clay bg-beige/70 px-2.5 py-0.5 rounded-full">
                  FSSAI: {brand.fssai_number}
                </span>
              )}
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso">{brand.name}</h1>
            <p className="text-sm text-clay leading-relaxed max-w-3xl">{brand.description}</p>
            {brand.seller_intro && (
              <p className="text-sm italic text-espresso/85 bg-cream p-3 rounded-xl border border-beige/80">
                "{brand.seller_intro}" — <span className="font-semibold not-italic">{brand.owner_name}</span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-medium text-clay">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-terracotta" /> {brand.location}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-sage" /> {brand.contact_info}
              </span>
              <span className="flex items-center gap-1 text-espresso font-semibold">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {Number(brand.avg_rating) > 0 ? Number(brand.avg_rating).toFixed(1) : 'New'} ({brand.review_count} reviews)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Brand Products */}
      <section>
        <h2 className="font-serif text-2xl font-bold text-espresso mb-5">
          Available Pickle Varieties ({products.length})
        </h2>
        {products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-beige p-10 text-center text-clay">
            This kitchen hasn't published pickle varieties yet. Check back soon!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl font-bold text-espresso mb-4">Customer Reviews for {brand.name}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="bg-white rounded-2xl border border-beige p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-espresso">{rev.buyer_name}</p>
                    <p className="text-xs text-sage font-medium">{rev.product_name}</p>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-clay">{rev.comment}</p>
                {rev.seller_reply && (
                  <div className="bg-cream rounded-xl p-3 text-xs text-espresso border border-beige">
                    <span className="font-bold text-sage-dark">Kitchen Reply: </span>
                    {rev.seller_reply}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
