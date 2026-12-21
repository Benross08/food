/**
 * Fournisseur d'authentification unique pour food.
 *
 * Ce module est la SEULE partie du code qui communique avec le service
 * d'authentification externe (actuellement l'API interne de grade).
 * Pour migrer plus tard vers un service d'auth commun (SSO/OIDC/etc.),
 * il suffit de remplacer l'implémentation de ces 3 fonctions :
 *   - register({ username, email, password, full_name })
 *   - verify({ email, identifier, username, password })
 *   - getUser(externalUserId)
 */

const INTERNAL_URL = (process.env.GRADE_INTERNAL_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const INTERNAL_KEY = process.env.GRADE_INTERNAL_KEY || '';

class AuthProviderError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.name = 'AuthProviderError';
    this.status = status;
  }
}

async function internalFetch(endpoint, options = {}) {
  if (!INTERNAL_KEY) {
    throw new AuthProviderError('Configuration du fournisseur d\'authentification incomplète', 500);
  }

  let res;
  try {
    res = await fetch(`${INTERNAL_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Key': INTERNAL_KEY,
        ...(options.headers || {}),
      },
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    throw new AuthProviderError('Service de comptes momentanément indisponible', 503);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const msg = (data && data.error) || `Erreur d'authentification (${res.status})`;
    throw new AuthProviderError(msg, res.status);
  }

  return data;
}

function normalizeUser(raw) {
  return {
    id: Number(raw.id),
    email: String(raw.email || ''),
    username: String(raw.username || raw.nom || raw.email || ''),
    nom: String(raw.nom || raw.full_name || raw.username || ''),
    role: String(raw.role || 'user'),
  };
}

async function register({ username, email, password, full_name = '' }) {
  const data = await internalFetch('/internal/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password, full_name }),
  });
  return normalizeUser(data);
}

async function verify({ email, identifier, username, password }) {
  const data = await internalFetch('/internal/auth/verify', {
    method: 'POST',
    body: JSON.stringify({
      email: email || identifier || username || '',
      password,
    }),
  });
  return normalizeUser(data);
}

async function getUser(externalUserId) {
  const data = await internalFetch(`/internal/users/${encodeURIComponent(externalUserId)}`, {
    method: 'GET',
  });
  return normalizeUser(data);
}

module.exports = {
  register,
  verify,
  getUser,
  AuthProviderError,
};
