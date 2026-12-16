import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Sparkles, Send } from 'lucide-react';
import api from '../api/client';

const SAMPLE_QUERIES = [
  'Show me spicy mango pickles.',
  'Which brands sell fish pickle?',
  'Show me pickles containing sesame oil.',
  'Find pickles without garlic.',
  'മാങ്ങ അച്ചാർ കാണിക്കൂ',
];

export default function AiShoppingAssistant({ open, onClose }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! Ask me anything in English, Malayalam, or Manglish — like "Find spicy mango pickles", "Which brands sell fish pickle?", or "Pickles without garlic".',
      products: [],
    },
  ]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const sendQuery = async (textOverride) => {
    const q = (textOverride ?? query).trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q, products: [] }]);
    if (!textOverride) setQuery('');
    setLoading(true);
    try {
      const { data } = await api.post('/ai/buyer/discover', { query: q });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer,
          products: data.products || [],
          lang: data.language_detected,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.response?.data?.error || 'AI shopping assistant could not be reached.',
          products: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-cream h-full flex flex-col shadow-2xl border-l border-beige">
        <div className="p-4 bg-white border-b border-beige flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-terracotta text-white flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-espresso">AI Pickle Assistant</h3>
              <p className="text-[11px] text-clay">English • Malayalam • Manglish RAG</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-beige text-espresso">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-beige/40 border-b border-beige flex gap-1.5 overflow-x-auto">
          {SAMPLE_QUERIES.map((sq) => (
            <button
              key={sq}
              onClick={() => sendQuery(sq)}
              className="shrink-0 px-3 py-1 rounded-full bg-white border border-beige text-[11px] font-medium text-espresso hover:border-terracotta"
            >
              {sq}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, idx) => (
            <div key={idx} className="space-y-2">
              <div className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user' ? 'bg-sage text-white' : 'bg-white border border-beige text-espresso'
                  }`}
                >
                  {m.text}
                </div>
              </div>

              {m.products && m.products.length > 0 && (
                <div className="space-y-2 pl-1">
                  {m.products.map((p) => (
                    <Link
                      key={p.id}
                      to={p.link}
                      onClick={onClose}
                      className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-beige hover:border-terracotta transition shadow-xs"
                    >
                      <img
                        src={p.primary_image || '/uploads/seed/pickle-mango.svg'}
                        alt={p.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-xs text-espresso truncate">{p.name}</p>
                        <p className="text-[11px] text-sage-dark truncate">{p.brand_name} • {p.spice_level}</p>
                        <p className="text-xs font-bold text-terracotta mt-0.5">
                          ₹{Number(p.discounted_price).toFixed(0)} <span className="text-[10px] font-normal text-clay">/ {p.weight}</span>
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && <p className="text-xs text-clay italic">Searching authentic kitchens...</p>}
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); sendQuery(); }}
          className="p-3 bg-white border-t border-beige flex gap-2"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask in English, Malayalam, or Manglish..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-4 py-2.5 rounded-xl bg-terracotta text-white font-semibold text-sm disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
