'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, AtSign, User } from 'lucide-react';

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          username: username.trim(),
          displayName: displayName.trim(),
          password
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to sign up');
      } else {
        router.push('/signin?registered=true');
      }
    } catch (err: any) {
      setError(err?.message || 'An error occurred during registration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center min-h-full py-8 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-[#E5E7EB]">
        <h2 className="text-3xl font-black text-[#1E1B4B] mb-1 text-center italic tracking-tight">questify</h2>
        <h3 className="text-xl font-bold text-[#4F46E5] mb-6 text-center">Create Your Account</h3>
        {error && (
          <div id="signup-error-alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#1E1B4B] mb-1">Email Address <span className="text-rose-500">*</span></label>
            <input 
              type="email" 
              id="signup-email-input"
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
              value={email}
              placeholder="e.g. alex@example.edu"
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#1E1B4B] mb-1 flex items-center justify-between">
              <span>Username</span>
              <span className="text-xs font-normal text-gray-500">Optional (3-24 characters)</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 font-bold text-sm">
                @
              </span>
              <input 
                type="text" 
                id="signup-username-input"
                className="w-full pl-8 pr-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium lowercase"
                value={username}
                placeholder="e.g. alex_runner"
                pattern="^[a-zA-Z0-9_-]{3,24}$"
                title="3-24 alphanumeric characters, underscores, or hyphens"
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
              />
            </div>
            <p className="text-[11px] text-gray-500 mt-1">Can be used to log in and identify you across assessments.</p>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#1E1B4B] mb-1 flex items-center justify-between">
              <span>Display Name</span>
              <span className="text-xs font-normal text-gray-500">Optional</span>
            </label>
            <input 
              type="text" 
              id="signup-displayname-input"
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
              value={displayName}
              placeholder="e.g. Alex Johnson"
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#1E1B4B] mb-1">Password <span className="text-rose-500">*</span></label>
            <input 
              type="password" 
              id="signup-password-input"
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
              value={password}
              placeholder="••••••••"
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button 
            type="submit" 
            id="signup-submit-btn"
            disabled={loading}
            className="w-full bg-[#4F46E5] text-white font-black py-3 rounded-xl hover:bg-[#4338CA] transition-colors mt-4 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Creating Account...' : 'Sign Up'}</span>
          </button>
        </form>
        <p className="mt-6 text-center text-sm font-semibold text-gray-500">
          Already have an account? <Link href="/signin" className="text-[#4F46E5] hover:underline font-bold">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
