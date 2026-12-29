/* CARBONE Learn API — Cloudflare Worker + D1 (plan gratuit).
   Déploiement MANUEL uniquement, jamais automatique (règle de Patrick).
   Comptes synchronisés, progression, attestation vérifiable,
   questions modérées, liste d’attente. Mots de passe : PBKDF2 salé. */

const ALLOWED_ORIGINS = [
  "https://learn.carbone-tech.online",
];

/* Listes fermées : la progression acceptée par le serveur ne peut contenir
   que les vraies étapes et les vrais défis du cours. Sans cela, 13 chaînes
   quelconques suffisaient à obtenir une attestation vérifiable. */
const LESSONS = [
  "lecon-0-preparer-ton-espace-de-travail", "lecon-1-decouvrir-le-web",
  "lecon-2-structure-html", "lecon-3-textes-liens-images",
  "lecon-4-listes-formulaires", "lecon-5-premiers-styles-css",
  "lecon-6-modele-de-boite", "lecon-7-flexbox",
  "lecon-8-responsive-projet-final", "projet-cafe-etape-1-structure",
  "projet-cafe-etape-2-menu-horaires", "projet-cafe-etape-3-style-css",
  "projet-cafe-etape-4-formulaire-reservation",
];
const CHALLENGES = [
  "premiere-page", "titre", "structure", "lien-image", "liste", "formulaire",
  "css-couleurs", "boite", "flexbox", "responsive", "page-finale",
  "cafe-structure", "cartes", "cafe-style", "reservation",
];
function cleanList(value, allowed) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((x) => allowed.includes(x)))];
}
function cleanNotes(value) {
  const out = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [k, v] of Object.entries(value)) {
    if (LESSONS.includes(k) && typeof v === "string") out[k] = v.slice(0, 5000);
  }
  return out;
}
function validEmail(email) {
  return typeof email === "string" && email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cors(request) {
  const origin = request.headers.get("Origin") || "";
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}
function json(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...cors(request) },
  });
}
function hex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomHex(bytes = 32) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return hex(a.buffer);
}
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 100000, hash: "SHA-256" },
    key, 256);
  return hex(bits);
}
async function sha256(text) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}
function merge(a, b) {
  const out = [...(a || [])];
  for (const x of b || []) if (!out.includes(x)) out.push(x);
  return out;
}
async function currentUser(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const tokenHash = await sha256(auth.slice(7));
  const row = await env.DB.prepare(
    "SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > datetime('now')"
  ).bind(tokenHash).first();
  return row || null;
}
async function createSession(env, userId) {
  const token = randomHex(32);
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+90 days'))"
  ).bind(await sha256(token), userId).run();
  return token;
}
async function getProgress(env, userId) {
  const row = await env.DB.prepare(
    "SELECT lessons, challenges, notes, favorites FROM progress WHERE user_id = ?"
  ).bind(userId).first();
  if (!row) return { lessons: [], challenges: [], notes: {}, favorites: [] };
  return {
    lessons: JSON.parse(row.lessons || "[]"),
    challenges: JSON.parse(row.challenges || "[]"),
    notes: JSON.parse(row.notes || "{}"),
    favorites: JSON.parse(row.favorites || "[]"),
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === "OPTIONS") return new Response(null, { headers: cors(request) });

    try {
      const length = Number(request.headers.get("Content-Length") || 0);
      if (length > 65536) return json(request, { error: "Requête trop grande." }, 413);
      if (path === "/api/health") {
        return json(request, { ok: true, service: "carbone-learn-api" });
      }

      if (path === "/api/signup" && request.method === "POST") {
        const { name, email, password, lessons, challenges } = await request.json();
        const cleanName = typeof name === "string" ? name.trim().slice(0, 80) : "";
        if (!cleanName || !validEmail(String(email || "").trim().toLowerCase()) ||
            typeof password !== "string" || password.length < 6 || password.length > 200)
          return json(request, { error: "Nom, email et mot de passe (6 caractères minimum) requis." }, 400);
        const cleanEmail = String(email).trim().toLowerCase();
        const cleanLessons = cleanList(lessons, LESSONS);
        const cleanChallenges = cleanList(challenges, CHALLENGES);
        const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(cleanEmail).first();
        if (existing) return json(request, { error: "Un compte existe déjà avec cet email. Connecte-toi." }, 409);
        const salt = randomHex(16);
        const hash = await hashPassword(password, salt);
        const res = await env.DB.prepare(
          "INSERT INTO users (email, name, salt, password_hash) VALUES (?, ?, ?, ?)"
        ).bind(cleanEmail, cleanName, salt, hash).run();
        const userId = res.meta.last_row_id;
        await env.DB.prepare(
          "INSERT INTO progress (user_id, lessons, challenges) VALUES (?, ?, ?)"
        ).bind(userId, JSON.stringify(cleanLessons), JSON.stringify(cleanChallenges)).run();
        const token = await createSession(env, userId);
        return json(request, { token, user: { name: cleanName, email: cleanEmail },
          progress: { lessons: cleanLessons, challenges: cleanChallenges, notes: {}, favorites: [] } });
      }

      if (path === "/api/login" && request.method === "POST") {
        const { email, password } = await request.json();
        const cleanEmail = String(email || "").trim().toLowerCase();
        const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(cleanEmail).first();
        if (!user) return json(request, { error: "Aucun compte avec cet email. Crée ton compte d’abord." }, 404);
        const hash = await hashPassword(String(password || ""), user.salt);
        if (hash !== user.password_hash) return json(request, { error: "Mot de passe incorrect. Réessaie doucement." }, 401);
        const token = await createSession(env, user.id);
        return json(request, { token, user: { name: user.name, email: user.email },
          progress: await getProgress(env, user.id) });
      }

      if (path === "/api/me" && request.method === "GET") {
        const user = await currentUser(request, env);
        if (!user) return json(request, { error: "Non connecté." }, 401);
        return json(request, { user: { name: user.name, email: user.email },
          progress: await getProgress(env, user.id) });
      }

      if (path === "/api/progress" && request.method === "POST") {
        const user = await currentUser(request, env);
        if (!user) return json(request, { error: "Non connecté." }, 401);
        const body = await request.json();
        const current = await getProgress(env, user.id);
        const merged = {
          lessons: merge(cleanList(current.lessons, LESSONS), cleanList(body.lessons, LESSONS)),
          challenges: merge(cleanList(current.challenges, CHALLENGES), cleanList(body.challenges, CHALLENGES)),
          notes: { ...cleanNotes(current.notes), ...cleanNotes(body.notes) },
          favorites: merge(cleanList(current.favorites, LESSONS), cleanList(body.favorites, LESSONS)),
        };
        await env.DB.prepare(
          `INSERT INTO progress (user_id, lessons, challenges, notes, favorites, updated_at)
           VALUES (?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(user_id) DO UPDATE SET lessons=excluded.lessons, challenges=excluded.challenges,
             notes=excluded.notes, favorites=excluded.favorites, updated_at=datetime('now')`
        ).bind(user.id, JSON.stringify(merged.lessons), JSON.stringify(merged.challenges),
          JSON.stringify(merged.notes), JSON.stringify(merged.favorites)).run();
        await env.DB.prepare(
          "INSERT INTO events (user_id, kind, detail) VALUES (?, 'progress', ?)"
        ).bind(user.id, JSON.stringify({ lessons: merged.lessons.length, challenges: merged.challenges.length })).run();
        return json(request, { ok: true, progress: merged });
      }

      if (path === "/api/attestation" && request.method === "POST") {
        const user = await currentUser(request, env);
        if (!user) return json(request, { error: "Non connecté." }, 401);
        const progress = await getProgress(env, user.id);
        const doneLessons = cleanList(progress.lessons, LESSONS);
        if (doneLessons.length < LESSONS.length)
          return json(request, { error: "Le cours n’est pas encore terminé (" + doneLessons.length + "/" + LESSONS.length + " étapes)." }, 400);
        let row = await env.DB.prepare("SELECT code FROM attestations WHERE user_id = ?").bind(user.id).first();
        if (!row) {
          for (let attempt = 0; attempt < 3 && !row; attempt++) {
            const code = "CL-" + randomHex(8).toUpperCase();
            try {
              await env.DB.prepare(
                "INSERT INTO attestations (code, user_id, course) VALUES (?, ?, 'html-css')"
              ).bind(code, user.id).run();
              row = { code };
            } catch (e) { /* collision de code : on réessaie */ }
          }
          if (!row) return json(request, { error: "Erreur serveur. Réessaie dans un moment." }, 500);
        }
        return json(request, { code: row.code, name: user.name, course: "HTML et CSS : créer tes premières pages web" });
      }

      if (path.startsWith("/api/attestation/") && request.method === "GET") {
        const code = decodeURIComponent(path.slice("/api/attestation/".length)).toUpperCase();
        const row = await env.DB.prepare(
          `SELECT a.code, a.course, a.issued_at, u.name FROM attestations a
           JOIN users u ON u.id = a.user_id WHERE a.code = ?`
        ).bind(code).first();
        if (!row) return json(request, { error: "Attestation introuvable. Vérifie le code." }, 404);
        return json(request, { code: row.code, name: row.name,
          course: "HTML et CSS : créer tes premières pages web", issued_at: row.issued_at,
          note: "Attestation de fin de cours CARBONE Learn. Ce n’est pas un diplôme d’État." });
      }

      if (path === "/api/questions" && request.method === "POST") {
        const user = await currentUser(request, env);
        if (!user) return json(request, { error: "Connecte-toi pour poser une question." }, 401);
        const { lesson, question } = await request.json();
        if (!question || String(question).trim().length < 5)
          return json(request, { error: "Écris ta question en quelques mots." }, 400);
        await env.DB.prepare(
          "INSERT INTO questions (user_id, lesson, question, status) VALUES (?, ?, ?, 'pending')"
        ).bind(user.id, LESSONS.includes(lesson) ? lesson : "", String(question).trim().slice(0, 1000)).run();
        return json(request, { ok: true, message: "Question reçue. Elle apparaîtra après modération, avec la réponse." });
      }

      if (path === "/api/questions" && request.method === "GET") {
        const lesson = url.searchParams.get("lesson") || "";
        const { results } = await env.DB.prepare(
          `SELECT q.lesson, q.question, q.answer, u.name FROM questions q
           JOIN users u ON u.id = q.user_id
           WHERE q.status = 'approved' AND (? = '' OR q.lesson = ?)
           ORDER BY q.id DESC LIMIT 50`
        ).bind(lesson, lesson).all();
        return json(request, { questions: results });
      }

      if (path === "/api/waitlist" && request.method === "POST") {
        const { email, course } = await request.json();
        const cleanEmail = String(email || "").trim().toLowerCase();
        if (!validEmail(cleanEmail) || typeof course !== "string" || !course.trim() || course.length > 60)
          return json(request, { error: "Email et cours requis." }, 400);
        await env.DB.prepare(
          "INSERT OR IGNORE INTO waitlist (email, course) VALUES (?, ?)"
        ).bind(cleanEmail, course.trim()).run();
        return json(request, { ok: true, message: "Tu es sur la liste. On te préviendra quand le cours sera prêt." });
      }

      return json(request, { error: "Route introuvable." }, 404);
    } catch (e) {
      return json(request, { error: "Erreur serveur. Réessaie dans un moment." }, 500);
    }
  },
};
