import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, ArrowRight } from 'lucide-react';

export default function BrandCard({ brand }) {
  return (
    <div className="bg-white rounded-2xl border border-beige p-5 shadow-sm pickle-card-hover flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-4 mb-3">
          <img
            src={brand.logo_url || '/uploads/seed/brand-default.svg'}
            alt={brand.name}
            className="w-16 h-16 rounded-2xl object-cover border border-beige bg-beige/40 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="font-serif text-lg font-semibold text-espresso truncate">{brand.name}</h3>
            <p className="text-xs text-clay flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" />
              <span className="truncate">{brand.location}</span>
            </p>
            <div className="flex items-center gap-2 mt-1 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-espresso">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {Number(brand.avg_rating) > 0 ? Number(brand.avg_rating).toFixed(1) : 'New'}
              </span>
              <span className="text-clay">• {brand.product_count || 0} varieties</span>
            </div>
          </div>
        </div>
        <p className="text-sm text-clay line-clamp-2 leading-relaxed">{brand.description}</p>
      </div>

      <Link
        to={`/brands/${brand.slug}`}
        className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-beige/70 hover:bg-sage hover:text-white text-espresso text-sm font-semibold transition"
      >
        View Brand <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
