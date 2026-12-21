const express = require('express');
const rateLimit = require('express-rate-limit');
const oidc = require('../auth/oidc');
const {
  upsertOidcUser,
  setSessionCookie,
  clearSessionCookie,
  extractUserFromRequest,
} = require('../auth/session');
const config = require('../config');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.IS_PROD ? 30 : 1000,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});

function formatPublicUser(u) {
  return {
    id: u.id,
    grade_user_id: u.grade_user_id,
    username: u.username,
    nom: u.nom,
    email: u.email,
    role: u.role,
  };
}

router.get('/config', (_req, res) => {
  res.json({
    app_url: config.APP_URL,
    account_url: oidc.ACCOUNT_URL,
    forgot_password_url: oidc.ACCOUNT_URL.replace(/\/account$/, '/forgot'),
  });
});

router.get('/me', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) return res.status(401).json({ error: 'Non authentifié' });
  res.json({ user: formatPublicUser(user) });
});

// ── Connexion via auth.benross.ch (OIDC) ──────────────────────────────────────
// L'IdP est la source unique des comptes : connexion, inscription et mots de passe
// se font sur auth.benross.ch ; food garde sa propre session (cookie food_session).
router.get('/oidc/login', authLimiter, async (req, res) => {
  try {
    await oidc.startLogin(res, { register: req.query.register === '1' });
  } catch (err) {
    console.error('[oidc] login', err.message);
    res.status(502).send('Service de connexion indisponible, réessayez dans un instant.');
  }
});

router.get('/oidc/callback', authLimiter, async (req, res) => {
  if (req.query.error) return res.redirect(303, '/?auth_error=cancelled');
  try {
    const claims = await oidc.finishLogin(req, res);
    const localUser = upsertOidcUser(claims);
    setSessionCookie(res, localUser);
    res.redirect(303, '/');
  } catch (err) {
    console.error('[oidc] callback', err.message);
    res.redirect(303, '/?auth_error=failed'); // pas de retour direct vers /oidc/login : évite une boucle
  }
});

router.get('/oidc/logout', async (_req, res) => {
  clearSessionCookie(res);
  try {
    res.redirect(303, await oidc.logoutUrl());
  } catch {
    res.redirect(303, '/');
  }
});

// Anciennes routes mot de passe : désactivées.
router.post(['/register', '/login'], (_req, res) => {
  res.status(410).json({ error: 'La connexion se fait maintenant sur auth.benross.ch', login_url: '/api/auth/oidc/login' });
});

router.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true, logout_url: '/api/auth/oidc/logout' });
});

module.exports = router;
