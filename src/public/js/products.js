// Storefront product catalog logic

let allProducts = [];
let activeCategory = 'All';

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('products-grid')) {
    loadProducts();
    setupFilters();
  }
});

async function loadProducts() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  try {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem; color: var(--text-muted); font-family: var(--font-mono);">
        [ LOADING MONOCHROME CATALOG... ]
      </div>
    `;

    const res = await apiFetch('/products');
    allProducts = res.products || [];
    renderCategories();
    renderProducts(allProducts);
  } catch (err) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 3rem 1rem; color: var(--text-primary); border: 1px solid var(--border-light);">
        <p style="margin-bottom: 1rem;">Failed to load catalog.</p>
        <button onclick="loadProducts()" class="btn btn-outline btn-sm">RETRY</button>
      </div>
    `;
  }
}

function renderCategories() {
  const container = document.getElementById('category-pills');
  if (!container) return;

  const categories = ['All', ...new Set(allProducts.map(p => p.category))];

  container.innerHTML = categories.map(cat => `
    <button 
      class="pill-btn ${cat === activeCategory ? 'active' : ''}" 
      onclick="filterByCategory('${escapeHtml(cat)}')">
      ${escapeHtml(cat)}
    </button>
  `).join('');
}

function filterByCategory(cat) {
  activeCategory = cat;
  renderCategories();
  applyFilters();
}

function setupFilters() {
  const searchInput = document.getElementById('product-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      applyFilters();
    });
  }

  const sortSelect = document.getElementById('product-sort');
  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      applyFilters();
    });
  }
}

function applyFilters() {
  const searchVal = document.getElementById('product-search')?.value.trim().toLowerCase() || '';
  const sortVal = document.getElementById('product-sort')?.value || 'default';

  let filtered = allProducts.filter(p => {
    const matchesCat = activeCategory === 'All' || p.category.toLowerCase() === activeCategory.toLowerCase();
    const matchesSearch = !searchVal || 
      p.name.toLowerCase().includes(searchVal) ||
      p.description.toLowerCase().includes(searchVal) ||
      p.category.toLowerCase().includes(searchVal);
    return matchesCat && matchesSearch;
  });

  if (sortVal === 'price-low') {
    filtered.sort((a, b) => Number(a.price) - Number(b.price));
  } else if (sortVal === 'price-high') {
    filtered.sort((a, b) => Number(b.price) - Number(a.price));
  } else if (sortVal === 'name') {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  }

  renderProducts(filtered);
}

function renderProducts(products) {
  const grid = document.getElementById('products-grid');
  const countSpan = document.getElementById('catalog-count');
  if (countSpan) countSpan.innerText = `${products.length} PRODUCTS`;

  if (!grid) return;

  if (products.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem; border: 1px dashed var(--border-light);">
        <p style="font-family: var(--font-mono); color: var(--text-muted); text-transform: uppercase;">
          No matching products found.
        </p>
      </div>
    `;
    return;
  }

  grid.innerHTML = products.map(p => `
    <article class="product-card">
      <div class="product-image-wrap">
        <span class="product-category-tag">${escapeHtml(p.category)}</span>
        <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy">
      </div>
      <div class="product-info">
        <h3 class="product-name">${escapeHtml(p.name)}</h3>
        <p class="product-desc">${escapeHtml(p.description)}</p>
        <div class="product-footer">
          <span class="product-price">$${Number(p.price).toFixed(2)}</span>
          <button class="btn btn-outline btn-sm" onclick="addToCart(${p.id})">
            + ADD
          </button>
        </div>
      </div>
    </article>
  `).join('');
}
