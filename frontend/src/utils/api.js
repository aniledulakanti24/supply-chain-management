/**
 * API Utility Client - Production Management System
 * Interfaces with the self-hosted Node.js Express REST endpoints.
 */

const API_BASE = '/api';

export function getAuthToken() {
  return localStorage.getItem('auth_token');
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('auth_token', token);
  } else {
    localStorage.removeItem('auth_token');
  }
}

export function clearAuth() {
  localStorage.removeItem('auth_token');
}

/**
 * Shared fetch helper that appends JWT token headers, detects JSON vs FormData, 
 * and parses response results.
 */
async function request(path, opts = {}) {
  const token = getAuthToken();
  const headers = { ...(opts.headers || {}) };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let body = opts.body;
  // If body is NOT FormData, set JSON content-type and serialize body
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers,
    body
  });

  if (!res.ok) {
    let errMsg = 'API Error';
    try {
      const errJson = await res.json();
      errMsg = errJson.error || errMsg;
    } catch (e) {
      try {
        const text = await res.text();
        errMsg = text || errMsg;
      } catch (inner) {}
    }
    
    // Check if auth token expired
    if (res.status === 401) {
      clearAuth();
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    
    throw new Error(errMsg);
  }

  return await res.json();
}

// ─── AUTH ENDPOINTS ──────────────────────────────────────────
export async function login(email, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: { email, password }
  });
  setAuthToken(data.token);
  return data;
}

export async function register(email, password, name, role) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: { email, password, name, role }
  });
  setAuthToken(data.token);
  return data;
}

export async function verifyToken() {
  return request('/auth/verify');
}

// ─── ADMIN: USER REGISTRY ENDPOINTS ──────────────────────────
export async function getUsers() {
  return request('/auth/users');
}

export async function createUser(email, displayName, role) {
  return request('/auth/users', {
    method: 'POST',
    body: { email, displayName, role }
  });
}

export async function updateUserStatus(id, status) {
  return request(`/auth/users/${id}`, {
    method: 'PUT',
    body: { status }
  });
}

export async function updateUserRole(id, role) {
  return request(`/auth/users/${id}`, {
    method: 'PUT',
    body: { role }
  });
}

export async function updateUserProfile(id, displayName) {
  return request(`/auth/users/${id}`, {
    method: 'PUT',
    body: { displayName }
  });
}

// ─── ORDERS ENDPOINTS ─────────────────────────────────────────
export async function getOrders() {
  return request('/orders');
}

export async function getOrder(id) {
  return request(`/orders/${id}`);
}

export async function createOrder(formData) {
  // formData must be an instance of FormData for multipart file uploads
  return request('/orders', {
    method: 'POST',
    body: formData
  });
}

export async function updateOrder(id, data) {
  return request(`/orders/${id}`, {
    method: 'PUT',
    body: data
  });
}

// ─── INVENTORY ENDPOINTS ──────────────────────────────────────
export async function getInventory() {
  return request('/inventory');
}

export async function createMaterial(name, quantity, unit, lowStockAlert) {
  return request('/inventory', {
    method: 'POST',
    body: { name, quantity, unit, lowStockAlert }
  });
}

export async function restockMaterial(id, restockQty) {
  return request(`/inventory/${id}`, {
    method: 'PUT',
    body: { restockQty }
  });
}

// ─── NOTIFICATIONS ENDPOINTS ──────────────────────────────────
export async function getNotifications(role) {
  const path = role ? `/notifications?role=${role}` : '/notifications';
  return request(path);
}

export async function markNotificationRead(id) {
  return request(`/notifications/${id}/read`, {
    method: 'PUT'
  });
}

export async function markAllNotificationsRead(role) {
  return request('/notifications/read-all', {
    method: 'PUT',
    body: { role }
  });
}

// ─── AUDIT LOGS ENDPOINTS ─────────────────────────────────────
export async function getAuditLogs() {
  return request('/audit-logs');
}

export async function writeAuditLog(orderId, action, field, oldValue, newValue, editor) {
  return request('/audit-logs', {
    method: 'POST',
    body: { orderId, action, field, oldValue, newValue, editor }
  });
}

const api = {
  getAuthToken,
  setAuthToken,
  clearAuth,
  login,
  register,
  verifyToken,
  getUsers,
  createUser,
  updateUserStatus,
  updateUserRole,
  updateUserProfile,
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  getInventory,
  createMaterial,
  restockMaterial,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getAuditLogs,
  writeAuditLog
};

export default api;
