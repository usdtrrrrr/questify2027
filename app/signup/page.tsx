'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to sign up');
      } else {
        router.push('/signin');
      }
    } catch (err) {
      setError('An error occurred');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center min-h-full">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-[#E5E7EB]">
        <h2 className="text-3xl font-black text-[#1E1B4B] mb-2 text-center italic tracking-tight">questify</h2>
        <h3 className="text-xl font-bold text-[#4F46E5] mb-6 text-center">Sign Up</h3>
        {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-xl text-sm font-semibold">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#1E1B4B] mb-1">Email</label>
            <input 
              type="email" 
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-[#1E1B4B] mb-1">Password</label>
            <input 
              type="password" 
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="w-full bg-[#4F46E5] text-white font-black py-3 rounded-xl hover:bg-[#4338CA] transition-colors mt-4">
            Sign Up
          </button>
        </form>
        <p className="mt-6 text-center text-sm font-semibold text-gray-500">
          Already have an account? <Link href="/signin" className="text-[#4F46E5] hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
