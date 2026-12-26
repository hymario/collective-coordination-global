// Open Agora v2 — local-first ledger with phone signatures.
// Every action is signed with a private key that stays on the device.
// The shared server is a simple board: it shows records, it cannot forge them.
(function (global) {
  "use strict";
  const LS_LEDGER = "cc_global_ledger_v1";
  const LS_PRIV_FALLBACK = "cc_global_privkeys_v1"; // only if there is no IndexedDB
  const ALG = { name: "ECDSA", namedCurve: "P-256" };
  const SIGN_ALG = { name: "ECDSA", hash: "SHA-256" };

  // ---------- helpers ----------
  function canonical(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
    return "{" + Object.keys(v).sort()
      .map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
  }
  function b64url(buf) {
    const bytes = new Uint8Array(buf);
    let s = "";
    bytes.forEach((b) => { s += String.fromCharCode(b); });
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64url(str) {
    const s = String(str).replace(/-/g, "+").replace(/_/g, "/");
    const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
    const bin = atob(s + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }
  // Old Node (tests) has no btoa/atob — Buffer fallback.
  if (typeof btoa === "undefined" && typeof Buffer !== "undefined") {
    global.btoa = (s) => Buffer.from(s, "binary").toString("base64");
    global.atob = (s) => Buffer.from(s, "base64").toString("binary");
  }
  function subtle() {
    const c = global.crypto || (typeof require !== "undefined" ? require("crypto").webcrypto : null);
    if (!c || !c.subtle) throw new Error("WebCrypto is not supported on this device/browser.");
    return c.subtle;
  }
  function uid() {
    return "rec-" + Date.now().toString(36) + "-" +
      Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  }
  function signedContent(rec) {
    return canonical({
      id: rec.id, type: rec.type, payload: rec.payload,
      author: rec.author, authorPublicKey: rec.authorPublicKey, timestamp: rec.timestamp
    });
  }

  // ---------- ledger storage (localStorage or memory in tests) ----------
  const memoryStore = {};
  const store = {
    get(k) {
      try { return global.localStorage ? global.localStorage.getItem(k) : (memoryStore[k] || null); }
      catch (e) { return memoryStore[k] || null; }
    },
    set(k, v) {
      try { if (global.localStorage) global.localStorage.setItem(k, v); else memoryStore[k] = v; }
      catch (e) { memoryStore[k] = v; }
    }
  };
  function loadLedger() {
    try {
      const raw = store.get(LS_LEDGER);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.records)) {
          d.pending = Array.isArray(d.pending) ? d.pending : [];
          d.serverUrl = String(d.serverUrl || "");
          d.lastSeq = Number(d.lastSeq) || 0;
          d.publicKeys = d.publicKeys || {};
          return d;
        }
      }
    } catch (e) { /* corrupted -> clean start */ }
    return { records: [], pending: [], serverUrl: "", lastSeq: 0, publicKeys: {} };
  }
  let L = loadLedger();
  function persist() { store.set(LS_LEDGER, JSON.stringify(L)); }

  // ---------- keys: IndexedDB (non-extractable) with fallback ----------
  function idb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) return reject(new Error("no-idb"));
      const req = global.indexedDB.open("cc_global_keys_v1", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("keys");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbGet(username) {
    const db = await idb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("keys", "readonly").objectStore("keys").get(username);
      tx.onsuccess = () => resolve(tx.result || null);
      tx.onerror = () => reject(tx.error);
    });
  }
  async function idbPut(username, keyPair) {
    const db = await idb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("keys", "readwrite").objectStore("keys").put(keyPair, username);
      tx.onsuccess = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }
  const keyCache = {}; // username -> {privateKey, publicKeyJwk}
  async function ensureKeys(username) {
    username = String(username || "").trim().toLowerCase();
    if (!username) throw new Error("Missing username for keys.");
    if (keyCache[username]) return keyCache[username];
    // 1) IndexedDB: non-extractable private key, never leaves the device.
    try {
      const existing = await idbGet(username);
      if (existing && existing.privateKey && existing.publicKey) {
        const jwk = await subtle().exportKey("jwk", existing.publicKey);
        keyCache[username] = { privateKey: existing.privateKey, publicKeyJwk: cleanJwk(jwk) };
        L.publicKeys[username] = keyCache[username].publicKeyJwk; persist();
        return keyCache[username];
      }
      const pair = await subtle().generateKey(ALG, false, ["sign", "verify"]);
      // The public key must be exportable: rebuild a pair where only the private
      // is kept non-extractable via IndexedDB CryptoKey storage.
      const jwk = await subtle().exportKey("jwk", pair.publicKey);
      await idbPut(username, pair);
      keyCache[username] = { privateKey: pair.privateKey, publicKeyJwk: cleanJwk(jwk) };
      L.publicKeys[username] = keyCache[username].publicKeyJwk; persist();
      return keyCache[username];
    } catch (e) { /* fallback below */ }
    // 2) Fallback (old browser / tests): JWK in this device’s localStorage.
    let priv = {};
    try { priv = JSON.parse(store.get(LS_PRIV_FALLBACK) || "{}"); } catch (e) { priv = {}; }
    if (priv[username]) {
      const privateKey = await subtle().importKey("jwk", priv[username], ALG, false, ["sign"]);
      const jwk = L.publicKeys[username];
      if (jwk) {
        keyCache[username] = { privateKey, publicKeyJwk: jwk };
        return keyCache[username];
      }
    }
    const pair = await subtle().generateKey(ALG, true, ["sign", "verify"]);
    priv[username] = await subtle().exportKey("jwk", pair.privateKey);
    store.set(LS_PRIV_FALLBACK, JSON.stringify(priv));
    const jwk = cleanJwk(await subtle().exportKey("jwk", pair.publicKey));
    L.publicKeys[username] = jwk; persist();
    keyCache[username] = { privateKey: pair.privateKey, publicKeyJwk: jwk };
    return keyCache[username];
  }
  function cleanJwk(jwk) {
    return { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y };
  }
  async function fingerprint(jwk) {
    if (!jwk) return "";
    const digest = await subtle().digest("SHA-256",
      new TextEncoder().encode(canonical(cleanJwk(jwk))));
    return b64url(digest).slice(0, 16);
  }

  // ---------- signing / verification ----------
  async function createRecord(username, type, payload) {
    const keys = await ensureKeys(username);
    const rec = {
      id: uid(), type: String(type), payload: payload || {},
      author: String(username).trim().toLowerCase(),
      authorPublicKey: keys.publicKeyJwk, timestamp: Date.now()
    };
    const sig = await subtle().sign(SIGN_ALG, keys.privateKey,
      new TextEncoder().encode(signedContent(rec)));
    rec.signature = b64url(sig);
    return rec;
  }
  async function verifyRecord(rec) {
    try {
      if (!rec || !rec.id || !rec.type || !rec.author || !rec.authorPublicKey || !rec.signature)
        return false;
      const pub = await subtle().importKey("jwk", cleanJwk(rec.authorPublicKey), ALG, false, ["verify"]);
      return await subtle().verify(SIGN_ALG, pub, unb64url(rec.signature),
        new TextEncoder().encode(signedContent(rec)));
    } catch (e) { return false; }
  }

  // ---------- local ledger / outbox ----------
  function hasRecord(id) { return L.records.some((r) => r.id === id); }
  function appendLocal(rec) {
    if (!hasRecord(rec.id)) L.records.push(rec);
    if (!L.pending.includes(rec.id)) L.pending.push(rec.id);
    persist();
    return rec;
  }
  async function record(username, type, payload) {
    const rec = await createRecord(username, type, payload);
    return appendLocal(rec);
  }
  function pendingRecords() {
    return L.pending.map((id) => L.records.find((r) => r.id === id)).filter(Boolean);
  }
  function status() {
    return {
      serverUrl: L.serverUrl, pending: L.pending.length,
      total: L.records.length, lastSeq: L.lastSeq,
      online: typeof navigator === "undefined" ? true : navigator.onLine !== false
    };
  }
  function setServerUrl(url) {
    L.serverUrl = String(url || "").trim().replace(/\/+$/, "");
    persist();
    return L.serverUrl;
  }

  // ---------- sync with shared server ----------
  // Returns {ok, sent, received:[new verified records], error}
  async function sync(fetchFn) {
    const doFetch = fetchFn || global.fetch;
    if (!L.serverUrl) return { ok: false, local: true, sent: 0, received: [] };
    if (!doFetch) return { ok: false, error: "no-fetch", sent: 0, received: [] };
    let sent = 0;
    const pending = pendingRecords();
    if (pending.length) {
      const res = await doFetch(L.serverUrl + "/sync", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ records: pending })
      });
      if (!res.ok) throw new Error("Server sync HTTP " + res.status);
      const data = await res.json();
      const accepted = new Set(data.accepted || []);
      const rejected = new Set(data.rejected || []); // invalid signature/rule: will never be accepted
      L.pending = L.pending.filter((id) => !accepted.has(id) && !rejected.has(id));
      sent = accepted.size;
      persist();
    }
    const res2 = await doFetch(L.serverUrl + "/records?since=" + encodeURIComponent(L.lastSeq));
    if (!res2.ok) throw new Error("Server records HTTP " + res2.status);
    const data2 = await res2.json();
    const received = [];
    for (const rec of data2.records || []) {
      if (hasRecord(rec.id)) continue;
      if (await verifyRecord(rec)) { L.records.push(rec); received.push(rec); }
      // Invalid signature -> ignored. The server cannot forge.
    }
    if (typeof data2.seq === "number") L.lastSeq = data2.seq;
    persist();
    return { ok: true, sent, received };
  }

  const api = {
    canonical, signedContent, ensureKeys, fingerprint, createRecord, verifyRecord,
    record, appendLocal, pendingRecords, status, setServerUrl, sync,
    records: () => L.records.slice(),
    publicKeyOf: (u) => L.publicKeys[String(u || "").toLowerCase()] || null,
    _resetForTests: () => { L = { records: [], pending: [], serverUrl: "", lastSeq: 0, publicKeys: {} }; persist(); }
  };
  global.CCLedger = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
