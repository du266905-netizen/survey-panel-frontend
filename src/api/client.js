import axios from 'axios';

export const SESSION_INVALIDATED_EVENT = 'guanyi:session-invalidated';

const defaultApiBaseUrl = () => {
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return 'https://api.guanyisearch.com';
  }
  return 'http://127.0.0.1:3001';
};

const configuredApiBaseUrl = String(import.meta.env.VITE_API_URL || '').trim();
const isSandboxBuild = String(import.meta.env.VITE_DEPLOYMENT_ENV || '').trim().toLowerCase() === 'sandbox';
const productionHosts = new Set(['guanyisearch.com', 'www.guanyisearch.com', 'admin.guanyisearch.com', 'app.guanyisearch.com']);

const apiBaseUrl = (() => {
  // The production Vercel environment still has a legacy API hostname set.
  // Keep every first-party production surface pinned to the current backend;
  // previews and explicitly isolated sandbox builds continue using their own
  // configured API URL.
  if (!isSandboxBuild && typeof window !== 'undefined' && productionHosts.has(window.location.hostname)) {
    return 'https://api.guanyisearch.com';
  }
  if (isSandboxBuild && !configuredApiBaseUrl) {
    // A preview must fail closed rather than silently falling back to production.
    return 'https://sandbox-api.invalid';
  }
  try {
    const url = new URL(configuredApiBaseUrl);
    return ['http:', 'https:'].includes(url.protocol) ? configuredApiBaseUrl.replace(/\/+$/, '') : defaultApiBaseUrl();
  } catch {
    return defaultApiBaseUrl();
  }
})();

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('surveyToken');
  const locale = document.documentElement.lang || new URLSearchParams(window.location.search).get('lang') || 'en-US';

  // Accept-Language is CORS-safelisted and gives public, locale-aware endpoints
  // the same preference as the page without exposing implementation details.
  config.headers['Accept-Language'] = locale;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearSession();
      window.dispatchEvent(new Event(SESSION_INVALIDATED_EVENT));
    }

    return Promise.reject(error);
  }
);

export function persistSession({ token, user }) {
  if (!token || !user) return;
  window.localStorage.setItem('surveyToken', token);
  window.localStorage.setItem('surveyUser', JSON.stringify(normalizeUser(user)));
}

export function clearSession() {
  window.localStorage.removeItem('surveyToken');
  window.localStorage.removeItem('surveyUser');
}

export function getStoredUser() {
  try {
    const stored = window.localStorage.getItem('surveyUser');
    return stored ? normalizeUser(JSON.parse(stored)) : null;
  } catch {
    return null;
  }
}

export function normalizeUser(user) {
  if (!user) return null;
  const rawRole = String(user.role || '').toUpperCase();
  const role = rawRole === 'ADMIN' ? 'admin' : rawRole === 'BUSINESS' ? 'business' : rawRole === 'PANELIST' || rawRole === 'USER' ? 'panelist' : 'employee';

  return {
    ...user,
    username: user.displayName || user.username || user.name || user.email || '',
    coins: user.coinsBalance ?? user.coins ?? 0,
    group: user.groupName,
    team: user.teamName,
    role,
  };
}
