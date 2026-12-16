import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';

export default function SellerBrandPage() {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: '',
    description: '',
    sellerIntro: '',
    location: '',
    contactInfo: '',
    fssaiNumber: '',
    logoUrl: '',
    verificationStatus: 'pending',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/seller/brand').then(({ data }) => {
      const b = data.brand;
      if (b) {
        setForm({
          name: b.name || '',
          description: b.description || '',
          sellerIntro: b.seller_intro || '',
          location: b.location || '',
          contactInfo: b.contact_info || '',
          fssaiNumber: b.fssai_number || '',
          logoUrl: b.logo_url || '',
          verificationStatus: b.verification_status || 'pending',
        });
      }
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('description', form.description);
      fd.append('sellerIntro', form.sellerIntro);
      fd.append('location', form.location);
      fd.append('contactInfo', form.contactInfo);
      fd.append('fssaiNumber', form.fssaiNumber);
      if (logoFile) fd.append('logo', logoFile);

      const { data } = await api.put('/seller/brand', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, logoUrl: data.brand.logo_url }));
      setLogoFile(null);
      await refreshUser();
      setMsg('Brand storefront updated successfully!');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update brand.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-espresso">My Brand Storefront</h1>
          <p className="text-sm text-clay">Customize how customers see your homemade pickle kitchen.</p>
        </div>
        <StatusBadge status={form.verificationStatus} />
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-3xl border border-beige p-6 sm:p-8 space-y-4 shadow-sm">
        <div className="flex items-center gap-4">
          <img
            src={form.logoUrl || '/uploads/seed/brand-default.svg'}
            alt={form.name}
            className="w-20 h-20 rounded-2xl object-cover border border-beige"
          />
          <label className="px-4 py-2.5 rounded-xl bg-cream border border-beige cursor-pointer text-xs font-semibold text-espresso inline-flex items-center gap-2 hover:border-sage">
            <Upload className="w-4 h-4 text-sage" />
            {logoFile ? logoFile.name : 'Change Brand Logo'}
            <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Unique Brand Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Kitchen Location *</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-clay mb-1">Brand Description *</label>
          <textarea
            rows={2}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-clay mb-1">Seller Introduction / Kitchen Story</label>
          <textarea
            rows={2}
            value={form.sellerIntro}
            onChange={(e) => setForm({ ...form, sellerIntro: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Contact Information *</label>
            <input
              type="text"
              required
              value={form.contactInfo}
              onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-clay mb-1">FSSAI Registration No.</label>
            <input
              type="text"
              value={form.fssaiNumber}
              onChange={(e) => setForm({ ...form, fssaiNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>
        </div>

        {msg && <p className="text-xs font-semibold text-sage-dark bg-sage-light p-3 rounded-xl">{msg}</p>}
        {error && <p className="text-xs font-semibold text-red-700 bg-red-50 p-3 rounded-xl">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-sage hover:bg-sage-dark text-white font-semibold text-sm"
        >
          {saving ? 'Saving...' : 'Save Brand Details'}
        </button>
      </form>
    </div>
  );
}
