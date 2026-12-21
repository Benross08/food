# Food — Recettes & Liste de courses pilotables par IA

Application web PWA (`https://food.benross.ch`) de gestion de recettes et de liste de courses en temps réel, fonctionnant hors ligne et pilotable par n'importe quelle IA via un **serveur MCP (Streamable HTTP)** et une **API REST OpenAPI 3.1** protégés par des clés personnelles.

---

## Stack technique

- **Backend** : Node.js 22, Express, `better-sqlite3` (WAL), JWT propre à `food` (`food_session` en cookie `httpOnly`, `secure`, `sameSite=lax`)
- **Temps réel** : Socket.io (rooms isolées par utilisateur `user:<id>`)
- **IA** :
  - Serveur MCP officiel (`@modelcontextprotocol/sdk`, transport Streamable HTTP) sur `/mcp/:key` et `/mcp` (`Authorization: Bearer <key>`)
  - API REST publique `/api/v1` + spécification OpenAPI 3.1 (`/api/v1/openapi.json`) + documentation Scalar (`/api/v1/docs`)
- **Frontend** : HTML / CSS / JS vanilla, PWA installable (`manifest.webmanifest`, `sw.js`, cache + file hors ligne IndexedDB)
- **Déploiement** : PM2 + Nginx reverse proxy + Let's Encrypt (Certbot)

---

## Architecture

```
src/
├── config.js                  # Chargement .env (indépendant de grade)
├── server.js                  # Express, Helmet, Socket.io, routage
├── auth/
│   ├── authProvider.js        # SEUL module connaissant l'API interne de grade
│   ├── session.js             # JWT food + cookie + cache table users locale
│   └── apiKeys.js             # Clés IA personnelles (SHA-256, révocation, rate limit)
├── db/
│   ├── database.js            # Schéma SQLite + pragmas WAL / FK
│   └── seed.js                # ~39 ingrédients avec rayons + 5 recettes publiques
├── services/                  # Logique métier unique (web + MCP + REST)
│   ├── units.js               # Normalisation + fusion/conversion (g↔kg, ml↔l, pièces)
│   ├── aislesService.js
│   ├── ingredientsService.js
│   ├── recipesService.js
│   ├── shoppingService.js
│   └── realtime.js            # Émission Socket.io vers user:<id>
├── routes/
│   ├── authRoutes.js          # /api/auth/*
│   ├── webApiRoutes.js        # /api/* (interface web + sync hors ligne)
│   └── restV1Routes.js        # /api/v1/* + openapi.json + docs
├── mcp/
│   └── mcpServer.js           # Serveur MCP Streamable HTTP (8 outils)
└── openapi/
    └── spec.js                # Spécification OpenAPI 3.1.0 en français
```

---

## Architecture d'authentification & API interne de `grade`

`grade` reste l'unique base de comptes (mots de passe, rôles, réinitialisation). `food` dispose de sa propre session JWT (`food_session`) et d'une table `users` locale en cache (`grade_user_id`, `username`, `nom`, `email`, `role`) synchronisée à chaque connexion.

### Routes internes ajoutées dans `grade` (`/home/ubuntu/grade/server.js`)

Ces routes réutilisent directement les fonctions de validation, hachage bcrypt et authentification existantes de `grade` :

- `POST /internal/auth/register` — crée un compte `grade`, renvoie `{ id, email, username, nom, role }`
- `POST /internal/auth/verify` — vérifie email (ou pseudo) + mot de passe (rate-limité), renvoie `{ id, email, username, nom, role }` ou `401`
- `GET /internal/users/:id` — renvoie `{ id, email, username, nom, role }`

**Sécurité** :
1. Accessibles uniquement en loopback direct (`127.0.0.1` / `::1`) sans en-tête proxy (`X-Forwarded-For` / `X-Real-IP`).
2. En-tête obligatoire `X-Internal-Key` vérifié en temps constant (`crypto.timingSafeEqual`) contre `GRADE_INTERNAL_KEY` (48 caractères aléatoires).
3. Nginx sur `grade.benross.ch` renvoie `404` sur tout chemin `/internal/` depuis l'extérieur.

### Remplacer `authProvider` plus tard

