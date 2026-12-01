import type { Metadata } from 'next';
import './globals.css';
import Navbar from './components/Navbar';

export const metadata: Metadata = {
  title: 'Store',
  description: 'Minimalist Store',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-white text-black selection:bg-black selection:text-white">
        <Navbar />

        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
          {children}
        </main>

        <footer className="border-t border-neutral-200 bg-white mt-auto">
          <div className="max-w-6xl mx-auto px-6 py-6 text-xs text-neutral-500 flex justify-between items-center">
            <span>© 2026 Store</span>
            <span>All rights reserved</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
