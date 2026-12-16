import React, { useEffect, useState } from 'react';
import { Tag, Trash2, Plus } from 'lucide-react';
import api from '../../api/client';

export default function SellerDiscountsPage() {
  const [discounts, setDiscounts] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ productId: '', title: '', discountPercentage: '15', endsAt: '' });
  const [error, setError] = useState('');

  const loadData = async () => {
    const [dRes, pRes] = await Promise.all([api.get('/seller/discounts'), api.get('/seller/products')]);
    setDiscounts(dRes.data.discounts || []);
    setProducts(pRes.data.products || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const createDiscount = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/seller/discounts', {
        productId: form.productId ? Number(form.productId) : null,
        title: form.title,
        discountPercentage: Number(form.discountPercentage),
        endsAt: form.endsAt || null,
      });
      setForm({ productId: '', title: '', discountPercentage: '15', endsAt: '' });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create discount.');
    }
  };

  const toggleActive = async (d) => {
    await api.put(`/seller/discounts/${d.id}`, { isActive: !d.is_active });
    loadData();
  };

  const deleteDiscount = async (id) => {
    await api.delete(`/seller/discounts/${id}`);
    loadData();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-serif text-3xl font-bold text-espresso">Discounts & Special Offers</h1>
        <p className="text-sm text-clay">Run offers on specific pickle varieties or your entire brand store.</p>
      </div>

      <form onSubmit={createDiscount} className="bg-white rounded-3xl border border-beige p-6 space-y-4 shadow-sm">
        <h2 className="font-serif text-lg font-bold text-espresso flex items-center gap-2">
          <Plus className="w-5 h-5 text-terracotta" /> Create New Offer
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            placeholder="Offer Title (e.g., Monsoon Pickle Sale)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
          />
          <select
            value={form.productId}
            onChange={(e) => setForm({ ...form, productId: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
          >
            <option value="">All My Brand Products</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Discount Percentage (%)</label>
            <input
              type="number"
              required
              min="1"
              max="90"
              value={form.discountPercentage}
              onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Offer End Date (Optional for limited-time)</label>
            <input
              type="date"
              value={form.endsAt}
              onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button type="submit" className="px-6 py-2.5 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark">
          Launch Offer
        </button>
      </form>

      <div className="space-y-3">
        {discounts.map((d) => (
          <div key={d.id} className="bg-white rounded-2xl border border-beige p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-terracotta-light text-terracotta flex items-center justify-center">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-espresso">{d.title} ({d.discount_percentage}% OFF)</p>
                <p className="text-xs text-clay">
                  Applies to: {d.product_name || 'All Brand Pickles'}
                  {d.ends_at ? ` • Ends ${new Date(d.ends_at).toLocaleDateString()}` : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleActive(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  d.is_active ? 'bg-sage-light text-sage-dark' : 'bg-beige text-clay'
                }`}
              >
                {d.is_active ? 'Active' : 'Paused'}
              </button>
              <button onClick={() => deleteDiscount(d.id)} className="p-2 text-clay hover:text-red-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
