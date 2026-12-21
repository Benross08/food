// Connexion via le fournisseur d'identité central auth.benross.ch (OIDC, Authorization Code + PKCE).
// Le protocole est géré par openid-client ; ce module ne fait que le transport (cookie de transaction).
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');

const ISSUER = (process.env.OIDC_ISSUER || 'https://auth.benross.ch').replace(/\/$/, '');
const CLIENT_ID = process.env.OIDC_CLIENT_ID || 'food';
const CLIENT_SECRET = process.env.OIDC_CLIENT_SECRET || '';
const REDIRECT_URI = `${config.APP_URL}/api/auth/oidc/callback`;
const TX_COOKIE = 'food_oidc_tx';
const TX_SECRET = crypto.createHash('sha256').update(`oidc-tx:${config.FOOD_JWT_SECRET}`).digest();
const txCookieOpts = { httpOnly: true, secure: config.IS_PROD, sameSite: 'lax', path: '/api/auth/oidc' };

let oidcLib;
let configPromise;
async function getConfig() {
  oidcLib ||= await import('openid-client');
  configPromise ||= oidcLib.discovery(new URL(ISSUER), CLIENT_ID, CLIENT_SECRET).catch((e) => { configPromise = null; throw e; });
  return [oidcLib, await configPromise];
}

// Redirige vers auth.benross.ch. `register` ouvre directement la page d'inscription.
async function startLogin(res, { register = false } = {}) {
  const [oidc, cfg] = await getConfig();
  const tx = { v: oidc.randomPKCECodeVerifier(), s: oidc.randomState(), n: oidc.randomNonce() };
  res.cookie(TX_COOKIE, jwt.sign(tx, TX_SECRET, { expiresIn: '15m' }), { ...txCookieOpts, maxAge: 15 * 60 * 1000 });
  const url = oidc.buildAuthorizationUrl(cfg, {
    redirect_uri: REDIRECT_URI,
    scope: 'openid profile email groups',
    code_challenge: await oidc.calculatePKCECodeChallenge(tx.v),
    code_challenge_method: 'S256',
    state: tx.s,
    nonce: tx.n,
    ...(register ? { screen: 'register' } : {}),
  });
  res.redirect(303, url.href);
}

// Valide le retour (state, nonce, PKCE, signature de l'ID token) et renvoie les claims.
async function finishLogin(req, res) {
  const [oidc, cfg] = await getConfig();
  const raw = req.cookies?.[TX_COOKIE];
  res.clearCookie(TX_COOKIE, txCookieOpts);
  if (!raw) throw Object.assign(new Error('Demande de connexion expirée'), { status: 400 });
  const tx = jwt.verify(raw, TX_SECRET);
  const currentUrl = new URL(req.originalUrl, config.APP_URL);
  const tokens = await oidc.authorizationCodeGrant(cfg, currentUrl, {
    pkceCodeVerifier: tx.v, expectedState: tx.s, expectedNonce: tx.n,
  });
  return tokens.claims();
}

async function logoutUrl() {
  const [oidc, cfg] = await getConfig();
  return oidc.buildEndSessionUrl(cfg, { client_id: CLIENT_ID, post_logout_redirect_uri: `${config.APP_URL}/` }).href;
}

module.exports = { startLogin, finishLogin, logoutUrl, ACCOUNT_URL: `${ISSUER}/account` };
