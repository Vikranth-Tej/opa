// Admin Dashboard Logic & Role Guards

document.addEventListener('DOMContentLoaded', () => {
  verifyAdminAccess();
  setupAdminTabs();
  loadAdminStats();
  loadAdminProducts();
  loadAdminUsers();
  loadAdminOrders();
  setupProductModal();
});

function verifyAdminAccess() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    alert('Access Denied: Administrator role required.');
    window.location.href = '/login.html';
  }
}

function setupAdminTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');

      btn.classList.add('active');
      const targetId = btn.getAttribute('data-tab');
      const target = document.getElementById(targetId);
      if (target) target.style.display = 'block';
    });
  });
}

// 1. Load Metric Statistics
async function loadAdminStats() {
  try {
    const stats = await apiFetch('/admin/stats');
    document.getElementById('stat-revenue').innerText = `$${stats.totalRevenue}`;
    document.getElementById('stat-orders').innerText = stats.totalOrders;
    document.getElementById('stat-products').innerText = stats.totalProducts;
    document.getElementById('stat-users').innerText = `${stats.totalUsers} (${stats.adminCount} Admins)`;
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
}

// 2. Load Product Inventory Table
async function loadAdminProducts() {
  const tbody = document.getElementById('admin-products-table');
  if (!tbody) return;

  try {
    const res = await apiFetch('/products');
    const products = res.products || [];

    tbody.innerHTML = products.map(p => `
      <tr>
        <td class="mono">#${p.id}</td>
        <td>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <img src="${escapeHtml(p.image_url)}" style="width: 36px; height: 36px; object-fit: cover; filter: grayscale(100%); border: 1px solid var(--border-light);">
            <strong>${escapeHtml(p.name)}</strong>
          </div>
        </td>
        <td><span class="pill-btn" style="padding: 0.2rem 0.5rem; font-size: 0.7rem;">${escapeHtml(p.category)}</span></td>
        <td class="mono">$${Number(p.price).toFixed(2)}</td>
        <td class="mono">${p.stock}</td>
        <td>
          <div style="display: flex; gap: 0.4rem;">
            <button class="btn btn-outline btn-sm" onclick='editProduct(${JSON.stringify(p)})'>Edit</button>
            <button class="btn btn-danger btn-sm" onclick="deleteProduct(${p.id})">Delete</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem;">Failed to load products</td></tr>`;
  }
}

// 3. Load Registered Users Table
async function loadAdminUsers() {
  const tbody = document.getElementById('admin-users-table');
  if (!tbody) return;

  try {
    const res = await apiFetch('/admin/users');
    const users = res.users || [];

    tbody.innerHTML = users.map(u => `
      <tr>
        <td class="mono">#${u.id}</td>
        <td><strong>${escapeHtml(u.name)}</strong></td>
        <td class="mono">${escapeHtml(u.email)}</td>
        <td>
          <span class="badge-role ${u.role}">
            ● ${u.role.toUpperCase()}
          </span>
        </td>
        <td class="mono" style="font-size: 0.8rem; color: var(--text-muted);">${new Date(u.created_at).toLocaleDateString()}</td>
        <td>
          <select class="form-control" style="padding: 0.3rem 0.6rem; font-size: 0.75rem; width: auto;" onchange="updateUserRole(${u.id}, this.value)">
            <option value="user" ${u.role === 'user' ? 'selected' : ''}>Role: USER</option>
            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Role: ADMIN</option>
          </select>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem;">Failed to load users</td></tr>`;
  }
}

// Update User Role Handler
async function updateUserRole(userId, newRole) {
  try {
    await apiFetch(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: newRole })
    });
    showToast(`User #${userId} role updated to ${newRole.toUpperCase()}`);
    loadAdminStats();
    loadAdminUsers();
  } catch (err) {
    showToast(err.message, true);
    loadAdminUsers();
  }
}

// 4. Load Orders Table
async function loadAdminOrders() {
  const tbody = document.getElementById('admin-orders-table');
  if (!tbody) return;

  try {
    const res = await apiFetch('/orders');
    const orders = res.orders || [];

    if (orders.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-muted);">No orders recorded yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = orders.map(o => `
      <tr>
        <td class="mono">#${o.id}</td>
        <td><strong>${escapeHtml(o.user_name || 'Customer')}</strong> <span class="mono" style="font-size: 0.75rem; color: var(--text-muted);">(${escapeHtml(o.user_email || '')})</span></td>
        <td class="mono">$${Number(o.total_amount).toFixed(2)}</td>
        <td><span class="badge-role user" style="border-color: #666; font-size: 0.7rem;">${o.status.toUpperCase()}</span></td>
        <td class="mono" style="font-size: 0.8rem; color: var(--text-muted);">${new Date(o.created_at).toLocaleString()}</td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 2rem;">Failed to load orders</td></tr>`;
  }
}

// Product Management (Add / Edit / Delete)
function setupProductModal() {
  const form = document.getElementById('product-form');
  const modal = document.getElementById('product-modal');
  const closeBtn = document.getElementById('close-modal-btn');
  const addBtn = document.getElementById('open-add-product-btn');

  if (addBtn) {
    addBtn.addEventListener('click', () => {
      document.getElementById('modal-title').innerText = 'ADD NEW PRODUCT';
      form.reset();
      document.getElementById('product-id').value = '';
      modal.classList.add('open');
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      modal.classList.remove('open');
    });
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('product-id').value;
      const payload = {
        name: document.getElementById('p-name').value.trim(),
        category: document.getElementById('p-category').value.trim(),
        price: parseFloat(document.getElementById('p-price').value),
        stock: parseInt(document.getElementById('p-stock').value) || 50,
        description: document.getElementById('p-desc').value.trim(),
        image_url: document.getElementById('p-image').value.trim()
      };

      try {
        if (id) {
          // Update product
          await apiFetch(`/products/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload)
          });
          showToast('Product updated successfully');
        } else {
          // Create product
          await apiFetch('/products', {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          showToast('Product added to catalog');
        }

        modal.classList.remove('open');
        loadAdminProducts();
        loadAdminStats();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

function editProduct(p) {
  document.getElementById('modal-title').innerText = `EDIT PRODUCT #${p.id}`;
  document.getElementById('product-id').value = p.id;
  document.getElementById('p-name').value = p.name;
  document.getElementById('p-category').value = p.category;
  document.getElementById('p-price').value = p.price;
  document.getElementById('p-stock').value = p.stock;
  document.getElementById('p-desc').value = p.description;
  document.getElementById('p-image').value = p.image_url;
  document.getElementById('product-modal').classList.add('open');
}

async function deleteProduct(id) {
  if (!confirm(`Are you sure you want to permanently delete product #${id}?`)) return;

  try {
    await apiFetch(`/products/${id}`, { method: 'DELETE' });
    showToast(`Product #${id} removed`);
    loadAdminProducts();
    loadAdminStats();
  } catch (err) {
    showToast(err.message, true);
  }
}
