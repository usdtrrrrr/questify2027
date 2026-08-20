'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        router.push('/signin?registered=true');
      } else {
        const data = await res.json();
        setError(data.message || 'Signup failed');
      }
    } catch (err) {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto self-center flex flex-col items-center justify-center flex-1 py-12">
      <div className="bg-white p-8 md:p-10 rounded-[2rem] border-4 border-[#E0E7FF] w-full shadow-sm">
        <div className="w-14 h-14 bg-[#E0E7FF] rounded-2xl mb-6 flex items-center justify-center text-2xl mx-auto">
          ✨
        </div>
        <h2 className="text-3xl font-black text-[#1E1B4B] mb-2 text-center">Create Account</h2>
        <p className="text-[#6366F1] font-medium text-center mb-8">Join Questify to save your progress.</p>
        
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
              minLength={6}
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
            {loading ? 'CREATING...' : 'SIGN UP'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-[#475569] font-medium">
          Already have an account? <Link href="/signin" className="text-[#4F46E5] hover:underline font-bold">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
