import React, { useEffect, useState } from 'react';
import { Trash2, Plus, MapPin, User } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileMsg, setProfileMsg] = useState('');

  const [addresses, setAddresses] = useState([]);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    recipientName: user?.full_name || '',
    phone: user?.phone || '',
    streetLine1: '',
    city: '',
    state: 'Kerala',
    postalCode: '',
  });

  const loadAddresses = async () => {
    try {
      const { data } = await api.get('/addresses');
      setAddresses(data.addresses || []);
    } catch {}
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const updateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await api.put('/auth/profile', { fullName, phone });
      await refreshUser();
      setProfileMsg('Profile updated!');
    } catch (err) {
      setProfileMsg(err.response?.data?.error || 'Update failed.');
    }
  };

  const addAddress = async (e) => {
    e.preventDefault();
    try {
      await api.post('/addresses', addrForm);
      setAddrForm({ ...addrForm, streetLine1: '', city: '', postalCode: '' });
      loadAddresses();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save address.');
    }
  };

  const deleteAddress = async (id) => {
    await api.delete(`/addresses/${id}`);
    loadAddresses();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
      <div className="md:col-span-5 bg-white rounded-3xl border border-beige p-6 space-y-4 h-fit">
        <h1 className="font-serif text-2xl font-bold text-espresso flex items-center gap-2">
          <User className="w-5 h-5 text-sage" /> My Profile
        </h1>
        <form onSubmit={updateProfile} className="space-y-3">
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
            <label className="block text-xs font-semibold text-clay mb-1">Email Address</label>
            <input
              type="text"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-xl bg-beige/50 border border-beige text-sm text-clay"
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
          {profileMsg && <p className="text-xs font-semibold text-sage-dark">{profileMsg}</p>}
          <button type="submit" className="w-full py-2.5 rounded-xl bg-sage text-white text-sm font-semibold hover:bg-sage-dark">
            Save Changes
          </button>
        </form>
      </div>

      <div className="md:col-span-7 space-y-6">
        <div className="bg-white rounded-3xl border border-beige p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold text-espresso flex items-center gap-2">
            <MapPin className="w-5 h-5 text-terracotta" /> Saved Delivery Addresses
          </h2>
          {addresses.length === 0 ? (
            <p className="text-sm text-clay">No saved addresses yet.</p>
          ) : (
            <div className="space-y-3">
              {addresses.map((a) => (
                <div key={a.id} className="p-4 rounded-2xl bg-cream border border-beige flex justify-between items-start">
                  <div className="text-xs space-y-0.5">
                    <p className="font-bold text-espresso text-sm">{a.label} — {a.recipient_name}</p>
                    <p className="text-clay">{a.street_line1}, {a.city}, {a.state} - {a.postal_code}</p>
                    <p className="text-clay">Phone: {a.phone}</p>
                  </div>
                  <button onClick={() => deleteAddress(a.id)} className="text-clay hover:text-red-600 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={addAddress} className="border-t border-beige pt-4 space-y-3">
            <h3 className="font-semibold text-sm text-espresso flex items-center gap-1">
              <Plus className="w-4 h-4 text-sage" /> Add New Address
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Label (Home/Work)"
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                className="px-3 py-2 rounded-xl bg-cream border border-beige text-sm"
              />
              <input
                type="text"
                required
                placeholder="Recipient Name"
                value={addrForm.recipientName}
                onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                className="px-3 py-2 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Street / House Name"
              value={addrForm.streetLine1}
              onChange={(e) => setAddrForm({ ...addrForm, streetLine1: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-cream border border-beige text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="px-3 py-2 rounded-xl bg-cream border border-beige text-sm"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="px-3 py-2 rounded-xl bg-cream border border-beige text-sm"
              />
              <input
                type="text"
                required
                placeholder="PIN Code"
                value={addrForm.postalCode}
                onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                className="px-3 py-2 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-espresso text-white text-xs font-semibold hover:bg-clay">
              Save Address
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
