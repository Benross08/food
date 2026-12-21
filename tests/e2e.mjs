/**
 * Suite de tests de bout en bout réelle contre https://food.benross.ch et grade.
 * Nettoie tous les comptes de test créés dans grade et food à la fin (try/finally).
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Database = require('/home/ubuntu/food/node_modules/better-sqlite3');
const { io: ioClient } = await (async () => {
  // Utilise socket.io-client si dispo, sinon petit client WebSocket/polling Socket.io natif
  try {
    return await import('socket.io-client');
  } catch {
    return { io: null };
  }
})();

const FOOD_URL = 'https://food.benross.ch';
const GRADE_LOCAL = 'http://127.0.0.1:3000';
const GRADE_PUBLIC = 'https://grade.benross.ch';

const RUN_ID = Date.now().toString(36);
const createdGradeUsernames = [];
const createdFoodUserIds = [];

class CookieSession {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookie = '';
  }
  async req(path, { method = 'GET', body, headers = {} } = {}) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      redirect: 'manual',
    });
    const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const c of setCookie) {
      const pair = c.split(';')[0];
      if (pair.startsWith('food_session=')) {
        this.cookie = pair;
      }
    }
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-json */ }
    return { status: res.status, headers: res.headers, json, text };
  }
}

function logOk(label) {
  console.log(`  ✅ ${label}`);
}

function setUserRoleInGrade(username, role) {
  const gdb = new Database('/home/ubuntu/grade/grades.db');
  gdb.prepare('UPDATE users SET role = ? WHERE username = ?').run(role, username);
  gdb.close();
}

function cleanupTestUsers() {
  const gdb = new Database('/home/ubuntu/grade/grades.db');
  for (const u of createdGradeUsernames) {
    gdb.prepare('DELETE FROM users WHERE username = ?').run(u);
  }
  gdb.close();

  const fdb = new Database('/home/ubuntu/food/data/food.db');
  for (const id of createdFoodUserIds) {
    fdb.prepare('DELETE FROM users WHERE id = ?').run(id);
  }
  for (const u of createdGradeUsernames) {
    fdb.prepare('DELETE FROM users WHERE username = ?').run(u);
  }
  // Nettoyer aussi les ingrédients factices créés pendant les tests
  fdb.prepare("DELETE FROM ingredients WHERE normalized_name LIKE 'test_ing_%'").run();
  fdb.close();
}

