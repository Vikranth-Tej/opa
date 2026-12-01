'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getUser, logout, User } from '@/lib/api';

export default function Navbar() {
  const [user, setUserState] = useState<User | null>(null);

  useEffect(() => {
    setUserState(getUser());
    const onStorage = () => setUserState(getUser());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return (
    <header className="border-b border-black sticky top-0 bg-white/95 backdrop-blur z-50">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <Link href="/" className="text-lg font-bold tracking-tight hover:opacity-70 transition-opacity">
          STORE
        </Link>

        {/* Navigation */}
        <nav className="flex items-center space-x-6 text-sm">
          <Link href="/" className="hover:opacity-70 transition-opacity">
            Products
          </Link>

          {user?.role === 'admin' && (
            <Link href="/admin" className="font-medium hover:opacity-70 transition-opacity">
              Admin
            </Link>
          )}

          {user ? (
            <div className="flex items-center space-x-4 pl-4 border-l border-neutral-300">
              <span className="text-xs text-neutral-600">
                {user.name} <span className="text-[10px] uppercase border border-black px-1 ml-1">{user.role}</span>
              </span>
              <button
                onClick={logout}
                className="text-xs border border-black px-2.5 py-1 hover:bg-black hover:text-white transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-3 pl-4 border-l border-neutral-300">
              <Link
                href="/login"
                className="text-xs border border-black px-3 py-1 hover:bg-black hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="text-xs bg-black text-white px-3 py-1 border border-black hover:bg-white hover:text-black transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
