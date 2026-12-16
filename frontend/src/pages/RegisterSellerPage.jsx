import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, Store } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function RegisterSellerPage() {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    brandName: '',
    businessDescription: '',
    businessLocation: '',
    businessContact: '',
    sellerIntro: '',
    fssaiNumber: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (logoFile) fd.append('brandLogo', logoFile);

      const { data } = await api.post('/auth/register/seller', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      loginSuccess(data.token, data.user);
      navigate('/seller');
    } catch (err) {
      setError(err.response?.data?.error || 'Seller registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-beige p-6 sm:p-10 shadow-warm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-terracotta-light text-terracotta flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif text-3xl font-bold text-espresso">Launch Your Pickle Brand</h1>
            <p className="text-sm text-clay">Designed for home kitchens — register your unique brand and start selling.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g., Suma Krishnan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
          </div>

          <hr className="border-beige" />

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Unique Business / Brand Name *</label>
              <input
                type="text"
                required
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                placeholder="e.g., Amma's Traditional Pickles"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Business Location *</label>
              <input
                type="text"
                required
                value={form.businessLocation}
                onChange={(e) => setForm({ ...form, businessLocation: e.target.value })}
                placeholder="e.g., Thrissur, Kerala"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Business Description *</label>
            <textarea
              rows={2}
              required
              value={form.businessDescription}
              onChange={(e) => setForm({ ...form, businessDescription: e.target.value })}
              placeholder="Tell customers about your homemade pickles and kitchen traditions..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Business Contact Information *</label>
              <input
                type="text"
                required
                value={form.businessContact}
                onChange={(e) => setForm({ ...form, businessContact: e.target.value })}
                placeholder="Phone or WhatsApp for orders"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">FSSAI Registration No. (Optional)</label>
              <input
                type="text"
                value={form.fssaiNumber}
                onChange={(e) => setForm({ ...form, fssaiNumber: e.target.value })}
                placeholder="14-digit FSSAI License / Reg No"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Brand Logo</label>
            <label className="flex items-center gap-3 px-4 py-3 rounded-xl bg-cream border border-dashed border-clay/40 cursor-pointer hover:border-sage text-sm text-clay">
              <Upload className="w-4 h-4 text-sage" />
              <span>{logoFile ? logoFile.name : 'Upload your brand logo image (JPG/PNG)'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-terracotta hover:bg-terracotta-dark text-white font-semibold text-sm transition"
          >
            {loading ? 'Creating Your Brand Store...' : 'Register & Open Seller Dashboard'}
          </button>
        </form>

        <p className="text-center text-xs text-clay">
          Already have a seller account? <Link to="/login" className="text-sage-dark font-semibold">Login</Link>
        </p>
      </div>
    </div>
  );
}
