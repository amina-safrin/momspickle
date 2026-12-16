import React, { useEffect, useState } from 'react';
import { Star, Send } from 'lucide-react';
import api from '../../api/client';

export default function SellerReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [replyText, setReplyText] = useState({});

  const loadReviews = async () => {
    const { data } = await api.get('/seller/reviews');
    setReviews(data.reviews || []);
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const submitReply = async (reviewId) => {
    const text = (replyText[reviewId] || '').trim();
    if (!text) return;
    await api.post(`/seller/reviews/${reviewId}/reply`, { reply: text });
    setReplyText((prev) => ({ ...prev, [reviewId]: '' }));
    loadReviews();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-serif text-3xl font-bold text-espresso">Customer Reviews</h1>
        <p className="text-sm text-clay">See what customers say about your pickles and reply directly.</p>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white rounded-3xl border border-beige p-12 text-center text-clay">
          No customer reviews yet.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="bg-white rounded-3xl border border-beige p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-espresso">{r.buyer_name}</p>
                  <p className="text-xs text-sage font-semibold">{r.product_name}</p>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="text-sm text-clay">{r.comment}</p>
              {r.seller_reply ? (
                <div className="bg-cream p-3 rounded-xl border border-beige text-xs text-espresso">
                  <span className="font-bold text-sage-dark">Your Reply: </span>
                  {r.seller_reply}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a warm thank-you or response..."
                    value={replyText[r.id] || ''}
                    onChange={(e) => setReplyText({ ...replyText, [r.id]: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl bg-cream border border-beige text-xs"
                  />
                  <button
                    onClick={() => submitReply(r.id)}
                    className="px-4 py-2 rounded-xl bg-sage text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" /> Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