async function runTests() {
  console.log(`\n🚀 Exécution de la suite E2E Food (run=${RUN_ID})\n`);

  // ── 1. HTTPS, PWA & Seed ───────────────────────────────────────────────────
  console.log('1) HTTPS, PWA et Seed');
  {
    const rHttps = await fetch(`${FOOD_URL}/health`);
    assert.equal(rHttps.status, 200);
    const j = await rHttps.json();
    assert.equal(j.ok, true);
    logOk('https://food.benross.ch répond en HTTPS (200)');

    const rHttp = await fetch('http://food.benross.ch/health', { redirect: 'manual' });
    assert.equal(rHttp.status, 301);
    assert.ok(rHttp.headers.get('location')?.startsWith('https://food.benross.ch'));
    logOk('Redirection HTTP → HTTPS (301)');

    const rMan = await fetch(`${FOOD_URL}/manifest.webmanifest`);
    assert.equal(rMan.status, 200);
    const man = await rMan.json();
    assert.equal(man.display, 'standalone');
    assert.ok(man.icons.length >= 2);

    const rSw = await fetch(`${FOOD_URL}/sw.js`);
    assert.equal(rSw.status, 200);
    const swTxt = await rSw.text();
    assert.ok(swTxt.includes('food-shell-v'));
    logOk('Manifest PWA + Service Worker servis correctement');

    const fdb = new Database('/home/ubuntu/food/data/food.db', { readonly: true });
    const ingCount = fdb.prepare('SELECT COUNT(*) AS n FROM ingredients').get().n;
    const pubCount = fdb.prepare('SELECT COUNT(*) AS n FROM recipes WHERE is_public = 1').get().n;
    fdb.close();
    assert.ok(ingCount >= 30, `Expected >=30 seeded ingredients, got ${ingCount}`);
    assert.ok(pubCount >= 5, `Expected >=5 seeded public recipes, got ${pubCount}`);
    logOk(`Seed vérifié : ${ingCount} ingrédients avec rayons, ${pubCount} recettes publiques`);
  }

  // ── 2. Sécurité grade (/internal/ bloqué dehors et sans clé) & auth croisée ─
  console.log('\n2) Sécurité grade & comptes partagés food ↔ grade');
  const userA = {
    username: `e2e_a_${RUN_ID}`,
    email: `e2e_a_${RUN_ID}@example.test`,
    password: 'Password123!',
    full_name: 'Alice Test',
  };
  const userB = {
    username: `e2e_b_${RUN_ID}`,
    email: `e2e_b_${RUN_ID}@example.test`,
    password: 'Password123!',
    full_name: 'Bob Test',
  };
  const userAdmin = {
    username: `e2e_adm_${RUN_ID}`,
    email: `e2e_adm_${RUN_ID}@example.test`,
    password: 'Password123!',
    full_name: 'Admin Test',
  };
  createdGradeUsernames.push(userA.username, userB.username, userAdmin.username);

  const sessA = new CookieSession(FOOD_URL);
  const sessB = new CookieSession(FOOD_URL);
  const sessAdmin = new CookieSession(FOOD_URL);

  {
    const ext = await fetch(`${GRADE_PUBLIC}/internal/users/2`);
    assert.equal(ext.status, 404);
    logOk('grade /internal/ renvoie 404 depuis l’extérieur');

    const noKey = await fetch(`${GRADE_LOCAL}/internal/users/2`);
    assert.equal(noKey.status, 401);
    const badKey = await fetch(`${GRADE_LOCAL}/internal/users/2`, {
      headers: { 'X-Internal-Key': 'mauvaise-cle' },
    });
    assert.equal(badKey.status, 403);
    logOk('grade /internal/ refusé sans clé (401) et avec mauvaise clé (403)');

    // Inscription sur food -> login OK sur grade
    const regFood = await sessA.req('/api/auth/register', { method: 'POST', body: userA });
    assert.equal(regFood.status, 201, `regFood failed: ${regFood.text}`);
    assert.ok(sessA.cookie.startsWith('food_session='));
    createdFoodUserIds.push(regFood.json.user.id);

    const loginGradeFromFood = await fetch(`${GRADE_LOCAL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: userA.username, password: userA.password }),
    });
    assert.equal(loginGradeFromFood.status, 200);
    const lgJson = await loginGradeFromFood.json();
    assert.ok(lgJson.token);
    logOk('Inscription sur food → login OK sur grade');

    // Compte créé sur grade -> login OK sur food (par email ET par pseudo)
    const regGrade = await fetch(`${GRADE_LOCAL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userB),
    });
    assert.equal(regGrade.status, 201);

    const loginFoodFromGrade = await sessB.req('/api/auth/login', {
      method: 'POST',
      body: { email: userB.email, password: userB.password },
    });
    assert.equal(loginFoodFromGrade.status, 200);
    assert.equal(loginFoodFromGrade.json.user.email, userB.email);
    createdFoodUserIds.push(loginFoodFromGrade.json.user.id);
    logOk('Compte grade existant → login OK sur food');

    // Créer un compte admin dans grade et vérifier que admin food = admin grade
    const regAdm = await fetch(`${GRADE_LOCAL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userAdmin),
    });
    assert.equal(regAdm.status, 201);
    setUserRoleInGrade(userAdmin.username, 'admin');
    const loginAdm = await sessAdmin.req('/api/auth/login', {
      method: 'POST',
      body: { email: userAdmin.email, password: userAdmin.password },
    });
    assert.equal(loginAdm.status, 200);
    assert.equal(loginAdm.json.user.role, 'admin');
    createdFoodUserIds.push(loginAdm.json.user.id);
    logOk('Rôle admin synchronisé (admin food = admin grade)');
  }

  // ── 3. Recettes : privée invisible, publication, copie, modération admin ───
  console.log('\n3) Recettes : visibilité privée, publication, copie, modération admin');
  let recipeA;
  {
    const createRec = await sessA.req('/api/recipes', {
      method: 'POST',
      body: {
        title: `Tarte secrète ${RUN_ID}`,
        servings: 2,
        prep_time_min: 10,
        cook_time_min: 20,
        tags: ['test', 'tarte'],
        ingredients: [
          { name: 'Tomates', quantity: 400, unit: 'g' },
          { name: 'Lait', quantity: 300, unit: 'ml' },
          { name: 'Œufs', quantity: 2, unit: 'pièces' },
        ],
        steps: ['Couper les tomates.', 'Cuire 20 min.'],
      },
    });
    assert.equal(createRec.status, 201);
    recipeA = createRec.json.recipe;
    assert.equal(recipeA.is_public, false);

    // Invisible pour User B
    const bView = await sessB.req(`/api/recipes/${recipeA.id}`);
    assert.equal(bView.status, 404);
    const bCommBefore = await sessB.req(`/api/community/recipes?q=${RUN_ID}`);
    assert.equal(bCommBefore.json.recipes.length, 0);
    logOk('Recette privée invisible pour un autre utilisateur');

    // Publication par User A
    const pubRes = await sessA.req(`/api/recipes/${recipeA.id}/publish`, {
      method: 'PATCH',
      body: { is_public: true },
    });
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.json.recipe.is_public, true);

    const bCommAfter = await sessB.req(`/api/community/recipes?q=${RUN_ID}`);
    assert.equal(bCommAfter.json.recipes.length, 1);

    // Copie par User B dans ses recettes privées
    const copyRes = await sessB.req(`/api/community/recipes/${recipeA.id}/copy`, { method: 'POST' });
    assert.equal(copyRes.status, 201);
    assert.equal(copyRes.json.recipe.is_public, false);
    assert.equal(copyRes.json.recipe.copied_from_recipe_id, recipeA.id);
    logOk('Publication communauté + copie dans « Mes recettes » OK');

    // Modération admin : non-admin refusé (403), admin peut dépublier
    const nonAdmUnpub = await sessB.req(`/api/admin/recipes/${recipeA.id}/unpublish`, { method: 'POST' });
    assert.equal(nonAdmUnpub.status, 403);

    const admUnpub = await sessAdmin.req(`/api/admin/recipes/${recipeA.id}/unpublish`, { method: 'POST' });
    assert.equal(admUnpub.status, 200);
    assert.equal(admUnpub.json.recipe.is_public, false);
    logOk('Modération admin (dépublication + protection 403) OK');
  }

  // ── 4. Liste de courses : recette ×N portions + fusion + conversion d'unités
  console.log('\n4) Liste de courses : recette ×N portions, fusion & conversion d’unités');
  {
    // Ajoute d'abord 600g Tomates et 750ml Lait manuellement
    const addMan = await sessA.req('/api/shopping-list/items', {
      method: 'POST',
      body: {
        items: [
          { name: 'Tomates', quantity: 600, unit: 'g' },
          { name: 'Lait', quantity: 750, unit: 'ml' },
          { name: 'Œufs', quantity: 3, unit: 'pièce' },
        ],
      },
    });
    assert.equal(addMan.status, 201);

    // Ajoute recipeA (base 2 portions : 400g tomates, 300ml lait, 2 œufs) pour 4 portions (×2 : +800g, +600ml, +4 œufs)
    // Total attendu : Tomates = 1400g -> 1.4 kg ; Lait = 1350ml -> 1.35 l ; Œufs = 7 pièces !
    const addRec = await sessA.req(`/api/recipes/${recipeA.id}/add-to-list`, {
      method: 'POST',
      body: { servings: 4 },
    });
    assert.equal(addRec.status, 200);
    assert.equal(addRec.json.merged.length, 3);

    const items = addRec.json.list.items;
    const tomates = items.find((i) => i.name.toLowerCase().includes('tomate'));
    const lait = items.find((i) => i.name.toLowerCase().includes('lait'));
    const oeufs = items.find((i) => i.name.toLowerCase().includes('œuf'));

    assert.equal(tomates.quantity, 1.4);
    assert.equal(tomates.unit, 'kg');
    assert.equal(lait.quantity, 1.35);
    assert.equal(lait.unit, 'l');
    assert.equal(oeufs.quantity, 7);
    assert.equal(oeufs.unit, 'pièce');
    logOk('Fusion + conversion automatique vérifiées (600g+800g=1.4 kg, 750ml+600ml=1.35 l, 3+4=7 pièces)');

    // ── 5. Simulation PWA hors ligne : cocher + ajouter hors ligne puis sync ──
    console.log('\n5) Synchronisation PWA hors ligne (cocher + ajouter puis sync)');
    const syncRes = await sessA.req('/api/shopping-list/sync', {
      method: 'POST',
      body: {
        operations: [
          { id: 1, type: 'TOGGLE_ITEM', payload: { id: tomates.id, checked: true }, ts: Date.now() - 2000 },
          { id: 2, type: 'ADD_ITEM', payload: { name: 'Pain de campagne', quantity: 2, unit: 'tranche' }, ts: Date.now() - 1000 },
        ],
      },
    });
    assert.equal(syncRes.status, 200);
    assert.equal(syncRes.json.applied.length, 2);
    const syncedTom = syncRes.json.list.items.find((i) => i.id === tomates.id);
    const syncedPain = syncRes.json.list.items.find((i) => i.name.includes('Pain de campagne'));
    assert.equal(syncedTom.checked, true);
    assert.ok(syncedPain);
    logOk('Sync hors ligne (cochage + ajout en file → appliqué dans l’ordre) OK');
  }

  // ── 6. Clés IA, REST /api/v1, OpenAPI lint, MCP Inspector CLI & temps réel ──
  console.log('\n6) Clés IA, REST /api/v1, isolation, révocation et Socket.io temps réel');
  const keyARes = await sessA.req('/api/keys', { method: 'POST', body: { name: 'ChatGPT' } });
  assert.equal(keyARes.status, 201);
  const keyA = keyARes.json.key;
  assert.ok(keyA.key.startsWith('food_'));

  const keyBRes = await sessB.req('/api/keys', { method: 'POST', body: { name: 'Claude' } });
  assert.equal(keyBRes.status, 201);
  const keyB = keyBRes.json.key;

  // Vérifier Socket.io en temps réel pendant les appels REST et MCP !
  const socketEvents = [];
  let wsDone = null;
  {
    // Connexion Socket.io via engine.io HTTP polling + WebSocket ou handshake direct
    // Pour rester 100% autonome sans dépendance externe, testons avec socket.io-client s'il est présent, sinon polling Engine.IO v4 réel!
    const eioOpen = await fetch(`${FOOD_URL}/socket.io/?EIO=4&transport=polling`, {
      headers: { Cookie: sessA.cookie },
    });
    assert.equal(eioOpen.status, 200);
    const openTxt = await eioOpen.text();
    const sidMatch = openTxt.match(/"sid":"([^"]+)"/);
    assert.ok(sidMatch, `Engine.IO handshake failed: ${openTxt}`);
    const sid = sidMatch[1];

    // Connect default namespace "/"
    const nsRes = await fetch(`${FOOD_URL}/socket.io/?EIO=4&transport=polling&sid=${sid}`, {
      method: 'POST',
      headers: { Cookie: sessA.cookie, 'Content-Type': 'text/plain;charset=UTF-8' },
      body: '40',
    });
    assert.equal(nsRes.status, 200);
    // Drain initial "connected" packet
    await fetch(`${FOOD_URL}/socket.io/?EIO=4&transport=polling&sid=${sid}`, {
      headers: { Cookie: sessA.cookie },
    });

    // Démarre une requête long-poll qui recevra l'événement temps réel émis par REST /api/v1 !
    const pollPromise = fetch(`${FOOD_URL}/socket.io/?EIO=4&transport=polling&sid=${sid}`, {
      headers: { Cookie: sessA.cookie },
    }).then((r) => r.text());

    // Appel REST POST /api/v1/shopping-list/items avec la clé de User A ("ChatGPT")
    const restAdd = await fetch(`${FOOD_URL}/api/v1/shopping-list/items`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${keyA.key}`,
        'Content-Type': 'application/json',
        Origin: 'https://evil.example.com',
      },
      body: JSON.stringify({
        items: [{ name: `test_ing_avocat_${RUN_ID}`, quantity: 2, unit: 'pièce', aisle: 'Fruits & Légumes' }],
      }),
    });
    assert.equal(restAdd.status, 201);
    // Vérifier CORS fermé par défaut
    assert.equal(restAdd.headers.get('access-control-allow-origin'), null);
    const restAddJson = await restAdd.json();
    const addedAvocat = restAddJson.list.items.find((i) => i.name === `test_ing_avocat_${RUN_ID}`);
    assert.equal(addedAvocat.added_by_source, 'ChatGPT');

    // Vérifier que Socket.io a bien reçu shopping:updated en direct avec source="ChatGPT" !
    const pollPayload = await pollPromise;
    assert.ok(pollPayload.includes('shopping:updated') && pollPayload.includes('ChatGPT'), `Expected live Socket.io event, got: ${pollPayload}`);
    logOk('REST POST /api/v1/shopping-list/items + CORS fermé + badge « ajouté par ChatGPT » + événement Socket.io temps réel OK');
  }

  // Tester toutes les autres routes REST /api/v1
  {
    const authH = { Authorization: `Bearer ${keyA.key}`, 'Content-Type': 'application/json' };

    const gList = await fetch(`${FOOD_URL}/api/v1/shopping-list/items`, { headers: authH });
    assert.equal(gList.status, 200);
    const gListJson = await gList.json();
    assert.ok(Array.isArray(gListJson.grouped));

    const chk = await fetch(`${FOOD_URL}/api/v1/shopping-list/items/check`, {
      method: 'POST',
      headers: authH,
      body: JSON.stringify({ names: [`test_ing_avocat_${RUN_ID}`], checked: true }),
    });
    assert.equal(chk.status, 200);
    assert.equal((await chk.json()).updated_count, 1);

    const clr = await fetch(`${FOOD_URL}/api/v1/shopping-list/clear-checked`, {
      method: 'POST',
      headers: authH,
    });
    assert.equal(clr.status, 200);
    assert.ok((await clr.json()).removed_count >= 1);

    // Ajouter + supprimer par nom via DELETE
    await fetch(`${FOOD_URL}/api/v1/shopping-list/items`, {
      method: 'POST',
      headers: authH,
      body: JSON.stringify({ items: [{ name: `test_ing_suppr_${RUN_ID}`, quantity: 1 }] }),
    });
    const del = await fetch(`${FOOD_URL}/api/v1/shopping-list/items`, {
      method: 'DELETE',
      headers: authH,
      body: JSON.stringify({ names: [`test_ing_suppr_${RUN_ID}`] }),
    });
    assert.equal(del.status, 200);
    assert.equal((await del.json()).removed_count, 1);

    // POST /api/v1/recipes + GET /api/v1/recipes + POST /api/v1/recipes/:id/add-to-list
    const cRec = await fetch(`${FOOD_URL}/api/v1/recipes`, {
      method: 'POST',
      headers: authH,
      body: JSON.stringify({
        title: `Recette REST ${RUN_ID}`,
        servings: 2,
        ingredients: [{ name: 'Beurre', quantity: 50, unit: 'g' }],
        steps: ['Faire fondre le beurre.'],
      }),
    });
    assert.equal(cRec.status, 201);
    const restRecId = (await cRec.json()).recipe.id;

    const sRec = await fetch(`${FOOD_URL}/api/v1/recipes?q=${RUN_ID}`, { headers: authH });
    assert.equal(sRec.status, 200);
    assert.ok((await sRec.json()).recipes.some((r) => r.id === restRecId));

    const addRecV1 = await fetch(`${FOOD_URL}/api/v1/recipes/${restRecId}/add-to-list`, {
      method: 'POST',
      headers: authH,
      body: JSON.stringify({ servings: 4 }),
    });
    assert.equal(addRecV1.status, 200);
    const addRecV1Json = await addRecV1.json();
    const beurre = addRecV1Json.list.items.find((i) => i.name === 'Beurre');
    assert.equal(beurre.quantity, 100);
    assert.equal(beurre.unit, 'g');
    assert.equal(beurre.added_by_source, 'ChatGPT');

    // Docs & OpenAPI JSON
    const docsRes = await fetch(`${FOOD_URL}/api/v1/docs`);
    assert.equal(docsRes.status, 200);
    const oaRes = await fetch(`${FOOD_URL}/api/v1/openapi.json`);
    assert.equal(oaRes.status, 200);
    assert.equal((await oaRes.json()).openapi, '3.1.0');
    logOk('Toutes les routes REST /api/v1 + /api/v1/docs + /api/v1/openapi.json conformes');

    // Isolation clé B -> aucun accès aux données / recettes privées de A
    const bListRes = await fetch(`${FOOD_URL}/api/v1/shopping-list/items`, {
      headers: { Authorization: `Bearer ${keyB.key}` },
    });
    const bListJson = await bListRes.json();
    assert.equal(bListJson.items.length, 0);

    const bTryARecipe = await fetch(`${FOOD_URL}/api/v1/recipes/${restRecId}/add-to-list`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${keyB.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ servings: 2 }),
    });
    assert.equal(bTryARecipe.status, 404);
    logOk('Isolation stricte des clés : clé B ne voit ni la liste ni les recettes privées de A');
  }

  // ── 7. Serveur MCP : chaque outil via @modelcontextprotocol/inspector CLI ──
  console.log('\n7) Serveur MCP : tous les outils testés via @modelcontextprotocol/inspector --cli');
  {
    const mcpUrl = `${FOOD_URL}/mcp/${keyB.key}`;
    function runInspector(args) {
      const out = execFileSync(
        'npx',
        ['-y', '@modelcontextprotocol/inspector', '--cli', mcpUrl, '--transport', 'http', ...args],
        { encoding: 'utf8', timeout: 60000 }
      );
      return JSON.parse(out);
    }

    // Lister les outils
    const listed = runInspector(['--method', 'tools/list']);
    const toolNames = listed.tools.map((t) => t.name);
    for (const expected of [
      'add_shopping_items',
      'get_shopping_list',
      'check_items',
      'remove_items',
      'clear_checked',
      'add_recipe',
      'search_recipes',
      'add_recipe_to_list',
    ]) {
      assert.ok(toolNames.includes(expected), `Outil MCP manquant : ${expected}`);
    }
    logOk(`tools/list via MCP Inspector CLI : ${toolNames.length} outils détectés`);

    // 1. add_shopping_items
    const rAdd = runInspector([
      '--method', 'tools/call',
      '--tool-name', 'add_shopping_items',
      '--tool-arg', `items=[{"name":"Tomates","quantity":500,"unit":"g"},{"name":"Lait","quantity":1,"unit":"l"}]`,
    ]);
    assert.ok(!rAdd.isError, JSON.stringify(rAdd));
    logOk('MCP add_shopping_items OK');

    // 2. get_shopping_list
    const rGet = runInspector(['--method', 'tools/call', '--tool-name', 'get_shopping_list']);
    const listData = JSON.parse(rGet.content[0].text);
    assert.equal(listData.counts.total, 2);
    assert.equal(listData.items[0].added_by_source, 'Claude');
    logOk('MCP get_shopping_list OK (provenance « Claude » vérifiée)');

    // 3a. check_items
    const rChk = runInspector([
      '--method', 'tools/call',
      '--tool-name', 'check_items',
      '--tool-arg', 'names=["Tomates"]',
    ]);
    assert.equal(JSON.parse(rChk.content[0].text).updated_count, 1);
    logOk('MCP check_items OK');

    // 4. clear_checked
    const rClr = runInspector(['--method', 'tools/call', '--tool-name', 'clear_checked']);
    assert.equal(JSON.parse(rClr.content[0].text).removed_count, 1);
    logOk('MCP clear_checked OK');

    // 3b. remove_items
    const rRem = runInspector([
      '--method', 'tools/call',
      '--tool-name', 'remove_items',
      '--tool-arg', 'names=["Lait"]',
    ]);
    assert.equal(JSON.parse(rRem.content[0].text).removed_count, 1);
    logOk('MCP remove_items OK');

    // 5. add_recipe
    const rAddRec = runInspector([
      '--method', 'tools/call',
      '--tool-name', 'add_recipe',
      '--tool-arg', `title=Salade MCP ${RUN_ID}`,
      '--tool-arg', 'servings=2',
      '--tool-arg', 'ingredients=[{"name":"Tomates","quantity":300,"unit":"g"},{"name":"Mozzarella","quantity":125,"unit":"g"}]',
      '--tool-arg', 'steps=["Couper les tomates et la mozzarella.","Assaisonner."]',
    ]);
    const createdMcpRecipe = JSON.parse(rAddRec.content[0].text).recipe;
    assert.ok(createdMcpRecipe.id > 0);
    logOk('MCP add_recipe OK');

    // 6. search_recipes (perso + public=true)
    const rSearch = runInspector([
      '--method', 'tools/call',
      '--tool-name', 'search_recipes',
      '--tool-arg', `query=Carbonara`,
      '--tool-arg', 'public=true',
    ]);
    const searchData = JSON.parse(rSearch.content[0].text);
    assert.ok(searchData.recipes.some((r) => r.title.includes('Carbonara')));
    logOk('MCP search_recipes (public=true) OK');

    // 7. add_recipe_to_list (×4 portions -> 600g Tomates, 250g Mozzarella)
    const rRecList = runInspector([
      '--method', 'tools/call',
      '--tool-name', 'add_recipe_to_list',
      '--tool-arg', `recipe_id=${createdMcpRecipe.id}`,
      '--tool-arg', 'servings=4',
    ]);
    const recListData = JSON.parse(rRecList.content[0].text);
    assert.equal(recListData.added_count, 2);
    // Vérifier parité directe en base / via Web API pour User B
    const bWebList = await sessB.req('/api/shopping-list');
    const bTom = bWebList.json.items.find((i) => i.name === 'Tomates');
    assert.equal(bTom.quantity, 600);
    assert.equal(bTom.unit, 'g');
    assert.equal(bTom.added_by_source, 'Claude');
    logOk('MCP add_recipe_to_list + parité DB/Web vérifiées');

    // Vérifier aussi /mcp avec header Authorization: Bearer <key>
    const bearerOut = execFileSync(
      'npx',
      [
        '-y', '@modelcontextprotocol/inspector', '--cli',
        `${FOOD_URL}/mcp`,
        '--transport', 'http',
        '--header', `Authorization: Bearer ${keyB.key}`,
        '--method', 'tools/list',
      ],
      { encoding: 'utf8', timeout: 60000 }
    );
    assert.ok(JSON.parse(bearerOut).tools.length === 8);
    logOk('MCP /mcp avec header Authorization: Bearer <key> OK');
  }

  // ── 8. Révocation de clé → refusée sur MCP (404 / 401) et REST (401) ──────
  console.log('\n8) Révocation de clé API (MCP URL 404, MCP Bearer 401, REST 401)');
  {
    const rev = await sessA.req(`/api/keys/${keyA.id}`, { method: 'DELETE' });
    assert.equal(rev.status, 200);

    const restRevoked = await fetch(`${FOOD_URL}/api/v1/shopping-list/items`, {
      headers: { Authorization: `Bearer ${keyA.key}` },
    });
    assert.equal(restRevoked.status, 401);

    const mcpUrlRevoked = await fetch(`${FOOD_URL}/mcp/${keyA.key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    assert.equal(mcpUrlRevoked.status, 404);

    const mcpBearerRevoked = await fetch(`${FOOD_URL}/mcp`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${keyA.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    assert.equal(mcpBearerRevoked.status, 401);

    logOk('Clé révoquée refusée : 401 sur REST, 404 sur /mcp/:key, 401 sur /mcp Bearer');
  }

  // ── 9. Validation OpenAPI 3.1 avec @redocly/cli lint ──────────────────────
  console.log('\n9) Validation de la spec OpenAPI 3.1 avec @redocly/cli lint');
  {
    const lintOut = execFileSync(
      'npx',
      ['-y', '@redocly/cli', 'lint', `${FOOD_URL}/api/v1/openapi.json`],
      { encoding: 'utf8', timeout: 60000 }
    );
    console.log(lintOut.trim().split('\n').map((l) => `     ${l}`).join('\n'));
    logOk('@redocly/cli lint passé sans erreur');
  }

  console.log('\n🎉 TOUS LES TESTS DE BOUT EN BOUT ONT RÉUSSI !\n');
}

try {
  await runTests();
} finally {
  cleanupTestUsers();
  console.log('🧹 Utilisateurs de test nettoyés dans grade et food.');
}
