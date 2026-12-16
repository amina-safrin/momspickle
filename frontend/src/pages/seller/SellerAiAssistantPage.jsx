import React, { useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import api from '../../api/client';

const QUICK_PROMPTS = [
  { label: 'Explain my sales performance', taskType: 'general', prompt: 'Summarize my store sales performance and tell me what to focus on this week.' },
  { label: 'Write WhatsApp promo caption', taskType: 'marketing', prompt: 'Create a warm WhatsApp & Instagram promotional post for my best-selling pickle.' },
  { label: 'Improve product visibility', taskType: 'marketing', prompt: 'Give me 3 simple tips to get more customers to buy from my pickle brand.' },
  { label: 'Draft customer reply', taskType: 'customer_reply', prompt: 'Draft a polite reply thanking a customer for a 5-star review and reminding them to use a dry spoon.' },
];

export default function SellerAiAssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Namaskaram! I am your AI Business Assistant. I only look at your own brand’s products, orders, and reviews to help you write descriptions, promos, and grow your sales.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendPrompt = async (promptText, taskType = 'general') => {
    const q = (promptText ?? input).trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    if (!promptText) setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/ai/seller/assistant', { prompt: q, taskType });
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err.response?.data?.error || 'Could not reach AI Business Assistant.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <h1 className="font-serif text-3xl font-bold text-espresso flex items-center gap-2">
          <Sparkles className="w-7 h-7 text-terracotta" /> AI Business Assistant
        </h1>
        <p className="text-sm text-clay">
          Get marketing ideas, product descriptions, customer replies, and private sales insights tailored to your kitchen.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp.label}
            onClick={() => sendPrompt(qp.prompt, qp.taskType)}
            className="px-3.5 py-2 rounded-full bg-white border border-beige hover:border-terracotta text-xs font-semibold text-espresso transition"
          >
            {qp.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-beige p-5 shadow-sm flex flex-col h-[480px]">
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user' ? 'bg-sage text-white' : 'bg-cream border border-beige text-espresso'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs text-clay italic">Analyzing your kitchen insights...</div>
          )}
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); sendPrompt(); }}
          className="pt-4 mt-3 border-t border-beige flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for a promo message, sales insight, or description..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-cream border border-beige text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-5 py-2.5 rounded-xl bg-terracotta text-white font-semibold text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
