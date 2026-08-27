/**
 * Central API helper — wraps fetch() with the JWT token and base URL.
 * Include this script on every page before other page-specific JS.
 */
const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('cfms_token');
}

function getUser() {
  const raw = localStorage.getItem('cfms_user');
  return raw ? JSON.parse(raw) : null;
}

function logout() {
  localStorage.removeItem('cfms_token');
  localStorage.removeItem('cfms_user');
  window.location.href = '/pages/login/index.html';
}

// Redirect to login if there's no token. Call this at the top of every protected page.
function requireAuth() {
  if (!getToken()) {
    window.location.href = '/pages/login/index.html';
  }
}

/**
 * apiRequest(endpoint, { method, body, isFormData })
 * Automatically attaches Authorization header and handles JSON parsing + errors.
 */
async function apiRequest(endpoint, { method = 'GET', body = null, isFormData = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData && body) headers['Content-Type'] = 'application/json';

  const options = { method, headers };
  if (body) options.body = isFormData ? body : JSON.stringify(body);

  const res = await fetch(`${API_BASE}${endpoint}`, options);

  // Auto-logout on expired/invalid token
  if (res.status === 401 || res.status === 403) {
    const data = await res.json().catch(() => ({}));
    if (data.message && data.message.toLowerCase().includes('token')) {
      logout();
      return;
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong. Please try again.');
  }
  return data;
}

// Convenience wrappers
const api = {
  get: (endpoint) => apiRequest(endpoint),
  post: (endpoint, body, isFormData = false) => apiRequest(endpoint, { method: 'POST', body, isFormData }),
  put: (endpoint, body, isFormData = false) => apiRequest(endpoint, { method: 'PUT', body, isFormData }),
  delete: (endpoint) => apiRequest(endpoint, { method: 'DELETE' })
};

function toast(message, icon = 'success') {
  Swal.fire({
    toast: true,
    position: 'top-end',
    icon,
    title: message,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true
  });
}

function confirmDelete(message = 'This action cannot be undone.') {
  return Swal.fire({
    title: 'Are you sure?',
    text: message,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Yes, delete it'
  }).then((result) => result.isConfirmed);
}

function confirmAction(message, confirmText = 'Yes, continue') {
  return Swal.fire({
    title: 'Are you sure?',
    text: message,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#d97706',
    cancelButtonColor: '#6b7280',
    confirmButtonText: confirmText
  }).then((result) => result.isConfirmed);
}

function formatCurrency(amount, currency = 'Rs.') {
  return `${currency} ${Number(amount || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-GB');
}
