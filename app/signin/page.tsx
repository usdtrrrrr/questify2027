'use client';

import { useState, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, CheckCircle2 } from 'lucide-react';

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const justRegistered = searchParams.get('registered') === 'true';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await signIn('credentials', {
        redirect: false,
        email: identifier.trim(),
        password,
      });
      if (res?.error) {
        setError('Invalid email/username or password');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      setError('An error occurred while signing in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-[#E5E7EB]">
      <h2 className="text-3xl font-black text-[#1E1B4B] mb-1 text-center italic tracking-tight">questify</h2>
      <h3 className="text-xl font-bold text-[#4F46E5] mb-6 text-center">Sign In</h3>

      {justRegistered && (
        <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Account created successfully! Please sign in with your credentials.</span>
        </div>
      )}

      {error && (
        <div id="signin-error-alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1">Email or Username</label>
          <input 
            type="text" 
            id="signin-identifier-input"
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
            value={identifier}
            placeholder="e.g. alex or alex@example.edu"
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1">Password</label>
          <input 
            type="password" 
            id="signin-password-input"
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
            value={password}
            placeholder="••••••••"
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button 
          type="submit" 
          id="signin-submit-btn"
          disabled={loading}
          className="w-full bg-[#4F46E5] text-white font-black py-3 rounded-xl hover:bg-[#4338CA] transition-colors mt-4 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{loading ? 'Signing In...' : 'Sign In'}</span>
        </button>
      </form>
      <p className="mt-6 text-center text-sm font-semibold text-gray-500">
        Don&apos;t have an account? <Link href="/signup" className="text-[#4F46E5] hover:underline font-bold">Sign up</Link>
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-full py-8 px-4">
      <Suspense fallback={<div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-[#E5E7EB] text-center text-gray-400 py-12">Loading...</div>}>
        <SignInForm />
      </Suspense>
    </div>
  );
}
