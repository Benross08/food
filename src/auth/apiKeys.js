const crypto = require('crypto');
const { getDb } = require('../db/database');

const KEY_RATE_WINDOW_MS = 60 * 1000;
const KEY_RATE_MAX = 120; // 120 req/min per API key
const rateBuckets = new Map();

function hashKey(rawKey) {
  return crypto.createHash('sha256').update(String(rawKey)).digest('hex');
}

function createApiKey(userId, name) {
  const cleanName = String(name || '').trim();
  if (!cleanName || cleanName.length > 60) {
    const err = new Error('Nom de clé invalide (1 à 60 caractères)');
    err.status = 400;
    throw err;
  }

  const rawSecret = `food_${crypto.randomBytes(24).toString('hex')}`;
  const keyPrefix = rawSecret.slice(0, 13); // "food_" + 8 hex chars
  const keyHash = hashKey(rawSecret);

  const db = getDb();
  const info = db.prepare(`
    INSERT INTO api_keys (user_id, name, key_prefix, key_hash)
    VALUES (?, ?, ?, ?)
  `).run(userId, cleanName, keyPrefix, keyHash);

  const row = db.prepare(`
    SELECT id, name, key_prefix, created_at, last_used_at, revoked_at
    FROM api_keys WHERE id = ?
  `).get(info.lastInsertRowid);

  return {
    ...row,
    key: rawSecret, // Affichée une seule fois
  };
}

function listApiKeys(userId) {
  const db = getDb();
  return db.prepare(`
    SELECT id, name, key_prefix, created_at, last_used_at, revoked_at
    FROM api_keys
    WHERE user_id = ?
    ORDER BY created_at DESC
  `).all(userId);
}

function revokeApiKey(userId, keyId) {
  const db = getDb();
  const res = db.prepare(`
    UPDATE api_keys
    SET revoked_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ? AND revoked_at IS NULL
  `).run(keyId, userId);
  return res.changes > 0;
}

function resolveApiKey(rawKey) {
  if (!rawKey || typeof rawKey !== 'string' || !rawKey.startsWith('food_') || rawKey.length < 20) {
    return null;
  }
  const db = getDb();
  const row = db.prepare(`
    SELECT k.id AS key_id, k.user_id, k.name AS key_name, k.revoked_at,
           u.id, u.grade_user_id, u.username, u.nom, u.email, u.role
    FROM api_keys k
    JOIN users u ON u.id = k.user_id
    WHERE k.key_hash = ?
  `).get(hashKey(rawKey));

  if (!row || row.revoked_at) return null;

  db.prepare('UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?').run(row.key_id);
  return {
    keyId: row.key_id,
    keyName: row.key_name,
    user: {
      id: row.id,
      grade_user_id: row.grade_user_id,
      username: row.username,
      nom: row.nom,
      email: row.email,
      role: row.role,
    },
  };
}

function checkKeyRateLimit(keyId) {
  const now = Date.now();
  let bucket = rateBuckets.get(keyId);
  if (!bucket || now - bucket.windowStart >= KEY_RATE_WINDOW_MS) {
    bucket = { windowStart: now, count: 0 };
    rateBuckets.set(keyId, bucket);
  }
  bucket.count += 1;
  const remaining = Math.max(0, KEY_RATE_MAX - bucket.count);
  const resetAt = Math.ceil((bucket.windowStart + KEY_RATE_WINDOW_MS) / 1000);
  return {
    allowed: bucket.count <= KEY_RATE_MAX,
    limit: KEY_RATE_MAX,
    remaining,
    resetAt,
  };
}

function extractBearerKey(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function requireBearerApiKey(req, res, next) {
  const rawKey = extractBearerKey(req);
  const resolved = resolveApiKey(rawKey);
  if (!resolved) {
    return res.status(401).json({ error: 'Clé API invalide, manquante ou révoquée' });
  }
  const rl = checkKeyRateLimit(resolved.keyId);
  res.setHeader('X-RateLimit-Limit', String(rl.limit));
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
  res.setHeader('X-RateLimit-Reset', String(rl.resetAt));
  if (!rl.allowed) {
    return res.status(429).json({ error: 'Limite de requêtes atteinte pour cette clé API. Réessayez dans une minute.' });
  }
  req.user = resolved.user;
  req.apiKey = { id: resolved.keyId, name: resolved.keyName };
  next();
}

module.exports = {
  createApiKey,
  listApiKeys,
  revokeApiKey,
  resolveApiKey,
  checkKeyRateLimit,
  extractBearerKey,
  requireBearerApiKey,
};
