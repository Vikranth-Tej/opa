// API Client connecting Next.js to FastAPI Backend (http://localhost:8000/api)

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  created_at?: string;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  description: string;
  stock: number;
  image_url: string;
  created_at?: string;
}

export interface CartItem {
  id: number;
  name: string;
  price: number;
  image_url: string;
  quantity: number;
}

export interface Order {
  id: number;
  user_id: number;
  total_amount: number;
  status: string;
  created_at: string;
  user_name?: string;
  user_email?: string;
}

export interface AdminStats {
  totalUsers: number;
  adminCount: number;
  customerCount: number;
  totalProducts: number;
  totalInventoryUnits: number;
  totalOrders: number;
  totalRevenue: number;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('monochrome_token');
}

export function setToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('monochrome_token', token);
  } else {
    localStorage.removeItem('monochrome_token');
  }
}

export function getUser(): User | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('monochrome_user');
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setUser(user: User | null): void {
  if (typeof window === 'undefined') return;
  if (user) {
    localStorage.setItem('monochrome_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('monochrome_user');
  }
}

export async function apiFetch<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.detail || `Request failed with status ${res.status}`);
  }

  return data;
}

// Authentication Calls
export async function loginApi(email: string, password: string) {
  const res = await apiFetch<{ access_token: string; token_type: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  setToken(res.access_token);
  setUser(res.user);
  return res;
}

export async function signupApi(name: string, email: string, password: string, role: string = 'user') {
  const res = await apiFetch<{ access_token: string; token_type: string; user: User }>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, role })
  });
  setToken(res.access_token);
  setUser(res.user);
  return res;
}

export function logout() {
  setToken(null);
  setUser(null);
  if (typeof window !== 'undefined') {
    window.location.href = '/login';
  }
}

// Products Calls
export async function fetchProducts(params: { category?: string; search?: string; sort?: string } = {}) {
  const query = new URLSearchParams();
  if (params.category && params.category !== 'All') query.append('category', params.category);
  if (params.search) query.append('search', params.search);
  if (params.sort) query.append('sort', params.sort);

  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiFetch<{ count: number; products: Product[] }>(`/products${qs}`);
}

export async function fetchCategories() {
  return apiFetch<{ categories: string[] }>('/products/categories');
}

export async function createProductApi(data: Partial<Product>) {
  return apiFetch<Product>('/products', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

export async function updateProductApi(id: number, data: Partial<Product>) {
  return apiFetch<Product>(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
}

export async function deleteProductApi(id: number) {
  return apiFetch<{ message: string }>(`/products/${id}`, {
    method: 'DELETE'
  });
}

// Orders Calls
export async function placeOrderApi(items: CartItem[], totalAmount: number) {
  return apiFetch<{ message: string; orderId: number; totalAmount: number; itemCount: number }>('/orders', {
    method: 'POST',
    body: JSON.stringify({
      items: items.map(it => ({
        productId: it.id,
        quantity: it.quantity,
        price: it.price
      })),
      totalAmount
    })
  });
}

export async function fetchOrdersApi() {
  return apiFetch<{ count: number; orders: Order[] }>('/orders');
}

// Admin Calls
export async function fetchAdminStats() {
  return apiFetch<AdminStats>('/admin/stats');
}

export async function fetchUsersApi() {
  return apiFetch<User[]>('/admin/users');
}

export async function updateUserRoleApi(userId: number, role: 'admin' | 'user') {
  return apiFetch<{ message: string }>(`/admin/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role })
  });
}
