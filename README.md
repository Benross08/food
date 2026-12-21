<p align="center">
  <img src=".github/assets/banner.svg" width="100%" alt="Food : une liste de courses où les articles se cochent en direct et où un assistant IA ajoute du lait">
</p>

<p align="center">
  <a href="https://food.benross.ch"><img alt="Ouvrir Food" src="https://img.shields.io/badge/ouvrir-food.benross.ch-C0694A?style=flat-square"></a>
  <img alt="Node.js 22" src="https://img.shields.io/badge/Node.js-22-6B8A5A?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="MCP" src="https://img.shields.io/badge/MCP-16_outils-3B2F28?style=flat-square">
  <img alt="OpenAPI 3.1" src="https://img.shields.io/badge/OpenAPI-3.1-A9553A?style=flat-square&logo=openapiinitiative&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-hors_ligne-8A7867?style=flat-square">
</p>

**Food** réunit les recettes et la liste de courses dans une app web installable, qui marche hors ligne et se met à jour en direct sur tous les appareils. N'importe quel assistant IA peut la piloter : Claude, ChatGPT, Mistral, Cursor ou un raccourci iPhone. Il suffit d'une clé personnelle, puis on lui demande « ajoute les ingrédients des lasagnes à ma liste ».

## Ce que fait Food

| | |
|---|---|
| **Liste de courses** | Plusieurs listes, articles rangés par rayon, quantités fusionnées et converties (g ↔ kg, ml ↔ l, pièces). |
| **Recettes** | Recettes avec ingrédients et portions, recherche, et ajout d'une recette entière à la liste en un geste. |
| **Magasins** | Un magasin par article, pour préparer les courses de chaque enseigne. |
| **Temps réel** | Ce qui est coché sur un téléphone apparaît aussitôt sur les autres. |
| **Hors ligne** | Les modifications faites sans réseau sont gardées puis envoyées au retour de la connexion. |
| **Pilotage par IA** | Serveur MCP (16 outils) et API REST décrite en OpenAPI 3.1. Chaque ajout porte le nom de l'assistant qui l'a fait. |
| **Clés personnelles** | Une clé par assistant, révocable à tout moment, limitée aux données de son propriétaire. |
| **Français / anglais** | Bouton FR/EN ; le choix est partagé avec Grade et benross.ch. |

## Connecter un assistant en deux minutes

1. Dans Food, ouvrir **Réglages & IA** et générer une clé (elle ne s'affiche qu'une fois).
2. Ajouter le connecteur dans l'assistant :

| Assistant | Où | Adresse |
|---|---|---|
| Claude | Paramètres → Connecteurs → connecteur personnalisé | `https://food.benross.ch/mcp/<clé>` |
| ChatGPT | Connecteur MCP (mode développeur) | `https://food.benross.ch/mcp/<clé>` |
| Mistral Le Chat | Connecteurs → connecteur MCP | `https://food.benross.ch/mcp/<clé>` |
| Cursor, Gemini CLI | `mcpServers` avec en-tête `Authorization: Bearer <clé>` | `https://food.benross.ch/mcp` |
| GPT personnalisé, Raccourcis | Actions / requête HTTP | `https://food.benross.ch/api/v1/openapi.json` |

Les outils MCP : `get_shopping_list`, `add_shopping_items`, `check_items`, `remove_items`, `clear_checked`, `list_shopping_lists`, `create_shopping_list`, `update_shopping_list`, `delete_shopping_list`, `add_recipe`, `search_recipes`, `update_recipe`, `delete_recipe`, `add_recipe_to_list`, `list_stores`, `set_items_store`.

## Lancer en local

```bash
git clone https://github.com/Benross08/food.git
cd food
npm install
cp .env.example .env     # puis remplir les valeurs
npm run seed             # ingrédients, rayons et quelques recettes
npm start                # http://localhost:3010
```

Food utilise les comptes de [Grade](https://github.com/Benross08/grade) pour la connexion (voir plus bas).

**Langues** : le code est écrit en français ; `public/js/i18n.js` traduit l'affichage en anglais grâce au dictionnaire `public/js/i18n-en.js`. Un nouveau texte visible = une ligne de plus dans ce dictionnaire (puis incrémenter son `?v=` dans `index.html` et `sw.js`).

---

<details>
<summary><strong>Documentation technique</strong> : stack, architecture, authentification, déploiement, sauvegardes</summary>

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

</details>
