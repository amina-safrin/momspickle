import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      loginSuccess(data.token, data.user);
      if (data.user.role === 'seller') navigate('/seller');
      else if (data.user.role === 'admin') navigate('/admin');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (em, pw) => {
    setEmail(em);
    setPassword(pw);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-beige p-8 shadow-warm space-y-6">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-espresso">Welcome Back</h1>
          <p className="text-sm text-clay mt-1">Sign in as a Customer, Seller, or Marketplace Admin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm focus:outline-none focus:border-sage"
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-clay">Password</label>
              <Link to="/forgot-password" className="text-xs text-terracotta hover:underline">
                Forgot Password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm focus:outline-none focus:border-sage"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-sage hover:bg-sage-dark text-white font-semibold text-sm transition"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="border-t border-beige pt-4 space-y-2 text-center text-xs text-clay">
          <p>
            New customer?{' '}
            <Link to="/register/buyer" className="text-sage-dark font-semibold hover:underline">
              Create Customer Account
            </Link>
          </p>
          <p>
            Want to sell homemade pickles?{' '}
            <Link to="/register/seller" className="text-terracotta font-semibold hover:underline">
              Register Your Brand
            </Link>
          </p>
        </div>

        {/* Demo quick-fill helper for testing */}
        <div className="bg-cream rounded-2xl border border-beige p-3.5 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-clay">Demo Accounts (Quick Fill)</p>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => quickFill('ananya@buyer.in', 'Buyer@123')}
              className="py-1.5 px-2 rounded-lg bg-white border border-beige hover:border-sage font-semibold text-espresso"
            >
              Buyer
            </button>
            <button
              type="button"
              onClick={() => quickFill('amma@pickles.in', 'Seller@123')}
              className="py-1.5 px-2 rounded-lg bg-white border border-beige hover:border-sage font-semibold text-espresso"
            >
              Seller
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin@ammaskitchen.in', 'Admin@123')}
              className="py-1.5 px-2 rounded-lg bg-white border border-beige hover:border-sage font-semibold text-espresso"
            >
              Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