Tout appel au fournisseur de comptes est isolé dans [`src/auth/authProvider.js`](src/auth/authProvider.js). Aucune autre partie du code de `food` ne connaît `grade`. Pour migrer vers un service d'authentification centralisé (OIDC, service SSO dédié, etc.), il suffit de remplacer les 3 fonctions exportées par `src/auth/authProvider.js` :

- `register({ username, email, password, full_name })` → `{ id, email, username, nom, role }`
- `verify({ email, identifier, username, password })` → `{ id, email, username, nom, role }`
- `getUser(externalUserId)` → `{ id, email, username, nom, role }`

---

## Déploiement & Mise à jour

### Configuration `.env` (`/home/ubuntu/food/.env`, `chmod 600`)

```env
NODE_ENV=production
HOST=127.0.0.1
PORT=3010
APP_URL=https://food.benross.ch
FORGOT_PASSWORD_URL=https://grade.benross.ch
DATABASE_PATH=/home/ubuntu/food/data/food.db
FOOD_JWT_SECRET=<secret-hex-64-caracteres>
GRADE_INTERNAL_URL=http://127.0.0.1:3000
GRADE_INTERNAL_KEY=<meme-cle-48-caracteres-que-grade>
```

### Déployer une mise à jour depuis la machine locale

```bash
rsync -avz --delete \
  --exclude 'node_modules' --exclude '.env' --exclude 'data' --exclude '.git' \
  ./ benross:/home/ubuntu/food/

ssh benross 'cd /home/ubuntu/food && npm install --omit=dev && pm2 restart ecosystem.config.js --update-env && pm2 save'
```

### Commandes utiles sur le VPS

```bash
pm2 status
pm2 logs food --lines 50
sudo nginx -t && sudo systemctl reload nginx
```

---

## Gestion des clés IA & Connexion des assistants

1. Se connecter sur `https://food.benross.ch` → onglet **Réglages & IA**.
2. Saisir un nom explicite (`Claude`, `ChatGPT`, `Mistral`, `Raccourcis`…) et cliquer sur **+ Générer une clé**.
3. La clé (`food_...`) s'affiche **une seule fois** (elle est stockée uniquement sous forme d'empreinte SHA-256) avec l'URL MCP, l'URL OpenAPI et un exemple `curl` prêts à copier.
4. Chaque action effectuée par une clé est limitée aux données de son propriétaire, soumise à un rate-limit (120 req/min), mise à jour en direct via Socket.io et affichée avec un badge `ajouté par <nom>`.
5. Une clé peut être révoquée à tout moment : elle est immédiatement rejetée (`404` sur `/mcp/:key`, `401` sur `/mcp` et `/api/v1/*`).

### Connexion rapide par client

- **Claude** : *Paramètres → Connecteurs → Ajouter un connecteur personnalisé* → `https://food.benross.ch/mcp/<votre_clé>`
- **ChatGPT (MCP mode développeur)** : connecteur distant → `https://food.benross.ch/mcp/<votre_clé>`
- **ChatGPT (GPT personnalisé / Actions)** : importer `https://food.benross.ch/api/v1/openapi.json` avec authentification `API Key (Bearer)`
- **Mistral Le Chat** : *Connecteurs → Ajouter un connecteur MCP* → `https://food.benross.ch/mcp/<votre_clé>`
- **Cursor / Gemini CLI** :
  ```json
  {
    "mcpServers": {
      "food": {
        "url": "https://food.benross.ch/mcp",
        "headers": { "Authorization": "Bearer <votre_clé>" }
      }
    }
  }
  ```
- **Raccourcis iPhone** : requête HTTP `POST https://food.benross.ch/api/v1/shopping-list/items` avec en-tête `Authorization: Bearer <votre_clé>` et corps `{"items":[{"name":"Lait","quantity":1,"unit":"l"}]}`.

Documentation interactive complète : `https://food.benross.ch/api/v1/docs`

---

## Sauvegardes quotidiennes SQLite

Un cron quotidien exécute `/home/ubuntu/food/backup.sh` à 03h45 :

```cron
45 3 * * * /home/ubuntu/food/backup.sh >> /home/ubuntu/backups/food-backup.log 2>&1
```

- Utilise `better-sqlite3` `.backup()` pour une copie cohérente à chaud (compatible WAL).
- Compresse en `.db.gz` (`chmod 600`) dans `/home/ubuntu/backups/food/`.
- Conserve automatiquement les **14 derniers jours**.
