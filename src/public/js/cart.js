// Shopping Cart Management

let cart = [];

document.addEventListener('DOMContentLoaded', () => {
  loadCartFromStorage();
  updateCartBadge();
  setupCartDrawer();
});

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem('opa_cart_items');
    cart = raw ? JSON.parse(raw) : [];
  } catch (e) {
    cart = [];
  }
}

function saveCartToStorage() {
  localStorage.setItem('opa_cart_items', JSON.stringify(cart));
  updateCartBadge();
  renderCartDrawer();
}

function updateCartBadge() {
  const badge = document.getElementById('cart-count-badge');
  if (badge) {
    const totalCount = cart.reduce((acc, it) => acc + (it.quantity || 1), 0);
    badge.innerText = totalCount;
    badge.style.display = totalCount > 0 ? 'inline-flex' : 'none';
  }
}

function addToCart(productId) {
  const prod = allProducts.find(p => p.id === productId);
  if (!prod) return;

  const existing = cart.find(it => it.id === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: prod.id,
      name: prod.name,
      price: Number(prod.price),
      image_url: prod.image_url,
      quantity: 1
    });
  }

  saveCartToStorage();
  showToast(`Added "${prod.name}" to cart.`);
}

function changeQty(productId, delta) {
  const item = cart.find(it => it.id === productId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter(it => it.id !== productId);
  }

  saveCartToStorage();
}

function setupCartDrawer() {
  const openBtn = document.getElementById('open-cart-btn');
  const closeBtn = document.getElementById('close-cart-btn');
  const overlay = document.getElementById('cart-overlay');
  const checkoutBtn = document.getElementById('checkout-btn');

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      renderCartDrawer();
      overlay?.classList.add('open');
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      overlay?.classList.remove('open');
    });
  }

  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', handleCheckout);
  }
}

function renderCartDrawer() {
  const container = document.getElementById('cart-items-container');
  const subtotalElem = document.getElementById('cart-subtotal');
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 3rem 1rem; color: var(--text-muted); font-family: var(--font-mono);">
        [ YOUR CART IS EMPTY ]
      </div>
    `;
    if (subtotalElem) subtotalElem.innerText = '$0.00';
    return;
  }

  let subtotal = 0;
  container.innerHTML = cart.map(item => {
    const itemTotal = item.price * item.quantity;
    subtotal += itemTotal;
    return `
      <div class="cart-item">
        <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}">
        <div class="cart-item-info">
          <div class="cart-item-title">${escapeHtml(item.name)}</div>
          <div class="cart-item-price">$${item.price.toFixed(2)} each</div>
          <div class="cart-qty-ctrl">
            <button class="qty-btn" onclick="changeQty(${item.id}, -1)">-</button>
            <span style="font-family: var(--font-mono); font-size: 0.85rem; padding: 0 0.4rem;">${item.quantity}</span>
            <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
            <span style="margin-left: auto; font-family: var(--font-mono); font-weight: 700;">$${itemTotal.toFixed(2)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (subtotalElem) {
    subtotalElem.innerText = `$${subtotal.toFixed(2)}`;
  }
}

async function handleCheckout() {
  if (cart.length === 0) {
    showToast('Your cart is empty', true);
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    showToast('Please sign in to complete checkout', true);
    setTimeout(() => {
      window.location.href = '/login.html';
    }, 1200);
    return;
  }

  const checkoutBtn = document.getElementById('checkout-btn');
  try {
    if (checkoutBtn) {
      checkoutBtn.disabled = true;
      checkoutBtn.innerText = 'PROCESSING ORDER...';
    }

    const subtotal = cart.reduce((acc, it) => acc + (it.price * it.quantity), 0);

    const res = await apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify({
        items: cart,
        totalAmount: subtotal
      })
    });

    cart = [];
    saveCartToStorage();
    document.getElementById('cart-overlay')?.classList.remove('open');

    showToast(`Order #${res.orderId} placed successfully! Total: $${res.totalAmount.toFixed(2)}`);
  } catch (err) {
    showToast(err.message, true);
  } finally {
    if (checkoutBtn) {
      checkoutBtn.disabled = false;
      checkoutBtn.innerText = 'COMPLETE CHECKOUT';
    }
  }
}
