'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { loginApi } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await loginApi(email, password);
      if (res.user.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="max-w-sm mx-auto my-16">
      <div className="border border-neutral-300 p-8 space-y-6">
        
        <h1 className="text-xl font-bold tracking-tight text-center">Sign In</h1>

        {error && (
          <div className="text-xs text-center border border-black p-2 bg-neutral-50">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block text-neutral-600">Email</label>
            <input 
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full border border-neutral-300 focus:border-black p-2 outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-neutral-600">Password</label>
            <input 
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-neutral-300 focus:border-black p-2 outline-none transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white py-2.5 font-medium hover:bg-neutral-800 transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Demo Quick-Fill */}
        <div className="pt-2 border-t border-neutral-200 text-center space-y-2">
          <span className="text-[11px] text-neutral-500">Quick fill:</span>
          <div className="flex justify-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => fillDemo('admin@monochrome.com', 'admin123')}
              className="border border-neutral-300 hover:border-black px-2.5 py-1 transition-colors"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => fillDemo('user@monochrome.com', 'user123')}
              className="border border-neutral-300 hover:border-black px-2.5 py-1 transition-colors"
            >
              User
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-neutral-500 pt-2 border-t border-neutral-200">
          Need an account?{' '}
          <Link href="/signup" className="text-black underline font-medium">
            Sign Up
          </Link>
        </div>

      </div>
    </div>
  );
}
