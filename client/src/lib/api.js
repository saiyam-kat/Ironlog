const TOKEN_KEY = 'ironlog_jwt_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const response = await fetch(url, {
    ...options,
    headers
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const err = new Error(data?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.code = data?.code || null;
    throw err;
  }

  return data;
}

export const api = {
  health: () => apiRequest('/api/health'),
  auth: {
    register: (payload) =>
      apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload) =>
      apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    me: () => apiRequest('/api/auth/me'),
    updatePreferences: (payload) =>
      apiRequest('/api/auth/preferences', { method: 'PATCH', body: JSON.stringify(payload) })
  },
  workouts: {
    list: ({ q = '', muscleGroup = 'All', limit = 100 } = {}) => {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (muscleGroup && muscleGroup !== 'All') params.set('muscleGroup', muscleGroup);
      if (limit) params.set('limit', String(limit));
      return apiRequest(`/api/workouts?${params.toString()}`);
    },
    get: (id) => apiRequest(`/api/workouts/${id}`),
    lastPerformance: (exercises = []) =>
      apiRequest('/api/workouts/last-performance', {
        method: 'POST',
        body: JSON.stringify({ exercises })
      }),
    create: (payload) =>
      apiRequest('/api/workouts', {
        method: 'POST',
        body: JSON.stringify(payload)
      }),
    update: (id, payload) =>
      apiRequest(`/api/workouts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      }),
    remove: (id) =>
      apiRequest(`/api/workouts/${id}`, {
        method: 'DELETE'
      })
  },
  analytics: {
    overview: () => apiRequest('/api/analytics/overview')
  }
};
