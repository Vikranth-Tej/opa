'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signupApi } from '@/lib/api';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await signupApi(name, email, password, role);
      if (res.user.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto my-16">
      <div className="border border-neutral-300 p-8 space-y-6">
        
        <h1 className="text-xl font-bold tracking-tight text-center">Sign Up</h1>

        {error && (
          <div className="text-xs text-center border border-black p-2 bg-neutral-50">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block text-neutral-600">Full Name</label>
            <input 
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="w-full border border-neutral-300 focus:border-black p-2 outline-none transition-colors"
            />
          </div>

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
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-neutral-300 focus:border-black p-2 outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-neutral-600">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'user' | 'admin')}
              className="w-full border border-neutral-300 focus:border-black p-2 outline-none bg-white transition-colors"
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white py-2.5 font-medium hover:bg-neutral-800 transition-colors disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <div className="text-center text-xs text-neutral-500 pt-2 border-t border-neutral-200">
          Already have an account?{' '}
          <Link href="/login" className="text-black underline font-medium">
            Sign In
          </Link>
        </div>

      </div>
    </div>
  );
}
