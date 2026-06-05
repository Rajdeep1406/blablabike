"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const router = useRouter();
  const [formData, setFormData] = useState({ emailOrPhone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');

      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white dark:bg-gray-950">
      {/* Left side: Premium Illustration/Brand Layout */}
      <div className="hidden lg:flex lg:w-1/2 hero-gradient relative items-center justify-center p-12 overflow-hidden">
        {/* Animated Orbs/Shapes purely inside Left panel triggers layout setup correctly rules */}
        <div className="absolute top-1/4 -left-12 w-64 h-64 bg-white/10 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 -right-12 w-80 h-80 bg-[#00AFF5]/20 rounded-full blur-3xl animate-float animation-delay-2000"></div>

        <div className="relative z-10 max-w-md text-gray-900 dark:text-white">
          <h1 className="text-6xl font-black tracking-tight leading-snug mb-6 drop-shadow-sm text-gray-900 dark:text-white">
            Save Money. Ride Faster.
          </h1>
          <p className="text-gray-600 dark:text-white/80 text-xl font-medium mb-8">
            Join thousands of verified riders sharing fuel costs and beating the city traffic daily.
          </p>

          {/* Feature highlights grid inside panel layout structures properly flawless */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 bg-white/40 dark:bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-gray-200/50 dark:border-white/10 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-[#00AFF5]/10 flex items-center justify-center text-[#00AFF5]">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10c0-1.884-.448-3.648-1.242-5.196" /></svg>
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white">100% Verified Profiles</h4>
                <p className="text-xs text-gray-500 dark:text-white/60">Your safety is our top priority.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white/40 dark:bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-gray-200/50 dark:border-white/10 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-[#00AFF5]/10 flex items-center justify-center text-[#00AFF5]">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white">Instant Ride Matches</h4>
                <p className="text-xs text-gray-500 dark:text-white/60">Find the best route in under 60 seconds.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Login Form stacked cleanly frames correct setup correctly applied safely framing */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 md:p-16 bg-gray-50/50 dark:bg-gray-950">
        <div className="max-w-md w-full bg-white dark:bg-gray-900 rounded-3xl p-8 sm:p-10 border border-gray-100 dark:border-gray-800 shadow-xl shadow-gray-200/20 dark:shadow-none">
          <div className="text-left mb-8">
            <h2 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight mb-2">Welcome Back</h2>
            <p className="text-gray-500 dark:text-gray-400 font-medium">Log in to your BlaBlaBike account</p>
          </div>
          
          {error && (
            <div className="p-4 mb-6 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1.5 ml-1">Email or Phone Number</label>
              <input
                required
                type="text"
                placeholder="Enter email or phone number"
                className="w-full px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium"
                value={formData.emailOrPhone}
                onChange={(e) => setFormData({ ...formData, emailOrPhone: e.target.value })}
              />
            </div>
            
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1.5 ml-1">Password</label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium pr-14"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                  aria-label={showPassword ? 'Hide Password' : 'Show Password'}
                >
                  {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl bg-[#00AFF5] text-white font-bold text-lg hover:bg-[#0096D6] shadow-lg shadow-blue-200 dark:shadow-none hover:shadow-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? 'Logging in...' : 'Log in'}
            </button>
          </form>
          
          <div className="mt-5 flex justify-end text-sm font-medium">
            <Link href="/forgot-password" className="text-gray-500 hover:text-[#00AFF5] transition-colors">
              Forgot password?
            </Link>
          </div>

          <p className="mt-8 text-center text-gray-500 font-medium">
            New to BlaBlaBike?{' '}
            <Link href="/signup" className="text-[#00AFF5] font-bold hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
