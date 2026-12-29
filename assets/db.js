/* CARBONE Learn — base de données locale.
   Un seul fichier-base, dans le navigateur de l'élève (IndexedDB),
   qui se met à jour directement à chaque inscription, connexion et progrès.
   Aucun serveur séparé. Le compte vit sur cet appareil et ce navigateur ;
   l'export JSON permet de sauvegarder et de transférer son compte. */
(function () {
  var DB_NAME = "carbone-learn-db";
  var STORE = "users";
  var SESSION_KEY = "carbone-learn-session";
  var PROGRESS_KEY = "carbone-learn-progress-html-css";
  var CHALLENGE_KEY = "carbone-learn-atelier";

  function openDB() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "email" });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function tx(mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, mode);
        var store = t.objectStore(STORE);
        var out = fn(store);
        t.oncomplete = function () { resolve(out && out._value); };
        t.onerror = function () { reject(t.error); };
      });
    });
  }

  function getUser(email) {
    return tx("readonly", function (store) {
      var holder = {};
      var req = store.get(email);
      req.onsuccess = function () { holder._value = req.result || null; };
      return holder;
    });
  }

  function putUser(user) {
    return tx("readwrite", function (store) { store.put(user); return { _value: user }; });
  }

  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }
  /* PBKDF2 salé, comme le serveur. L'ancien SHA-256 simple (comptes et
     sauvegardes d'avant) reste vérifiable et est migré à la connexion. */
  function hashPassword(password, salt) {
    return crypto.subtle.importKey(
      "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]
    ).then(function (key) {
      return crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 100000, hash: "SHA-256" },
        key, 256);
    }).then(toHex);
  }
  function legacyHashPassword(password, salt) {
    var data = new TextEncoder().encode(salt + "::" + password);
    return crypto.subtle.digest("SHA-256", data).then(toHex);
  }

  function randomSalt() {
    var arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.prototype.map.call(arr, function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }

  function readLocal(key) {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { return []; }
  }
  function writeLocal(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
  }
  function merge(a, b) {
    var out = a.slice();
    b.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
    return out;
  }

  function currentEmail() {
    try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; }
  }

  /* Enregistre la progression locale dans le compte connecté.
     Appelé automatiquement à chaque défi réussi et leçon terminée. */
  function syncProgress() {
    cloudSync();
    var email = currentEmail();
    if (!email) return Promise.resolve(false);
    return getUser(email).then(function (user) {
      if (!user) return false;
      user.lessons = merge(user.lessons || [], readLocal(PROGRESS_KEY));
      user.challenges = merge(user.challenges || [], readLocal(CHALLENGE_KEY));
      user.updatedAt = new Date().toISOString();
      return putUser(user).then(function () { return true; });
    });
  }

  function applyToLocal(user) {
    writeLocal(PROGRESS_KEY, merge(readLocal(PROGRESS_KEY), user.lessons || []));
    writeLocal(CHALLENGE_KEY, merge(readLocal(CHALLENGE_KEY), user.challenges || []));
  }


  /* Le fichier-base dans le code : data/base.json, chargé au démarrage.
     Les comptes qu'il contient sont fusionnés dans la base locale,
     qui se met ensuite à jour directement à chaque progrès. */
  function loadSeedFile() {
    var script = document.querySelector('script[src*="assets/db.js"]');
    var base = script ? script.getAttribute("src").replace(/assets\/db\.js.*$/, "") : "";
    return fetch(base + "data/base.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.users)) return;
        return Promise.all(data.users.map(function (seedUser) {
          if (!seedUser.email || !seedUser.passwordHash || !seedUser.salt) return null;
          return getUser(seedUser.email).then(function (existing) {
            if (!existing) return putUser(seedUser);
            existing.lessons = merge(existing.lessons || [], seedUser.lessons || []);
            existing.challenges = merge(existing.challenges || [], seedUser.challenges || []);
            return putUser(existing);
          });
        }));
      })
      .catch(function () { /* hors ligne ou fichier absent : la base locale suffit */ });
  }
  loadSeedFile();

  function allUsers() {
    return tx("readonly", function (store) {
      var holder = {};
      var req = store.getAll();
      req.onsuccess = function () { holder._value = req.result || []; };
      return holder;
    });
  }


  /* --- Serveur gratuit Cloudflare (Worker + D1) : comptes synchronisés.
     Le local reste la copie de travail hors-ligne ; le serveur suit
     l'élève sur n'importe quel appareil. --- */
  var API = "https://carbone-learn-api.elom-karl-patrick.workers.dev";
  var TOKEN_KEY = "carbone-learn-cloud-token";
  function cloudToken() { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } }
  function apiCall(path, options) {
    options = options || {};
    var headers = { "Content-Type": "application/json" };
    var t = cloudToken();
    if (t) headers.Authorization = "Bearer " + t;
    var controller = window.AbortController ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 10000) : null;
    return fetch(API + path, {
      method: options.method || "GET", headers: headers,
      signal: controller ? controller.signal : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.json().then(function (data) {
        if (!r.ok) throw new Error(data.error || "Erreur serveur.");
        return data;
      });
    });
  }
  function applyCloudProgress(progress) {
    if (!progress) return;
    writeLocal(PROGRESS_KEY, merge(readLocal(PROGRESS_KEY), progress.lessons || []));
    writeLocal(CHALLENGE_KEY, merge(readLocal(CHALLENGE_KEY), progress.challenges || []));
    try {
      var notes = JSON.parse(localStorage.getItem("carbone-learn-notes") || "{}");
      Object.assign(notes, progress.notes || {});
      localStorage.setItem("carbone-learn-notes", JSON.stringify(notes));
      var favs = JSON.parse(localStorage.getItem("carbone-learn-favorites") || "[]");
      localStorage.setItem("carbone-learn-favorites",
        JSON.stringify(merge(favs, progress.favorites || [])));
    } catch (e) {}
  }
  function cloudSync() {
    if (!cloudToken()) return Promise.resolve(false);
    var notes = {}, favs = [];
    try {
      notes = JSON.parse(localStorage.getItem("carbone-learn-notes") || "{}");
      favs = JSON.parse(localStorage.getItem("carbone-learn-favorites") || "[]");
    } catch (e) {}
    return apiCall("/api/progress", { method: "POST", body: {
      lessons: readLocal(PROGRESS_KEY), challenges: readLocal(CHALLENGE_KEY),
      notes: notes, favorites: favs
    }}).then(function (data) { applyCloudProgress(data.progress); return true; })
      .catch(function (err) {
        /* Session expirée (90 jours) : oublier le token pour que les pages
           proposent une vraie reconnexion au lieu d'échouer en silence. */
        if (/Non connecté/.test(err.message)) {
          try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
        }
        return false;
      });
  }

  window.CARBONE_DB = {
    currentEmail: currentEmail,
    syncProgress: syncProgress,

    signup: function (name, email, password) {
      email = email.trim().toLowerCase();
      var localSignup = this._localSignup.bind(this);
      return apiCall("/api/signup", { method: "POST", body: {
        name: name, email: email, password: password,
        lessons: readLocal(PROGRESS_KEY), challenges: readLocal(CHALLENGE_KEY)
      }}).then(function (data) {
        try {
          localStorage.setItem(TOKEN_KEY, data.token);
          localStorage.setItem(SESSION_KEY, email);
        } catch (e) {}
        applyCloudProgress(data.progress);
        return localSignup(name, email, password).catch(function () {
          return { name: data.user.name, email: data.user.email };
        });
      }).catch(function (err) {
        if (/existe déjà/.test(err.message)) throw err;
        return localSignup(name, email, password);
      });
    },

    _localSignup: function (name, email, password) {
      email = email.trim().toLowerCase();
      return getUser(email).then(function (existing) {
        if (existing) throw new Error("Un compte existe déjà avec cet email sur cet appareil. Connecte-toi.");
        var salt = randomSalt();
        return hashPassword(password, salt).then(function (hash) {
          var user = {
            email: email,
            name: name.trim(),
            salt: salt,
            passwordHash: hash,
            hashAlgo: "pbkdf2-100k",
            lessons: readLocal(PROGRESS_KEY),
            challenges: readLocal(CHALLENGE_KEY),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          return putUser(user).then(function () {
            try { localStorage.setItem(SESSION_KEY, email); } catch (e) {}
            return user;
          });
        });
      });
    },

    login: function (email, password) {
      email = email.trim().toLowerCase();
      var localLogin = this._localLogin.bind(this);
      return apiCall("/api/login", { method: "POST", body: { email: email, password: password } })
        .then(function (data) {
          try {
            localStorage.setItem(TOKEN_KEY, data.token);
            localStorage.setItem(SESSION_KEY, email);
          } catch (e) {}
          applyCloudProgress(data.progress);
          return cloudSync().then(function () {
            return { name: data.user.name, email: data.user.email };
          });
        })
        .catch(function (err) {
          if (/Aucun compte/.test(err.message)) {
            /* Compte créé hors-ligne sur cet appareil : le créer maintenant
               sur le serveur pour que la synchronisation commence vraiment. */
            return localLogin(email, password).then(function (user) {
              return apiCall("/api/signup", { method: "POST", body: {
                name: user.name, email: email, password: password,
                lessons: readLocal(PROGRESS_KEY), challenges: readLocal(CHALLENGE_KEY)
              }}).then(function (data) {
                try { localStorage.setItem(TOKEN_KEY, data.token); } catch (e) {}
                applyCloudProgress(data.progress);
                return cloudSync().then(function () { return user; });
              }).catch(function () { return user; });
            }).catch(function () { throw err; });
          }
          if (/incorrect/.test(err.message)) {
            return localLogin(email, password).catch(function () { throw err; });
          }
          return localLogin(email, password);
        });
    },

    _localLogin: function (email, password) {
      email = email.trim().toLowerCase();
      return getUser(email).then(function (user) {
        if (!user) throw new Error("Aucun compte avec cet email sur cet appareil. Crée ton compte d’abord.");
        var verify = user.hashAlgo === "pbkdf2-100k"
          ? hashPassword(password, user.salt)
          : legacyHashPassword(password, user.salt);
        return verify.then(function (hash) {
          if (hash !== user.passwordHash) throw new Error("Mot de passe incorrect. Réessaie doucement.");
          try { localStorage.setItem(SESSION_KEY, email); } catch (e) {}
          applyToLocal(user);
          var upgrade = user.hashAlgo === "pbkdf2-100k" ? Promise.resolve(user)
            : hashPassword(password, user.salt).then(function (h) {
                user.passwordHash = h; user.hashAlgo = "pbkdf2-100k";
                return putUser(user).then(function () { return user; });
              });
          return upgrade.then(function () {
            return syncProgress().then(function () { return user; });
          });
        });
      });
    },

    logout: function () {
      try {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(TOKEN_KEY);
      } catch (e) {}
    },

    cloudSync: cloudSync,
    apiCall: apiCall,
    isCloudConnected: function () { return !!cloudToken(); },

    me: function () {
      var email = currentEmail();
      if (!email) return Promise.resolve(null);
      return getUser(email);
    },

    exportBaseFile: function () {
      return allUsers().then(function (users) {
        return JSON.stringify({
          app: "carbone-learn",
          version: 1,
          exportedAt: new Date().toISOString(),
          users: users
        }, null, 2);
      });
    },

    exportAccount: function () {
      return this.me().then(function (user) {
        if (!user) throw new Error("Connecte-toi d’abord pour exporter ton compte.");
        return JSON.stringify(user, null, 2);
      });
    },

    importAccount: function (json, force) {
      var user;
      try { user = JSON.parse(json); } catch (e) { throw new Error("Ce fichier n’est pas une sauvegarde CARBONE Learn valide."); }
      if (!user.email || !user.passwordHash || !user.salt) {
        throw new Error("Ce fichier n’est pas une sauvegarde CARBONE Learn valide.");
      }
      user.email = String(user.email).trim().toLowerCase();
      return getUser(user.email).then(function (existing) {
        if (existing && !force) {
          var err = new Error("Un compte avec cet email existe déjà sur cet appareil.");
          err.code = "exists";
          throw err;
        }
        return putUser(user).then(function () { return user; });
      });
    }
  };

  /* Mise à jour directe du fichier-base à chaque progrès */
  document.addEventListener("carbone-challenge-passed", function () {
    setTimeout(syncProgress, 100);
  });
})();
