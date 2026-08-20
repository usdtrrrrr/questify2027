'use client';

import { useState, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

function SignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get('registered');
  const callbackUrl = searchParams.get('callbackUrl') || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await signIn('credentials', {
      redirect: false,
      email,
      password,
    });

    if (res?.error) {
      setError('Invalid email or password');
      setLoading(false);
    } else {
      router.push(callbackUrl);
      router.refresh();
    }
  };

  return (
    <div className="w-full max-w-md mx-auto self-center flex flex-col items-center justify-center flex-1 py-12">
      <div className="bg-white p-8 md:p-10 rounded-[2rem] border-4 border-[#E0E7FF] w-full shadow-sm">
        <div className="w-14 h-14 bg-[#E0E7FF] rounded-2xl mb-6 flex items-center justify-center text-2xl mx-auto">
          🔐
        </div>
        <h2 className="text-3xl font-black text-[#1E1B4B] mb-2 text-center">Welcome Back</h2>
        <p className="text-[#6366F1] font-medium text-center mb-8">Sign in to continue your quests.</p>
        
        {registered && (
          <div className="mb-6 p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm font-bold text-center">
            Account created successfully! Please sign in.
          </div>
        )}

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm font-bold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#475569] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#E0E7FF] bg-[#F9FAFB] focus:outline-none focus:border-[#4F46E5] focus:bg-white transition-colors text-[#1E1B4B] font-medium"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-[#475569] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#E0E7FF] bg-[#F9FAFB] focus:outline-none focus:border-[#4F46E5] focus:bg-white transition-colors text-[#1E1B4B] font-medium"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center justify-center gap-2"
          >
            {loading ? 'SIGNING IN...' : 'SIGN IN'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-[#475569] font-medium">
          Don't have an account? <Link href="/signup" className="text-[#4F46E5] hover:underline font-bold">Sign up</Link>
        </p>
      </div>
    </div>
  );
}

export default function SignIn() {
  return (
    <Suspense fallback={<div className="w-full max-w-md mx-auto self-center p-12 text-center text-[#4F46E5] font-black animate-pulse">LOADING...</div>}>
      <SignInForm />
    </Suspense>
  )
}
