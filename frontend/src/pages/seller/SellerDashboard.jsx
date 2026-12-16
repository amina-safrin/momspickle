import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ClipboardList, Clock, CheckCircle2, IndianRupee, PlusCircle, AlertCircle } from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';

export default function SellerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/seller/dashboard')
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
      </div>
    );
  }

  const { stats, brand, bestSellingPickles = [], recentOrders = [], productPerformance = [] } = data || {};

  const cards = [
    { label: 'Total Products', value: stats?.totalProducts || 0, icon: Package, color: 'bg-sage-light text-sage-dark' },
    { label: 'Total Orders', value: stats?.totalOrders || 0, icon: ClipboardList, color: 'bg-beige text-espresso' },
    { label: 'Pending Orders', value: stats?.pendingOrders || 0, icon: Clock, color: 'bg-spice-light text-spice' },
    { label: 'Completed Orders', value: stats?.completedOrders || 0, icon: CheckCircle2, color: 'bg-sage-light text-sage-dark' },
    { label: 'Total Revenue', value: `₹${Number(stats?.totalRevenue || 0).toFixed(0)}`, icon: IndianRupee, color: 'bg-terracotta-light text-terracotta-dark' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-espresso">Welcome to {brand?.brand_name}</h1>
          <p className="text-sm text-clay mt-0.5">Manage your homemade pickles, voice ingredients, and customer orders easily.</p>
        </div>
        <Link
          to="/seller/products/new"
          className="px-5 py-3 rounded-2xl bg-terracotta hover:bg-terracotta-dark text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm shrink-0"
        >
          <PlusCircle className="w-5 h-5" /> Add New Pickle
        </Link>
      </div>

      {brand?.verification_status !== 'approved' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900">
            <span className="font-bold">Store Verification Status: {brand?.verification_status}. </span>
            You can prepare and upload products right now! Your brand store will appear publicly once an administrator approves your kitchen verification.
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-beige p-4 shadow-sm">
              <div className={`w-10 h-10 rounded-xl ${c.color} flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-espresso">{c.value}</p>
              <p className="text-xs text-clay font-medium mt-0.5">{c.label}</p>
            </div>
          );
        })}
      </div>

      {/* Best Selling & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-beige p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold text-espresso">Best-Selling Pickles</h2>
          {bestSellingPickles.length === 0 ? (
            <p className="text-sm text-clay">No products added yet. Click "Add New Pickle" to start!</p>
          ) : (
            <div className="space-y-3">
              {bestSellingPickles.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-cream border border-beige/70">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={p.primary_image || '/uploads/seed/pickle-mango.svg'} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-espresso truncate">{p.name}</p>
                      <p className="text-xs text-clay">{p.category} • Stock: {p.available_quantity}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-sm text-sage-dark">{p.sales_count} sold</p>
                    <p className="text-xs text-clay">₹{Number(p.price).toFixed(0)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-beige p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-espresso">Recent Customer Orders</h2>
            <Link to="/seller/orders" className="text-xs font-semibold text-sage hover:underline">Manage All</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-clay">No customer orders yet.</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((ord) => (
                <div key={ord.id} className="p-3 rounded-2xl bg-cream border border-beige/70 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-espresso">{ord.shipping_name}</p>
                    <p className="text-xs text-clay">#{ord.suborder_number} • {ord.item_count} jar(s)</p>
                  </div>
                  <div className="text-right space-y-1">
                    <StatusBadge status={ord.status} />
                    <p className="text-xs font-bold text-espresso">₹{Number(ord.total_amount).toFixed(0)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Product Performance Table */}
      <div className="bg-white rounded-3xl border border-beige p-6 space-y-4">
        <h2 className="font-serif text-xl font-bold text-espresso">Product Performance</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-beige/60 text-clay text-xs uppercase">
              <tr>
                <th className="px-4 py-2.5">Pickle</th>
                <th className="px-4 py-2.5">Units Sold</th>
                <th className="px-4 py-2.5">Stock Left</th>
                <th className="px-4 py-2.5">Revenue</th>
                <th className="px-4 py-2.5">Avg Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige">
              {productPerformance.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-semibold text-espresso">{row.name}</td>
                  <td className="px-4 py-3">{row.sales_count}</td>
                  <td className="px-4 py-3">{row.available_quantity}</td>
                  <td className="px-4 py-3 font-semibold">₹{Number(row.revenue).toFixed(0)}</td>
                  <td className="px-4 py-3">{Number(row.avg_rating) > 0 ? `${row.avg_rating} ★ (${row.review_count})` : 'No reviews'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
