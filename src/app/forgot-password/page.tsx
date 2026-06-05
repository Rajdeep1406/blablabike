"use client";

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [simulateLink, setSimulateLink] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    setSimulateLink('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to request password reset');

      setMessage(data.message);
      if (data.simulateEmail) {
        setSimulateLink(data.simulateEmail);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 relative">
      <div className="max-w-md w-full glassmorphism rounded-3xl p-8 border border-white/40 shadow-2xl relative z-10">
        <Link href="/login" className="inline-flex items-center text-gray-500 hover:text-[#00AFF5] mb-6 transition-colors font-medium">
          <ArrowLeft size={16} className="mr-2" /> Back to login
        </Link>
        
        <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2">Forgot Password</h2>
        <p className="text-gray-500 mb-8 font-medium">Enter your email and we'll send you a link to reset your password.</p>

        {error && <div className="p-4 mb-6 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-sm font-medium">{error}</div>}
        {message && (
          <div className="p-4 mb-6 bg-green-50 text-green-700 rounded-2xl border border-green-100 text-sm font-medium">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <input
            required
            type="email"
            placeholder="Email address"
            className="w-full px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-white/60 dark:bg-gray-800/60 text-gray-900 dark:text-gray-100 transition-all font-medium placeholder-gray-400 dark:placeholder-gray-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl bg-[#00AFF5] text-white font-bold text-lg hover:bg-[#0096D6] hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
      </div>
    </div>
  );
}
