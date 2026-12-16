import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Truck, CreditCard, Banknote } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, fetchCart, clearCartState } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [shippingName, setShippingName] = useState(user?.full_name || '');
  const [shippingPhone, setShippingPhone] = useState(user?.phone || '');
  const [streetLine1, setStreetLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Kerala');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCart();
    api.get('/addresses').then(({ data }) => {
      const list = data.addresses || [];
      setAddresses(list);
      if (list.length > 0) {
        const def = list.find((a) => a.is_default) || list[0];
        setSelectedAddressId(String(def.id));
        setShippingName(def.recipient_name);
        setShippingPhone(def.phone);
        setStreetLine1(def.street_line1);
        setCity(def.city);
        setStateName(def.state);
        setPostalCode(def.postal_code);
      }
    }).catch(() => {});
  }, []);

  const handleSelectAddress = (addr) => {
    setSelectedAddressId(String(addr.id));
    setShippingName(addr.recipient_name);
    setShippingPhone(addr.phone);
    setStreetLine1(addr.street_line1);
    setCity(addr.city);
    setStateName(addr.state);
    setPostalCode(addr.postal_code);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    if (!shippingName || !shippingPhone || !streetLine1 || !city || !postalCode) {
      setError('Please complete all delivery address fields.');
      return;
    }

    const fullAddress = `${streetLine1}, ${city}, ${stateName} - ${postalCode}`;
    try {
      setSubmitting(true);
      const { data } = await api.post('/orders/checkout', {
        shippingName,
        shippingPhone,
        shippingAddress: fullAddress,
        addressId: selectedAddressId ? Number(selectedAddressId) : null,
        saveAddress: !selectedAddressId,
        addressDetails: { streetLine1, city, state: stateName, postalCode },
        paymentMethod,
        notes,
      });
      clearCartState();
      navigate('/orders', { state: { newOrderNumber: data.order.order_number, txRef: data.transactionRef } });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-3">
        <h1 className="font-serif text-2xl font-bold text-espresso">Your cart is empty</h1>
        <p className="text-sm text-clay">Add homemade pickles before checking out.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-serif text-3xl font-bold text-espresso mb-6">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {addresses.length > 0 && (
            <div className="bg-white rounded-3xl border border-beige p-5 space-y-3">
              <h2 className="font-serif text-lg font-bold text-espresso">Saved Delivery Addresses</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => handleSelectAddress(addr)}
                    className={`text-left p-3.5 rounded-2xl border text-xs transition ${
                      selectedAddressId === String(addr.id)
                        ? 'border-sage bg-sage-light/40'
                        : 'border-beige hover:border-clay/40'
                    }`}
                  >
                    <p className="font-bold text-espresso">{addr.label} • {addr.recipient_name}</p>
                    <p className="text-clay mt-1">{addr.street_line1}, {addr.city}</p>
                    <p className="text-clay">{addr.state} - {addr.postal_code}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-beige p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-espresso flex items-center gap-2">
              <Truck className="w-5 h-5 text-terracotta" /> Delivery Details
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-clay mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-clay mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={shippingPhone}
                  onChange={(e) => setShippingPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Street Address / House Name *</label>
              <input
                type="text"
                required
                value={streetLine1}
                onChange={(e) => { setSelectedAddressId(''); setStreetLine1(e.target.value); }}
                placeholder="House No, Street, Landmark"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-clay mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => { setSelectedAddressId(''); setCity(e.target.value); }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-clay mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-clay mb-1">PIN Code *</label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => { setSelectedAddressId(''); setPostalCode(e.target.value); }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Delivery Notes (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any packaging or delivery instructions..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-3xl border border-beige p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-espresso">Payment Method</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <label
                className={`p-4 rounded-2xl border cursor-pointer flex items-start gap-3 transition ${
                  paymentMethod === 'cod' ? 'border-sage bg-sage-light/40' : 'border-beige'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1"
                />
                <div>
                  <div className="font-semibold text-sm text-espresso flex items-center gap-1.5">
                    <Banknote className="w-4 h-4 text-sage" /> Cash on Delivery
                  </div>
                  <p className="text-xs text-clay mt-0.5">Pay when your pickle jars arrive.</p>
                </div>
              </label>

              <label
                className={`p-4 rounded-2xl border cursor-pointer flex items-start gap-3 transition ${
                  paymentMethod === 'online' ? 'border-sage bg-sage-light/40' : 'border-beige'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'online'}
                  onChange={() => setPaymentMethod('online')}
                  className="mt-1"
                />
                <div>
                  <div className="font-semibold text-sm text-espresso flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-terracotta" /> Online Payment (Test Mode)
                  </div>
                  <p className="text-xs text-clay mt-0.5">Simulated UPI / Card gateway in test mode.</p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl border border-beige p-6 space-y-4 sticky top-24 shadow-sm">
            <h2 className="font-serif text-xl font-bold text-espresso">Order Summary</h2>
            <div className="divide-y divide-beige max-h-72 overflow-y-auto">
              {cart.items.map((item) => (
                <div key={item.cartItemId} className="py-3 flex justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold text-espresso">{item.name}</p>
                    <p className="text-xs text-clay">{item.brandName} • {item.weight} × {item.quantity}</p>
                  </div>
                  <span className="font-semibold text-espresso">₹{item.lineTotal}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-beige pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-clay">
                <span>Subtotal</span>
                <span>₹{cart.summary.subtotal.toFixed(2)}</span>
              </div>
              {cart.summary.discountTotal > 0 && (
                <div className="flex justify-between text-sage-dark font-medium">
                  <span>Discounts</span>
                  <span>-₹{cart.summary.discountTotal.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-clay">
                <span>Delivery</span>
                <span>{cart.summary.deliveryCharge === 0 ? 'FREE' : `₹${cart.summary.deliveryCharge}`}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-espresso pt-2 border-t border-beige">
                <span>Total Payable</span>
                <span>₹{cart.summary.totalAmount.toFixed(2)}</span>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-terracotta hover:bg-terracotta-dark disabled:opacity-50 text-white font-semibold text-sm transition"
            >
              {submitting ? 'Placing Order...' : `Confirm Order • ₹${cart.summary.totalAmount.toFixed(0)}`}
            </button>
            <p className="text-[11px] text-clay flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-sage" /> Multi-vendor orders split cleanly per kitchen brand
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
