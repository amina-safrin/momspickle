import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const requestReset = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      if (data.devResetToken) {
        setToken(data.devResetToken);
      }
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'Request failed.');
    }
  };

  const completeReset = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/auth/reset-password', { token, newPassword });
      setMessage(data.message);
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.error || 'Reset failed.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-beige p-8 shadow-warm space-y-5">
        <h1 className="font-serif text-2xl font-bold text-espresso text-center">Reset Password</h1>
        {message && <p className="text-xs bg-sage-light text-sage-dark p-3 rounded-xl">{message}</p>}
        {error && <p className="text-xs bg-red-50 text-red-700 p-3 rounded-xl">{error}</p>}

        {step === 1 && (
          <form onSubmit={requestReset} className="space-y-4">
            <input
              type="email"
              required
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-sage text-white font-semibold text-sm">
              Generate Reset Token
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={completeReset} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Reset Token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-terracotta text-white font-semibold text-sm">
              Update Password
            </button>
          </form>
        )}

        {step === 3 && (
          <Link to="/login" className="block text-center w-full py-3 rounded-xl bg-sage text-white font-semibold text-sm">
            Go to Login
          </Link>
        )}
      </div>
    </div>
  );
}
