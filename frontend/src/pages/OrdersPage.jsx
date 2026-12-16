import React, { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Package, CheckCircle2, Store } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function OrdersPage() {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders');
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

  const handleCancel = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await api.put(`/orders/${orderId}/cancel`);
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.error || 'Unable to cancel order.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <h1 className="font-serif text-3xl font-bold text-espresso">My Orders & Tracking</h1>

      {location.state?.newOrderNumber && (
        <div className="bg-sage-light border border-sage/30 rounded-2xl p-5 flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-sage-dark shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sage-dark">Order {location.state.newOrderNumber} placed successfully!</p>
            <p className="text-xs text-espresso mt-1">
              {location.state.txRef ? `Test Payment Ref: ${location.state.txRef}. ` : ''}
              Each kitchen brand prepares and ships their jars independently. Track updates below.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-beige p-12 text-center space-y-3">
          <Package className="w-10 h-10 text-clay/60 mx-auto" />
          <p className="font-serif text-xl font-semibold">No orders placed yet</p>
          <Link to="/pickles" className="inline-block px-5 py-2.5 rounded-full bg-sage text-white text-sm font-semibold">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div key={order.id} className="bg-white rounded-3xl border border-beige p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige pb-4">
                <div>
                  <p className="font-bold text-espresso">Order #{order.order_number}</p>
                  <p className="text-xs text-clay">
                    Placed on {new Date(order.created_at).toLocaleString()} • {order.payment_method.toUpperCase()} ({order.payment_status})
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={order.status} />
                  <span className="font-bold text-lg text-espresso">₹{Number(order.total_amount).toFixed(0)}</span>
                </div>
              </div>

              {/* Per-Seller Suborders */}
              <div className="space-y-3">
                {(order.seller_orders || []).map((so) => {
                  const subItems = (order.items || []).filter((it) => it.sellerOrderId === so.id);
                  return (
                    <div key={so.id} className="bg-cream rounded-2xl border border-beige/80 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          to={`/brands/${so.brandSlug}`}
                          className="text-sm font-bold text-sage-dark inline-flex items-center gap-1.5 hover:underline"
                        >
                          <Store className="w-4 h-4" /> {so.brandName}
                        </Link>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-clay">Suborder: {so.suborderNumber}</span>
                          <StatusBadge status={so.status} />
                        </div>
                      </div>
                      {so.trackingNote && (
                        <p className="text-xs text-clay italic">Tracking note: {so.trackingNote}</p>
                      )}
                      <div className="divide-y divide-beige/70">
                        {subItems.map((it) => (
                          <div key={it.id} className="py-1.5 flex justify-between text-xs sm:text-sm">
                            <Link to={`/products/${it.productId}`} className="text-espresso hover:text-terracotta">
                              {it.productName} ({it.weight}) × {it.quantity}
                            </Link>
                            <span className="font-semibold">₹{Number(it.lineTotal).toFixed(0)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-clay pt-1">
                <span>Delivering to: {order.shipping_name}, {order.shipping_address}</span>
                {['Order Placed', 'Confirmed'].includes(order.status) && (
                  <button
                    onClick={() => handleCancel(order.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
