const fs = require('fs');
const path = require('path');

const env = {};
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2];
  }
}

module.exports = {
  apps: [
    {
      name: 'food',
      script: 'src/server.js',
      cwd: __dirname,
      env,
      restart_delay: 3000,
      max_restarts: 10,
    },
  ],
};
