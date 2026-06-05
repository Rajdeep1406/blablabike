"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ResetPassword({ params }: { params: { token: string } }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [passwordStats, setPasswordStats] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    symbol: false,
  });

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPassword(val);
    setPasswordStats({
      length: val.length >= 8,
      uppercase: /[A-Z]/.test(val),
      lowercase: /[a-z]/.test(val),
      number: /[0-9]/.test(val),
      symbol: /[^A-Za-z0-9]/.test(val),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const isPasswordValid = Object.values(passwordStats).every(Boolean);
    if (!isPasswordValid) {
      setError('Please ensure your password meets all security requirements.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: params.token, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset password');

      setSuccess(true);
      setTimeout(() => router.push('/login'), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 relative">
      <div className="max-w-md w-full glassmorphism rounded-3xl p-8 border border-white/40 shadow-2xl relative z-10">
        <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2">Reset Password</h2>
        <p className="text-gray-500 mb-8 font-medium">Enter your new secure password.</p>

        {error && <div className="p-4 mb-6 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-sm font-medium">{error}</div>}
        {success && (
          <div className="p-4 mb-6 bg-green-50 text-green-700 rounded-2xl border border-green-100 text-sm font-medium">
            Password reset successful! Redirecting to login...
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-3">
              <input required type="password" placeholder="New Password" className="w-full px-5 py-4 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-white/60 transition-all font-medium" value={password} onChange={handlePasswordChange} />
              <input required type="password" placeholder="Confirm New Password" className="w-full px-5 py-4 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-white/60 transition-all font-medium" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              
              <div className="bg-white/60 p-4 rounded-xl border border-gray-100 space-y-2">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Password must contain:</p>
                <div className="grid grid-cols-1 gap-2 text-sm font-medium">
                  <div className={`flex items-center gap-2 ${passwordStats.length ? 'text-green-600' : 'text-gray-400'}`}>
                    <div className={`w-2 h-2 rounded-full ${passwordStats.length ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    At least 8 characters
                  </div>
                  <div className={`flex items-center gap-2 ${passwordStats.uppercase ? 'text-green-600' : 'text-gray-400'}`}>
                    <div className={`w-2 h-2 rounded-full ${passwordStats.uppercase ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    One uppercase letter
                  </div>
                  <div className={`flex items-center gap-2 ${passwordStats.lowercase ? 'text-green-600' : 'text-gray-400'}`}>
                    <div className={`w-2 h-2 rounded-full ${passwordStats.lowercase ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    One lowercase letter
                  </div>
                  <div className={`flex items-center gap-2 ${passwordStats.number ? 'text-green-600' : 'text-gray-400'}`}>
                    <div className={`w-2 h-2 rounded-full ${passwordStats.number ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    One number
                  </div>
                  <div className={`flex items-center gap-2 ${passwordStats.symbol ? 'text-green-600' : 'text-gray-400'}`}>
                    <div className={`w-2 h-2 rounded-full ${passwordStats.symbol ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    One symbol
                  </div>
                </div>
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full py-4 rounded-xl bg-[#00AFF5] text-white font-bold text-lg hover:bg-[#0096D6] hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed">
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
