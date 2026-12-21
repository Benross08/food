const fs = require('fs');
const path = require('path');

// Load .env if present (without overriding existing process.env)
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2];
    }
  }
}

const NODE_ENV = process.env.NODE_ENV || 'development';

module.exports = {
  NODE_ENV,
  IS_PROD: NODE_ENV === 'production',
  HOST: process.env.HOST || '127.0.0.1',
  PORT: parseInt(process.env.PORT || '3010', 10),
  APP_URL: (process.env.APP_URL || 'https://food.benross.ch').replace(/\/$/, ''),
  FORGOT_PASSWORD_URL: process.env.FORGOT_PASSWORD_URL || 'https://grade.benross.ch',
  DATABASE_PATH: process.env.DATABASE_PATH
    ? path.resolve(process.env.DATABASE_PATH)
    : path.join(__dirname, '..', 'data', 'food.db'),
  FOOD_JWT_SECRET: process.env.FOOD_JWT_SECRET || 'dev-food-jwt-secret-change-in-prod',
  SESSION_COOKIE_NAME: 'food_session',
  SESSION_TTL_SECONDS: 30 * 24 * 3600,
};
