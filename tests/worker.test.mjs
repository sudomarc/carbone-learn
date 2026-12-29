/* Régressions API — D1 simulée en mémoire, aucun réseau, aucun compte réel.
   Lancer : node --test tests/*.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../api/worker.js";

function fakeEnv() {
  const users = [], sessions = new Map(), progress = new Map(), attest = new Map();
  const stmt = (sql) => {
    let args = [];
    return {
      bind(...a) { args = a; return this; },
      async first() {
        if (sql.includes("FROM sessions")) {
          const u = users.find((x) => x.id === sessions.get(args[0]));
          return u ? { id: u.id, email: u.email, name: u.name } : null;
        }
        if (sql.includes("SELECT id FROM users")) {
          const u = users.find((x) => x.email === args[0]);
          return u ? { id: u.id } : null;
        }
        if (sql.includes("SELECT * FROM users")) return users.find((x) => x.email === args[0]) || null;
        if (sql.includes("FROM progress")) return progress.get(args[0]) || null;
        if (sql.includes("SELECT code FROM attestations")) {
          const c = [...attest].find(([, v]) => v.user_id === args[0]);
          return c ? { code: c[0] } : null;
        }
        if (sql.includes("FROM attestations")) {
          const a = attest.get(args[0]);
          if (!a) return null;
          const u = users.find((x) => x.id === a.user_id);
          return { code: args[0], course: a.course, issued_at: "2026-12-29", name: u.name };
        }
        return null;
      },
      async run() {
        if (sql.startsWith("INSERT INTO users")) {
          const id = users.length + 1;
          users.push({ id, email: args[0], name: args[1], salt: args[2], password_hash: args[3] });
          return { meta: { last_row_id: id } };
        }
        if (sql.startsWith("INSERT INTO sessions")) sessions.set(args[0], args[1]);
        if (sql.startsWith("INSERT INTO progress")) {
          progress.set(args[0], { lessons: args[1], challenges: args[2], notes: args[3] || "{}", favorites: args[4] || "[]" });
        }
        if (sql.startsWith("INSERT INTO attestations")) {
          if (attest.has(args[0])) throw new Error("UNIQUE constraint failed");
          attest.set(args[0], { user_id: args[1], course: "html-css" });
        }
        return {};
      },
      async all() { return { results: [] }; },
    };
  };
  return { DB: { prepare: stmt } };
}

async function call(env, method, path, body, token) {
  const r = await worker.fetch(new Request("http://local" + path, {
    method,
    headers: { "Content-Type": "application/json", Origin: "https://learn.carbone-tech.online",
      ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }), env);
  return { status: r.status, data: await r.json() };
}

const LESSONS = [
  "lecon-0-preparer-ton-espace-de-travail", "lecon-1-decouvrir-le-web",
  "lecon-2-structure-html", "lecon-3-textes-liens-images",
  "lecon-4-listes-formulaires", "lecon-5-premiers-styles-css",
  "lecon-6-modele-de-boite", "lecon-7-flexbox",
  "lecon-8-responsive-projet-final", "projet-cafe-etape-1-structure",
  "projet-cafe-etape-2-menu-horaires", "projet-cafe-etape-3-style-css",
  "projet-cafe-etape-4-formulaire-reservation",
];

test("13 chaînes quelconques ne donnent pas d'attestation", async () => {
  const env = fakeEnv();
  const junk = Array.from({ length: 13 }, (_, i) => "junk-" + i);
  const s = await call(env, "POST", "/api/signup",
    { name: "Test", email: "a@exemple.test", password: "secret1", lessons: junk, challenges: junk });
  assert.equal(s.status, 200);
  assert.deepEqual(s.data.progress.lessons, []);
  const a = await call(env, "POST", "/api/attestation", {}, s.data.token);
  assert.equal(a.status, 400);
});

test("les 13 vraies étapes donnent une attestation au code long", async () => {
  const env = fakeEnv();
  const s = await call(env, "POST", "/api/signup",
    { name: "Test", email: "b@exemple.test", password: "secret1", lessons: LESSONS, challenges: [] });
  const a = await call(env, "POST", "/api/attestation", {}, s.data.token);
  assert.equal(a.status, 200);
  assert.match(a.data.code, /^CL-[0-9A-F]{16}$/);
  const v = await call(env, "GET", "/api/attestation/" + a.data.code);
  assert.equal(v.status, 200);
  assert.match(v.data.note, /pas un diplôme/);
});

test("health n'expose pas le nombre d'utilisateurs", async () => {
  const env = fakeEnv();
  const h = await call(env, "GET", "/api/health");
  assert.equal(h.status, 200);
  assert.equal(h.data.users, undefined);
});

test("progression : types invalides et notes géantes rejetés/nettoyés", async () => {
  const env = fakeEnv();
  const s = await call(env, "POST", "/api/signup",
    { name: "Test", email: "c@exemple.test", password: "secret1", lessons: [], challenges: [] });
  const p = await call(env, "POST", "/api/progress",
    { lessons: "pas-un-tableau", challenges: [42, "titre"],
      notes: { "lecon-1-decouvrir-le-web": "x".repeat(200000), inconnu: "y" },
      favorites: ["<script>", "lecon-1-decouvrir-le-web"] }, s.data.token);
  assert.equal(p.status, 200);
  assert.deepEqual(p.data.progress.lessons, []);
  assert.deepEqual(p.data.progress.challenges, ["titre"]);
  assert.equal(p.data.progress.notes["lecon-1-decouvrir-le-web"].length, 5000);
  assert.equal(p.data.progress.notes.inconnu, undefined);
  assert.deepEqual(p.data.progress.favorites, ["lecon-1-decouvrir-le-web"]);
});

test("waitlist et signup valident l'email", async () => {
  const env = fakeEnv();
  assert.equal((await call(env, "POST", "/api/waitlist", { email: "pas-un-email", course: "js" })).status, 400);
  assert.equal((await call(env, "POST", "/api/signup",
    { name: "Test", email: "pas-un-email", password: "secret1" })).status, 400);
});
