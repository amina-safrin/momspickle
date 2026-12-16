import React, { useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function SellerSettingsPage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [msg, setMsg] = useState('');

  const saveSettings = async (e) => {
    e.preventDefault();
    setMsg('');
    await api.put('/auth/profile', { fullName, phone });
    await refreshUser();
    setMsg('Seller profile updated!');
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="font-serif text-3xl font-bold text-espresso">Profile & Settings</h1>
      <form onSubmit={saveSettings} className="bg-white rounded-3xl border border-beige p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-clay mb-1">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-clay mb-1">Email</label>
          <input
            type="text"
            disabled
            value={user?.email || ''}
            className="w-full px-3.5 py-2.5 rounded-xl bg-beige/60 border border-beige text-sm text-clay"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-clay mb-1">Phone Number</label>
          <input
            type="text"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
          />
        </div>
        {msg && <p className="text-xs font-semibold text-sage-dark">{msg}</p>}
        <button type="submit" className="px-6 py-2.5 rounded-xl bg-sage text-white text-sm font-semibold">
          Save Settings
        </button>
      </form>
    </div>
  );
}
