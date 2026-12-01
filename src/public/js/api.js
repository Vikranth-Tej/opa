// Centralized API and Session Storage Helper

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('opa_auth_token');
}

function setToken(token) {
  if (token) {
    localStorage.setItem('opa_auth_token', token);
  } else {
    localStorage.removeItem('opa_auth_token');
  }
}

function getCurrentUser() {
  const userStr = localStorage.getItem('opa_user_data');
  try {
    return userStr ? JSON.parse(userStr) : null;
  } catch (e) {
    return null;
  }
}

function setCurrentUser(user) {
  if (user) {
    localStorage.setItem('opa_user_data', JSON.stringify(user));
  } else {
    localStorage.removeItem('opa_user_data');
  }
}

function logout() {
  setToken(null);
  setCurrentUser(null);
  window.location.href = '/login.html';
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `HTTP ${response.status}: Request failed`);
  }

  return data;
}

// Lightweight monochrome toast notification
function showToast(message, isError = false) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${isError ? 'error' : ''}`;
  toast.innerText = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}
