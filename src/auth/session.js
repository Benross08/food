const jwt = require('jsonwebtoken');
const config = require('../config');
const { getDb } = require('../db/database');

function upsertLocalUser(externalUser) {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM users WHERE grade_user_id = ?')
    .get(externalUser.id);

  if (existing) {
    db.prepare(`
      UPDATE users
      SET username = ?, nom = ?, email = ?, role = ?, updated_at = CURRENT_TIMESTAMP
      WHERE grade_user_id = ?
    `).run(
      externalUser.username,
      externalUser.nom,
      externalUser.email,
      externalUser.role || 'user',
      externalUser.id
    );
    return db.prepare('SELECT * FROM users WHERE grade_user_id = ?').get(externalUser.id);
  }

  const info = db.prepare(`
    INSERT INTO users (grade_user_id, username, nom, email, role)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    externalUser.id,
    externalUser.username,
    externalUser.nom,
    externalUser.email,
    externalUser.role || 'user'
  );
  return db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
}

// Compte auth.benross.ch -> utilisateur local food.
// Lien par `sub` ; au premier passage d'un compte existant, rattachement par e-mail ;
// sinon création. Nom, e-mail et rôle suivent l'IdP à chaque connexion.
function upsertOidcUser(claims) {
  const db = getDb();
  return db.transaction(() => {
    const email = String(claims.email || '').trim().toLowerCase();
    let user = db.prepare('SELECT * FROM users WHERE oidc_sub = ?').get(claims.sub);
    if (!user && email) {
      user = db.prepare('SELECT * FROM users WHERE oidc_sub IS NULL AND lower(email) = ? ORDER BY id DESC LIMIT 1').get(email);
    }
    const role = Array.isArray(claims.groups) && claims.groups.includes('admin') ? 'admin' : 'user';
    const username = String(claims.preferred_username || email.split('@')[0] || 'user').slice(0, 50);
    const nom = String(claims.name || username).slice(0, 100);
    if (user) {
      db.prepare(`UPDATE users SET oidc_sub = ?, username = ?, nom = ?, email = ?, role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
        .run(claims.sub, username, nom, email || user.email, role, user.id);
      return db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    }
    const info = db.prepare('INSERT INTO users (oidc_sub, username, nom, email, role) VALUES (?, ?, ?, ?, ?)')
      .run(claims.sub, username, nom, email, role);
    return db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  })();
}

function getLocalUserById(localId) {
  const db = getDb();
  return db.prepare('SELECT * FROM users WHERE id = ?').get(localId) || null;
}

function signSessionToken(localUser) {
  return jwt.sign(
    {
      uid: localUser.id,
      gid: localUser.grade_user_id,
      role: localUser.role,
    },
    config.FOOD_JWT_SECRET,
    { expiresIn: config.SESSION_TTL_SECONDS }
  );
}

function verifySessionToken(token) {
  try {
    return jwt.verify(token, config.FOOD_JWT_SECRET);
  } catch {
    return null;
  }
}

function setSessionCookie(res, localUser) {
  const token = signSessionToken(localUser);
  res.cookie(config.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.IS_PROD,
    sameSite: 'lax',
    path: '/',
    maxAge: config.SESSION_TTL_SECONDS * 1000,
  });
  return token;
}

function clearSessionCookie(res) {
  res.clearCookie(config.SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: config.IS_PROD,
    sameSite: 'lax',
    path: '/',
  });
}

function extractUserFromRequest(req) {
  const token = req.cookies?.[config.SESSION_COOKIE_NAME];
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload || !payload.uid) return null;
  return getLocalUserById(payload.uid);
}

function requireWebAuth(req, res, next) {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentification requise' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès réservé aux administrateurs' });
  }
  next();
}

module.exports = {
  upsertLocalUser,
  upsertOidcUser,
  getLocalUserById,
  signSessionToken,
  verifySessionToken,
  setSessionCookie,
  clearSessionCookie,
  extractUserFromRequest,
  requireWebAuth,
  requireAdmin,
};
