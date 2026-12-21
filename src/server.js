const http = require('http');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { Server: IOServer } = require('socket.io');

const config = require('./config');
const { getDb } = require('./db/database');
const { runSeed } = require('./db/seed');
const { verifySessionToken, getLocalUserById } = require('./auth/session');
const { setIo } = require('./services/realtime');

const authRoutes = require('./routes/authRoutes');
const webApiRoutes = require('./routes/webApiRoutes');
const restV1Routes = require('./routes/restV1Routes');
const { createMcpRouter } = require('./mcp/mcpServer');

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function createApp() {
  getDb();
  runSeed();
  try {
    const moved = require('./services/ingredientsService').reclassifyOtherAisle();
    const total = moved.ingredients + moved.shopping_items + moved.recipe_ingredients;
    if (total) console.log(`[food] rayons : ${JSON.stringify(moved)} reclassé(s) depuis « Autres »`);
  } catch (err) {
    console.error('[food] reclassement des rayons impossible :', err.message);
  }

  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'img-src': ["'self'", 'data:', 'blob:', 'https:', 'http:'],
        'connect-src': ["'self'", 'wss:', 'ws:', 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'],
        'worker-src': ["'self'"],
        'manifest-src': ["'self'"],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'"],
        'frame-ancestors': ["'none'"],
        ...(config.IS_PROD ? { 'upgrade-insecure-requests': [] } : {}),
      },
    },
    crossOriginEmbedderPolicy: false,
  }));

  app.use(express.json({ limit: '512kb' }));
  app.use(cookieParser());

  // Rate limit général pour les routes web /api (hors /api/v1 qui a son rate-limit par clé)
  app.use('/api', (req, res, next) => {
    if (req.path.startsWith('/v1')) return next();
    return webLimiter(req, res, next);
  });

  const webLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: config.IS_PROD ? 600 : 5000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Trop de requêtes, réessayez dans quelques minutes.' },
  });

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'food' });
  });

  // Routes API & MCP
  app.use('/api/auth', authRoutes);
  app.use('/api/v1', restV1Routes);
  app.use('/api', webApiRoutes);
  app.use('/mcp', createMcpRouter());

  // Fichiers statiques PWA
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir, {
    setHeaders: (res, filePath) => {
      if (
        filePath.endsWith('sw.js') ||
        filePath.endsWith('index.html') ||
        filePath.endsWith('.webmanifest') ||
        filePath.endsWith('.css') ||
        filePath.endsWith('.js')
      ) {
        res.setHeader('Cache-Control', 'no-cache');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }
    },
  }));

  // Fallback SPA (hors API / MCP)
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/mcp')) {
      return res.status(404).json({ error: 'Route introuvable' });
    }
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  // Gestionnaire global d'erreurs
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Requête trop volumineuse' });
    }
    if (err.status && err.status < 500) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('[food] server error:', err);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  });

  return app;
}

function startServer() {
  const app = createApp();
  const httpServer = http.createServer(app);

  const io = new IOServer(httpServer, {
    cors: false,
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  io.use((socket, next) => {
    const cookies = parseCookies(socket.handshake.headers.cookie || '');
    const token = cookies[config.SESSION_COOKIE_NAME];
    if (!token) return next(new Error('Non authentifié'));
    const payload = verifySessionToken(token);
    if (!payload || !payload.uid) return next(new Error('Session invalide'));
    const user = getLocalUserById(payload.uid);
    if (!user) return next(new Error('Utilisateur introuvable'));
    socket.user = user;
    next();
  });

  io.on('connection', (socket) => {
    const room = `user:${socket.user.id}`;
    socket.join(room);
    socket.emit('connected', { user_id: socket.user.id });
  });

  setIo(io);

  httpServer.listen(config.PORT, config.HOST, () => {
    console.log(`[food] listening on http://${config.HOST}:${config.PORT} (${config.NODE_ENV})`);
  });

  return { app, httpServer, io };
}

if (require.main === module) {
  startServer();
}

module.exports = { createApp, startServer };
