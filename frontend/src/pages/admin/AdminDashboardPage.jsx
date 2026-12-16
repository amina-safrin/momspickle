import React, { useEffect, useState } from 'react';
import { Users, Store, Package, ClipboardList, IndianRupee, ShieldCheck, Check, XCircle, PauseCircle, Eye, EyeOff } from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';

const TABS = [
  { id: 'sellers', label: 'Sellers & FSSAI Verification' },
  { id: 'products', label: 'Products' },
  { id: 'orders', label: 'Orders' },
  { id: 'customers', label: 'Customers' },
  { id: 'discounts', label: 'Discounts' },
  { id: 'reviews', label: 'Reviews Moderation' },
];

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('sellers');
  const [stats, setStats] = useState({});
  const [sellers, setSellers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewingSeller, setReviewingSeller] = useState(null);
  const [verifyNotes, setVerifyNotes] = useState('');
  const [fssaiInput, setFssaiInput] = useState('');

  const loadAll = async () => {
    try {
      const [ov, sl, pr, ord, cu, di, rv] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/sellers'),
        api.get('/admin/products'),
        api.get('/admin/orders'),
        api.get('/admin/customers'),
        api.get('/admin/discounts'),
        api.get('/admin/reviews'),
      ]);
      setStats(ov.data.stats || {});
      setSellers(sl.data.sellers || []);
      setProducts(pr.data.products || []);
      setOrders(ord.data.orders || []);
      setCustomers(cu.data.customers || []);
      setDiscounts(di.data.discounts || []);
      setReviews(rv.data.reviews || []);
    } catch (err) {
      console.error('Admin load error:', err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const submitVerification = async (sellerId, status) => {
    await api.put(`/admin/sellers/${sellerId}/verification`, {
      status,
      notes: verifyNotes || `Seller ${status} after FSSAI & kitchen review.`,
      fssaiLicenseNo: fssaiInput || undefined,
    });
    setReviewingSeller(null);
    setVerifyNotes('');
    setFssaiInput('');
    loadAll();
  };

  const toggleProductStatus = async (p) => {
    const next = p.availability_status === 'available' ? 'draft' : 'available';
    await api.put(`/admin/products/${p.id}/status`, { availabilityStatus: next });
    loadAll();
  };

  const toggleUserActive = async (userId) => {
    await api.put(`/admin/users/${userId}/toggle`);
    loadAll();
  };

  const toggleDiscount = async (id) => {
    await api.put(`/admin/discounts/${id}/toggle`);
    loadAll();
  };

  const toggleReviewVisibility = async (id) => {
    await api.put(`/admin/reviews/${id}/visibility`);
    loadAll();
  };

  const metricCards = [
    { label: 'Registered Sellers', value: `${stats.totalSellers || 0} (${stats.pendingSellers || 0} pending)`, icon: Store },
    { label: 'Customers', value: stats.totalCustomers || 0, icon: Users },
    { label: 'Published Products', value: stats.totalProducts || 0, icon: Package },
    { label: 'Total Orders', value: stats.totalOrders || 0, icon: ClipboardList },
    { label: 'Marketplace Revenue', value: `₹${Number(stats.totalRevenue || 0).toFixed(0)}`, icon: IndianRupee },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-terracotta">
          <ShieldCheck className="w-4 h-4" /> Marketplace Administration
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso">Admin Control Center</h1>
        <p className="text-sm text-clay">Verify home-based sellers (FSSAI compliance), monitor brands, orders, discounts, and reviews.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {metricCards.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="bg-white rounded-2xl border border-beige p-4 shadow-sm">
              <Icon className="w-5 h-5 text-sage mb-2" />
              <p className="text-xl font-bold text-espresso">{m.value}</p>
              <p className="text-xs text-clay">{m.label}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
              tab === t.id ? 'bg-espresso text-white' : 'bg-white border border-beige text-espresso hover:bg-beige/60'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sellers & FSSAI Verification */}
      {tab === 'sellers' && (
        <div className="space-y-4">
          {sellers.map((s) => (
            <div key={s.id} className="bg-white rounded-3xl border border-beige p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <img
                    src={s.logo_url || '/uploads/seed/brand-default.svg'}
                    alt=""
                    className="w-16 h-16 rounded-2xl object-cover border border-beige shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-bold text-espresso">{s.brand_name}</h3>
                      <StatusBadge status={s.verification_status} />
                    </div>
                    <p className="text-xs text-clay mt-0.5">
                      Owner: <span className="font-semibold text-espresso">{s.full_name}</span> • {s.email} • {s.phone}
                    </p>
                    <p className="text-xs text-clay">
                      Location: {s.brand_location} • FSSAI No: <span className="font-semibold">{s.fssai_number || 'Not provided'}</span>
                    </p>
                    <p className="text-xs text-espresso/80 mt-1">{s.brand_description}</p>
                    {s.latest_verification_note && (
                      <p className="text-[11px] text-clay italic mt-1">Audit note: {s.latest_verification_note}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setReviewingSeller(s);
                      setFssaiInput(s.fssai_number || '');
                      setVerifyNotes(s.latest_verification_note || '');
                    }}
                    className="px-4 py-2 rounded-xl bg-beige/80 hover:bg-beige text-espresso text-xs font-bold"
                  >
                    Review Compliance
                  </button>
                  {s.verification_status !== 'approved' && (
                    <button
                      onClick={() => submitVerification(s.id, 'approved')}
                      className="px-3.5 py-2 rounded-xl bg-sage text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                  {s.verification_status === 'approved' && (
                    <button
                      onClick={() => submitVerification(s.id, 'suspended')}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <PauseCircle className="w-3.5 h-3.5" /> Suspend
                    </button>
                  )}
                  {s.verification_status === 'pending' && (
                    <button
                      onClick={() => submitVerification(s.id, 'rejected')}
                      className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  )}
                </div>
              </div>

              {reviewingSeller?.id === s.id && (
                <div className="bg-cream rounded-2xl border border-beige p-4 space-y-3">
                  <p className="text-xs font-bold uppercase text-espresso">FSSAI & Homemade Kitchen Compliance Review</p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="14-digit FSSAI License / Registration No."
                      value={fssaiInput}
                      onChange={(e) => setFssaiInput(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-white border border-beige text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Verification notes (hygiene, packaging, FSSAI check)..."
                      value={verifyNotes}
                      onChange={(e) => setVerifyNotes(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-white border border-beige text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => submitVerification(s.id, 'approved')} className="px-4 py-2 rounded-xl bg-sage text-white text-xs font-semibold">
                      Approve Storefront
                    </button>
                    <button onClick={() => submitVerification(s.id, 'rejected')} className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold">
                      Reject
                    </button>
                    <button onClick={() => setReviewingSeller(null)} className="px-4 py-2 rounded-xl bg-white border border-beige text-xs">
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Products */}
      {tab === 'products' && (
        <div className="bg-white rounded-3xl border border-beige overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-beige/60 text-xs uppercase text-clay">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold">{p.name}</td>
                  <td className="px-4 py-3 text-clay">{p.brand_name}</td>
                  <td className="px-4 py-3">{p.category}</td>
                  <td className="px-4 py-3">₹{p.price}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.availability_status} /></td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleProductStatus(p)}
                      className="px-3 py-1 rounded-lg bg-beige/80 text-xs font-semibold"
                    >
                      {p.availability_status === 'available' ? 'Unpublish' : 'Publish'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="bg-white rounded-2xl border border-beige p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-espresso">#{o.order_number} — {o.customer_name}</p>
                <p className="text-xs text-clay">{o.customer_email} • {new Date(o.created_at).toLocaleString()}</p>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {(o.seller_orders || []).map((so, idx) => (
                    <span key={idx} className="text-[11px] bg-cream border border-beige px-2.5 py-0.5 rounded-full">
                      {so.brandName}: {so.status} (₹{so.totalAmount})
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-right">
                <StatusBadge status={o.status} />
                <p className="font-bold text-espresso mt-1">₹{Number(o.total_amount).toFixed(0)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Customers */}
      {tab === 'customers' && (
        <div className="bg-white rounded-3xl border border-beige overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-beige/60 text-xs uppercase text-clay">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Spent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold">{c.full_name}</td>
                  <td className="px-4 py-3 text-clay">{c.email}</td>
                  <td className="px-4 py-3">{c.order_count}</td>
                  <td className="px-4 py-3">₹{Number(c.total_spent).toFixed(0)}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.is_active ? 'approved' : 'suspended'} /></td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleUserActive(c.id)}
                      className="px-3 py-1 rounded-lg bg-beige/80 text-xs font-semibold"
                    >
                      {c.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Discounts */}
      {tab === 'discounts' && (
        <div className="space-y-3">
          {discounts.map((d) => (
            <div key={d.id} className="bg-white rounded-2xl border border-beige p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-espresso">{d.title} — {d.discount_percentage}% OFF</p>
                <p className="text-xs text-clay">{d.brand_name} • {d.product_name || 'All Brand Pickles'}</p>
              </div>
              <button
                onClick={() => toggleDiscount(d.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                  d.is_active ? 'bg-sage-light text-sage-dark' : 'bg-beige text-clay'
                }`}
              >
                {d.is_active ? 'Active (Click to Pause)' : 'Paused (Click to Enable)'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Reviews Moderation */}
      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-beige p-4 flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-sm text-espresso">
                  {r.buyer_name} on <span className="text-sage-dark">{r.product_name}</span> ({r.brand_name}) — {r.rating} ★
                </p>
                <p className="text-sm text-clay mt-1">{r.comment}</p>
              </div>
              <button
                onClick={() => toggleReviewVisibility(r.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                  r.is_visible ? 'bg-sage-light text-sage-dark' : 'bg-red-50 text-red-700'
                }`}
              >
                {r.is_visible ? <><Eye className="w-3.5 h-3.5" /> Visible</> : <><EyeOff className="w-3.5 h-3.5" /> Hidden</>}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
