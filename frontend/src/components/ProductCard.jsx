import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Star, Flame } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [addedMsg, setAddedMsg] = useState('');

  const hasDiscount = Number(product.discount_percentage) > 0;
  const outOfStock = product.availability_status === 'out_of_stock' || product.available_quantity <= 0;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      setAdding(true);
      await addToCart(product.id, product.weight, 1);
      setAddedMsg('Added!');
      setTimeout(() => setAddedMsg(''), 1800);
    } catch (err) {
      alert(err.response?.data?.error || 'Could not add item to cart');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-beige overflow-hidden shadow-sm pickle-card-hover flex flex-col">
      <Link to={`/products/${product.id}`} className="relative block aspect-[5/4] bg-beige/40 overflow-hidden">
        <img
          src={product.primary_image || '/uploads/seed/pickle-mango.svg'}
          alt={product.name}
          className="w-full h-full object-cover"
        />
        {hasDiscount && (
          <span className="absolute top-3 left-3 bg-terracotta text-white text-xs font-bold px-2.5 py-1 rounded-full shadow">
            {Number(product.discount_percentage)}% OFF
          </span>
        )}
        {outOfStock && (
          <span className="absolute top-3 right-3 bg-espresso/85 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
            Sold Out
          </span>
        )}
        <span className="absolute bottom-3 left-3 bg-white/92 backdrop-blur-sm text-espresso text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
          <Flame className="w-3 h-3 text-terracotta" /> {product.spice_level}
        </span>
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <Link
          to={`/brands/${product.brand_slug}`}
          className="text-xs font-semibold text-sage hover:text-sage-dark transition-colors mb-1 truncate"
        >
          {product.brand_name}
        </Link>
        <Link to={`/products/${product.id}`} className="font-serif text-lg font-semibold text-espresso hover:text-terracotta transition-colors line-clamp-2">
          {product.name}
        </Link>

        <div className="flex items-center justify-between mt-2 text-xs text-clay">
          <span className="bg-beige/70 px-2 py-0.5 rounded-md font-medium">{product.weight}</span>
          <span className="flex items-center gap-1 font-semibold text-espresso">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {Number(product.avg_rating) > 0 ? Number(product.avg_rating).toFixed(1) : 'New'}
            {Number(product.review_count) > 0 && (
              <span className="text-clay font-normal">({product.review_count})</span>
            )}
          </span>
        </div>

        <div className="mt-3 pt-3 border-t border-beige/70 flex items-end justify-between gap-2">
          <div>
            {hasDiscount ? (
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-terracotta">₹{Number(product.discounted_price).toFixed(0)}</span>
                <span className="text-xs text-clay line-through">₹{Number(product.price).toFixed(0)}</span>
              </div>
            ) : (
              <span className="text-lg font-bold text-espresso">₹{Number(product.price).toFixed(0)}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              to={`/products/${product.id}`}
              className="px-2.5 py-2 rounded-xl border border-beige text-xs font-semibold text-espresso hover:bg-beige/60 transition"
            >
              View
            </Link>
            <button
              onClick={handleAdd}
              disabled={adding || outOfStock}
              className="px-3 py-2 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {addedMsg || (adding ? '...' : 'Add')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
