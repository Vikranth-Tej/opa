'use client';

import { useState, useEffect } from 'react';
import { fetchProducts, fetchCategories, placeOrderApi, Product, CartItem, getUser } from '@/lib/api';

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('default');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [ordering, setOrdering] = useState<boolean>(false);

  useEffect(() => {
    loadCatalog();
    loadCategories();
    const savedCart = localStorage.getItem('store_cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch {}
    }
  }, []);

  const saveCart = (newCart: CartItem[]) => {
    setCart(newCart);
    localStorage.setItem('store_cart', JSON.stringify(newCart));
  };

  const loadCategories = async () => {
    try {
      const res = await fetchCategories();
      setCategories(res.categories);
    } catch {}
  };

  const loadCatalog = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProducts({
        category: activeCategory,
        search: searchTerm,
        sort: sortBy
      });
      setProducts(res.products);
    } catch (err: any) {
      setError(err.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, [activeCategory, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadCatalog();
  };

  const addToCart = (product: Product) => {
    const existing = cart.find(it => it.id === product.id);
    let updated: CartItem[];
    if (existing) {
      updated = cart.map(it => it.id === product.id ? { ...it, quantity: it.quantity + 1 } : it);
    } else {
      updated = [...cart, { id: product.id, name: product.name, price: Number(product.price), image_url: product.image_url, quantity: 1 }];
    }
    saveCart(updated);
    setNotice(`Added to cart`);
    setTimeout(() => setNotice(null), 2500);
  };

  const changeQty = (id: number, delta: number) => {
    const updated = cart.map(it => {
      if (it.id === id) {
        return { ...it, quantity: it.quantity + delta };
      }
      return it;
    }).filter(it => it.quantity > 0);
    saveCart(updated);
  };

  const handleCheckout = async () => {
    const user = getUser();
    if (!user) {
      setNotice("Please sign in to checkout");
      setTimeout(() => setNotice(null), 3000);
      return;
    }

    if (cart.length === 0) return;

    setOrdering(true);
    try {
      const total = cart.reduce((acc, it) => acc + (it.price * it.quantity), 0);
      const res = await placeOrderApi(cart, total);
      saveCart([]);
      setCartOpen(false);
      setNotice(`Order #${res.orderId} placed`);
      setTimeout(() => setNotice(null), 4000);
    } catch (err: any) {
      setNotice(err.message || "Checkout failed");
    } finally {
      setOrdering(false);
    }
  };

  const cartTotal = cart.reduce((sum, it) => sum + (it.price * it.quantity), 0);
  const cartItemCount = cart.reduce((sum, it) => sum + it.quantity, 0);

  return (
    <div className="space-y-8">
      
      {/* Toast Notice */}
      {notice && (
        <div className="fixed bottom-6 right-6 z-50 bg-black text-white text-xs px-4 py-2.5 shadow-lg">
          {notice}
        </div>
      )}

      {/* Top Header */}
      <div className="flex items-center justify-between pb-6 border-b border-black">
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <button 
          onClick={() => setCartOpen(true)}
          className="text-xs border border-black px-3.5 py-1.5 hover:bg-black hover:text-white transition-colors"
        >
          Cart ({cartItemCount})
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-sm">
          <input 
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products..."
            className="w-full border border-neutral-300 focus:border-black px-3 py-1.5 text-xs outline-none transition-colors"
          />
        </form>

        {/* Categories */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`text-xs px-3 py-1 border transition-colors ${
                activeCategory === cat ? 'bg-black text-white border-black' : 'border-neutral-300 hover:border-black'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Sort */}
        <select 
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="text-xs border border-neutral-300 focus:border-black px-2 py-1.5 outline-none bg-white"
        >
          <option value="default">Default</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name_asc">Name: A–Z</option>
        </select>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="py-24 text-center text-xs text-neutral-400">
          Loading...
        </div>
      ) : error ? (
        <div className="py-16 text-center text-xs space-y-3">
          <p>{error}</p>
          <button 
            onClick={loadCatalog}
            className="border border-black px-3 py-1 hover:bg-black hover:text-white transition-colors"
          >
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="py-24 text-center text-xs text-neutral-400">
          No products found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {products.map((p) => (
            <article 
              key={p.id}
              className="border border-neutral-200 hover:border-black transition-colors flex flex-col justify-between group"
            >
              <div>
                <div className="h-56 overflow-hidden bg-neutral-100">
                  <img 
                    src={p.image_url} 
                    alt={p.name} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                  />
                </div>

                <div className="p-4 space-y-1.5">
                  <span className="text-[10px] text-neutral-500 uppercase">{p.category}</span>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-medium text-sm">{p.name}</h3>
                    <span className="text-sm font-semibold">${Number(p.price).toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed pt-1">
                    {p.description}
                  </p>
                </div>
              </div>

              <div className="p-4 pt-0">
                <button
                  onClick={() => addToCart(p)}
                  className="w-full text-xs border border-black py-2 hover:bg-black hover:text-white transition-colors font-medium"
                >
                  Add to Cart
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white border-l border-black h-full flex flex-col justify-between p-6 animate-in slide-in-from-right duration-200">
            
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-black">
                <h2 className="text-base font-bold">Cart</h2>
                <button 
                  onClick={() => setCartOpen(false)}
                  className="text-sm px-2 py-1 hover:opacity-70 transition-opacity"
                >
                  ✕
                </button>
              </div>

              <div className="divide-y divide-neutral-200 max-h-[60vh] overflow-y-auto mt-4">
                {cart.length === 0 ? (
                  <p className="text-xs text-neutral-400 py-12 text-center">Your cart is empty.</p>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="py-3 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-neutral-500">${item.price.toFixed(2)}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => changeQty(item.id, -1)}
                          className="border border-neutral-300 w-6 h-6 flex items-center justify-center hover:border-black"
                        >
                          −
                        </button>
                        <span className="w-5 text-center">{item.quantity}</span>
                        <button 
                          onClick={() => changeQty(item.id, 1)}
                          className="border border-neutral-300 w-6 h-6 flex items-center justify-center hover:border-black"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border-t border-black pt-4 space-y-3">
              <div className="flex justify-between items-center text-sm font-semibold">
                <span>Subtotal</span>
                <span>${cartTotal.toFixed(2)}</span>
              </div>
              <button
                disabled={cart.length === 0 || ordering}
                onClick={handleCheckout}
                className="w-full bg-black text-white text-xs py-3 font-medium hover:bg-neutral-800 transition-colors disabled:opacity-40"
              >
                {ordering ? 'Processing...' : 'Checkout'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
