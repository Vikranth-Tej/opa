// Auth state management and UI synchronization

document.addEventListener('DOMContentLoaded', () => {
  renderNavbarAuth();
  setupLoginForm();
  setupSignupForm();
});

// Update navbar with user details and role badges
function renderNavbarAuth() {
  const user = getCurrentUser();
  const authNav = document.getElementById('navbar-auth-section');
  if (!authNav) return;

  if (user) {
    const isAdmin = user.role === 'admin';
    authNav.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <span class="badge-role ${user.role}">
          ● ${user.role.toUpperCase()}: ${escapeHtml(user.name)}
        </span>
        ${isAdmin ? `<a href="/admin.html" class="btn btn-outline btn-sm">Admin Panel</a>` : ''}
        <button onclick="logout()" class="btn btn-ghost btn-sm">Logout</button>
      </div>
    `;
  } else {
    authNav.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.6rem;">
        <span class="badge-role guest">GUEST</span>
        <a href="/login.html" class="btn btn-ghost btn-sm">Sign In</a>
        <a href="/signup.html" class="btn btn-primary btn-sm">Sign Up</a>
      </div>
    `;
  }
}

// Setup Login Form Handler
function setupLoginForm() {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const submitBtn = form.querySelector('button[type="submit"]');

    try {
      submitBtn.disabled = true;
      submitBtn.innerText = 'AUTHENTICATING...';

      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      setToken(res.token);
      setCurrentUser(res.user);
      showToast(`Welcome back, ${res.user.name}!`);

      setTimeout(() => {
        if (res.user.role === 'admin') {
          window.location.href = '/admin.html';
        } else {
          window.location.href = '/index.html';
        }
      }, 600);
    } catch (err) {
      showToast(err.message, true);
      submitBtn.disabled = false;
      submitBtn.innerText = 'SIGN IN';
    }
  });
}

// Setup Signup Form Handler
function setupSignupForm() {
  const form = document.getElementById('signup-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const role = document.getElementById('signup-role').value;
    const submitBtn = form.querySelector('button[type="submit"]');

    try {
      submitBtn.disabled = true;
      submitBtn.innerText = 'CREATING ACCOUNT...';

      const res = await apiFetch('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role })
      });

      setToken(res.token);
      setCurrentUser(res.user);
      showToast(`Account created as [${res.user.role.toUpperCase()}]. Welcome!`);

      setTimeout(() => {
        if (res.user.role === 'admin') {
          window.location.href = '/admin.html';
        } else {
          window.location.href = '/index.html';
        }
      }, 600);
    } catch (err) {
      showToast(err.message, true);
      submitBtn.disabled = false;
      submitBtn.innerText = 'CREATE ACCOUNT';
    }
  });
}

// Helper to fill demo credentials into login fields
function fillCredentials(email, password) {
  const emailInput = document.getElementById('login-email');
  const passInput = document.getElementById('login-password');
  if (emailInput && passInput) {
    emailInput.value = email;
    passInput.value = password;
    showToast(`Filled credentials for ${email}`);
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
