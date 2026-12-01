'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  getUser, 
  fetchAdminStats, 
  fetchProducts, 
  fetchUsersApi, 
  fetchOrdersApi, 
  createProductApi, 
  updateProductApi, 
  deleteProductApi, 
  updateUserRoleApi, 
  AdminStats, 
  Product, 
  User, 
  Order 
} from '@/lib/api';

export default function AdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'products' | 'users' | 'orders'>('products');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState('50');
  const [formImage, setFormImage] = useState('');
  const [formDesc, setFormDesc] = useState('');

  useEffect(() => {
    const u = getUser();
    if (!u || u.role !== 'admin') {
      router.push('/login');
      return;
    }
    setCurrentUser(u);
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, pRes, uRes, oRes] = await Promise.all([
        fetchAdminStats(),
        fetchProducts(),
        fetchUsersApi(),
        fetchOrdersApi()
      ]);
      setStats(sRes);
      setProducts(pRes.products);
      setUsers(uRes);
      setOrders(oRes.orders);
    } catch (err: any) {
      setNotice(err.message || 'Error loading data');
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const handleRoleChange = async (userId: number, newRole: 'admin' | 'user') => {
    try {
      await updateUserRoleApi(userId, newRole);
      showNotice('Role updated');
      loadData();
    } catch (err: any) {
      showNotice(err.message || 'Update failed');
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCategory('Workspace');
    setFormPrice('49.00');
    setFormStock('50');
    setFormImage('https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80');
    setFormDesc('');
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormCategory(p.category);
    setFormPrice(String(p.price));
    setFormStock(String(p.stock));
    setFormImage(p.image_url);
    setFormDesc(p.description);
    setModalOpen(true);
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Delete this product?')) return;
    try {
      await deleteProductApi(id);
      showNotice('Product deleted');
      loadData();
    } catch (err: any) {
      showNotice(err.message || 'Delete failed');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: formName.trim(),
      category: formCategory.trim(),
      price: parseFloat(formPrice),
      stock: parseInt(formStock, 10),
      image_url: formImage.trim(),
      description: formDesc.trim()
    };

    try {
      if (editingProduct) {
        await updateProductApi(editingProduct.id, payload);
        showNotice('Product updated');
      } else {
        await createProductApi(payload);
        showNotice('Product added');
      }
      setModalOpen(false);
      loadData();
    } catch (err: any) {
      showNotice(err.message || 'Save failed');
    }
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-8">
      
      {/* Toast Notice */}
      {notice && (
        <div className="fixed bottom-6 right-6 z-50 bg-black text-white text-xs px-4 py-2.5 shadow-lg">
          {notice}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-black">
        <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
        <button
          onClick={openAddModal}
          className="text-xs bg-black text-white px-3.5 py-1.5 border border-black hover:bg-white hover:text-black transition-colors"
        >
          + Add Product
        </button>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="border border-neutral-200 p-4">
            <span className="text-[11px] text-neutral-500 uppercase">Revenue</span>
            <div className="text-xl font-bold mt-1">${stats.totalRevenue}</div>
          </div>
          <div className="border border-neutral-200 p-4">
            <span className="text-[11px] text-neutral-500 uppercase">Orders</span>
            <div className="text-xl font-bold mt-1">{stats.totalOrders}</div>
          </div>
          <div className="border border-neutral-200 p-4">
            <span className="text-[11px] text-neutral-500 uppercase">Products</span>
            <div className="text-xl font-bold mt-1">{stats.totalProducts}</div>
          </div>
          <div className="border border-neutral-200 p-4">
            <span className="text-[11px] text-neutral-500 uppercase">Users</span>
            <div className="text-xl font-bold mt-1">{stats.totalUsers}</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-4 border-b border-neutral-200 text-xs font-medium">
        <button
          onClick={() => setActiveTab('products')}
          className={`pb-2.5 transition-colors ${
            activeTab === 'products' ? 'border-b-2 border-black text-black' : 'text-neutral-500 hover:text-black'
          }`}
        >
          Products ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-2.5 transition-colors ${
            activeTab === 'users' ? 'border-b-2 border-black text-black' : 'text-neutral-500 hover:text-black'
          }`}
        >
          Users ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-2.5 transition-colors ${
            activeTab === 'orders' ? 'border-b-2 border-black text-black' : 'text-neutral-500 hover:text-black'
          }`}
        >
          Orders ({orders.length})
        </button>
      </div>

      {/* Tab 1: Products */}
      {activeTab === 'products' && (
        <div className="border border-neutral-200 overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 font-medium">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Category</th>
                <th className="p-3">Price</th>
                <th className="p-3">Stock</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="p-3 font-medium flex items-center space-x-3">
                    <img src={p.image_url} alt={p.name} className="w-8 h-8 object-cover border border-neutral-200" />
                    <span>{p.name}</span>
                  </td>
                  <td className="p-3 text-neutral-600">{p.category}</td>
                  <td className="p-3 font-semibold">${Number(p.price).toFixed(2)}</td>
                  <td className="p-3 text-neutral-600">{p.stock}</td>
                  <td className="p-3 text-right space-x-2">
                    <button
                      onClick={() => openEditModal(p)}
                      className="border border-neutral-300 px-2 py-0.5 hover:border-black transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(p.id)}
                      className="border border-neutral-300 px-2 py-0.5 hover:border-black transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Users */}
      {activeTab === 'users' && (
        <div className="border border-neutral-200 overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 font-medium">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="p-3 font-medium">{u.name}</td>
                  <td className="p-3 text-neutral-600">{u.email}</td>
                  <td className="p-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as 'admin' | 'user')}
                      className="border border-neutral-300 px-2 py-1 outline-none bg-white text-xs"
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Orders */}
      {activeTab === 'orders' && (
        <div className="border border-neutral-200 overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 font-medium">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-neutral-400">No orders yet.</td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="p-3 font-medium">#{o.id}</td>
                    <td className="p-3">{o.user_name}</td>
                    <td className="p-3 font-semibold">${Number(o.total_amount).toFixed(2)}</td>
                    <td className="p-3 text-neutral-600 uppercase text-[11px]">{o.status}</td>
                    <td className="p-3 text-neutral-500">{new Date(o.created_at).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Dialog */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white border border-black p-6 max-w-md w-full text-xs space-y-4">
            
            <div className="flex justify-between items-center pb-2 border-b border-neutral-200">
              <h2 className="text-sm font-bold">
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </h2>
              <button 
                onClick={() => setModalOpen(false)}
                className="hover:opacity-70 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div>
                <label className="block text-neutral-600 mb-1">Name</label>
                <input 
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full border border-neutral-300 focus:border-black p-2 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 mb-1">Category</label>
                  <input 
                    type="text"
                    required
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full border border-neutral-300 focus:border-black p-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 mb-1">Price</label>
                  <input 
                    type="number"
                    step="0.01"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full border border-neutral-300 focus:border-black p-2 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">Stock</label>
                <input 
                  type="number"
                  required
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                  className="w-full border border-neutral-300 focus:border-black p-2 outline-none"
                />
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">Image URL</label>
                <input 
                  type="url"
                  required
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  className="w-full border border-neutral-300 focus:border-black p-2 outline-none"
                />
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">Description</label>
                <textarea 
                  required
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full border border-neutral-300 focus:border-black p-2 outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="border border-neutral-300 px-3 py-1.5 hover:border-black transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-black text-white px-4 py-1.5 hover:bg-neutral-800 transition-colors"
                >
                  Save
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
