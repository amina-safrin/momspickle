import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';

export default function SellerProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seller/products');
      setProducts(data.products || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this pickle product?')) return;
    try {
      await api.delete(`/seller/products/${id}`);
      loadProducts();
    } catch (err) {
      alert(err.response?.data?.error || 'Could not delete product.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-espresso">Manage Products</h1>
          <p className="text-sm text-clay">All pickle varieties listed under your brand.</p>
        </div>
        <Link
          to="/seller/products/new"
          className="px-5 py-3 rounded-2xl bg-terracotta hover:bg-terracotta-dark text-white font-bold text-sm inline-flex items-center gap-2"
        >
          <PlusCircle className="w-5 h-5" /> Add New Pickle
        </Link>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-3xl border border-beige p-12 text-center space-y-3">
          <p className="font-serif text-xl font-semibold">No pickle varieties added yet</p>
          <Link to="/seller/products/new" className="inline-block px-5 py-2.5 rounded-xl bg-sage text-white text-sm font-semibold">
            Upload Your First Pickle
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-beige p-4 flex gap-4 shadow-sm">
              <img
                src={p.primary_image || '/uploads/seed/pickle-mango.svg'}
                alt={p.name}
                className="w-24 h-24 rounded-2xl object-cover border border-beige shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif font-bold text-espresso truncate">{p.name}</h3>
                  <StatusBadge status={p.availability_status} />
                </div>
                <p className="text-xs text-clay">{p.category} • {p.weight} • {p.spice_level}</p>
                <p className="text-sm font-bold text-espresso">
                  ₹{p.price} {p.discount_percentage > 0 && <span className="text-xs text-terracotta">({p.discount_percentage}% off)</span>}
                </p>
                <p className="text-xs text-clay">
                  Stock: {p.available_quantity} • Ingredients: {p.ingredient_count} ({p.ingredients_confirmed ? 'Confirmed' : 'Unconfirmed'})
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Link
                    to={`/seller/products/${p.id}/edit`}
                    className="px-3 py-1.5 rounded-lg bg-beige/70 hover:bg-sage hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition"
                  >
                    <Edit className="w-3.5 h-3.5" /> Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
