import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Zap, Star, Flame, Calendar, Clock, Archive, Store, CheckCircle2, ArrowLeft } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [selectedWeight, setSelectedWeight] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  const loadProduct = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products/${id}`);
      const p = data.product;
      setProduct(p);
      setSelectedImage(p.images?.[0]?.image_url || p.primary_image || '/uploads/seed/pickle-mango.svg');
      setSelectedWeight(p.weight || '250g');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="py-24 flex justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-sage border-t-transparent" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif text-2xl font-bold">Pickle not found</h1>
        <Link to="/pickles" className="text-sage font-semibold inline-flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Browse All Pickles
        </Link>
      </div>
    );
  }

  const weightOptions =
    Array.isArray(product.weight_options) && product.weight_options.length > 0
      ? product.weight_options
      : [{ weight: product.weight, price: product.price }];

  const currentOpt = weightOptions.find((o) => o.weight === selectedWeight) || weightOptions[0];
  const basePrice = Number(currentOpt?.price ?? product.price);
  const pct = Number(product.discount_percentage || 0);
  const finalPrice = pct > 0 ? Number((basePrice * (1 - pct / 100)).toFixed(2)) : basePrice;
  const outOfStock = product.availability_status !== 'available' || product.available_quantity <= 0;

  const handleAddToCart = async (goToCheckout = false) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      setActionBusy(true);
      await addToCart(product.id, selectedWeight, quantity);
      if (goToCheckout) navigate('/checkout');
      else alert('Added to cart!');
    } catch (err) {
      alert(err.response?.data?.error || 'Could not add to cart');
    } finally {
      setActionBusy(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewMsg('');
    try {
      await api.post('/reviews', { productId: product.id, rating, comment });
      setComment('');
      setReviewMsg('Thank you! Your review has been posted.');
      loadProduct();
    } catch (err) {
      setReviewMsg(err.response?.data?.error || 'Failed to submit review.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <div className="flex items-center gap-2 text-xs text-clay">
        <Link to="/pickles" className="hover:text-espresso">All Pickles</Link>
        <span>/</span>
        <Link to={`/brands/${product.brand_slug}`} className="hover:text-espresso font-medium text-sage">
          {product.brand_name}
        </Link>
        <span>/</span>
        <span className="text-espresso">{product.name}</span>
      </div>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Images */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-white rounded-3xl border border-beige overflow-hidden aspect-[5/4] shadow-sm">
            <img src={selectedImage} alt={product.name} className="w-full h-full object-cover" />
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(img.image_url)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 ${
                    selectedImage === img.image_url ? 'border-terracotta' : 'border-beige'
                  }`}
                >
                  <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <Link
              to={`/brands/${product.brand_slug}`}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sage-light text-sage-dark text-xs font-semibold hover:bg-sage hover:text-white transition"
            >
              <Store className="w-3.5 h-3.5" /> Visit {product.brand_name}
            </Link>
            <span className="text-xs font-semibold text-clay bg-beige/70 px-3 py-1 rounded-full">
              {product.category}
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso">{product.name}</h1>

          <div className="flex items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-espresso">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              {Number(product.avg_rating) > 0 ? Number(product.avg_rating).toFixed(1) : 'New'}
              <span className="text-clay font-normal">({product.review_count} reviews)</span>
            </span>
            <span className="inline-flex items-center gap-1 text-terracotta font-semibold">
              <Flame className="w-4 h-4" /> {product.spice_level} Spice
            </span>
            <span className={`font-semibold ${outOfStock ? 'text-red-600' : 'text-sage-dark'}`}>
              {outOfStock ? 'Out of Stock' : `${product.available_quantity} jars in stock`}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-beige p-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-espresso">₹{finalPrice.toFixed(0)}</span>
            {pct > 0 && (
              <>
                <span className="text-base text-clay line-through">₹{basePrice.toFixed(0)}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-terracotta text-white text-xs font-bold">
                  {pct}% OFF {product.discount_title ? `• ${product.discount_title}` : ''}
                </span>
              </>
            )}
          </div>

          <p className="text-clay text-sm sm:text-base leading-relaxed">{product.description}</p>

          {/* Weight Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-clay mb-2">Select Weight</label>
            <div className="flex flex-wrap gap-2">
              {weightOptions.map((opt) => (
                <button
                  key={opt.weight}
                  type="button"
                  onClick={() => setSelectedWeight(opt.weight)}
                  className={`px-4 py-2 rounded-xl border text-sm font-semibold transition ${
                    selectedWeight === opt.weight
                      ? 'bg-espresso text-white border-espresso'
                      : 'bg-white text-espresso border-beige hover:border-sage'
                  }`}
                >
                  {opt.weight} — ₹{Number(opt.price).toFixed(0)}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-beige rounded-xl bg-white">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-lg font-semibold text-espresso hover:bg-beige/50"
              >
                -
              </button>
              <span className="px-4 font-semibold text-sm">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(product.available_quantity || 1, q + 1))}
                className="px-3.5 py-2.5 text-lg font-semibold text-espresso hover:bg-beige/50"
              >
                +
              </button>
            </div>
            <button
              onClick={() => handleAddToCart(false)}
              disabled={outOfStock || actionBusy}
              className="flex-1 min-w-[150px] py-3 px-5 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <ShoppingBag className="w-4 h-4" /> Add to Cart
            </button>
            <button
              onClick={() => handleAddToCart(true)}
              disabled={outOfStock || actionBusy}
              className="flex-1 min-w-[140px] py-3 px-5 rounded-xl bg-terracotta hover:bg-terracotta-dark disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <Zap className="w-4 h-4" /> Buy Now
            </button>
          </div>

          {/* Preparation, Shelf Life & Storage */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="bg-white rounded-xl border border-beige p-3">
              <div className="flex items-center gap-1.5 font-semibold text-espresso mb-1">
                <Calendar className="w-3.5 h-3.5 text-sage" /> Prepared On
              </div>
              <p className="text-clay">
                {product.preparation_date ? new Date(product.preparation_date).toLocaleDateString() : 'Fresh Small Batch'}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-beige p-3">
              <div className="flex items-center gap-1.5 font-semibold text-espresso mb-1">
                <Clock className="w-3.5 h-3.5 text-terracotta" /> Shelf Life
              </div>
              <p className="text-clay">{product.shelf_life}</p>
            </div>
            <div className="bg-white rounded-xl border border-beige p-3">
              <div className="flex items-center gap-1.5 font-semibold text-espresso mb-1">
                <Archive className="w-3.5 h-3.5 text-spice" /> Storage
              </div>
              <p className="text-clay">{product.storage_instructions}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Seller-Confirmed Ingredients Section */}
      <section className="bg-white rounded-3xl border border-beige p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-espresso">Authentic Homemade Ingredients</h2>
            <p className="text-xs text-clay mt-0.5">
              Confirmed specifically by <span className="font-semibold text-espresso">{product.brand_name}</span> for this recipe.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-light text-sage-dark text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" /> Seller Verified List
          </span>
        </div>

        {product.ingredients && product.ingredients.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {product.ingredients.map((ing) => (
              <div key={ing.id} className="bg-cream rounded-2xl border border-beige px-4 py-3 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-espresso">{ing.standardized_name}</span>
                  {ing.category && (
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-beige text-clay font-semibold">
                      {ing.category}
                    </span>
                  )}
                </div>
                <div className="text-xs text-clay mt-1 flex items-center justify-between">
                  <span>{ing.malayalam_name || ''}</span>
                  {ing.original_input && ing.original_input.toLowerCase() !== ing.standardized_name.toLowerCase() && (
                    <span className="italic text-clay/80">"{ing.original_input}"</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-clay">Ingredient details are being verified by the seller.</p>
        )}
      </section>

      {/* Customer Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-2xl font-bold text-espresso">
            Customer Reviews ({product.reviews?.length || 0})
          </h2>
          {!product.reviews || product.reviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-beige p-8 text-center text-clay text-sm">
              No reviews yet. Be the first to review this homemade pickle!
            </div>
          ) : (
            product.reviews.map((rev) => (
              <div key={rev.id} className="bg-white rounded-2xl border border-beige p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm text-espresso">{rev.buyer_name}</p>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-clay">{rev.comment}</p>
                {rev.seller_reply && (
                  <div className="bg-cream rounded-xl p-3 text-xs text-espresso border border-beige">
                    <span className="font-bold text-sage-dark">{product.brand_name} replied: </span>
                    {rev.seller_reply}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-beige p-6 space-y-4">
            <h3 className="font-serif text-xl font-bold text-espresso">Write a Review</h3>
            {user ? (
              <form onSubmit={submitReview} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-clay mb-1">Rating</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-beige text-sm"
                  >
                    <option value={5}>5 Stars — Loved it!</option>
                    <option value={4}>4 Stars — Very good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Needs improvement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-clay mb-1">Your Review</label>
                  <textarea
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how this pickle tasted..."
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-beige text-sm"
                  />
                </div>
                {reviewMsg && <p className="text-xs font-medium text-sage-dark">{reviewMsg}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-espresso text-white text-sm font-semibold hover:bg-clay transition"
                >
                  Submit Review
                </button>
              </form>
            ) : (
              <div className="text-sm text-clay space-y-3">
                <p>Please log in to share a customer review.</p>
                <Link to="/login" className="inline-block px-4 py-2 rounded-xl bg-sage text-white text-xs font-semibold">
                  Login to Review
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
