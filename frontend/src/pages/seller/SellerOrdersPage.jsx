import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';

const ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seller/orders');
      setOrders(data.orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (suborderId, status) => {
    try {
      await api.put(`/seller/orders/${suborderId}/status`, { status });
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.error || 'Could not update status.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-espresso">Manage Customer Orders</h1>
        <p className="text-sm text-clay">You only see orders containing products from your kitchen brand.</p>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-beige p-12 text-center text-clay">
          No customer orders received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="bg-white rounded-3xl border border-beige p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige pb-3">
                <div>
                  <p className="font-bold text-espresso">Suborder #{ord.suborder_number}</p>
                  <p className="text-xs text-clay">
                    Customer: {ord.shipping_name} ({ord.shipping_phone}) • {new Date(ord.created_at).toLocaleString()}
                  </p>
                  <p className="text-xs text-clay">Deliver to: {ord.shipping_address}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={ord.status} />
                  <span className="font-bold text-lg text-espresso">₹{Number(ord.total_amount).toFixed(0)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                {(ord.items || []).map((it) => (
                  <div key={it.id} className="flex justify-between text-sm bg-cream px-3.5 py-2 rounded-xl">
                    <span>{it.product_name} ({it.weight}) × {it.quantity}</span>
                    <span className="font-semibold">₹{Number(it.line_total).toFixed(0)}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-clay">
                  Payment: {ord.payment_method.toUpperCase()} ({ord.payment_status})
                </span>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-clay">Update Status:</label>
                  <select
                    value={ord.status}
                    onChange={(e) => updateStatus(ord.id, e.target.value)}
                    className="px-3 py-2 rounded-xl bg-cream border border-beige text-xs font-semibold"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
