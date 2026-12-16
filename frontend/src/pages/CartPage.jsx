import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function CartPage() {
  const { user } = useAuth();
  const { cart, cartLoading, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 text-clay mx-auto" />
        <h1 className="font-serif text-3xl font-bold text-espresso">Your Shopping Cart</h1>
        <p className="text-clay text-sm">Log in to save pickles from multiple homemade brands in your cart.</p>
        <Link to="/login" className="inline-block px-6 py-3 rounded-full bg-sage text-white font-semibold text-sm">
          Login to Continue
        </Link>
      </div>
    );
  }

  // Group items by brand
  const groupedByBrand = cart.items.reduce((acc, item) => {
    if (!acc[item.brandName]) acc[item.brandName] = { slug: item.brandSlug, items: [] };
    acc[item.brandName].items.push(item);
    return acc;
  }, {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-serif text-3xl font-bold text-espresso mb-6">Your Homemade Pickle Cart</h1>

      {cartLoading ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
        </div>
      ) : cart.items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-beige p-12 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 text-clay/60 mx-auto" />
          <p className="font-serif text-2xl font-semibold text-espresso">Your cart is empty</p>
          <p className="text-sm text-clay">Explore authentic homemade pickles from verified home kitchens.</p>
          <Link to="/pickles" className="inline-block px-6 py-3 rounded-full bg-terracotta text-white font-semibold text-sm">
            Browse Pickles
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            {Object.entries(groupedByBrand).map(([brandName, group]) => (
              <div key={brandName} className="bg-white rounded-3xl border border-beige p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-beige pb-3">
                  <Link to={`/brands/${group.slug}`} className="font-serif text-lg font-bold text-sage-dark hover:underline">
                    {brandName}
                  </Link>
                  <span className="text-xs text-clay">{group.items.length} item(s)</span>
                </div>

                {group.items.map((item) => (
                  <div key={item.cartItemId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
                    <div className="flex items-center gap-4">
                      <img
                        src={item.primaryImage || '/uploads/seed/pickle-mango.svg'}
                        alt={item.name}
                        className="w-20 h-20 rounded-2xl object-cover border border-beige shrink-0"
                      />
                      <div>
                        <Link to={`/products/${item.productId}`} className="font-semibold text-espresso hover:text-terracotta">
                          {item.name}
                        </Link>
                        <p className="text-xs text-clay mt-0.5">Weight: {item.weight}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm font-bold text-espresso">₹{item.discountedUnitPrice}</span>
                          {item.discountPercentage > 0 && (
                            <span className="text-xs text-clay line-through">₹{item.unitPrice}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="flex items-center border border-beige rounded-xl bg-cream">
                        <button
                          onClick={() => item.quantity > 1 && updateQuantity(item.cartItemId, item.quantity - 1)}
                          className="px-3 py-1.5 font-semibold text-espresso"
                        >
                          -
                        </button>
                        <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                          className="px-3 py-1.5 font-semibold text-espresso"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-bold text-espresso min-w-[65px] text-right">₹{item.lineTotal}</span>
                      <button
                        onClick={() => removeItem(item.cartItemId)}
                        className="p-2 text-clay hover:text-red-600 transition"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="bg-white rounded-3xl border border-beige p-6 space-y-4 sticky top-24 shadow-sm">
              <h2 className="font-serif text-xl font-bold text-espresso">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-clay">
                  <span>Subtotal</span>
                  <span>₹{cart.summary.subtotal.toFixed(2)}</span>
                </div>
                {cart.summary.discountTotal > 0 && (
                  <div className="flex justify-between text-sage-dark font-medium">
                    <span>Seller Discounts</span>
                    <span>-₹{cart.summary.discountTotal.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-clay">
                  <span>Delivery Charge</span>
                  <span>{cart.summary.deliveryCharge === 0 ? 'FREE' : `₹${cart.summary.deliveryCharge}`}</span>
                </div>
                {cart.summary.deliveryCharge > 0 && (
                  <p className="text-[11px] text-terracotta">
                    Add ₹{(600 - (cart.summary.subtotal - cart.summary.discountTotal)).toFixed(0)} more for free delivery!
                  </p>
                )}
                <div className="border-t border-beige pt-3 flex justify-between text-lg font-bold text-espresso">
                  <span>Final Total</span>
                  <span>₹{cart.summary.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={() => navigate('/checkout')}
                className="w-full py-3.5 rounded-xl bg-terracotta hover:bg-terracotta-dark text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
