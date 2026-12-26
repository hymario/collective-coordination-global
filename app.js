// Collective Coordination Global / Open Agora v2 — standalone PWA (vanilla JS)
// Global edition: English by default, i18n main UI (i18n.js), 100% of Earth.
// Local-first: data on the phone, signed records (ledger.js), sync to a shared
// server when one is set (Settings inside Profile). No server: fully local.
// NOT DEPLOYED YET: no live URL; the QR on Home is a text placeholder.
"use strict";

// World population denominator: UN estimate ~8.1-8.2 billion (2024-2026).
// This is an estimate and will be updated as UN figures change — see README.
const DENOMINATOR = 8100000000;
const LS_KEY = "cc_global_state_v1"; // separate from the Greek edition (cc_state_v1)
const SESSION_KEY = "cc_global_session_active_v1"; // sessionStorage marker for "remember me = off"
const PROJECT_FREQUENCIES = ["one-off", "per month", "per year"];
const MODERATOR_USERNAMES = ["catscene13"]; // mario, no email
const MODERATOR_NAMES = ["mario", "μάριο"];
const QR_TEXT = "Collective Coordination Global"; // placeholder until deployed
const DEFAULT_COUNTRY = "Other / not listed";
// Profile-photo & project-attachment limits (localStorage)
const PROFILE_PHOTO_MAX_DIM = 256;
const PROFILE_PHOTO_MAX_BYTES = 150 * 1024;
const PROJECT_ATTACHMENT_MAX_FILES = 6;
const PROJECT_PDF_MAX_BYTES = 2 * 1024 * 1024;      // per PDF (localStorage)
const PROJECT_IMAGE_RAW_MAX_BYTES = 12 * 1024 * 1024;
const PROJECT_IMAGE_STORED_MAX_BYTES = 600 * 1024;  // after compression
const PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES = 3 * 1024 * 1024;

// Milestones towards 100% of Earth (connected people).
const MILESTONES = [1, 100, 10000, 1000000, 81000000, 810000000, 4050000000, DENOMINATOR];

// Continents: [name, population estimate ~2024-2026]. Estimates, updated with
// the denominator. Antarctica has no permanent population (research stations).
const CONTINENTS = [
  ["Asia", 4780000000], ["Africa", 1490000000], ["Europe", 745000000],
  ["North America", 600000000], ["South America", 435000000],
  ["Oceania", 46000000], ["Antarctica", 0]
];

// Countries: [name, population estimate ~2024, lat, lon, continent].
// A basic list of large countries (estimates, rounded) + Greece + a remainder
// bucket so every citizen can pick something. Connection % per country is
// based on the country declared in the profile.
const COUNTRIES = [
  ["India",1450000000,21.1,78.9,"Asia"],["China",1418000000,35.9,104.2,"Asia"],
  ["United States",340000000,39.8,-98.6,"North America"],["Indonesia",283000000,-2.2,118.0,"Asia"],
  ["Pakistan",251000000,29.9,69.3,"Asia"],["Nigeria",232000000,9.1,8.7,"Africa"],
  ["Brazil",216000000,-10.8,-52.9,"South America"],["Bangladesh",173000000,23.7,90.4,"Asia"],
  ["Russia",144000000,60.0,90.0,"Europe"],["Mexico",130000000,23.9,-102.6,"North America"],
  ["Ethiopia",129000000,9.1,40.5,"Africa"],["Japan",124000000,36.2,138.3,"Asia"],
  ["Egypt",116000000,26.8,30.8,"Africa"],["Philippines",115000000,12.9,121.8,"Asia"],
  ["DR Congo",105000000,-2.9,23.3,"Africa"],["Vietnam",101000000,14.1,108.3,"Asia"],
  ["Iran",91000000,32.4,53.7,"Asia"],["Turkey",87000000,39.0,35.2,"Asia"],
  ["Germany",84000000,51.1,10.4,"Europe"],["Thailand",71000000,15.9,101.0,"Asia"],
  ["United Kingdom",68000000,54.0,-2.5,"Europe"],["Tanzania",67000000,-6.4,34.9,"Africa"],
  ["France",66000000,46.6,2.5,"Europe"],["South Africa",63000000,-29.0,25.0,"Africa"],
  ["Italy",59000000,42.8,12.8,"Europe"],["Kenya",56000000,0.5,37.9,"Africa"],
  ["Myanmar",54000000,21.9,96.0,"Asia"],["Colombia",52000000,3.4,-73.1,"South America"],
  ["Sudan",50000000,15.6,30.0,"Africa"],["Spain",48000000,40.2,-3.6,"Europe"],
  ["Argentina",46000000,-38.4,-63.6,"South America"],["Algeria",46000000,28.0,2.0,"Africa"],
  ["Iraq",45000000,33.2,43.7,"Asia"],["Afghanistan",42000000,33.9,67.7,"Asia"],
  ["Canada",41000000,57.0,-102.0,"North America"],["Ukraine",38000000,48.4,31.2,"Europe"],
  ["Morocco",38000000,31.8,-6.0,"Africa"],["Poland",37000000,51.9,19.1,"Europe"],
  ["Saudi Arabia",34000000,24.6,45.1,"Asia"],["Peru",34000000,-9.2,-75.0,"South America"],
  ["Malaysia",34000000,4.2,102.0,"Asia"],["Australia",26000000,-25.0,134.0,"Oceania"],
  ["Chile",19000000,-33.5,-70.7,"South America"],["Netherlands",18000000,52.2,5.3,"Europe"],
  ["Sweden",11000000,62.0,15.0,"Europe"],["Greece",10400000,39.1,22.0,"Europe"],
  ["Portugal",10400000,39.6,-8.0,"Europe"],
  ["Other / not listed",1327200000,0,0,"Other"]
];

function seedState() {
  return {
    user: null, // {name,username,country,connected,skills[],degrees[],guardianVolunteer}
    rememberMe: true, // stay signed in on this device (default); false = this browser session only
    connections: [], // [{username,name,country,ts}] local connections (demo)
    goals: [
      { id: "g-spread", title: "Spread the platform",
        desc: "First goal: connect 100% of Earth. Coordination first, then the work. The more of us connect, the easier it gets for everyone else.",
        supporters: [], createdBy: "system", ts: Date.now() },
      { id: "g-hunger", title: "End hunger",
        desc: "First social goal: nobody goes hungry. We start from the basics of survival, with projects each person approves individually.",
        supporters: [], createdBy: "system", ts: Date.now() }
    ],
    projects: [
      { id: "p-example", goalId: "g-hunger", title: "Example: 1,000 meals for people who are hungry",
        desc: "Example project to see how it works: equal contribution of 1€, activation when the cost is covered by those who agree.",
        cost: 1000, perPerson: 1, frequency: "one-off", agree: [], disagree: [],
        createdBy: "system", example: true, ts: Date.now() }
    ],
    comments: [], // [{id,goalId,projectId|null,text,mentions[],authorName,authorUsername,ts}] goal or project comments
    notifications: [], // [{id,toUser,commentId,goalId,projectId,fromUser,fromName,text,ts,read}] @username mentions
    accounts: [], // [{id,username,passHash,name,country,knowsNames[],vouches:[{byUser,byName,status,ts}],skills,degrees,guardianVolunteer,connected}]
    messages: [], // [{id,fromUser,toUser,text,ts}]
    recoveries: [], // [{id,oldUser,newUser,confirmations:[username],status,ts}]
    announcements: [], // [{id,title,text,authorName,authorUsername,ts}] moderator only, visible to everyone on Home
    deliberations: [] // [{id,projectId,text,authorName,authorUsername,ts}] final thoughts/changes before project execution
  };
}

let S = loadState();
let ui = { tab: "home", goalId: null, goalView: "projects", projectId: null,
  projectReturn: null, mapSearch: "", chatWith: null,
  reelIndex: 0, proposeGoalOpen: false, goalFocus: null,
  projectAttachments: [], projectAttachmentError: "",
  editingProjectId: null, editAttachments: [], editAttachmentError: "" };
const RECOVERY_THRESHOLD = 5;

function normUsername(u) { return String(u || "").trim().toLowerCase(); }
function passHash(username, password) {
  // Local hash for this device only (first edition, no server).
  let h1 = 0x811c9dc5, h2 = 5381;
  const str = normUsername(username) + "::" + String(password || "");
  for (let i = 0; i < str.length; i++) {
    h1 = Math.imul(h1 ^ str.charCodeAt(i), 0x01000193) >>> 0;
    h2 = ((h2 * 33) ^ str.charCodeAt(i)) >>> 0;
  }
  return h1.toString(16) + "-" + h2.toString(16);
}
// Old local data (with email) -> username, without breaking anything.
function migrateLegacyEmails() {
  const map = new Map(); // old email -> username
  const taken = new Set((S.accounts || []).map((a) => normUsername(a.username)).filter(Boolean));
  const derive = (username) => {
    const key = String(username || "").toLowerCase();
    if (!key.includes("@")) return key;
    if (map.has(key)) return map.get(key);
    let base = key.split("@")[0].replace(/[^a-z0-9._-]/g, "") || "politis";
    let cand = base, n = 2;
    while (taken.has(cand)) cand = base + "-" + (n++);
    taken.add(cand); map.set(key, cand);
    return cand;
  };
  const conv = (v) => (typeof v === "string" && v.includes("@")) ? derive(v) : v;
  (S.accounts || []).forEach((a) => {
    if (!a.username && a.email) a.username = derive(a.email);
    delete a.email;
    (a.vouches || []).forEach((v) => { if (!v.byUser && v.byEmail) v.byUser = derive(v.byEmail); delete v.byEmail; });
  });
  (S.connections || []).forEach((c) => { if (!c.username && c.email) c.username = derive(c.email); delete c.email; });
  if (S.user) {
    if (!S.user.username && S.user.email) S.user.username = derive(S.user.email);
    delete S.user.email; delete S.user.provider; delete S.user.picture;
  }
  (S.goals || []).forEach((g) => { g.supporters = (g.supporters || []).map(conv); g.createdBy = conv(g.createdBy); });
  (S.projects || []).forEach((pr) => {
    pr.agree = (pr.agree || []).map(conv); pr.disagree = (pr.disagree || []).map(conv);
    pr.createdBy = conv(pr.createdBy);
  });
  (S.comments || []).forEach((c) => { c.authorUsername = conv(c.authorUsername);
    c.mentions = (c.mentions || []).map(conv); });
  (S.notifications || []).forEach((n) => { n.toUser = conv(n.toUser); n.fromUser = conv(n.fromUser); });
  delete S.schools; // old local school data ignored (correction: comments, not schools)
  (S.messages || []).forEach((m) => {
    if (!m.fromUser && m.fromEmail) m.fromUser = derive(m.fromEmail);
    if (!m.toUser && m.toEmail) m.toUser = derive(m.toEmail);
    delete m.fromEmail; delete m.toEmail;
  });
  (S.recoveries || []).forEach((r) => {
    if (!r.oldUser && r.oldEmail) r.oldUser = derive(r.oldEmail);
    if (!r.newUser && r.newEmail) r.newUser = derive(r.newEmail);
    delete r.oldEmail; delete r.newEmail;
    r.confirmations = (r.confirmations || []).map(conv);
  });
}
function migrate() {
  S.accounts = S.accounts || []; S.messages = S.messages || []; S.recoveries = S.recoveries || [];
  migrateLegacyEmails();
  (S.connections || []).forEach((c) => ensureAccount({ username: c.username, name: c.name, country: c.country, connected: true }));
  if (S.user) { const before = accountByUsername(S.user.username);
    if (!S.user.photo && before && before.photo) S.user.photo = before.photo;
    ensureAccount(S.user); const a = accountByUsername(S.user.username); if (a) S.user.id = a.id; }
}
function accountByUsername(username) {
  return (S.accounts || []).find((a) => a.username === normUsername(username)) || null;
}
function ensureAccount(u) {
  if (!u || !u.username) return null;
  const username = normUsername(u.username);
  let a = accountByUsername(username);
  if (!a) {
    a = { id: uid(), username, passHash: u.passHash || "", name: u.name || username, country: u.country || DEFAULT_COUNTRY,
      knowsNames: u.knowsNames || [], vouches: [], skills: u.skills || [], degrees: u.degrees || [],
      guardianVolunteer: !!(u.guardianVolunteer || u.guardianCandidate),
      guardianCandidate: !!(u.guardianCandidate || u.guardianVolunteer), guardianCandidateTs: Number(u.guardianCandidateTs) || 0,
      coordinatorCandidate: !!u.coordinatorCandidate, coordinatorCandidateTs: Number(u.coordinatorCandidateTs) || 0,
      photo: validPhotoDataUrl(u.photo) ? u.photo : "",
      connected: !!u.connected, ts: Date.now() };
    S.accounts.push(a);
    linkDeclaredKnows(a);
  } else {
    if (u.name) a.name = u.name;
    if (u.passHash && !a.passHash) a.passHash = u.passHash;
    if (u.country) a.country = u.country;
    if (u.knowsNames && u.knowsNames.length) { a.knowsNames = u.knowsNames; linkDeclaredKnows(a); }
    if (u.skills) a.skills = u.skills;
    if (u.degrees) a.degrees = u.degrees;
    if (typeof u.guardianVolunteer === "boolean") { a.guardianVolunteer = u.guardianVolunteer; a.guardianCandidate = u.guardianVolunteer; }
    if (typeof u.guardianCandidate === "boolean") { a.guardianCandidate = u.guardianCandidate; a.guardianVolunteer = u.guardianCandidate; }
    if (u.guardianCandidateTs) a.guardianCandidateTs = Number(u.guardianCandidateTs) || a.guardianCandidateTs || 0;
    if (typeof u.coordinatorCandidate === "boolean") a.coordinatorCandidate = u.coordinatorCandidate;
    if (u.coordinatorCandidateTs) a.coordinatorCandidateTs = Number(u.coordinatorCandidateTs) || a.coordinatorCandidateTs || 0;
    if (typeof u.connected === "boolean") a.connected = u.connected;
    if (typeof u.photo === "string") a.photo = validPhotoDataUrl(u.photo) ? u.photo : "";
  }
  return a;
}
// When someone declares who they know, a pending confirmation is created for them.
function linkDeclaredKnows(account) {
  (account.knowsNames || []).forEach((name) => {
    const target = S.accounts.find((a) => a.username !== account.username &&
      String(a.name || "").trim().toLowerCase() === String(name).trim().toLowerCase());
    if (target) requestVouch(account, target);
  });
}
function requestVouch(from, target) {
  target.vouches = target.vouches || [];
  if (!target.vouches.some((v) => v.byUser === from.username)) {
    target.vouches.push({ byUser: from.username, byName: from.name, status: "pending", ts: Date.now() });
  }
}
function confirmedCircle(username) {
  // Confirmed circle: those who confirmed them + those they confirmed (mutual recognition).
  const me = accountByUsername(username); if (!me) return [];
  const set = new Map();
  (me.vouches || []).filter((v) => v.status === "confirmed")
    .forEach((v) => { const a = accountByUsername(v.byUser); if (a) set.set(a.username, a); });
  S.accounts.forEach((a) => (a.vouches || []).forEach((v) => {
    if (v.byUser === me.username && v.status === "confirmed") set.set(a.username, a);
  }));
  set.delete(me.username);
  return [...set.values()];
}
function trustBadge(account) {
  if (!account) return "";
  const n = confirmedCircle(account.username).length;
  return n > 0
    ? `<span class="badge green">🕸 Confirmed by ${n} of their circle</span>`
    : `<span class="badge gray">No circle confirmation yet</span>`;
}
function syncCurrentAccount() {
  if (S.user) { const a = ensureAccount(S.user); if (a) S.user.id = a.id; }
}

function sanitizeState(st) {
  const seed = seedState();
  if (!st || typeof st !== "object" || Array.isArray(st)) return seed;
  ["connections","goals","projects","comments","notifications","accounts","messages","recoveries","announcements","deliberations"].forEach((k) => {
    if (!Array.isArray(st[k])) st[k] = seed[k] || [];
    st[k] = st[k].filter((x) => x && typeof x === "object");
  });
  if (!st.goals.length) st.goals = seed.goals;
  st.goals.forEach((g) => { if (!Array.isArray(g.supporters)) g.supporters = []; });
  st.rememberMe = st.rememberMe !== false; // migration: default stay signed in
  st.projects.forEach((pr) => {
    if (!Array.isArray(pr.agree)) pr.agree = [];
    if (!Array.isArray(pr.disagree)) pr.disagree = [];
    pr.cost = Number(pr.cost) || 0; pr.perPerson = Number(pr.perPerson) || 1;
    if (!PROJECT_FREQUENCIES.includes(pr.frequency)) pr.frequency = "one-off";
    pr.proof = String(pr.proof || "");
    pr.editedAt = Number(pr.editedAt) || 0;
    pr.editCount = Math.max(0, Math.floor(Number(pr.editCount) || 0));
    pr.proposedChange = sanitizeProposedChange(pr.proposedChange, pr);
    pr.attachments = sanitizeAttachments(pr.attachments);
  });
  st.accounts.forEach((a) => {
    a.username = normUsername(a.username || a.email || "");
    a.country = String(a.country || a.municipality || DEFAULT_COUNTRY); delete a.municipality;
    a.name = String(a.name || a.username || "Citizen");
    if (!Array.isArray(a.knowsNames)) a.knowsNames = [];
    if (!Array.isArray(a.vouches)) a.vouches = [];
    if (!Array.isArray(a.skills)) a.skills = [];
    if (!Array.isArray(a.degrees)) a.degrees = [];
    a.guardianCandidate = !!(a.guardianCandidate || a.guardianVolunteer);
    a.guardianVolunteer = a.guardianCandidate;
    a.guardianCandidateTs = Number(a.guardianCandidateTs) || 0;
    a.coordinatorCandidate = !!a.coordinatorCandidate;
    a.coordinatorCandidateTs = Number(a.coordinatorCandidateTs) || 0;
    a.photo = validPhotoDataUrl(a.photo) ? a.photo : "";
  });
  st.accounts = st.accounts.filter((a) => a.username);
  delete st.schools; // migration: old schools ignored without crashing
  st.comments = st.comments
    .map((c) => ({ id: String(c.id || uid()), goalId: String(c.goalId || ""),
      projectId: c.projectId ? String(c.projectId) : null,
      text: String(c.text || ""), authorName: String(c.authorName || "Citizen"),
      authorUsername: normUsername(c.authorUsername || ""),
      mentions: [...new Set((Array.isArray(c.mentions) ? c.mentions : [])
        .map((u) => normUsername(u)).filter(Boolean))],
      ts: Number(c.ts) || Date.now() }))
    .filter((c) => c.goalId && c.text.trim())
    .sort((a, b) => a.ts - b.ts);
  // Old comments without mentions: find @username from the text.
  st.comments.forEach((c) => {
    if (!c.mentions.length) c.mentions = parseMentionUsernames(c.text, st.accounts);
  });
  const hadNotifications = Array.isArray(st.notifications) && st.notifications.length > 0;
  st.notifications = (st.notifications || [])
    .map((n) => ({ id: String(n.id || uid()), toUser: normUsername(n.toUser || ""),
      commentId: String(n.commentId || ""), goalId: String(n.goalId || ""),
      projectId: n.projectId ? String(n.projectId) : null,
      fromUser: normUsername(n.fromUser || ""), fromName: String(n.fromName || "Citizen"),
      text: String(n.text || ""), ts: Number(n.ts) || Date.now(), read: !!n.read }))
    .filter((n) => n.toUser && n.commentId)
    .sort((a, b) => b.ts - a.ts);
  if (!hadNotifications) {
    // Migration: notifications for old mentions that were not recorded.
    st.comments.forEach((c) => (c.mentions || []).forEach((u) => {
      if (u !== c.authorUsername && !st.notifications.some((n) => n.commentId === c.id && n.toUser === u))
        st.notifications.push({ id: uid(), toUser: u, commentId: c.id, goalId: c.goalId,
          projectId: c.projectId || null, fromUser: c.authorUsername,
          fromName: c.authorName, text: c.text, ts: c.ts, read: false });
    }));
    st.notifications.sort((a, b) => b.ts - a.ts);
  }
  st.announcements = st.announcements
    .map((a) => ({ id: String(a.id || uid()), title: String(a.title || ""),
      text: String(a.text || ""), authorName: String(a.authorName || "Moderator"),
      authorUsername: normUsername(a.authorUsername || ""), ts: Number(a.ts) || Date.now() }))
    .filter((a) => a.text.trim())
    .sort((a, b) => b.ts - a.ts);
  st.deliberations = st.deliberations
    .map((d) => ({ id: String(d.id || uid()), projectId: String(d.projectId || ""),
      text: String(d.text || ""), authorName: String(d.authorName || "Citizen"),
      authorUsername: normUsername(d.authorUsername || ""), ts: Number(d.ts) || Date.now() }))
    .filter((d) => d.projectId && d.text.trim())
    .sort((a, b) => a.ts - b.ts);
  st.lastReadMessages = Number(st.lastReadMessages) || 0;
  if (st.user && typeof st.user === "object") {
    st.user.username = normUsername(st.user.username || st.user.email || "");
    st.user.country = String(st.user.country || st.user.municipality || DEFAULT_COUNTRY); delete st.user.municipality;
    st.user.name = String(st.user.name || st.user.username || "Citizen");
    st.user.photo = validPhotoDataUrl(st.user.photo) ? st.user.photo : "";
    if (!st.user.username) st.user = null;
  } else st.user = null;
  return st;
}
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return sanitizeState(JSON.parse(raw));
  } catch (e) { /* corrupted state -> clean start, never a blank screen */ }
  return seedState();
}
function save() {
  syncCurrentAccount();
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); return true; }
  catch (e) {
    toast("Storage is full (localStorage limit) — remove large project attachments, degrees or the photo and try again.");
    return false;
  }
}
function uid() { return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ---------------- Identity: @username public, real name friends-only ----------------
// The @username and photo are visible to everyone. The real name
// is visible only to you and your confirmed circle (safety net:
// mutual “I know them” confirmation). Internally names remain for
// circle confirmation and recovery with 5 confirmations — they just do not show
// to non-friends.
function validPhotoDataUrl(v) {
  return typeof v === "string" && v.length <= 400000 &&
    /^data:image\/(jpeg|png|webp);base64,/.test(v);
}
function isSelfUsername(username) {
  return !!(S.user && normUsername(username) === S.user.username);
}
function canSeeRealName(username) {
  const u = normUsername(username);
  if (!u) return false;
  if (isSelfUsername(u)) return true;              // you always see your own
  if (!S.user) return false;                       // visitor: @username only
  // Friend = confirmed circle (confirmedCircle is symmetric).
  return confirmedCircle(u).some((a) => a.username === S.user.username);
}
// Public person label: "@username" or "@username · Real Name" (friends/you).
function personDisplayName(username, fallbackName) {
  const u = normUsername(username);
  if (!u) return String(fallbackName || "Citizen");
  const a = accountByUsername(u);
  const real = String((a && a.name) || fallbackName || "").trim();
  if (real && real.toLowerCase() !== u && canSeeRealName(u)) return "@" + u + " · " + real;
  return "@" + u;
}
function personPhoto(username) {
  const u = normUsername(username);
  const a = accountByUsername(u);
  if (a && validPhotoDataUrl(a.photo)) return a.photo;
  if (isSelfUsername(u) && validPhotoDataUrl(S.user.photo)) return S.user.photo;
  return "";
}
// Avatar everywhere: photo if present, else @username initial.
function personAvatarHtml(username, fallbackName, cls) {
  const u = normUsername(username);
  const photo = personPhoto(u);
  const klass = "person-avatar" + (cls ? " " + cls : "");
  if (photo) return `<img class="${klass}" src="${esc(photo)}" alt="@${esc(u)}" loading="lazy">`;
  const initial = String(u || fallbackName || "?").trim().charAt(0).toUpperCase() || "?";
  return `<span class="${klass} person-avatar-initial" aria-hidden="true">${esc(initial)}</span>`;
}
function personHtml(username, fallbackName, cls) {
  return `<span class="person-line">${personAvatarHtml(username, fallbackName, cls)}<b>${esc(personDisplayName(username, fallbackName))}</b></span>`;
}
function fmtBytes(n) {
  n = Number(n) || 0;
  if (n < 1024) return fmt(n) + " B";
  if (n < 1024 * 1024) return fmt(n / 1024) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
}
function dataUrlBytes(dataUrl) {
  const s = String(dataUrl || "");
  const i = s.indexOf(",");
  return i < 0 ? 0 : Math.floor((s.length - i - 1) * 3 / 4);
}
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the file “" + (file && file.name || "") + "”."));
    reader.readAsDataURL(file);
  });
}
// Image compression on canvas: max dimension, JPEG. Without canvas (old browser)
// keep the original only if already small.
async function compressImageFile(file, maxDim, quality) {
  const dataUrl = await readFileAsDataUrl(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("bad-image"));
      im.src = dataUrl;
    });
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) throw new Error("bad-image");
    const scale = Math.min(1, maxDim / Math.max(w0, h0));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w0 * scale));
    canvas.height = Math.max(1, Math.round(h0 * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no-canvas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const out = canvas.toDataURL("image/jpeg", quality || 0.82);
    if (!/^data:image\/jpeg;base64,/.test(out)) throw new Error("no-canvas");
    return out;
  } catch (e) {
    if (e && e.message === "bad-image")
      throw new Error("The file “" + file.name + "” is not a valid image.");
    return dataUrl;
  }
}
async function processProfilePhotoFile(file) {
  if (!file) throw new Error("Choose a photo first.");
  if (!/^image\//.test(file.type || ""))
    throw new Error("The profile photo must be an image (JPG/PNG/WebP).");
  if (file.size > PROJECT_IMAGE_RAW_MAX_BYTES)
    throw new Error("The image is too large (" + fmtBytes(file.size) + " ). Limit " +
      fmtBytes(PROJECT_IMAGE_RAW_MAX_BYTES) + " before compression.");
  let out = await compressImageFile(file, PROFILE_PHOTO_MAX_DIM, 0.82);
  if (dataUrlBytes(out) > PROFILE_PHOTO_MAX_BYTES)
    out = await compressImageFile(file, 160, 0.7);
  if (!validPhotoDataUrl(out) || dataUrlBytes(out) > PROFILE_PHOTO_MAX_BYTES)
    throw new Error("The photo could not be compressed enough (limit " +
      fmtBytes(PROFILE_PHOTO_MAX_BYTES) + " stored). Try another image.");
  return out;
}
// Project attachment check/processing: image (compression) or PDF (size limit).
async function processProjectAttachmentFile(file) {
  if (!file) throw new Error("Choose a file first.");
  const name = String(file.name || "file");
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(name);
  const isImage = /^image\//.test(file.type || "");
  if (!isPdf && !isImage)
    throw new Error("“" + name + "” is not accepted: only photos and PDFs as project attachments.");
  if (isPdf) {
    if (file.size > PROJECT_PDF_MAX_BYTES)
      throw new Error("The PDF “" + name + "” is " + fmtBytes(file.size) +
        " — over the limit of " + fmtBytes(PROJECT_PDF_MAX_BYTES) +
        " per PDF (local storage). Shrink it or split it.");
    const dataUrl = await readFileAsDataUrl(file);
    if (!/^data:application\/pdf;base64,/.test(dataUrl))
      throw new Error("“" + name + "” could not be read as a PDF.");
    return { id: uid(), name, type: "pdf", mime: "application/pdf",
      size: file.size, dataUrl, ts: Date.now() };
  }
  if (file.size > PROJECT_IMAGE_RAW_MAX_BYTES)
    throw new Error("The photo “" + name + "” is " + fmtBytes(file.size) +
      " — over the limit of " + fmtBytes(PROJECT_IMAGE_RAW_MAX_BYTES) + " before compression.");
  let out = await compressImageFile(file, 1280, 0.82);
  if (dataUrlBytes(out) > PROJECT_IMAGE_STORED_MAX_BYTES)
    out = await compressImageFile(file, 900, 0.72);
  if (dataUrlBytes(out) > PROJECT_IMAGE_STORED_MAX_BYTES)
    throw new Error("The photo “" + name + "» remains over " +
      fmtBytes(PROJECT_IMAGE_STORED_MAX_BYTES) + " even after compression. Try a smaller image.");
  return { id: uid(), name, type: "image", mime: "image/jpeg",
    size: dataUrlBytes(out), dataUrl: out, ts: Date.now() };
}
function attachmentsTotalBytes(list) {
  return (list || []).reduce((sum, a) => sum + dataUrlBytes(a && a.dataUrl), 0);
}
// Returns an error message or "" if the attachment list is within limits.
function validateAttachments(list) {
  const items = list || [];
  if (items.length > PROJECT_ATTACHMENT_MAX_FILES)
    return "Up to " + PROJECT_ATTACHMENT_MAX_FILES + " attachments per project (photos + PDF).";
  const total = attachmentsTotalBytes(items);
  if (total > PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES)
    return "The attachments together are " + fmtBytes(total) + " — over the total limit of " +
      fmtBytes(PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES) + " per project (local storage). Remove or shrink files.";
  return "";
}
function sanitizeAttachments(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((a) => a && typeof a === "object")
    .slice(0, PROJECT_ATTACHMENT_MAX_FILES)
    .map((a) => {
      const type = a.type === "pdf" ? "pdf" : "image";
      let dataUrl = typeof a.dataUrl === "string" ? a.dataUrl : "";
      const okPrefix = type === "pdf"
        ? /^data:application\/pdf;base64,/ : /^data:image\/(jpeg|png|webp);base64,/;
      if (!okPrefix.test(dataUrl) ||
          dataUrlBytes(dataUrl) > PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES) dataUrl = "";
      return { id: String(a.id || uid()), name: String(a.name || (type === "pdf" ? "file.pdf" : "photo")),
        type, mime: String(a.mime || (type === "pdf" ? "application/pdf" : "image/jpeg")),
        size: Number(a.size) || dataUrlBytes(dataUrl), dataUrl, ts: Number(a.ts) || Date.now() };
    });
}
function attachmentMeta(list) {
  return sanitizeAttachments(list).map((a) => ({ id: a.id, name: a.name, type: a.type,
    mime: a.mime, size: a.size, ts: a.ts }));
}
// Project attachments in card/detail: image thumbnails, PDF list with open/download.
function attachmentsHtml(p, detail) {
  const items = sanitizeAttachments(p && p.attachments);
  if (!items.length) return "";
  const images = items.filter((a) => a.type === "image");
  const pdfs = items.filter((a) => a.type === "pdf");
  const imgHtml = images.length ? `<div class="attachment-images${detail ? " detail" : ""}">` +
    images.map((a) => a.dataUrl
      ? `<a class="attachment-thumb" href="${esc(a.dataUrl)}" target="_blank" rel="noopener" title="${esc(a.name)}"><img src="${esc(a.dataUrl)}" alt="${esc(a.name)}" loading="lazy"></a>`
      : `<span class="attachment-thumb attachment-missing" title="${esc(a.name)}">🖼<span>${esc(a.name)}</span></span>`).join("") + "</div>" : "";
  const pdfHtml = pdfs.length ? `<div class="attachment-files">` + pdfs.map((a) => `
    <div class="attachment-file">
      <span class="attachment-file-ico" aria-hidden="true">📄</span>
      <span class="attachment-file-meta"><b>${esc(a.name)}</b><br><span class="small">PDF · ${fmtBytes(a.size)}</span></span>
      ${a.dataUrl
        ? `<span class="attachment-file-actions"><a class="btn secondary small-btn" href="${esc(a.dataUrl)}" target="_blank" rel="noopener">${t("open")}</a><a class="btn secondary small-btn" href="${esc(a.dataUrl)}" download="${esc(a.name)}">${t("download")}</a></span>`
        : '<span class="small">The file is on the proposer’s device</span>'}
    </div>`).join("") + "</div>" : "";
  return `<div class="project-attachments">
    <p class="small attachment-title">📎 Required evidence / attachments (${items.length})</p>
    ${imgHtml}${pdfHtml}</div>`;
}
function stagedAttachmentsHtml(list, removeAttr) {
  const items = list || ui.projectAttachments || [];
  const attr = removeAttr || "data-remove-staged";
  if (!items.length) return "";
  return `<div class="staged-attachments">` + items.map((a, i) => `
    <div class="attachment-file">
      ${a.type === "image" && a.dataUrl
        ? `<img class="staged-thumb" src="${esc(a.dataUrl)}" alt="${esc(a.name)}">`
        : '<span class="attachment-file-ico" aria-hidden="true">📄</span>'}
      <span class="attachment-file-meta"><b>${esc(a.name)}</b><br>
      <span class="small">${a.type === "pdf" ? "PDF" : "Photo"} · ${fmtBytes(a.size)}</span></span>
      <button type="button" class="btn red small-btn" ${attr}="${i}">Remove</button>
    </div>`).join("") +
    `<p class="small">Total attachments: ${fmtBytes(attachmentsTotalBytes(items))} / ${fmtBytes(PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES)}</p></div>`;
}

// ---------------- Editing your own project ----------------
// Only the proposer/owner edits their project — nobody else, not even the
// moderator (who also cannot delete projects/goals). Title, description,
// proof text and attachments are always editable. The money terms (cost,
// contribution per person, frequency) apply directly only while nobody else
// has agreed yet and the cost is not covered; once other people agree (or the
// project is activated), changed terms are kept as a clearly-marked
// proposedChange that is NOT applied — the original terms stay in force.
function isProjectOwner(p) {
  return !!(p && S.user && p.createdBy && p.createdBy !== "system" &&
    normUsername(p.createdBy) === S.user.username);
}
function projectTermsLocked(p) {
  if (!p) return false;
  if (projectActive(p)) return true; // cost already covered by those who agree
  const owner = normUsername(p.createdBy);
  return (p.agree || []).some((u) => normUsername(u) !== owner);
}
function sanitizeProposedChange(pc, current) {
  if (!pc || typeof pc !== "object" || Array.isArray(pc)) return null;
  const cost = Number(pc.cost), perPerson = Number(pc.perPerson);
  const frequency = PROJECT_FREQUENCIES.includes(pc.frequency) ? pc.frequency : null;
  if (!(cost > 0) || !(perPerson > 0) || !frequency) return null;
  // A proposal identical to the terms in force is no proposal at all.
  if (current && cost === Number(current.cost) &&
      perPerson === Number(current.perPerson) && frequency === current.frequency)
    return null;
  return { cost, perPerson, frequency, ts: Number(pc.ts) || Date.now() };
}
// Applies an owner edit (local or a verified remote project_edit record).
// fields: {title, desc, proof, cost, perPerson, frequency, attachments?,
//          editedAt?, editCount?, forceProposed?}
// Returns {locked, proposed} — proposed=true when the terms were stored as a
// proposed change instead of being applied.
function applyProjectEdit(p, fields) {
  const ts = Number(fields.editedAt) || Date.now();
  const cost = Number(fields.cost), perPerson = Number(fields.perPerson);
  const frequency = PROJECT_FREQUENCIES.includes(fields.frequency)
    ? fields.frequency : p.frequency;
  const termsChanged = cost !== Number(p.cost) ||
    perPerson !== Number(p.perPerson) || frequency !== p.frequency;
  const locked = projectTermsLocked(p);
  let proposed = false;
  if (termsChanged && (locked || fields.forceProposed)) {
    p.proposedChange = { cost, perPerson, frequency, ts };
    proposed = true; // original cost/perPerson/frequency stay untouched
  } else {
    p.cost = cost; p.perPerson = perPerson; p.frequency = frequency;
    // Clear the proposal when it now matches the terms in force, and also
    // when unlocked terms were just applied directly (they supersede it).
    if (!locked || !termsChanged) p.proposedChange = null;
    p.proposedChange = sanitizeProposedChange(p.proposedChange, p);
  }
  if (typeof fields.title === "string" && fields.title.trim()) p.title = fields.title.trim();
  if (typeof fields.desc === "string") p.desc = fields.desc.trim() || "—";
  if (typeof fields.proof === "string") p.proof = fields.proof.trim();
  if (Array.isArray(fields.attachments)) {
    // Remote records carry attachment metadata only; keep any file data we
    // already hold locally for the same attachment id.
    const localById = new Map(sanitizeAttachments(p.attachments)
      .filter((a) => a.dataUrl).map((a) => [a.id, a.dataUrl]));
    p.attachments = sanitizeAttachments(fields.attachments).map((a) =>
      a.dataUrl ? a : { ...a, dataUrl: localById.get(a.id) || "" });
  }
  p.editedAt = ts;
  p.editCount = Math.max(Math.floor(Number(p.editCount) || 0) + 1,
    Math.floor(Number(fields.editCount) || 0));
  return { locked, proposed };
}
function proposedChangeHtml(p) {
  const pc = sanitizeProposedChange(p && p.proposedChange, p);
  if (!pc) return "";
  return `<div class="proposed-change" role="note">
    <p class="small">⚠️ <b>${t("proposed_change")}</b> — ${t("proposed_change_note")}<br>
    Cost: <b>${fmt(pc.cost)}€</b> · Contribution: <b>${fmt(pc.perPerson)}€ ${esc(pc.frequency)}</b>
    ${pc.ts ? `· ${esc(fmtDate(pc.ts))}` : ""}<br>
    The original terms above (${fmt(p.cost)}€ · ${fmt(p.perPerson)}€ ${esc(p.frequency)}) remain in force.</p>
  </div>`;
}
function editedMarkerHtml(p) {
  if (!p || !(Number(p.editedAt) > 0)) return "";
  const n = Math.floor(Number(p.editCount) || 0);
  return `<p class="small edited-marker">✏️ ${t("edited")} ${esc(fmtDate(p.editedAt))}${n > 1 ? ` (${n} edits)` : ""}</p>`;
}

// ---------------- User mentions (@username) in comments ----------------
function parseMentionUsernames(text, accounts) {
  const known = new Set((accounts || S.accounts || []).map((a) => normUsername(a.username)));
  const out = [];
  const re = /(^|[^\w@])@([a-z0-9._-]{3,30})/gi;
  let m;
  while ((m = re.exec(String(text || ""))) !== null) {
    const u = normUsername(m[2]).replace(/[._-]+$/, "");
    if (u && known.has(u) && !out.includes(u)) out.push(u);
  }
  return out;
}
function mentionSuggestions(query) {
  const q = String(query || "").trim().toLowerCase();
  const me = S.user && S.user.username;
  return (S.accounts || [])
    .filter((a) => a.username !== me)
    .filter((a) => !q || a.username.includes(q) ||
      (canSeeRealName(a.username) && String(a.name || "").toLowerCase().includes(q)))
    .sort((a, b) => {
      const rank = (x) => x.username.startsWith(q) ? 0 : 1;
      return rank(a) - rank(b) || a.username.localeCompare(b.username);
    })
    .slice(0, 6);
}
// Comment text with highlighted, clickable @username (known users only).
function renderCommentText(c) {
  const mentions = new Set((c.mentions && c.mentions.length)
    ? c.mentions : parseMentionUsernames(c.text));
  return esc(c.text).replace(/(^|[^\w@])@([a-z0-9._-]{3,30})/gi, (whole, pre, raw) => {
    const u = normUsername(raw).replace(/[._-]+$/, "");
    if (!mentions.has(u) || !accountByUsername(u)) return whole;
    const suffix = raw.slice(u.length);
    return `${pre}<button type="button" class="mention-chip" data-mention-user="${esc(u)}" title="Open citizen @${esc(u)}">@${esc(u)}</button>${esc(suffix)}`;
  });
}
function notifyMentions(comment) {
  S.notifications = S.notifications || [];
  (comment.mentions || []).forEach((u) => {
    if (u === comment.authorUsername) return;
    if (S.notifications.some((n) => n.commentId === comment.id && n.toUser === u)) return;
    S.notifications.unshift({ id: uid(), toUser: u, commentId: comment.id,
      goalId: comment.goalId, projectId: comment.projectId || null,
      fromUser: comment.authorUsername, fromName: comment.authorName,
      text: comment.text, ts: comment.ts, read: false });
  });
}
function myNotifications() {
  if (!S.user) return [];
  return (S.notifications || []).filter((n) => n.toUser === S.user.username)
    .sort((a, b) => b.ts - a.ts);
}
function unreadMentionCount() {
  return myNotifications().filter((n) => !n.read).length;
}
function bindMentionLinks() {
  document.querySelectorAll("[data-mention-user]").forEach((el) => {
    el.onclick = (e) => {
      e.stopPropagation();
      const u = el.getAttribute("data-mention-user");
      if (S.user && u === S.user.username) { ui.tab = "profile"; ui.goalId = null; ui.projectId = null; }
      else { ui.tab = "messages"; ui.chatWith = u; ui.goalId = null; ui.projectId = null; }
      render(); window.scrollTo(0, 0);
    };
  });
}
// Autocomplete: typing @ shows user suggestions to pick.
function bindMentionAutocomplete(box) {
  if (!box || box.dataset.mentionBound) return;
  box.dataset.mentionBound = "1";
  const wrap = box.closest(".mention-wrap") || box.parentElement;
  if (!wrap) return;
  let menu = wrap.querySelector(".mention-menu");
  if (!menu) {
    menu = document.createElement("div");
    menu.className = "mention-menu"; menu.hidden = true;
    menu.setAttribute("role", "listbox");
    wrap.appendChild(menu);
  }
  let items = [], active = 0, tokenStart = -1;
  const close = () => { menu.hidden = true; menu.innerHTML = ""; items = []; tokenStart = -1; };
  const paint = () => {
    menu.innerHTML = items.map((a, i) => `
      <button type="button" class="mention-item ${i === active ? "active" : ""}"
        data-mention-pick="${esc(a.username)}" role="option" aria-selected="${i === active}">
        ${personAvatarHtml(a.username, a.name, "mention-avatar")}
        <span><b>${esc(personDisplayName(a.username, a.name))}</b><br><span class="small">${esc(a.country || "—")}</span></span>
      </button>`).join("");
    menu.hidden = !items.length;
    menu.querySelectorAll("[data-mention-pick]").forEach((el) => {
      el.onmousedown = (e) => { e.preventDefault(); pick(el.getAttribute("data-mention-pick")); };
    });
  };
  const pick = (username) => {
    if (tokenStart < 0) return close();
    const caret = box.selectionStart == null ? box.value.length : box.selectionStart;
    const before = box.value.slice(0, tokenStart);
    const after = box.value.slice(caret);
    const inserted = "@" + username + " ";
    box.value = before + inserted + after;
    const pos = before.length + inserted.length;
    close(); box.focus();
    try { box.setSelectionRange(pos, pos); } catch (e) {}
    box.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const update = () => {
    const caret = box.selectionStart == null ? box.value.length : box.selectionStart;
    const upto = box.value.slice(0, caret);
    const m = upto.match(/(^|\s)@([a-z0-9._-]*)$/i);
    if (!m) return close();
    tokenStart = caret - m[2].length - 1;
    items = mentionSuggestions(m[2]);
    active = 0;
    if (!items.length) return close();
    paint();
  };
  box.addEventListener("input", update);
  box.addEventListener("click", update);
  box.addEventListener("keydown", (e) => {
    if (menu.hidden || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % items.length; paint(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + items.length) % items.length; paint(); }
    else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); pick(items[active].username); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  });
  box.addEventListener("blur", () => setTimeout(close, 150));
}
function fmt(n) { return Math.round(n).toLocaleString(window.CCI18N ? CCI18N.locale() : "en-US"); }
function fmtPct(p) {
  const loc = window.CCI18N ? CCI18N.locale() : "en-US";
  const digits = p === 0 ? 0 : p < 0.01 ? 4 : p < 1 ? 2 : 1;
  return p.toLocaleString(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits }) + "%";
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._h);
  toast._h = setTimeout(() => { t.hidden = true; }, 3400);
}
function isModerator() {
  if (!S.user) return false;
  return MODERATOR_USERNAMES.includes(normUsername(S.user.username)) ||
    MODERATOR_NAMES.includes(String(S.user.name || "").trim().toLowerCase());
}
function connectedCount() { return (S.connections || []).length; }

// ---------------- Local-first ledger & sync (Open Agora v2) ----------------
let syncState = { busy: false, error: "", lastOk: 0 };
function ledgerStatus() {
  return window.CCLedger ? CCLedger.status()
    : { serverUrl: "", pending: 0, total: 0, online: navigator.onLine !== false };
}
function syncLabel() {
  const st = ledgerStatus();
  if (!st.serverUrl) return "📱 Local on this device" +
    (st.pending ? ` · ${st.pending} signed records waiting for a server` : "");
  if (!st.online) return `🔴 Offline · ${st.pending} records waiting`;
  if (syncState.busy) return "🔄 Syncing…";
  if (syncState.error) return `⚠ Sync: ${syncState.error} · ${st.pending} waiting`;
  return st.pending ? `🟡 ${st.pending} records waiting to sync`
    : "🟢 Synced with the shared server";
}
// Signs the action in the local ledger and tries to sync. Never blocks the UI.
function recordAction(type, payload) {
  if (!S.user || !window.CCLedger) return;
  CCLedger.record(S.user.username, type, payload)
    .then(() => { renderHeader(); return syncNow(); })
    .catch(() => { /* without WebCrypto the app continues locally */ });
}
function ensureMyKeys() {
  if (!S.user || !window.CCLedger) return Promise.resolve(null);
  return CCLedger.ensureKeys(S.user.username).then((keys) => {
    S.user.publicKey = keys.publicKeyJwk;
    const a = accountByUsername(S.user.username);
    if (a) a.publicKey = keys.publicKeyJwk;
    save();
    return keys;
  }).catch(() => null);
}
// Apply a verified record from another citizen to the local picture.
function applyRemoteRecord(rec) {
  const pl = rec.payload || {};
  const author = normUsername(rec.author);
  if (rec.type === "identity" || rec.type === "connection") {
    const a = ensureAccount({ username: author, name: pl.name || author,
      country: pl.country || pl.municipality || DEFAULT_COUNTRY, connected: !!pl.connected,
      photo: typeof pl.photo === "string" ? pl.photo : undefined });
    if (a && rec.authorPublicKey) a.publicKey = rec.authorPublicKey;
    if (rec.type === "connection") {
      if (pl.connected) upsertConnection({ username: author, name: pl.name || author, country: pl.country || pl.municipality || DEFAULT_COUNTRY });
      else removeConnection(author);
    }
  } else if (rec.type === "goal" && pl.id && !S.goals.some((g) => g.id === pl.id)) {
    S.goals.push({ id: pl.id, title: String(pl.title || ""), desc: String(pl.desc || "—"),
      supporters: [author], createdBy: author, ts: rec.timestamp });
  } else if (rec.type === "goal_support") {
    const g = S.goals.find((x) => x.id === pl.goalId);
    if (g) {
      g.supporters = g.supporters.filter((u) => u !== author);
      if (pl.supporting) g.supporters.push(author);
    }
  } else if (rec.type === "project" && pl.id && !S.projects.some((x) => x.id === pl.id)) {
    S.projects.unshift({ id: pl.id, goalId: pl.goalId, title: String(pl.title || ""),
      desc: String(pl.desc || "—"), proof: String(pl.proof || ""), cost: Number(pl.cost) || 0,
      perPerson: Number(pl.perPerson) || 1, frequency: String(pl.frequency || "one-off"),
      agree: [author], disagree: [], createdBy: author, ts: rec.timestamp,
      // The files themselves stay local (dataURL); only metadata travels in the ledger.
      attachments: sanitizeAttachments(Array.isArray(pl.attachments) ? pl.attachments : []) });
  } else if (rec.type === "project_vote") {
    const pr = S.projects.find((x) => x.id === pl.projectId);
    if (pr && (pl.vote === "agree" || pl.vote === "disagree")) {
      pr.agree = pr.agree.filter((u) => u !== author);
      pr.disagree = pr.disagree.filter((u) => u !== author);
      pr[pl.vote].push(author);
    }
  } else if (rec.type === "project_edit") {
    // Only the proposer/owner edits their project. Edits from anyone else —
    // including the moderator — are ignored, even if a server accepted them.
    const pr = S.projects.find((x) => x.id === pl.projectId);
    if (!pr || !author || author === "system" ||
        author !== normUsername(pr.createdBy)) return;
    const cost = Number(pl.cost), perPerson = Number(pl.perPerson);
    if (!(cost > 0) || !(perPerson > 0)) return;
    if (!PROJECT_FREQUENCIES.includes(pl.frequency)) return;
    if (typeof pl.title !== "string" || !pl.title.trim()) return;
    const pc = sanitizeProposedChange(pl.proposedChange, pr);
    applyProjectEdit(pr, {
      title: pl.title, desc: typeof pl.desc === "string" ? pl.desc : pr.desc,
      proof: typeof pl.proof === "string" ? pl.proof : pr.proof,
      cost, perPerson, frequency: pl.frequency,
      attachments: Array.isArray(pl.attachments) ? pl.attachments : undefined,
      editedAt: Number(pl.editedAt) || rec.timestamp,
      editCount: pl.editCount,
      // If the owner recorded these terms as a proposal, never apply them
      // directly here either (votes may not have synced to this device yet).
      forceProposed: !!(pc && pc.cost === cost && pc.perPerson === perPerson &&
        pc.frequency === pl.frequency)
    });
  } else if (rec.type === "announcement") {
    // Announcements from the moderator only — even if the server accepted them.
    if (!MODERATOR_USERNAMES.includes(author)) return;
    if (pl.id && !S.announcements.some((a) => a.id === pl.id))
      S.announcements.unshift({ id: pl.id, title: String(pl.title || ""), text: String(pl.text || ""),
        authorName: String(pl.authorName || author), authorUsername: author, ts: rec.timestamp });
  } else if (rec.type === "vouch_request" || rec.type === "vouch_confirm") {
    const from = ensureAccount({ username: author, name: pl.fromName || author });
    const target = ensureAccount({ username: normUsername(pl.targetUsername || ""), name: pl.targetName || pl.targetUsername });
    if (from && target && from.username !== target.username) {
      requestVouch(from, target);
      if (rec.type === "vouch_confirm") {
        const v = (target.vouches || []).find((x) => x.byUser === author);
        if (v) v.status = "confirmed";
      }
    }
  } else if (rec.type === "comment" && pl.id && pl.goalId && String(pl.text || "").trim() &&
             !S.comments.some((x) => x.id === pl.id)) {
    const comment = { id: pl.id, goalId: pl.goalId,
      projectId: pl.projectId ? String(pl.projectId) : null,
      text: String(pl.text), authorName: String(pl.authorName || author),
      authorUsername: author,
      mentions: [...new Set((Array.isArray(pl.mentions) ? pl.mentions : [])
        .map((u) => normUsername(u)).filter(Boolean))],
      ts: rec.timestamp };
    if (!comment.mentions.length) comment.mentions = parseMentionUsernames(comment.text);
    S.comments.push(comment);
    S.comments.sort((a, b) => a.ts - b.ts);
    notifyMentions(comment); // if you were mentioned, you see a notification + badge
  } else if (rec.type === "candidacy" && (pl.role === "guardian" || pl.role === "coordinator")) {
    const a = ensureAccount({ username: author, name: pl.name || author,
      country: pl.country || pl.municipality || DEFAULT_COUNTRY,
      photo: typeof pl.photo === "string" ? pl.photo : undefined,
      skills: Array.isArray(pl.skills) ? pl.skills.map(String).slice(0, 30) : undefined,
      degrees: Array.isArray(pl.degreeNames) ? pl.degreeNames.map((n) => ({ name: String(n), size: 0 })) : undefined });
    if (a) {
      const on = !!pl.candidate;
      if (pl.role === "guardian") { a.guardianCandidate = on; a.guardianVolunteer = on; a.guardianCandidateTs = on ? rec.timestamp : 0; }
      else { a.coordinatorCandidate = on; a.coordinatorCandidateTs = on ? rec.timestamp : 0; }
      if (S.user && S.user.username === author) {
        S.user.guardianCandidate = a.guardianCandidate; S.user.guardianVolunteer = a.guardianCandidate;
        S.user.coordinatorCandidate = a.coordinatorCandidate;
      }
    }
  } else if (rec.type === "deliberation" && pl.id && pl.projectId && String(pl.text || "").trim() &&
             !S.deliberations.some((x) => x.id === pl.id)) {
    S.deliberations.push({ id: pl.id, projectId: pl.projectId, text: String(pl.text),
      authorName: String(pl.authorName || author), authorUsername: author, ts: rec.timestamp });
    S.deliberations.sort((a, b) => a.ts - b.ts);
  } else if (rec.type === "profile_photo") {
    const a = ensureAccount({ username: author, name: pl.name || author,
      photo: typeof pl.photo === "string" ? pl.photo : "" });
    if (a && S.user && S.user.username === author) S.user.photo = a.photo;
  }
  // Old type "school" records are ignored: not schools, comments.
}
async function syncNow(manual) {
  if (!window.CCLedger || syncState.busy) return;
  const st = ledgerStatus();
  if (!st.serverUrl) { if (manual) toast("Set a shared-server address first."); return; }
  if (!st.online) { if (manual) toast("Offline — records will be sent when the internet returns."); renderHeader(); return; }
  syncState.busy = true; syncState.error = ""; renderHeader();
  try {
    const r = await CCLedger.sync();
    (r.received || []).forEach(applyRemoteRecord);
    syncState.lastOk = Date.now();
    if (r.received && r.received.length) { save(); render(); }
    else renderHeader();
    if (manual) toast(`Sync complete: sent ${r.sent}, received ${(r.received || []).length} new records.`);
  } catch (e) {
    syncState.error = "the server did not respond";
    if (manual) toast("The shared server did not respond. Your data is safe on your phone.");
    renderHeader();
  } finally { syncState.busy = false; renderHeader(); }
}
window.addEventListener("online", () => syncNow());
window.addEventListener("offline", () => renderHeader());
function countryStats() {
  const byName = {};
  (S.connections || []).forEach((c) => { byName[c.country] = (byName[c.country] || 0) + 1; });
  return COUNTRIES.map(([name, pop, lat, lon, continent]) => {
    const denom = pop;
    const connected = byName[name] || 0;
    return { name, pop, lat, lon, continent, denom, connected,
             pct: denom ? connected / denom * 100 : 0,
             guardians: Math.ceil(denom / 100) };
  });
}
function continentStats() {
  const stats = countryStats();
  return CONTINENTS.map(([name, pop]) => {
    const connected = stats.filter((c) => c.continent === name)
      .reduce((sum, c) => sum + c.connected, 0);
    return { name, pop, connected, pct: pop ? connected / pop * 100 : 0,
             guardians: Math.ceil(pop / 100) };
  });
}
function projectCovered(p) { return p.agree.length * p.perPerson; }
function projectActive(p) { return projectCovered(p) >= p.cost; }
function guardiansNeeded(totalEuros) { return Math.max(1, Math.ceil(totalEuros / 100)); }

// ---------------- Sign-in ----------------
function setUser(u) {
  S.user = u;
  if (u.connected) upsertConnection(u);
  save(); render();
}
function upsertConnection(u) {
  const i = S.connections.findIndex((c) => c.username === u.username);
  const rec = { username: u.username, name: u.name, country: u.country, ts: Date.now() };
  if (i >= 0) S.connections[i] = rec; else S.connections.push(rec);
}
function removeConnection(username) {
  S.connections = S.connections.filter((c) => c.username !== username);
}
function countryOptions(selected) {
  return COUNTRIES.map(([name]) =>
    `<option value="${esc(name)}" ${name === selected ? "selected" : ""}>${esc(name)}</option>`).join("");
}
function languageCard() {
  return `
  <section class="card" id="languageSection">
    <h3>🌐 ${t("language")}</h3>
    <label for="profileLangSelect">${t("language")}</label>
    <select id="profileLangSelect" class="lang-select" aria-label="${t("language")}">${CCI18N.langOptionsHtml()}</select>
    <p class="small">${t("language_note")}</p>
  </section>`;
}
// "Remember me" session marker: set on sign-in, cleared on sign-out. With
// remember-me off, a fresh browser session (no marker) signs the user out at
// boot. The plain password is never stored — only a local hash (passHash);
// saving the password itself is left to the browser (Chrome/Android may offer
// it for the real login form below).
function setSessionMarker() {
  try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) {}
}
function clearSessionMarker() {
  try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
}
function hasSessionMarker() {
  try { return !!sessionStorage.getItem(SESSION_KEY); } catch (e) { return false; }
}
function enforceRememberMe() {
  if (S.user && S.rememberMe === false && !hasSessionMarker()) {
    S.user = null;
    save();
    return true;
  }
  return false;
}
function authCard() {
  if (S.user) return "";
  return `
  <section class="card">
    <h2>${t("sign_in")}</h2>
    <p class="muted">Only <b>real name, username and password</b> — no email. Connecting is <b>free of payment</b>. Your <b>@username</b> and photo are visible to everyone; your real name only to your confirmed circle.</p>
    <form id="loginForm" method="post" action="#" autocomplete="on">
    <label for="loginName">${t("real_name")}</label>
    <input id="loginName" name="name" type="text" autocomplete="name" placeholder="Your own name, as people know you">
    <label for="loginUsername">Username</label>
    <input id="loginUsername" name="username" type="text" autocomplete="username" autocapitalize="none" placeholder="e.g. catscene13">
    <label for="loginPassword">${t("password")}</label>
    <input id="loginPassword" name="password" type="password" autocomplete="current-password" placeholder="Your password">
    <label for="loginKnows">${t("who_you_know")}</label>
    <textarea id="loginKnows" name="knows" rows="2" placeholder="Names, one per line or separated by commas"></textarea>
    <p class="small">🕸 Safety net: you declare who you know, they confirm. That keeps fake identities isolated.</p>
    <label for="loginCountry">${t("country")}</label>
    <select id="loginCountry" name="country">${countryOptions(DEFAULT_COUNTRY)}</select>
    <label class="remember-row" for="loginRemember">
      <input id="loginRemember" name="remember" type="checkbox" checked>
      <span>${t("remember_me")}</span>
    </label>
    <p class="small">${t("remember_note")}</p>
    <button class="btn" id="loginBtn" type="submit">${t("create_account")}</button>
    </form>
    <p class="small">Local-first: your account and private key stay on this device; your actions are signed and only sync if you set a shared server. Forgot your password? Create a new account and recover your history with 5 confirmations from your circle — the old account is deleted after recovery.</p>
  </section>`;
}
function bindAuth() {
  const form = document.getElementById("loginForm");
  if (!form) return;
  form.onsubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const name = document.getElementById("loginName").value.trim();
    const username = normUsername(document.getElementById("loginUsername").value);
    const password = document.getElementById("loginPassword").value;
    const country = document.getElementById("loginCountry").value;
    if (!name) return toast("Enter your real name.");
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return toast("Username: 3-30 characters, Latin letters, numbers, . _ -");
    if (!password || password.length < 4) return toast("Enter a password of at least 4 characters.");
    const hash = passHash(username, password);
    const existing = accountByUsername(username);
    if (existing && existing.passHash && existing.passHash !== hash)
      return toast("Wrong password for this username. If you forgot it, create a new account and recover your history with 5 confirmations from your circle.");
    const knowsNames = document.getElementById("loginKnows").value
      .split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
    const wasExisting = !!existing;
    const rememberEl = document.getElementById("loginRemember");
    S.rememberMe = !rememberEl || rememberEl.checked !== false;
    setSessionMarker();
    // Capture the credential from the form before setUser re-renders it away.
    let browserCred = null;
    try {
      if (navigator.credentials && navigator.credentials.store &&
          typeof PasswordCredential !== "undefined")
        browserCred = new PasswordCredential(form);
    } catch (err) { browserCred = null; }
    setUser({ name, username, passHash: hash, country, knowsNames,
              connected: !!(existing && existing.connected),
              skills: existing ? existing.skills : [], degrees: existing ? existing.degrees : [],
              guardianVolunteer: !!(existing && (existing.guardianVolunteer || existing.guardianCandidate)),
              guardianCandidate: !!(existing && (existing.guardianCandidate || existing.guardianVolunteer)),
              guardianCandidateTs: existing ? existing.guardianCandidateTs || 0 : 0,
              coordinatorCandidate: !!(existing && existing.coordinatorCandidate),
              coordinatorCandidateTs: existing ? existing.coordinatorCandidateTs || 0 : 0,
              photo: existing ? existing.photo || "" : "" });
    // Offer the credential to the browser's password manager (Chrome/Android
    // may then ask to save it). Guarded: unsupported browsers just skip it,
    // and the app itself never stores the plain password.
    try {
      if (browserCred) {
        const stored = navigator.credentials.store(browserCred);
        if (stored && stored.catch) stored.catch(() => {});
      }
    } catch (err) { /* password saving is the browser's choice, never fatal */ }
    ensureMyKeys().then(() => {
      if (!wasExisting) recordAction("identity", { name, username, country, photo: S.user.photo || "" });
      else syncNow();
    });
    toast(existing ? "Welcome back, " + name + "!" : "Welcome, " + name + "!");
  };
}


// ---------------- Candidacies & deliberation pyramid ----------------
// Guardian: 1 per 100, up to 100. Coordinator: by reliability/ability.
// Coordinators emerge before each project execution, with groups of 10
// electing 1-2 representatives, again groups of 10, up to the final 10-20.
function candidates(role) {
  const key = role === "guardian" ? "guardianCandidate" : "coordinatorCandidate";
  const tsKey = key + "Ts";
  return (S.accounts || []).filter((a) => a[key])
    .sort((a, b) => (a[tsKey] || 0) - (b[tsKey] || 0));
}
function isCandidate(role, username) {
  const a = accountByUsername(username || (S.user && S.user.username));
  if (!a) return false;
  return role === "guardian" ? !!(a.guardianCandidate || a.guardianVolunteer) : !!a.coordinatorCandidate;
}
function toggleCandidacy(role) {
  if (!S.user) { toast("Sign in first to apply as a candidate."); goSignIn(); return; }
  const me = S.user;
  const acc = ensureAccount(me);
  const on = !isCandidate(role, me.username);
  const ts = on ? Date.now() : 0;
  if (role === "guardian") {
    acc.guardianCandidate = on; acc.guardianVolunteer = on; acc.guardianCandidateTs = ts;
    me.guardianCandidate = on; me.guardianVolunteer = on; me.guardianCandidateTs = ts;
  } else {
    acc.coordinatorCandidate = on; acc.coordinatorCandidateTs = ts;
    me.coordinatorCandidate = on; me.coordinatorCandidateTs = ts;
  }
  save(); render();
  recordAction("candidacy", { role, candidate: on, name: me.name, country: me.country,
    skills: me.skills || [], degreeNames: (me.degrees || []).map((d) => d.name) });
  const label = role === "guardian" ? t("guardian") : t("coordinator");
  toast(on ? `Your candidacy request for ${label} was recorded and signed.`
           : `You withdrew your candidacy for ${label}.`);
}
function bindCandidacyButtons() {
  document.querySelectorAll("[data-candidacy]").forEach((el) => {
    el.onclick = () => toggleCandidacy(el.getAttribute("data-candidacy"));
  });
  document.querySelectorAll("[data-open-coordinators]").forEach((el) => {
    el.onclick = () => { ui.tab = "coordinators"; ui.goalId = null; render(); window.scrollTo(0, 0); };
  });
}
function candidateItem(a, role) {
  const skills = (a.skills || []).map((s) => `<span class="chip">${esc(s)}</span>`).join("");
  const degrees = (a.degrees || []).map((d) => `<span class="chip">🎓 ${esc(d.name)}</span>`).join("");
  const ts = role === "guardian" ? a.guardianCandidateTs : a.coordinatorCandidateTs;
  const mine = S.user && S.user.username === a.username;
  return `
  <div class="candidate-item">
    <div class="row">${personHtml(a.username, a.name)}${mine ? ' <span class="badge green">You</span>' : ""}
      <span class="small">${esc(a.country || "—")}</span></div>
    <p class="small">${trustBadge(a)}${ts ? ` · candidate since ${esc(fmtDate(ts))}` : ""}</p>
    ${skills || degrees ? `<div class="chip-row">${skills}${degrees}</div>`
      : '<p class="small">No declared skills/degrees yet.</p>'}
  </div>`;
}
function candidacyRoleBlock(role) {
  const list = candidates(role);
  const mine = S.user && isCandidate(role, S.user.username);
  const isG = role === "guardian";
  return `
  <div class="candidacy-block">
    <div class="row"><h4>${isG ? "🛡 " + t("guardian") : "🧭 " + t("coordinator")}</h4>
      <span class="badge ${mine ? "green" : "gray"}">${mine ? "✓ Candidate" : "Not declared"}</span></div>
    <p class="small">${isG
      ? "1 guardian per 100 people, holding up to <b>100</b> (for larger amounts, more guardians are appointed). The group chooses who it trusts; the guardian can be the physical centre for the neighbourhood’s elders."
      : "Only coordinates, holds no money and has no veto. Emerges before each project execution through groups of 10, based on <b>reliability and ability</b> — which is why profile degrees and skills show on the candidacy."}</p>
    ${S.user
      ? `<button type="button" class="btn ${mine ? "secondary" : ""}" data-candidacy="${role}">
           ${mine ? `Withdraw candidacy for ${isG ? t("guardian") : t("coordinator")}`
                  : `Apply as ${isG ? t("guardian") : t("coordinator")}`}</button>`
      : `<div class="sign-in-callout"><p><b>Sign-in is required to apply as a candidate.</b><br>
           Real name, username and password — no email.</p>
           <button type="button" class="btn" data-signin-btn>${t("sign_in")}</button></div>`}
    <h5 class="cand-list-title">${isG ? "Guardian" : "Coordinator"} candidates (${fmt(list.length)})</h5>
    ${list.length ? list.map((a) => candidateItem(a, role)).join("")
      : `<div class="empty"><div class="empty-ico">${isG ? "🛡" : "🧭"}</div>
         <p>No candidates yet.<br>Be the first with the button above.</p></div>`}
  </div>`;
}
function candidacyCard() {
  return `
  <section class="card" id="candidacySection">
    <h3>✋ ${t("candidacy")}</h3>
    <p class="muted">Here you <b>apply as a guardian</b> and <b>apply as a coordinator</b>. Each request is signed by your phone.</p>
    ${candidacyRoleBlock("guardian")}
    <hr class="sep">
    ${candidacyRoleBlock("coordinator")}
    <button type="button" class="btn secondary" data-open-coordinators>🧭 Open the coordinators space</button>
  </section>`;
}
// Pyramid: groups of 10 -> 1 representative/group (example) -> again groups
// of 10 -> ... -> final 10-20. With 2 representatives/group roughly
// one level is added.
function pyramidLevels(n) {
  const rows = [];
  let current = Math.max(0, Math.round(n));
  let level = 0;
  while (current > 20 && level < 12) {
    const groups = Math.ceil(current / 10);
    rows.push({ level: ++level, people: current, groups, reps: groups });
    current = groups;
  }
  return { rows, final: current };
}
function pyramidHtml(n, title) {
  const { rows, final } = pyramidLevels(n);
  if (!n) return `<p class="small">${esc(title)}: nobody connected on this device yet.</p>`;
  const body = rows.map((r) => `
    <div class="pyr-row">
      <span class="pyr-level">Level ${r.level}</span>
      <span>${fmt(r.people)} people → <b>${fmt(r.groups)} groups of 10</b> → ${fmt(r.reps)} representatives</span>
    </div>`).join("");
  return `
  <div class="pyramid">
    <p class="small"><b>${esc(title)}</b> — example with 1 representative per group (the first group may elect 1 or 2, if needed):</p>
    ${body}
    <div class="pyr-row final"><span class="pyr-level">Final</span>
      <span><b>${fmt(final)} coordinators</b> for the final thoughts before execution</span></div>
  </div>`;
}
function viewCoordinators() {
  const coordCandidates = candidates("coordinator");
  const guardianCandidates = candidates("guardian");
  const activeProjects = S.projects.filter(projectActive);
  return `
  <button type="button" class="back-link" id="backFromCoordinators">← ${t("back")}</button>
  <section class="card">
    <h2>🧭 Coordinators space</h2>
    <p class="muted">Coordinators <b>emerge before each project execution</b>, for the final thoughts and necessary changes before each project. They only coordinate: <b>they hold no money and have no veto</b> — a project whose cost was covered by those who agree is not cancelled.</p>
    <div class="steps">
      <div class="step"><span class="step-num">1</span><p><b>Groups of 10 people</b> are formed — as many groups as needed. The platform says which 10 people are together in each group.</p></div>
      <div class="step"><span class="step-num">2</span><p>Each group discusses separately <b>on whatever platform suits it</b> and elects <b>1 or 2 coordinators/representatives</b> (if needed), based on reliability and ability.</p></div>
      <div class="step"><span class="step-num">3</span><p>The representatives gather again in <b>groups of 10</b> and elect 1 coordinator. This continues level by level.</p></div>
      <div class="step"><span class="step-num">4</span><p>In the end the <b>final 10 to 20 coordinators</b> remain, who share final thoughts and propose necessary changes before execution. They are not permanent; they are continuously evaluated.</p></div>
    </div>
    <p class="small">👂 <b>Moderator:</b> may listen to / read the final coordinators’ conversation, but <b>does not vote</b> unless elected up to the final 10. The moderator only posts announcements and does not delete projects or goals.</p>
  </section>
  <section class="card">
    <h3>🔺 The pyramid in numbers</h3>
    ${pyramidHtml(DENOMINATOR, "Earth (" + fmt(DENOMINATOR) + ")")}
    <hr class="sep">
    ${pyramidHtml(connectedCount(), "Connected now on this device (" + fmt(connectedCount()) + ")")}
    <p class="small">For Earth: ${fmt(DENOMINATOR)} → ~${fmt(Math.ceil(DENOMINATOR / 10))} groups of 10
    → ~${fmt(Math.ceil(DENOMINATOR / 100))} → ~${fmt(Math.ceil(DENOMINATOR / 1000))}
    → ~${fmt(Math.ceil(DENOMINATOR / 10000))} → ~${fmt(Math.ceil(DENOMINATOR / 100000))}
    → final 10-20 coordinators.</p>
  </section>
  ${candidacyCard()}
  <section class="card">
    <h3>🛠 Projects ready for execution (${fmt(activeProjects.length)})</h3>
    ${activeProjects.length
      ? `<p class="muted">These projects covered their cost. Open them for the <b>coordinators’ deliberation before execution</b>:</p>` +
        activeProjects.map((p) => `<div class="list-item"><span><b>${esc(p.title)}</b><br>
          <span class="small">${fmt(projectCovered(p))}€ covered · ${p.agree.length} agree</span></span>
          <button type="button" class="btn secondary small-btn" data-open-project-deliberation="${esc(p.id)}">Deliberation</button></div>`).join("")
      : '<div class="empty"><div class="empty-ico">🛠</div><p>No project has covered its cost yet.<br>Once it does, the deliberation before execution starts here.</p></div>'}
    <p class="small">Coordinator candidates: ${fmt(coordCandidates.length)} · Guardian candidates: ${fmt(guardianCandidates.length)}</p>
  </section>`;
}
function bindCoordinators() {
  bindCandidacyButtons();
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  const back = document.getElementById("backFromCoordinators");
  if (back) back.onclick = () => { ui.tab = "home"; render(); window.scrollTo(0, 0); };
  document.querySelectorAll("[data-open-project-deliberation]").forEach((el) => {
    el.onclick = () => {
      ui.tab = "projects"; ui.projectId = null; ui.goalId = null; render();
      const sec = document.getElementById("deliberation-" + el.getAttribute("data-open-project-deliberation"));
      if (sec) requestAnimationFrame(() => sec.scrollIntoView({ behavior: "smooth", block: "start" }));
    };
  });
}
function deliberationSection(p) {
  if (!projectActive(p)) return "";
  const notes = (S.deliberations || []).filter((d) => d.projectId === p.id);
  const me = S.user;
  const myRole = me && isCandidate("coordinator", me.username)
    ? ' <span class="badge">Coordinator candidate</span>' : "";
  return `
  <div class="deliberation" id="deliberation-${esc(p.id)}">
    <h4>🧭 Coordinators’ deliberation before execution</h4>
    <p class="small">The cost was covered by those who agree. Before execution, coordinators emerge from <b>groups of 10</b> (${fmt(p.agree.length)} agreeing on this project) for final thoughts and necessary changes. The deliberation <b>proposes</b> changes — <b>no veto</b>: it does not cancel the project.</p>
    ${pyramidHtml(Math.max(p.agree.length, 1), "Pyramid for those agreeing on this project")}
    <p class="small">👂 The moderator may listen to / read the final coordinators’ conversation, but <b>does not vote</b> unless elected up to the final 10. That is why there is no moderator vote button here.</p>
    <div class="deliberation-notes">
    ${notes.length ? notes.map((d) => `
      <div class="comment-item">
        <div class="comment-head">${personHtml(d.authorUsername, d.authorName)}${isCandidate("coordinator", d.authorUsername) ? ' <span class="badge">Coordinator candidate</span>' : ""}
        <span class="small">${esc(fmtDate(d.ts))}</span></div>
        <p class="comment-text">${renderCommentText(d)}</p>
      </div>`).join("")
      : '<p class="small">No final thought/change yet. Groups of 10 discuss on whatever platform suits them; final thoughts are recorded here.</p>'}
    </div>
    ${me ? `
    <label for="deliberationText-${esc(p.id)}">Final thought / necessary change, @${esc(me.username)}${myRole}</label>
    <textarea id="deliberationText-${esc(p.id)}" rows="3" maxlength="1000"
      placeholder="What should we watch out for or change before execution?"></textarea>
    <p class="form-error" id="deliberationError-${esc(p.id)}" role="alert" hidden></p>
    <button type="button" class="btn secondary" data-deliberation-btn="${esc(p.id)}">Record final thought</button>`
    : `<div class="sign-in-callout"><p><b>Sign-in is required to join the deliberation.</b><br>
         Real name, username and password — no email.</p>
         <button type="button" class="btn" data-signin-btn>${t("sign_in")}</button></div>`}
    <button type="button" class="btn secondary" data-open-coordinators>🧭 Coordinators space & candidacies</button>
  </div>`;
}

// ---------------- Home ----------------
function fmtDate(ts) {
  try {
    return new Date(ts).toLocaleString(CCI18N.locale(),
      { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch (e) { return ""; }
}
function announcementsCard() {
  const list = [...(S.announcements || [])].sort((a, b) => b.ts - a.ts);
  if (!list.length && !isModerator()) return ""; // no noise when there is no announcement
  const items = list.length ? list.map((a) => `
    <article class="rule announcement">
      ${a.title ? `<b>${esc(a.title)}</b><br>` : ""}${esc(a.text).replace(/\n/g, "<br>")}
      <div class="small ann-meta">📣 ${personHtml(a.authorUsername, a.authorName, "person-avatar-sm")} (Moderator) · ${esc(fmtDate(a.ts))}</div>
    </article>`).join("")
    : '<div class="empty"><div class="empty-ico">📣</div><p>No announcements yet.<br>When the moderator posts a message, it will appear here for everyone.</p></div>';
  const form = isModerator() ? `
    <label for="announcementTitle">Announcement title (optional)</label>
    <input id="announcementTitle" type="text" placeholder="e.g. We are starting">
    <label for="announcementText">Message to everyone</label>
    <textarea id="announcementText" rows="3" placeholder="Write the message that will appear to everyone on Home"></textarea>
    <button class="btn" id="postAnnouncementBtn">📣 Post announcement</button>
    <p class="small">Only the moderator posts announcements. The moderator does not delete projects or goals.</p>` : "";
  return `
  <section class="card">
    <h2>📣 ${t("announcements")}</h2>
    ${items}
    ${form}
  </section>`;
}
function viewHome() {
  const count = connectedCount();
  const pct = count / DENOMINATOR * 100;
  const me = S.user;
  const myCountry = me ? countryStats().find((m) => m.name === me.country) : null;
  let connectBlock = "";
  if (!me) {
    connectBlock = `<p class="muted">Sign in first (below), then tap “I connect” to be counted.</p>`;
  } else if (!me.connected) {
    connectBlock = `
      <label for="connectCountry">${t("your_country")}</label>
      <select id="connectCountry">${countryOptions(me.country)}</select>
      <button class="btn green" id="connectBtn">${t("connect_btn")}</button>
      <p class="small">You declare a coordination commitment. No money moves now; the work starts when 100% are connected.</p>`;
  } else {
    connectBlock = `
      <p class="muted">✅ You are connected in ${esc(me.country)}${myCountry ? ` (${fmtPct(myCountry.pct)} of the country)` : ""}. Share the app so the next people can join.</p>
      <button class="btn secondary" id="disconnectBtn">${t("disconnect_btn")}</button>`;
  }
  return `
  <section class="card hero">
    <span class="eyebrow"><span class="dot"></span>${t("counter_live")}</span>
    <h2>${t("home_title")}</h2>
    <div class="counter-num">${fmt(count)}</div>
    <div class="counter-of">${t("counter_of", { total: fmt(DENOMINATOR), pct: fmtPct(pct) })}</div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, pct).toFixed(2)}" aria-label="${t("home_title")}"><div style="width:${Math.min(100, pct)}%"></div></div>
    <div class="hero-stats">
      <div class="hero-stat"><span class="hs-num">${fmt(count)}</span><span class="hs-label">${t("connected_people")}</span></div>
      <div class="hero-stat"><span class="hs-num">${fmt(Math.max(0, DENOMINATOR - count))}</span><span class="hs-label">${t("remaining")}</span></div>
      <div class="hero-stat"><span class="hs-num">${fmt(Math.ceil(DENOMINATOR / 100))}</span><span class="hs-label">${t("guardians_total")}</span></div>
    </div>
    <p class="small">Denominator: ${fmt(DENOMINATOR)} people — a UN estimate (~8.1–8.2 billion, 2024–2026). It is an estimate and will be updated as UN figures change. Guardians needed at 100%: <b>${fmt(Math.ceil(DENOMINATOR / 100))}</b> (1 per 100 people, each holding up to 100).</p>
    <div class="milestones" aria-label="${t("milestones")}">
      <span class="small"><b>${t("milestones")}:</b></span>
      ${MILESTONES.map((m) => `<span class="meta-chip ${count >= m ? "milestone-hit" : ""}">${count >= m ? "✓ " : ""}${fmt(m)}${m === DENOMINATOR ? " (100%)" : ""}</span>`).join("")}
    </div>
    ${connectBlock}
    <p class="small sync-line">${esc(syncLabel())}</p>
  </section>
  ${announcementsCard()}
  ${authCard()}
  <section class="card">
    <h3>🧭 Guardians & coordinators</h3>
    <p class="muted">Apply as a <b>guardian</b> (1 per 100, up to 100) or <b>coordinator</b> in your Profile (tap the avatar above; Settings are inside Profile). Coordinators emerge before each project execution, from groups of 10 up to the final 10-20.</p>
    <p class="small">Guardian candidates: ${fmt(candidates("guardian").length)} · Coordinator candidates: ${fmt(candidates("coordinator").length)}</p>
    <div class="btn-row">
      <button type="button" class="btn secondary" id="homeCandidacyBtn">✋ ${t("candidacy")}</button>
      <button type="button" class="btn" data-open-coordinators>Coordinators space</button>
    </div>
  </section>
  <details class="card fold">
    <summary>${t("how_it_works")}</summary>
    <div class="steps">
      <div class="step"><span class="step-num">1</span><p><b>Goal</b> = the direction (e.g. end hunger). It gathers support, citizen comments and ideas.</p></div>
      <div class="step"><span class="step-num">2</span><p><b>Project</b> = the concrete step with a cost. You tap “I agree / I disagree”; only those who agree pay, everyone the same amount, and the project activates when the cost is covered — no majority and no veto.</p></div>
      <div class="step"><span class="step-num">3</span><p><b>Groups of 100:</b> each group chooses a guardian who holds up to <b>100</b>. For larger amounts more guardians are added — the limit never changes.</p></div>
      <div class="step"><span class="step-num">4</span><p><b>Coordinators</b> only coordinate: they hold no money and do not cancel projects. Ideas from below, ~10 final, continuously evaluated.</p></div>
    </div>
    <p class="small">We are citizens, not an organisation: autonomous entities operating cooperatively. Data stays on your phone and is signed by it; the shared server is a simple board.</p>
  </details>
  <section class="card qr-card" aria-label="${t("share_app")}">
    <h3>📲 ${t("share_app")}</h3>
    <div class="qr-wrap">
    <p class="muted">${t("qr_placeholder")}</p>
    <div class="qr-frame"><canvas class="qr-img" id="globalQrCanvas" width="264" height="264" role="img" aria-label="Placeholder QR: Collective Coordination Global"></canvas></div>
    <div class="url-box" id="appUrl">Collective Coordination Global — not deployed yet</div>
    <div class="btn-row">
      <button class="btn secondary" id="copyUrlBtn">Copy text</button>
      <button class="btn" id="shareBtn">Share</button>
    </div>
    </div>
  </section>`;
}
function bindHome() {
  bindAuth(); bindCandidacyButtons();
  const homeCandidacyBtn = document.getElementById("homeCandidacyBtn");
  if (homeCandidacyBtn) homeCandidacyBtn.onclick = () => {
    ui.tab = "profile"; render();
    const sec = document.getElementById("candidacySection");
    if (sec) requestAnimationFrame(() => sec.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const postAnnouncementBtn = document.getElementById("postAnnouncementBtn");
  if (postAnnouncementBtn) postAnnouncementBtn.onclick = () => {
    if (!isModerator()) return toast("Only the moderator posts announcements.");
    const title = document.getElementById("announcementTitle").value.trim();
    const text = document.getElementById("announcementText").value.trim();
    if (!text) return toast("Write the announcement message first.");
    S.announcements = S.announcements || [];
    const ann = { id: uid(), title, text,
      authorName: S.user.name, authorUsername: S.user.username, ts: Date.now() };
    S.announcements.unshift(ann);
    save(); render();
    recordAction("announcement", { id: ann.id, title, text, authorName: S.user.name });
    toast("The announcement was posted on Home for everyone. 📣");
  };
  const qrCanvas = document.getElementById("globalQrCanvas");
  if (qrCanvas && window.CCQR) { try { CCQR.draw(qrCanvas, QR_TEXT, 264); } catch (e) {} }
  const url = QR_TEXT; // placeholder text only — no live URL yet
  const copyBtn = document.getElementById("copyUrlBtn");
  if (copyBtn) copyBtn.onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast("Copied."); }
    catch (e) { toast(url); }
  };
  const shareBtn = document.getElementById("shareBtn");
  if (shareBtn) shareBtn.onclick = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "Collective Coordination", text: "Collective Coordination — 100% of Earth. Coordination first. (Global edition, not deployed yet.)" }); } catch (e) {}
    } else if (copyBtn) copyBtn.onclick();
  };
  const connectBtn = document.getElementById("connectBtn");
  if (connectBtn) connectBtn.onclick = () => {
    S.user.country = document.getElementById("connectCountry").value;
    S.user.connected = true;
    upsertConnection(S.user); save(); render();
    recordAction("connection", { name: S.user.name, country: S.user.country, connected: true });
    toast("You are connected! You are in the counter. 🎉");
  };
  const disconnectBtn = document.getElementById("disconnectBtn");
  if (disconnectBtn) disconnectBtn.onclick = () => {
    S.user.connected = false;
    removeConnection(S.user.username); save(); render();
    recordAction("connection", { name: S.user.name, country: S.user.country, connected: false });
    toast("You disconnected from the counter.");
  };
}


// ---------------- Virality / agreement-prediction ranking ----------------
// Transparent model (no paid promotion, no hidden manipulation): every reel
// shows "why you see this" from its top contributing signals.
// Score(item, user) = sum_i w_i * f_i / sum_i w_i(available), f_i in [0,1]:
//   affinity   .22  token overlap with goals/projects the user supported,
//                    agreed with or commented on (+ own comment on the item)
//   circle     .18  share of the confirmed circle supporting/agreeing/commenting
//   momentum   .14  virality velocity: recent comments (exp decay, tau=7d)
//                    + supporters/agree per day of age, log-normalised
//   popularity .12  log1p(supporters+agree), normalised by the feed maximum
//   discussion .08  recent comment activity, exp decay (tau=14d)
//   locality   .08  share of supporters/agree from the user's own area
//   skills     .06  token overlap of user skills/degrees with item text
//   lowCost    .05  1/(1+perPerson): cheaper per person -> likelier agreement
//                    (goals: mean of their projects; no projects -> neutral .5)
//   freshness  .04  exp(-ageDays/30)
//   explore    .03  UCB-style novelty 1/sqrt(1+n) + deterministic daily hash
//                    jitter, so the feed is not always the same order
// Cold start (new/guest user): affinity/circle/skills/locality are
// unavailable and their weights are dropped + renormalised, so ranking falls
// back to momentum/popularity/discussion/freshness/exploration.
// Already supported/agreed items are multiplied by 0.35 and disagreed
// projects by 0.1, so discovery of new items comes first. Ties break by
// newest first, then id, for a stable deterministic order.
const VIRALITY_WEIGHTS = { affinity: 0.22, circle: 0.18, momentum: 0.14,
  popularity: 0.12, discussion: 0.08, locality: 0.08, skills: 0.06,
  lowCost: 0.05, freshness: 0.04, explore: 0.03 };
const VIRALITY_REASONS = { affinity: "similar to what you supported", circle: "your friends support it",
  momentum: "rising fast", popularity: "many people support it",
  discussion: "being discussed now", locality: "near you",
  skills: "matches your skills", lowCost: "small contribution",
  freshness: "fresh", explore: "something new for you",
  already: "you already support it" };
function virTokens(text) {
  return new Set(String(text || "").toLowerCase().normalize("NFD")
    .replace(/[̀-ͯ]/g, "").split(/[^a-zα-ω0-9]+/i)
    .filter((w) => w.length > 2));
}
function virOverlap(a, b) {
  if (!a.size || !b.size) return 0;
  let hit = 0; a.forEach((w) => { if (b.has(w)) hit++; });
  return hit / Math.sqrt(a.size * b.size); // cosine-like, in [0,1]
}
function virHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}
function virUserProfile() {
  const me = S.user;
  if (!me) return null;
  const liked = new Set();
  S.goals.forEach((g) => { if (g.supporters.includes(me.username))
    virTokens(g.title + " " + g.desc).forEach((w) => liked.add(w)); });
  S.projects.forEach((p) => { if (p.agree.includes(me.username))
    virTokens(p.title + " " + p.desc).forEach((w) => liked.add(w)); });
  S.comments.forEach((c) => { if (c.authorUsername === me.username) {
    const g = S.goals.find((x) => x.id === c.goalId);
    if (g) virTokens(g.title + " " + g.desc).forEach((w) => liked.add(w)); } });
  const skillTokens = new Set();
  (me.skills || []).concat((me.degrees || []).map((d) => d.name || d))
    .forEach((s) => virTokens(s).forEach((w) => skillTokens.add(w)));
  return { me, liked, skillTokens,
    circle: new Set(confirmedCircle(me.username).map((a) => a.username)),
    area: me.country || "" };
}
function virScore(kind, item, prof, maxPop, now) {
  const isGoal = kind === "goal";
  const projects = isGoal ? S.projects.filter((p) => p.goalId === item.id) : [item];
  const comments = S.comments.filter((c) => isGoal
    ? c.goalId === item.id : c.projectId === item.id);
  const backers = isGoal ? item.supporters : item.agree;
  const ageDays = Math.max(0.04, (now - (item.ts || now)) / 86400000);
  const recent = (tau) => comments.reduce((s, c) =>
    s + Math.exp(-Math.max(0, now - c.ts) / (tau * 86400000)), 0);
  const textTokens = virTokens(item.title + " " + item.desc);
  const f = {}, avail = {};
  const set = (k, v, ok) => { f[k] = Math.max(0, Math.min(1, v)); avail[k] = ok !== false; };
  set("popularity", Math.log1p(backers.length +
    (isGoal ? projects.reduce((s, p) => s + p.agree.length, 0) : 0)) / maxPop);
  set("momentum", Math.min(1, (recent(7) + Math.log1p(backers.length / ageDays)) / 3));
  set("discussion", Math.min(1, recent(14) / 3));
  set("freshness", Math.exp(-ageDays / 30));
  const perPerson = isGoal
    ? (projects.length ? projects.reduce((s, p) => s + (p.perPerson || 1), 0) / projects.length : null)
    : (item.perPerson || 1);
  set("lowCost", perPerson == null ? 0.5 : 1 / (1 + perPerson));
  const day = new Date(now).toISOString().slice(0, 10);
  set("explore", 0.6 / Math.sqrt(1 + backers.length + comments.length) +
    0.4 * virHash((prof ? prof.me.username : "guest") + "|" + item.id + "|" + day));
  if (prof) {
    const ownComment = comments.some((c) => c.authorUsername === prof.me.username);
    set("affinity", Math.max(virOverlap(prof.liked, textTokens), ownComment ? 0.8 : 0),
      prof.liked.size > 0 || ownComment);
    const circleHits = new Set();
    backers.concat(comments.map((c) => c.authorUsername))
      .forEach((u) => { if (prof.circle.has(u)) circleHits.add(u); });
    set("circle", prof.circle.size ? circleHits.size / prof.circle.size : 0,
      prof.circle.size > 0);
    const local = backers.filter((u) => { const a = accountByUsername(u);
      return a && prof.area && a.country === prof.area; }).length;
    set("locality", backers.length ? local / backers.length : 0,
      !!prof.area && backers.length > 0);
    set("skills", virOverlap(prof.skillTokens, textTokens), prof.skillTokens.size > 0);
  } else {
    ["affinity", "circle", "locality", "skills"].forEach((k) => set(k, 0, false));
  }
  let num = 0, den = 0; const contrib = [];
  Object.keys(VIRALITY_WEIGHTS).forEach((k) => {
    if (!avail[k]) return;
    num += VIRALITY_WEIGHTS[k] * f[k]; den += VIRALITY_WEIGHTS[k];
    contrib.push([k, VIRALITY_WEIGHTS[k] * f[k], f[k]]);
  });
  let score = den ? num / den : 0;
  let already = false;
  if (prof && backers.includes(prof.me.username)) { score *= 0.35; already = true; }
  if (prof && !isGoal && item.disagree.includes(prof.me.username)) score *= 0.1;
  contrib.sort((a, b) => b[1] - a[1]);
  const reasons = contrib.filter((c) => c[2] >= 0.25 && VIRALITY_REASONS[c[0]])
    .slice(0, 3).map((c) => VIRALITY_REASONS[c[0]]);
  if (already) reasons.unshift(VIRALITY_REASONS.already);
  return { item, score, reasons: [...new Set(reasons)].slice(0, 3), features: f };
}
function virRank(kind, items) {
  const now = Date.now();
  const prof = virUserProfile();
  const pops = items.map((it) => Math.log1p((kind === "goal" ? it.supporters : it.agree).length));
  const maxPop = Math.max(1, ...pops);
  return items.map((it) => virScore(kind, it, prof, maxPop, now))
    .sort((a, b) => b.score - a.score || (b.item.ts || 0) - (a.item.ts || 0) ||
      String(a.item.id).localeCompare(String(b.item.id)));
}
function rankedGoals() { return virRank("goal", S.goals); }
function rankedProjects(list) { return virRank("project", list || S.projects); }
function whyHtml(ranked) {
  if (!ranked || !ranked.reasons.length) return "";
  return `<p class="why-line">✨ ${t("why_you_see")}: ${ranked.reasons.map(esc).join(" · ")}</p>`;
}

// ---------------- Goals (reels) ----------------
// Goals appear in a full-screen vertical feed, like reels:
// one reel = one goal, swipe/scroll-snap between. Comments button ->
// ONLY comments under the goal. Projects button -> ONLY the goal’s projects.
// Each project has its own comment space.
function goalTag(g) {
  return g.id === "g-spread" ? '<span class="badge">' + t("first_goal") + '</span>'
    : g.id === "g-hunger" ? '<span class="badge green">' + t("first_social") + '</span>' : "";
}
function openGoal(goalId, view) {
  ui.goalId = goalId;
  ui.projectId = null;
  ui.goalView = view === "comments" ? "comments" : "projects";
  ui.goalFocus = ui.goalView === "comments" ? "comments" : null;
  const i = rankedGoals().findIndex((r) => r.item.id === goalId);
  if (i >= 0) ui.reelIndex = i;
  render();
  window.scrollTo(0, 0);
}
function openProjectComments(projectId) {
  const p = S.projects.find((x) => x.id === projectId);
  if (!p) { toast("Project not found."); return; }
  ui.projectReturn = { tab: ui.tab, goalId: ui.goalId, goalView: ui.goalView };
  ui.projectId = projectId;
  ui.goalId = p.goalId;
  render(); window.scrollTo(0, 0);
}
function goSignIn() {
  ui.tab = "home"; ui.goalId = null; ui.projectId = null; ui.goalFocus = null;
  render(); window.scrollTo(0, 0);
  toast("Sign in here with name, username and password — no email.");
}
function toggleGoalSupport(goalId) {
  if (!S.user) { toast("Sign-in is required to support first."); goSignIn(); return false; }
  const g = S.goals.find((x) => x.id === goalId);
  if (!g) { toast("Goal not found."); return false; }
  const i = g.supporters.indexOf(S.user.username);
  if (i >= 0) g.supporters.splice(i, 1); else g.supporters.push(S.user.username);
  save(); render();
  recordAction("goal_support", { goalId: g.id, supporting: i < 0 });
  toast(i < 0 ? "You support this goal ✓" : "You removed your support.");
  return true;
}
function goalReel(ranked, idx) {
  const g = ranked.item;
  const projects = S.projects.filter((p) => p.goalId === g.id);
  const comments = S.comments.filter((c) => c.goalId === g.id && !c.projectId);
  const supporting = !!(S.user && g.supporters.includes(S.user.username));
  return `
  <article class="reel-card reel-tone-${idx % 4}" data-reel-goal="${esc(g.id)}" aria-label="${t("nav_goals")}: ${esc(g.title)}">
    <div class="reel-top">
      <span class="reel-count">${idx + 1} / ${S.goals.length}</span>
      ${goalTag(g)}
    </div>
    <div class="reel-body">
      <div class="reel-eyebrow">🎯 ${t("nav_goals")}</div>
      <h2 class="reel-title">${esc(g.title)}</h2>
      <p class="reel-desc">${esc(g.desc)}</p>
      <div class="goal-meta reel-meta">
        <span class="meta-chip">👥 ${fmt(g.supporters.length)} supporters</span>
        <span class="meta-chip">🛠 ${projects.length} ${t("projects")}</span>
        <span class="meta-chip">💬 ${comments.length} ${t("comments")}</span>
      </div>
      ${whyHtml(ranked)}
    </div>
    <div class="reel-actions">
      <button type="button" class="btn reel-btn ${supporting ? "secondary" : "green"}" data-reel-support="${esc(g.id)}">${supporting ? "✓ " + t("supported") : t("support")}</button>
      <button type="button" class="btn secondary reel-btn" data-reel-comments="${esc(g.id)}">💬 ${t("comments")}</button>
      <button type="button" class="btn secondary reel-btn" data-reel-projects="${esc(g.id)}">🛠 ${t("projects")}</button>
    </div>
    ${idx < S.goals.length - 1 ? '<div class="reel-swipe-hint" aria-hidden="true">⌄ swipe for the next goal</div>' : ""}
  </article>`;
}
function proposeGoalSheet() {
  if (!ui.proposeGoalOpen) return "";
  return `
  <section class="card propose-goal-sheet" id="proposeGoalSheet">
    <div class="row"><h3>${t("propose_goal")}</h3>
      <button type="button" class="btn secondary small-btn" id="closeProposeGoalBtn">Close</button></div>
    ${S.user ? `
    <label for="goalTitle">Goal title</label>
    <input id="goalTitle" type="text" placeholder="e.g. Clean water for everyone">
    <label for="goalDesc">Description</label>
    <textarea id="goalDesc" rows="3" placeholder="What do we want to achieve, and why?"></textarea>
    <p class="form-error" id="goalError" role="alert" hidden></p>
    <button type="button" class="btn" id="addGoalBtn">${t("propose_goal")}</button>`
    : `<p class="muted">To propose a goal you need to sign in with real name, username and password — no email.</p>
    <button type="button" class="btn" id="goalSignInBtn">${t("sign_in")}</button>`}
  </section>`;
}
function viewGoals() {
  if (ui.goalId) return viewGoalDetail(ui.goalId);
  return `
  <div class="reels-head">
    <div>
      <h2>🎯 ${t("goals")}</h2>
      <p class="small">Swipe up/down. Order predicts what you are likeliest to agree with — no paid promotion. Comments = goal comments only · Projects = projects only.</p>
    </div>
    <button type="button" class="reel-add-btn" id="openProposeGoalBtn" aria-label="${t("propose_goal")}" title="${t("propose_goal")}">+</button>
  </div>
  ${proposeGoalSheet()}
  <div class="reels-feed" id="reelsFeed" aria-label="Goals as reels">
    ${rankedGoals().map(goalReel).join("")}
  </div>`;
}
// Shared comment space for goal or project, with @username mentions.
function commentsSection(opts) {
  const me = S.user;
  const comments = opts.comments;
  return `
  <section class="card" id="${opts.sectionId}">
    <h3>${opts.title}</h3>
    <p class="muted">${opts.subtitle}</p>
    <div id="${opts.listId}">
    ${comments.length ? comments.map((c) => `
      <div class="comment-item" id="comment-${esc(c.id)}">
        <div class="comment-head">${personHtml(c.authorUsername, c.authorName)}<span class="small">${new Date(c.ts).toLocaleString(CCI18N.locale())}</span></div>
        <p class="comment-text">${renderCommentText(c)}</p>
      </div>`).join("") : `<div class="empty"><div class="empty-ico">💬</div><p>${opts.emptyText}</p></div>`}
    </div>
    <hr class="sep">
    ${me ? `
    <label for="${opts.textId}">Your comment, @${esc(me.username)}</label>
    <div class="mention-wrap">
      <textarea id="${opts.textId}" rows="3" maxlength="1000" placeholder="${opts.placeholder}"></textarea>
    </div>
    <p class="small mention-hint">Type <b>@</b> to mention another citizen, like on social media.</p>
    <p class="form-error" id="${opts.errorId}" role="alert" hidden></p>
    <button type="button" class="btn secondary" id="${opts.buttonId}">${t("post_comment")}</button>`
    : `<div class="sign-in-callout"><p><b>Sign-in is required to comment.</b><br>You are not signed in on this device. Sign in with real name, username and password — no email — and come back here.</p>
       <button type="button" class="btn" data-signin-btn>Sign in to comment</button></div>`}
  </section>`;
}
function goalComments(goalId) {
  return S.comments.filter((c) => c.goalId === goalId && !c.projectId);
}
function projectComments(projectId) {
  return S.comments.filter((c) => c.projectId === projectId);
}
function viewGoalDetail(goalId) {
  const g = S.goals.find((x) => x.id === goalId);
  if (!g) { ui.goalId = null; ui.projectId = null; return viewGoals(); }
  if (ui.projectId) return viewProjectDetail(ui.projectId);
  const projects = S.projects.filter((p) => p.goalId === g.id);
  const comments = goalComments(g.id);
  const me = S.user;
  const supporting = me && g.supporters.includes(me.username);
  const view = ui.goalView === "comments" ? "comments" : "projects";
  const body = view === "comments"
    ? commentsSection({
        sectionId: "commentsSection", listId: "commentsList",
        title: "💬 " + t("comments"),
        subtitle: "Only the comments under this goal, visible to everyone. Each comment is signed by the citizen’s phone.",
        comments,
        emptyText: "No comments on this goal yet.<br>Write the first one.",
        textId: "commentText", errorId: "commentError", buttonId: "addCommentBtn",
        placeholder: "Write your thought or idea for this goal… (@ to mention a citizen)"
      })
    : `
  <section class="card" id="goalProjectsSection">
    <h3>🛠 ${t("projects")}</h3>
    ${projects.length ? rankedProjects(projects).map((r) => projectCard(r.item, { why: r })).join("") : '<div class="empty"><div class="empty-ico">🛠</div><p>No projects yet.<br>Propose the first one below or from the Projects tab.</p></div>'}
  </section>
  ${proposeProjectCard(g.id)}`;
  return `
  <button type="button" class="back-link" id="backGoals">← ${t("back")}</button>
  <section class="card">
    <div class="row"><h2>${esc(g.title)}</h2>${goalTag(g)}</div>
    <p class="muted">${esc(g.desc)}</p>
    <p class="small">👥 ${fmt(g.supporters.length)} supporters · 🛠 ${projects.length} ${t("projects")} · 💬 ${comments.length} ${t("comments")}</p>
    ${me ? `<button type="button" class="btn ${supporting ? "secondary" : "green"}" id="supportBtn">${supporting ? "✓ " + t("supported") : t("support")}</button>`
         : `<div class="sign-in-callout"><p><b>You are not signed in on this device.</b><br>Support and comments require sign-in with real name, username and password — no email.</p>
            <button type="button" class="btn" data-signin-btn>${t("sign_in")}</button></div>`}
    <div class="goal-view-tabs" role="tablist" aria-label="Goal comments or projects">
      <button type="button" role="tab" aria-selected="${view === "comments"}" class="goal-view-tab ${view === "comments" ? "on" : ""}" data-goal-view="comments">💬 ${t("comments")} (${comments.length})</button>
      <button type="button" role="tab" aria-selected="${view === "projects"}" class="goal-view-tab ${view === "projects" ? "on" : ""}" data-goal-view="projects">🛠 ${t("projects")} (${projects.length})</button>
    </div>
  </section>
  ${body}`;
}
function viewProjectDetail(projectId) {
  const p = S.projects.find((x) => x.id === projectId);
  if (!p) { ui.projectId = null; return viewGoalDetail(ui.goalId); }
  const comments = projectComments(p.id);
  return `
  <button type="button" class="back-link" id="backProject">← ${t("back")}</button>
  ${projectCard(p, { detail: true })}
  ${commentsSection({
    sectionId: "projectCommentsSection", listId: "projectCommentsList",
    title: "💬 " + t("comments"),
    subtitle: "Its own comment space: only comments for this project, visible to everyone and signed by each citizen’s phone.",
    comments,
    emptyText: "No comments on this project yet.<br>Write the first one.",
    textId: "projectCommentText", errorId: "projectCommentError",
    buttonId: "addProjectCommentBtn",
    placeholder: "Write about this project… (@ to mention a citizen)"
  })}`;
}
function publishComment({ goalId, projectId, boxId, errorId }) {
  const err = document.getElementById(errorId);
  const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); };
  try {
    if (!S.user) return fail("Sign-in is required to comment first.");
    const box = document.getElementById(boxId);
    const text = box ? box.value.trim() : "";
    if (!text) { fail("Write your comment first."); if (box) box.focus(); return; }
    if (!goalId) return fail("Open a goal or project first to comment.");
    const comment = { id: uid(), goalId, projectId: projectId || null, text,
      mentions: parseMentionUsernames(text),
      authorName: S.user.name, authorUsername: S.user.username, ts: Date.now() };
    S.comments.push(comment);
    notifyMentions(comment);
    save(); render();
    recordAction("comment", { id: comment.id, goalId: comment.goalId,
      projectId: comment.projectId, text: comment.text,
      mentions: comment.mentions, authorName: comment.authorName });
    const named = comment.mentions.filter((u) => u !== S.user.username);
    toast(named.length
      ? `Your comment was published and mentioned: ${named.map((u) => "@" + u).join(", ")} 💬`
      : "Your comment was published! 💬");
    const item = document.getElementById("comment-" + comment.id);
    if (item) item.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (e) { fail("The comment was not published. Try again."); }
}
function bindGoals() {
  // Reels feed: remember which reel we are on so position survives render.
  const feed = document.getElementById("reelsFeed");
  if (feed) {
    const restore = () => {
      const h = feed.clientHeight;
      if (h > 0 && ui.reelIndex > 0) feed.scrollTop = ui.reelIndex * h;
    };
    requestAnimationFrame(restore);
    let ticking = false;
    feed.addEventListener("scroll", () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const h = feed.clientHeight;
        if (h > 0) ui.reelIndex = Math.max(0, Math.min(S.goals.length - 1, Math.round(feed.scrollTop / h)));
      });
    }, { passive: true });
  }
  document.querySelectorAll("[data-reel-goal]").forEach((el) => {
    el.onclick = (e) => {
      if (e.target.closest("button")) return;
      openGoal(el.getAttribute("data-reel-goal"));
    };
  });
  document.querySelectorAll("[data-reel-support]").forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); toggleGoalSupport(el.getAttribute("data-reel-support")); };
  });
  document.querySelectorAll("[data-reel-comments]").forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); openGoal(el.getAttribute("data-reel-comments"), "comments"); };
  });
  document.querySelectorAll("[data-reel-projects]").forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); openGoal(el.getAttribute("data-reel-projects"), "projects"); };
  });
  const openPropose = document.getElementById("openProposeGoalBtn");
  if (openPropose) openPropose.onclick = () => {
    ui.proposeGoalOpen = !ui.proposeGoalOpen; render();
    const sheet = document.getElementById("proposeGoalSheet");
    if (sheet) sheet.scrollIntoView({ behavior: "smooth", block: "start" });
    const t = document.getElementById("goalTitle");
    if (t) t.focus();
  };
  const closePropose = document.getElementById("closeProposeGoalBtn");
  if (closePropose) closePropose.onclick = () => { ui.proposeGoalOpen = false; render(); };
  const goalSignIn = document.getElementById("goalSignInBtn");
  if (goalSignIn) goalSignIn.onclick = goSignIn;
  const addGoal = document.getElementById("addGoalBtn");
  if (addGoal) addGoal.onclick = () => {
    const err = document.getElementById("goalError");
    const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); };
    try {
      if (!S.user) return fail("Sign in first to propose a goal.");
      const title = document.getElementById("goalTitle").value.trim();
      const desc = document.getElementById("goalDesc").value.trim();
      if (!title) return fail("Enter a goal title.");
      const goal = { id: uid(), title, desc: desc || "—", supporters: [S.user.username], createdBy: S.user.username, ts: Date.now() };
      S.goals.push(goal);
      ui.proposeGoalOpen = false;
      ui.reelIndex = S.goals.length - 1;
      save(); render();
      recordAction("goal", { id: goal.id, title: goal.title, desc: goal.desc });
      toast("Goal proposed! 🎯");
    } catch (e) { fail("The goal was not published. Try again."); }
  };
  const back = document.getElementById("backGoals");
  if (back) back.onclick = () => { ui.goalId = null; ui.projectId = null; ui.goalFocus = null; render(); };
  const backProject = document.getElementById("backProject");
  if (backProject) backProject.onclick = () => {
    const ret = ui.projectReturn || {};
    ui.projectId = null;
    if (ret.tab && ret.tab !== "goals") { ui.tab = ret.tab; ui.goalId = null; }
    else { ui.tab = "goals"; ui.goalView = ret.goalView || "projects"; }
    render(); window.scrollTo(0, 0);
  };
  document.querySelectorAll("[data-goal-view]").forEach((el) => {
    el.onclick = () => {
      ui.goalView = el.getAttribute("data-goal-view") === "comments" ? "comments" : "projects";
      ui.projectId = null; render(); window.scrollTo(0, 0);
    };
  });
  const support = document.getElementById("supportBtn");
  if (support) support.onclick = () => toggleGoalSupport(ui.goalId);
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  const addComment = document.getElementById("addCommentBtn");
  if (addComment) addComment.onclick = () =>
    publishComment({ goalId: ui.goalId, projectId: null, boxId: "commentText", errorId: "commentError" });
  const addProjectComment = document.getElementById("addProjectCommentBtn");
  if (addProjectComment) addProjectComment.onclick = () => {
    const proj = S.projects.find((x) => x.id === ui.projectId);
    publishComment({ goalId: proj ? proj.goalId : ui.goalId, projectId: ui.projectId,
      boxId: "projectCommentText", errorId: "projectCommentError" });
  };
  ["commentText", "projectCommentText"].forEach((id) => {
    const box = document.getElementById(id);
    if (!box) return;
    bindMentionAutocomplete(box);
    box.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        const btn = document.getElementById(id === "commentText" ? "addCommentBtn" : "addProjectCommentBtn");
        if (btn) btn.click();
      }
    });
  });
  bindMentionLinks();
  if (ui.goalFocus === "comments") {
    ui.goalFocus = null;
    const section = document.getElementById("commentsSection");
    const commentBox = document.getElementById("commentText");
    if (section) requestAnimationFrame(() => {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
      if (commentBox) setTimeout(() => commentBox.focus({ preventScroll: true }), 350);
    });
  }
  bindProjects();
}

// ---------------- Projects ----------------
// Edit form for the owner only. Terms are prefilled with the proposed change
// when one exists (so saving a title fix keeps the proposal; setting the
// terms back to the current ones withdraws it).
function editProjectFormHtml(p) {
  const pc = sanitizeProposedChange(p.proposedChange, p);
  const terms = pc || p;
  const locked = projectTermsLocked(p);
  const freqOptions = PROJECT_FREQUENCIES.map((f) =>
    `<option value="${esc(f)}" ${f === terms.frequency ? "selected" : ""}>${esc(f)}</option>`).join("");
  return `
  <div class="edit-project-form" id="editProjectForm-${esc(p.id)}">
    <h4>✏️ ${t("edit_project")}</h4>
    ${locked ? `<p class="small">🔒 Other people already agree${projectActive(p) ? " and the cost is covered" : ""}, so changes to cost, contribution or frequency are saved as a <b>proposed change (not applied)</b> — the original terms stay in force. Title, description, proof and attachments still update.</p>` : ""}
    <label for="editProjTitle">Project title</label>
    <input id="editProjTitle" type="text" value="${esc(p.title)}">
    <label for="editProjDesc">Description — what, where, who executes</label>
    <textarea id="editProjDesc" rows="3">${esc(p.desc)}</textarea>
    <label for="editProjProof">How it will be proven (text)</label>
    <textarea id="editProjProof" rows="2" placeholder="e.g. delivery photos, purchase receipts and signed confirmations">${esc(p.proof || "")}</textarea>
    <label for="editProjCost">Total cost (€)</label>
    <input id="editProjCost" type="number" min="1" step="any" value="${esc(terms.cost)}">
    <label for="editProjPer">Contribution per person agreeing (€)</label>
    <input id="editProjPer" type="number" min="0.1" step="any" value="${esc(terms.perPerson)}">
    <label for="editProjFreq">Frequency</label>
    <select id="editProjFreq">${freqOptions}</select>
    <label for="editProjAttachments">📎 Photos & PDF files — required project evidence</label>
    <input id="editProjAttachments" type="file" accept="image/*,.pdf,application/pdf" multiple>
    <p class="small">Up to ${PROJECT_ATTACHMENT_MAX_FILES} files. Photos are compressed automatically; each PDF up to ${fmtBytes(PROJECT_PDF_MAX_BYTES)}, total attachments up to ${fmtBytes(PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES)} (stored locally on this device).</p>
    <div id="editAttachmentsPreview">${stagedAttachmentsHtml(ui.editAttachments, "data-remove-edit-staged")}</div>
    <p class="form-error" id="editProjectError" role="alert" ${ui.editAttachmentError ? "" : "hidden"}>${esc(ui.editAttachmentError || "")}</p>
    <div class="btn-row">
      <button type="button" class="btn" data-save-edit-project="${esc(p.id)}">${t("save_changes")}</button>
      <button type="button" class="btn secondary" data-cancel-edit-project="${esc(p.id)}">${t("cancel")}</button>
    </div>
  </div>`;
}
function projectCard(p, opts) {
  opts = opts || {};
  const covered = projectCovered(p);
  const active = projectActive(p);
  const pct = Math.min(100, p.cost ? covered / p.cost * 100 : 0);
  const me = S.user;
  const myVote = me ? (p.agree.includes(me.username) ? "agree" : p.disagree.includes(me.username) ? "disagree" : null) : null;
  const goal = S.goals.find((g) => g.id === p.goalId);
  return `
  <div class="card" style="margin-bottom:12px">
    <div class="row"><h3>${esc(p.title)}</h3>
      ${active ? '<span class="badge green">ACTIVATED</span>' : '<span class="badge gray">Gathering agreements</span>'}
    </div>
    <p class="muted">${esc(p.desc)}</p>
    ${p.proof ? `<p class="small">🧾 How it will be proven: ${esc(p.proof)}</p>` : ""}
    ${opts.why ? whyHtml(opts.why) : ""}
    ${p.createdBy && p.createdBy !== "system" ? `<p class="small">Proposed by: ${personHtml(p.createdBy)}</p>` : ""}
    ${editedMarkerHtml(p)}
    ${attachmentsHtml(p, opts.detail)}
    <p class="small">🎯 Goal: ${esc(goal ? goal.title : "—")} · Cost: <b>${fmt(p.cost)}€</b> ·
      Contribution: <b>${fmt(p.perPerson)}€ ${esc(p.frequency)}</b> the same for everyone ·
      ${fmt(Math.ceil(p.cost / p.perPerson))} people agreeing are needed</p>
    <div class="progress"><div style="width:${pct}%"></div></div>
    <p class="small">Covered <b>${fmt(covered)}€</b> of ${fmt(p.cost)}€ (${fmtPct(pct)}) ·
      👍 ${p.agree.length} agree · 👎 ${p.disagree.length} disagree ·
      Guardians for the amount: ${guardiansNeeded(covered)} (up to 100 each)</p>
    ${active ? '<p class="small">✅ The cost was covered by those who agree — the project is executed. Nobody, neither coordinator nor moderator, can cancel it.</p>' : ""}
    ${proposedChangeHtml(p)}
    ${isProjectOwner(p) && ui.editingProjectId !== p.id
      ? `<button type="button" class="btn secondary" data-edit-project="${esc(p.id)}">✏️ ${t("edit_project")}</button>` : ""}
    ${isProjectOwner(p) && ui.editingProjectId === p.id ? editProjectFormHtml(p) : ""}
    ${deliberationSection(p)}
    ${me ? `
    <div class="vote-row">
      <button class="vote-btn agree ${myVote === "agree" ? "on" : ""}" data-vote="agree" data-project="${esc(p.id)}">${t("agree")} · ${fmt(p.perPerson)}€</button>
      <button class="vote-btn disagree ${myVote === "disagree" ? "on" : ""}" data-vote="disagree" data-project="${esc(p.id)}">${t("disagree")}</button>
    </div>` : '<p class="small">Sign in from Home to vote.</p>'}
    ${opts.detail ? "" : `<button type="button" class="btn secondary" data-open-project-comments="${esc(p.id)}">💬 ${t("comments")} (${projectComments(p.id).length})</button>`}
  </div>`;
}
function proposeProjectCard(fixedGoalId) {
  const goalSelect = fixedGoalId
    ? `<input type="hidden" id="projGoal" value="${esc(fixedGoalId)}">`
    : `<label for="projGoal">Goal</label>
       <select id="projGoal">${S.goals.map((g) => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join("")}</select>`;
  return `
  <section class="card">
    <h3>${t("propose_project")}</h3>
    <p class="small">Ideas from below: any citizen can propose. The contribution is the same for everyone; the amount and frequency are set by the project, with no upper limit.</p>
    ${goalSelect}
    <label for="projTitle">Project title</label>
    <input id="projTitle" type="text" placeholder="e.g. 500 meals in our town">
    <label for="projDesc">Description — what, where, who executes</label>
    <textarea id="projDesc" rows="3"></textarea>
    <label for="projProof">How it will be proven (text)</label>
    <textarea id="projProof" rows="2" placeholder="e.g. delivery photos, purchase receipts and signed confirmations"></textarea>
    <label for="projCost">Total cost (€)</label>
    <input id="projCost" type="number" min="1" step="any" placeholder="1000">
    <label for="projPer">Contribution per person agreeing (€)</label>
    <input id="projPer" type="number" min="0.1" step="any" placeholder="1">
    <label for="projFreq">Frequency</label>
    <select id="projFreq">
      <option>one-off</option><option>per month</option><option>per year</option>
    </select>
    <label for="projAttachments">📎 Photos & PDF files — required project evidence</label>
    <input id="projAttachments" type="file" accept="image/*,.pdf,application/pdf" multiple>
    <p class="small">Up to ${PROJECT_ATTACHMENT_MAX_FILES} files. Photos are compressed automatically; each PDF up to ${fmtBytes(PROJECT_PDF_MAX_BYTES)}, total attachments up to ${fmtBytes(PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES)} (stored locally on this device).</p>
    <div id="projAttachmentsPreview">${stagedAttachmentsHtml()}</div>
    <p class="form-error" id="projAttachmentError" role="alert" ${ui.projectAttachmentError ? "" : "hidden"}>${esc(ui.projectAttachmentError || "")}</p>
    <button class="btn" id="addProjectBtn">${t("propose_project")}</button>
    ${S.user ? "" : '<p class="small">Sign in from Home first to propose.</p>'}
  </section>`;
}
function viewProjects() {
  if (ui.projectId) return viewProjectDetail(ui.projectId);
  return `
  <section class="card">
    <h2>🛠 ${t("projects")}</h2>
    <p class="muted">Before each project you tap “I agree” or “I disagree”. Only those who agree pay, everyone the same, and the project activates as soon as its cost is covered — no majority, no veto from coordinators.</p>
  </section>
  ${S.projects.length ? rankedProjects().map((r) => projectCard(r.item, { why: r })).join("") : '<section class="card"><div class="empty"><div class="empty-ico">🛠</div><p>No projects yet.<br>Propose the first project below — ideas come from below.</p></div></section>'}
  ${proposeProjectCard(null)}`;
}
function bindProjects() {
  bindCandidacyButtons(); bindMentionLinks();
  document.querySelectorAll("[data-open-project-comments]").forEach((el) => {
    el.onclick = () => openProjectComments(el.getAttribute("data-open-project-comments"));
  });
  // Edit your own project (owner only; the button is not rendered for others,
  // and the save handler re-checks ownership).
  const showEditError = (msg) => {
    ui.editAttachmentError = msg || "";
    const err = document.getElementById("editProjectError");
    if (err) { err.textContent = ui.editAttachmentError; err.hidden = !ui.editAttachmentError; }
    if (msg) toast(msg);
  };
  const paintEditStaged = () => {
    const box = document.getElementById("editAttachmentsPreview");
    if (box) box.innerHTML = stagedAttachmentsHtml(ui.editAttachments, "data-remove-edit-staged");
    document.querySelectorAll("[data-remove-edit-staged]").forEach((el) => {
      el.onclick = () => {
        ui.editAttachments.splice(Number(el.getAttribute("data-remove-edit-staged")), 1);
        showEditError(validateAttachments(ui.editAttachments));
        paintEditStaged();
      };
    });
  };
  document.querySelectorAll("[data-edit-project]").forEach((el) => {
    el.onclick = () => {
      const p = S.projects.find((x) => x.id === el.getAttribute("data-edit-project"));
      if (!p || !isProjectOwner(p)) return toast("Only the proposer can edit this project.");
      ui.editingProjectId = p.id;
      ui.editAttachments = sanitizeAttachments(p.attachments).map((a) => ({ ...a }));
      ui.editAttachmentError = "";
      render();
      const form = document.getElementById("editProjectForm-" + p.id);
      if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
      const title = document.getElementById("editProjTitle");
      if (title) title.focus();
    };
  });
  document.querySelectorAll("[data-cancel-edit-project]").forEach((el) => {
    el.onclick = () => {
      ui.editingProjectId = null; ui.editAttachments = []; ui.editAttachmentError = "";
      render();
    };
  });
  if (ui.editingProjectId) {
    paintEditStaged();
    const editAttachInput = document.getElementById("editProjAttachments");
    if (editAttachInput) editAttachInput.onchange = async () => {
      const files = [...(editAttachInput.files || [])];
      const errors = [];
      for (const file of files) {
        try {
          if ((ui.editAttachments || []).length >= PROJECT_ATTACHMENT_MAX_FILES)
            throw new Error("Up to " + PROJECT_ATTACHMENT_MAX_FILES + " attachments per project (photos + PDF).");
          const att = await processProjectAttachmentFile(file);
          const err = validateAttachments([...ui.editAttachments, att]);
          if (err) throw new Error(err);
          ui.editAttachments.push(att);
        } catch (e) { errors.push(e && e.message ? e.message : "The file was not accepted."); }
      }
      editAttachInput.value = "";
      paintEditStaged();
      showEditError(errors.join(" "));
      if (!errors.length && files.length) toast("Attachments added to the project. 📎");
    };
  }
  document.querySelectorAll("[data-save-edit-project]").forEach((el) => {
    el.onclick = () => {
      const p = S.projects.find((x) => x.id === el.getAttribute("data-save-edit-project"));
      if (!p || !isProjectOwner(p)) return showEditError("Only the proposer can edit this project.");
      const title = document.getElementById("editProjTitle").value.trim();
      const desc = document.getElementById("editProjDesc").value.trim();
      const proof = document.getElementById("editProjProof").value.trim();
      const cost = parseFloat(document.getElementById("editProjCost").value);
      const perPerson = parseFloat(document.getElementById("editProjPer").value);
      const frequency = document.getElementById("editProjFreq").value;
      if (!title) return showEditError("Enter a project title.");
      if (!(cost > 0)) return showEditError("Enter a total cost greater than 0.");
      if (!(perPerson > 0)) return showEditError("Enter a contribution per person greater than 0.");
      if (!PROJECT_FREQUENCIES.includes(frequency))
        return showEditError("Choose a frequency: one-off, per month or per year.");
      const attachments = sanitizeAttachments(ui.editAttachments || []);
      const attError = validateAttachments(attachments);
      if (attError) return showEditError(attError);
      const backup = JSON.parse(JSON.stringify(p));
      const result = applyProjectEdit(p, { title, desc, proof, cost, perPerson,
        frequency, attachments, editedAt: Date.now() });
      if (!save()) { // quota: roll back, keep the form open for fixing
        const i = S.projects.findIndex((x) => x.id === p.id);
        if (i >= 0) S.projects[i] = backup;
        return showEditError("It does not fit in local storage (localStorage limit). Remove or shrink attachments and try again — the edit was not saved.");
      }
      ui.editingProjectId = null; ui.editAttachments = []; ui.editAttachmentError = "";
      render();
      recordAction("project_edit", { projectId: p.id, title: p.title, desc: p.desc,
        proof: p.proof, cost, perPerson, frequency,
        attachments: attachmentMeta(p.attachments),
        editedAt: p.editedAt, editCount: p.editCount,
        proposedChange: p.proposedChange || null });
      toast(result.proposed
        ? "Project updated. The new cost/contribution is a proposed change (not applied) — the original terms stay in force. ✏️"
        : "Project updated. ✏️");
    };
  });
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  document.querySelectorAll("[data-deliberation-btn]").forEach((el) => {
    el.onclick = () => {
      const projectId = el.getAttribute("data-deliberation-btn");
      const err = document.getElementById("deliberationError-" + projectId);
      const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); };
      try {
        if (!S.user) return fail("Sign-in is required for the deliberation first.");
        const box = document.getElementById("deliberationText-" + projectId);
        const text = box ? box.value.trim() : "";
        if (!text) { fail("Write the final thought or change first."); if (box) box.focus(); return; }
        const note = { id: uid(), projectId, text,
          authorName: S.user.name, authorUsername: S.user.username, ts: Date.now() };
        S.deliberations = S.deliberations || [];
        S.deliberations.push(note);
        save(); render();
        recordAction("deliberation", { id: note.id, projectId, text, authorName: note.authorName });
        toast("The final thought was recorded in the deliberation. 🧭");
        const sec = document.getElementById("deliberation-" + projectId);
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) { fail("Not recorded. Try again."); }
    };
  });
  document.querySelectorAll("[data-vote]").forEach((el) => {
    el.onclick = () => {
      if (!S.user) return toast("Sign in first.");
      const p = S.projects.find((x) => x.id === el.getAttribute("data-project"));
      const vote = el.getAttribute("data-vote");
      const username = S.user.username;
      const wasActive = projectActive(p);
      p.agree = p.agree.filter((e) => e !== username);
      p.disagree = p.disagree.filter((e) => e !== username);
      p[vote].push(username);
      save(); render();
      recordAction("project_vote", { projectId: p.id, vote });
      if (!wasActive && projectActive(p)) toast("🎉 The project was activated — the cost was covered!");
      else toast(vote === "agree" ? "You agreed. Your contribution only counts if the cost is covered." : "Your disagreement was recorded — you do not pay and you do not block the others.");
    };
  });
  // Project attachments: multi image/PDF pick, preview, limits with clear errors.
  const showAttachmentError = (msg) => {
    ui.projectAttachmentError = msg || "";
    const err = document.getElementById("projAttachmentError");
    if (err) { err.textContent = ui.projectAttachmentError; err.hidden = !ui.projectAttachmentError; }
    if (msg) toast(msg);
  };
  const paintStaged = () => {
    const box = document.getElementById("projAttachmentsPreview");
    if (box) box.innerHTML = stagedAttachmentsHtml();
    document.querySelectorAll("[data-remove-staged]").forEach((el) => {
      el.onclick = () => {
        ui.projectAttachments.splice(Number(el.getAttribute("data-remove-staged")), 1);
        showAttachmentError(validateAttachments(ui.projectAttachments));
        paintStaged();
      };
    });
  };
  paintStaged();
  const attachInput = document.getElementById("projAttachments");
  if (attachInput) attachInput.onchange = async () => {
    const files = [...(attachInput.files || [])];
    const errors = [];
    for (const file of files) {
      try {
        if ((ui.projectAttachments || []).length >= PROJECT_ATTACHMENT_MAX_FILES)
          throw new Error("Up to " + PROJECT_ATTACHMENT_MAX_FILES + " attachments per project (photos + PDF).");
        const att = await processProjectAttachmentFile(file);
        const err = validateAttachments([...ui.projectAttachments, att]);
        if (err) throw new Error(err);
        ui.projectAttachments.push(att);
      } catch (e) { errors.push(e && e.message ? e.message : "The file was not accepted."); }
    }
    attachInput.value = "";
    paintStaged();
    showAttachmentError(errors.join(" "));
    if (!errors.length && files.length)
      toast("Attachments added to the project. 📎");
  };
  const addProject = document.getElementById("addProjectBtn");
  if (addProject) addProject.onclick = () => {
    if (!S.user) return toast("Sign in from Home first.");
    const title = document.getElementById("projTitle").value.trim();
    const desc = document.getElementById("projDesc").value.trim();
    const proofEl = document.getElementById("projProof");
    const proof = proofEl ? proofEl.value.trim() : "";
    const cost = parseFloat(document.getElementById("projCost").value);
    const perPerson = parseFloat(document.getElementById("projPer").value);
    const frequency = document.getElementById("projFreq").value;
    const goalId = document.getElementById("projGoal").value;
    if (!title) return toast("Enter a project title.");
    if (!(cost > 0)) return toast("Enter a total cost greater than 0.");
    if (!(perPerson > 0)) return toast("Enter a contribution per person greater than 0.");
    const attachments = sanitizeAttachments(ui.projectAttachments || []);
    const attError = validateAttachments(attachments);
    if (attError) { showAttachmentError(attError); return; }
    const proj = { id: uid(), goalId, title, desc: desc || "—", proof, cost, perPerson,
      frequency, agree: [S.user.username], disagree: [], createdBy: S.user.username,
      attachments, ts: Date.now() };
    S.projects.unshift(proj);
    if (!save()) { // quota: project is not kept half-saved, attachments stay for fixing
      S.projects = S.projects.filter((x) => x.id !== proj.id);
      showAttachmentError("It does not fit in local storage (localStorage limit). Remove or shrink attachments and try again — the project was not published.");
      return;
    }
    ui.projectAttachments = []; ui.projectAttachmentError = "";
    render();
    recordAction("project", { id: proj.id, goalId, title, desc: proj.desc, proof: proj.proof, cost, perPerson, frequency,
      attachments: attachmentMeta(attachments) });
    toast("Project proposed, and you agree first! 🛠");
  };
}

// ---------------- Map (world) ----------------
// Schematic world view: country dots by lon/lat, continents, country list.
// Connection % per country comes from the country declared in the profile.
function lonLatToXY(lon, lat, w, h) {
  const x = (lon + 180) / 360 * w;
  const y = h - (lat + 60) / 145 * h; // clip Antarctica / far north
  return [Math.max(4, Math.min(w - 4, x)), Math.max(4, Math.min(h - 4, y))];
}
function viewMap() {
  const stats = countryStats();
  const continents = continentStats();
  const w = 400, h = 220;
  const pins = stats.filter((m) => m.name !== DEFAULT_COUNTRY).map((m) => {
    const [x, y] = lonLatToXY(m.lon, m.lat, w, h);
    const r = 2.5 + Math.min(7, Math.sqrt(m.pop) / 6000);
    const fill = m.pct >= 50 ? "#0aa37e" : m.pct >= 10 ? "#e8a10c" : m.connected > 0 ? "#0b5cad" : "#b9c9da";
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" fill-opacity="0.85" stroke="#ffffff" stroke-width="0.7"><title>${esc(m.name)}: ${fmt(m.connected)} / ${fmt(m.denom)} (${fmtPct(m.pct)})</title></circle>`;
  }).join("");
  const q = ui.mapSearch.trim().toLowerCase();
  const list = stats
    .filter((m) => !q || m.name.toLowerCase().includes(q) || m.continent.toLowerCase().includes(q))
    .sort((a, b) => b.pct - a.pct || b.pop - a.pop)
    .slice(0, 60);
  const totalGuardians = Math.ceil(DENOMINATOR / 100);
  return `
  <section class="card">
    <h2>🗺 ${t("world_map")}</h2>
    <p class="muted">Every country sees its own 100%. Guardians in total: <b>${fmt(totalGuardians)}</b> (1 per 100 people on Earth). Country and continent populations are rounded estimates (~2024–2026, UN-based) and will be updated.</p>
    <div class="map-shell">
    <svg class="map-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t("world_map")}">
      <defs><linearGradient id="mapLand" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#d9ebfa"/><stop offset="1" stop-color="#d7f0e6"/>
      </linearGradient></defs>
      <rect x="0" y="0" width="${w}" height="${h}" rx="12" fill="url(#mapLand)"/>
      ${pins}
    </svg>
    </div>
    <div class="map-legend"><span class="meta-chip">🔵 Started</span><span class="meta-chip">🟡 10%+</span><span class="meta-chip">🟢 50%+</span><span class="meta-chip">⚪ Nobody yet</span></div>
    <p class="small">Schematic map — each dot is a country in the list below.</p>
  </section>
  <section class="card">
    <h3>${t("continents")}</h3>
    ${continents.map((c) => `
      <div class="list-item">
        <span>${esc(c.name)}<br>
          <span class="small">${fmt(c.connected)} / ${fmt(c.pop)} connected · ${fmt(c.guardians)} guardians</span></span>
        <span class="pct">${fmtPct(c.pct)}</span>
      </div>`).join("")}
    <p class="small">Antarctica has no permanent population. People who pick “Other / not listed” count in the world counter but not in a continent above.</p>
  </section>
  <section class="card">
    <h3>${t("countries")}</h3>
    <input id="mapSearch" type="search" placeholder="${t("search_country")}" value="${esc(ui.mapSearch)}">
    ${list.map((m) => `
      <div class="list-item">
        <span>${esc(m.name)} <span class="small">(${esc(m.continent)})</span><br>
          <span class="small">${fmt(m.connected)} / ${fmt(m.denom)} connected · ${fmt(m.guardians)} guardians</span></span>
        <span class="pct">${fmtPct(m.pct)}</span>
      </div>`).join("") || '<p class="muted">No country found.</p>'}
    <p class="small">Denominators are rounded population estimates. “Other / not listed” is the remainder of the world population not in the countries above.</p>
  </section>`;
}
function bindMap() {
  const input = document.getElementById("mapSearch");
  if (!input) return;
  input.oninput = () => {
    ui.mapSearch = input.value;
    const pos = input.selectionStart;
    render();
    const again = document.getElementById("mapSearch");
    if (again) { again.focus(); again.setSelectionRange(pos, pos); }
  };
}

// ---------------- Profile ----------------
function settingsCard() {
  const st = ledgerStatus();
  const pub = S.user && S.user.publicKey;
  return `
  <section class="card" id="settingsSection">
    <h3>${t("settings")} — shared server & sync</h3>
    <p class="muted">Local-first: data lives on your phone and every action is <b>signed</b> by it. With a shared server, signed records sync so the counter, goals, projects and announcements are the same for everyone. Without a server the app works fully locally.</p>
    <p class="small"><b>${esc(syncLabel())}</b><br>
    Records in the local ledger: ${fmt(st.total)} · waiting: ${fmt(st.pending)}
    ${pub ? `<br>Public key: <span class="mono">${esc(pub.x.slice(0, 18))}…</span> (the private key never leaves the device)` : ""}</p>
    <label for="serverUrlInput">Shared server address</label>
    <input id="serverUrlInput" type="url" inputmode="url" autocapitalize="none"
      placeholder="https://sync.example.org" value="${esc(st.serverUrl)}">
    <div class="btn-row">
      <button class="btn secondary" id="saveServerBtn">Save server</button>
      <button class="btn" id="syncNowBtn">Sync now</button>
    </div>
    <p class="small">Empty = local mode. The server holds no passwords, email or money and cannot forge your record.</p>
  </section>`;
}
function bindSettings() {
  const saveBtn = document.getElementById("saveServerBtn");
  if (saveBtn) saveBtn.onclick = () => {
    const url = document.getElementById("serverUrlInput").value.trim();
    if (url && !/^https?:\/\//i.test(url)) return toast("The address must start with https://");
    if (window.CCLedger) CCLedger.setServerUrl(url);
    render();
    toast(url ? "Shared server set." : "Local mode — no server.");
    if (url) syncNow(true);
  };
  const syncBtn = document.getElementById("syncNowBtn");
  if (syncBtn) syncBtn.onclick = () => syncNow(true);
}
function viewProfile() {
  const me = S.user;
  if (!me) {
    return `<section class="card"><h2>👤 ${t("profile_title")}</h2>
      <p class="muted">Sign in for a profile with photo, @username, degrees and skills. Settings are inside Profile.</p></section>
      ${authCard()}
      ${languageCard()}
      ${candidacyCard()}
      ${settingsCard()}`;
  }
  const stats = countryStats().find((m) => m.name === me.country);
  const groupNo = stats ? Math.floor(Math.max(0, stats.connected - 1) / 100) + 1 : 1;
  const mod = isModerator();
  return `
  <section class="card" id="profileSection">
    <div class="profile-head">
      ${personAvatarHtml(me.username, me.name, "person-avatar-xl")}
      <div class="profile-head-meta">
        <div class="row"><h2>@${esc(me.username)}</h2>
        ${mod ? '<span class="badge">Moderator</span>' : ""}</div>
        <p class="muted">${esc(me.name)} · local account, no email<br>
        ${esc(me.country)} · ${me.connected ? "✅ connected in the counter" : "⏳ not in the counter yet (Home → I connect)"}</p>
        <p>${trustBadge(accountByUsername(me.username))}</p>
      </div>
    </div>
    <p class="small">👁 Your <b>@username</b> and photo are visible to everyone (comments, mentions, lists, candidacies, messages). Your <b>real name</b> is visible only to you and your confirmed circle — everyone else sees only @${esc(me.username)} and your photo.</p>
    <label for="profilePhotoFile">${t("profile_photo")}</label>
    <div class="profile-photo-row">
      ${personAvatarHtml(me.username, me.name, "person-avatar-lg")}
      <div class="profile-photo-actions">
        <input id="profilePhotoFile" type="file" accept="image/*">
        <p class="small">Compressed automatically (up to ${PROFILE_PHOTO_MAX_DIM}px) and stored locally.</p>
        ${me.photo ? '<button type="button" class="btn red small-btn" id="removePhotoBtn">Remove photo</button>' : ""}
      </div>
    </div>
    <p class="form-error" id="profilePhotoError" role="alert" hidden></p>
    <hr class="sep">
    <label for="profileUsername">Username (public, visible to everyone)</label>
    <input id="profileUsername" type="text" autocomplete="username" autocapitalize="none"
      value="${esc(me.username)}" placeholder="e.g. catscene13">
    <label for="profileName">${t("real_name")} (friends / confirmed circle only)</label>
    <input id="profileName" type="text" autocomplete="name" value="${esc(me.name)}">
    <label for="profilePasswordConfirm">${t("password")} (only if you change username)</label>
    <input id="profilePasswordConfirm" type="password" autocomplete="current-password"
      placeholder="Your current password">
    <p class="form-error" id="profileIdentityError" role="alert" hidden></p>
    <button class="btn secondary" id="saveIdentityBtn">Save username & name</button>
    <hr class="sep">
    <label for="profileCountry">${t("change_country")}</label>
    <select id="profileCountry">${countryOptions(me.country)}</select>
    <button class="btn secondary" id="saveCountryBtn">${t("save_country")}</button>
  </section>
  ${languageCard()}
  <section class="card">
    <h3>👥 My group of 100</h3>
    <p class="muted">Group #${fmt(groupNo)} in ${esc(me.country)}${stats ? ` · ${fmt(stats.connected)} connected in the country (${fmtPct(stats.pct)})` : ""}. Each group chooses the guardian it trusts — holding up to 100, and can be the physical centre for the neighbourhood’s elders. Coordinators only coordinate, based on reliability and ability, and emerge before each project execution from groups of 10 up to the final 10-20.</p>
  </section>
  ${candidacyCard()}
  <section class="card">
    <h3>🧩 ${t("skills")}</h3>
    <p class="small">The community knows who can help where.</p>
    <div>${(me.skills || []).map((s, i) =>
      `<span class="chip">${esc(s)}<button data-del-skill="${i}" aria-label="Remove">✕</button></span>`).join("") || '<span class="muted">No skills yet.</span>'}</div>
    <input id="skillInput" type="text" placeholder="e.g. cooking, electrician, translation">
    <button class="btn secondary" id="addSkillBtn">Add skill</button>
  </section>
  <section class="card">
    <h3>🎓 ${t("degrees")}</h3>
    <p class="small">Upload degrees/certifications (PDF or image). Stored locally on this device in this edition.</p>
    ${(me.degrees || []).map((d, i) => `
      <div class="list-item"><span>📄 ${esc(d.name)}<br><span class="small">${fmt(d.size / 1024)} KB</span></span>
      <span>${d.dataUrl ? `<a href="${d.dataUrl}" download="${esc(d.name)}" style="color:var(--gold);font-weight:700">${t("download")}</a> ` : ""}
      <button class="btn red small-btn" data-del-degree="${i}">Remove</button></span></div>`).join("") || '<p class="muted">No degrees yet.</p>'}
    <input id="degreeFile" type="file" accept=".pdf,image/*">
    <button class="btn secondary" id="addDegreeBtn">Upload degree</button>
  </section>
  ${circleCard(me)}
  ${settingsCard()}
  ${recoveryCard(me)}
  ${mod ? `
  <section class="card">
    <h3>🛡 Moderator</h3>
    <p class="muted">Oversight of reports and content, and announcements to everyone on Home, without deleting projects or goals. <b>Limit:</b> the moderator cannot delete projects or goals, and a project whose cost was covered by those who agree is cancelled by neither moderator nor coordinators.</p>
    <p class="small">Local data: ${fmt(S.connections.length)} connections · ${S.goals.length} goals · ${S.projects.length} projects · ${S.comments.length} comments</p>
  </section>` : ""}
  <section class="card">
    <button class="btn red" id="logoutBtn">Sign out of account</button>
    <p class="small">Signing out of the account does not remove you from the counter; that is what the button on Home is for.</p>
  </section>`;
}
// Public username change: all references move (comments, mentions,
// messages, votes, candidacies, circle, recovery). Password required,
// because the local password hash is tied to the username.
function renameUsername(oldUser, newUser, password) {
  const acc = accountByUsername(oldUser);
  if (!acc || !S.user || S.user.username !== oldUser) return "Your account was not found.";
  if (!/^[a-z0-9._-]{3,30}$/.test(newUser))
    return "Username: 3-30 characters, Latin letters, numbers, . _ -";
  if (newUser === oldUser) return "";
  if (accountByUsername(newUser)) return "@" + newUser + " is already used by another citizen.";
  if (acc.passHash && passHash(oldUser, password) !== acc.passHash)
    return "To change username, enter your current password.";
  const swap = (u) => u === oldUser ? newUser : u;
  acc.username = newUser;
  if (acc.passHash) acc.passHash = passHash(newUser, password);
  S.user.username = newUser;
  if (S.user.passHash) S.user.passHash = acc.passHash;
  (S.connections || []).forEach((c) => { c.username = swap(c.username); });
  (S.goals || []).forEach((g) => { g.supporters = (g.supporters || []).map(swap); g.createdBy = swap(g.createdBy); });
  (S.projects || []).forEach((pr) => {
    pr.agree = (pr.agree || []).map(swap); pr.disagree = (pr.disagree || []).map(swap);
    pr.createdBy = swap(pr.createdBy);
  });
  (S.comments || []).forEach((c) => { c.authorUsername = swap(c.authorUsername);
    c.mentions = [...new Set((c.mentions || []).map(swap))]; });
  (S.notifications || []).forEach((n) => { n.toUser = swap(n.toUser); n.fromUser = swap(n.fromUser); });
  (S.messages || []).forEach((m) => { m.fromUser = swap(m.fromUser); m.toUser = swap(m.toUser); });
  (S.recoveries || []).forEach((r) => { r.oldUser = swap(r.oldUser); r.newUser = swap(r.newUser);
    r.confirmations = (r.confirmations || []).map(swap); });
  (S.announcements || []).forEach((a) => { a.authorUsername = swap(a.authorUsername); });
  (S.deliberations || []).forEach((d) => { d.authorUsername = swap(d.authorUsername); });
  (S.accounts || []).forEach((a) => (a.vouches || []).forEach((v) => { v.byUser = swap(v.byUser); }));
  if (ui.chatWith === oldUser) ui.chatWith = newUser;
  return "";
}
function bindProfile() {
  bindAuth(); bindSettings(); bindCandidacyButtons();
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  const me = S.user;
  if (!me) return;
  const saveCountry = document.getElementById("saveCountryBtn");
  if (saveCountry) saveCountry.onclick = () => {
    me.country = document.getElementById("profileCountry").value;
    if (me.connected) upsertConnection(me);
    save(); render(); toast("Country updated.");
  };
  // Profile photo: upload -> compression -> avatar everywhere; removal.
  const photoError = (msg) => {
    const err = document.getElementById("profilePhotoError");
    if (err) { err.textContent = msg || ""; err.hidden = !msg; }
    if (msg) toast(msg);
  };
  const photoInput = document.getElementById("profilePhotoFile");
  if (photoInput) photoInput.onchange = async () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;
    const oldPhoto = me.photo || "";
    try {
      const photo = await processProfilePhotoFile(file);
      me.photo = photo;
      if (!save()) { me.photo = oldPhoto; save();
        photoError("The photo does not fit in local storage (localStorage limit). Remove large attachments/degrees and try again.");
        render(); return; }
      render();
      recordAction("profile_photo", { name: me.name, photo });
      toast("Profile photo updated. 📸");
    } catch (e) {
      photoError(e && e.message ? e.message : "The photo was not uploaded. Try another image.");
    } finally { photoInput.value = ""; }
  };
  const removePhoto = document.getElementById("removePhotoBtn");
  if (removePhoto) removePhoto.onclick = () => {
    me.photo = ""; save(); render();
    recordAction("profile_photo", { name: me.name, photo: "" });
    toast("Profile photo removed.");
  };
  // Username (public) & real name (friends only).
  const saveIdentity = document.getElementById("saveIdentityBtn");
  if (saveIdentity) saveIdentity.onclick = () => {
    const err = document.getElementById("profileIdentityError");
    const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); };
    const newUsername = normUsername(document.getElementById("profileUsername").value);
    const newName = document.getElementById("profileName").value.trim();
    const password = document.getElementById("profilePasswordConfirm").value;
    if (!newName) return fail("Enter your real name (visible only to your confirmed circle).");
    const renameError = renameUsername(me.username, newUsername, password);
    if (renameError) return fail(renameError);
    me.name = newName;
    if (!save()) return fail("Not saved: local storage is full.");
    render();
    recordAction("identity", { name: me.name, username: me.username,
      country: me.country, photo: me.photo || "" });
    toast("Profile updated: publicly you appear as @" + me.username + ".");
  };
  bindCandidacyButtons();
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  const addSkill = document.getElementById("addSkillBtn");
  if (addSkill) addSkill.onclick = () => {
    const v = document.getElementById("skillInput").value.trim();
    if (!v) return toast("Write a skill.");
    me.skills = me.skills || [];
    if (!me.skills.includes(v)) me.skills.push(v);
    save(); render();
  };
  document.querySelectorAll("[data-del-skill]").forEach((el) => {
    el.onclick = () => { me.skills.splice(Number(el.getAttribute("data-del-skill")), 1); save(); render(); };
  });
  const addDegree = document.getElementById("addDegreeBtn");
  if (addDegree) addDegree.onclick = () => {
    const input = document.getElementById("degreeFile");
    const file = input.files && input.files[0];
    if (!file) return toast("Choose a degree file first.");
    const record = { name: file.name, size: file.size, type: file.type, dataUrl: "" };
    const finish = () => {
      me.degrees = me.degrees || [];
      me.degrees.push(record);
      save(); render(); toast("Degree added to your profile. 🎓");
    };
    if (file.size <= 1500000) {
      const reader = new FileReader();
      reader.onload = () => { record.dataUrl = reader.result; finish(); };
      reader.onerror = finish;
      reader.readAsDataURL(file);
    } else {
      finish();
      toast("Large file: only the name was kept (local limit).");
    }
  };
  document.querySelectorAll("[data-del-degree]").forEach((el) => {
    el.onclick = () => { me.degrees.splice(Number(el.getAttribute("data-del-degree")), 1); save(); render(); };
  });
  bindCircle(me); bindRecovery(me); bindSettings();
  const logout = document.getElementById("logoutBtn");
  if (logout) logout.onclick = () => {
    S.user = null; clearSessionMarker(); save(); render(); toast("Signed out.");
  };
}


// ---------------- Safety net / circle ----------------
function circleCard(me) {
  const myAcc = accountByUsername(me.username);
  const circle = confirmedCircle(me.username);
  const pendingForMe = (myAcc && myAcc.vouches || []).filter((v) => v.status === "pending");
  return `
  <section class="card">
    <h3>🕸 My circle — safety net</h3>
    <p class="muted">You declare who you know by their real name; they confirm “yes, I know them”. The more of your circle confirm you, the harder it is for someone to impersonate you.</p>
    <p>${trustBadge(myAcc)}</p>
    ${circle.length ? `<p class="small">Confirmed circle (friends — they see your real name, and you see theirs): ${circle.map((a) => esc(personDisplayName(a.username, a.name))).join(", ")}</p>` : ""}
    ${pendingForMe.length ? `<h4>Waiting for your confirmation</h4>` + pendingForMe.map((v) => `
      <div class="list-item"><span>${personHtml(v.byUser, v.byName)} says they know you<br><span class="small">The real name will appear after confirmation.</span></span>
      <span><button class="btn green small-btn" data-confirm-vouch="${esc(v.byUser)}">Yes, I know them</button>
      <button class="btn red small-btn" data-reject-vouch="${esc(v.byUser)}">No</button></span></div>`).join("") : ""}
    <label for="knowsInput">I also know… (names, one per line)</label>
    <textarea id="knowsInput" rows="2" placeholder="e.g. Maria Papadopoulou">${esc((me.knowsNames || []).join("\n"))}</textarea>
    <button class="btn secondary" id="saveKnowsBtn">Save circle</button>
  </section>`;
}
function bindCircle(me) {
  const saveKnows = document.getElementById("saveKnowsBtn");
  if (saveKnows) saveKnows.onclick = () => {
    me.knowsNames = document.getElementById("knowsInput").value
      .split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
    const acc = ensureAccount(me); linkDeclaredKnows(acc);
    save(); render(); toast("Your circle was saved. Those found will be asked to confirm.");
  };
  document.querySelectorAll("[data-confirm-vouch]").forEach((el) => {
    el.onclick = () => {
      const acc = accountByUsername(me.username);
      const v = (acc.vouches || []).find((x) => x.byUser === el.getAttribute("data-confirm-vouch"));
      if (v) v.status = "confirmed";
      save(); render();
      if (v) recordAction("vouch_confirm", { targetUsername: v.byUser, targetName: v.byName, fromName: me.name });
      toast("Confirmed. The net grows. 🕸");
    };
  });
  document.querySelectorAll("[data-reject-vouch]").forEach((el) => {
    el.onclick = () => {
      const acc = accountByUsername(me.username);
      acc.vouches = (acc.vouches || []).filter((x) => x.byUser !== el.getAttribute("data-reject-vouch"));
      save(); render();
    };
  });
}

// ---------------- Account recovery ----------------
function recoveryCard(me) {
  const others = S.accounts.filter((a) => a.username !== me.username);
  const myRequests = S.recoveries.filter((r) => r.newUser === me.username && r.status === "pending");
  const toConfirm = S.recoveries.filter((r) => r.status === "pending" &&
    r.newUser !== me.username && r.oldUser !== me.username &&
    !r.confirmations.includes(me.username) &&
    confirmedCircle(r.oldUser).some((a) => a.username === me.username));
  return `
  <section class="card">
    <h3>🔑 Recover an old account</h3>
    <p class="muted">Forgot your password? Create a new account and request recovery of the old one. <b>${RECOVERY_THRESHOLD} confirmations</b> are needed from the old account’s confirmed circle. Then history and conversations move to the new account and the old one is deleted.</p>
    ${myRequests.map((r) => {
      const old = accountByUsername(r.oldUser);
      return `<div class="rule">Recovery of <b>${esc(personDisplayName(r.oldUser, old && old.name))}</b>:
        <b>${r.confirmations.length}/${RECOVERY_THRESHOLD}</b> confirmations
        <div class="progress"><div style="width:${Math.min(100, r.confirmations.length / RECOVERY_THRESHOLD * 100)}%"></div></div></div>`;
    }).join("")}
    ${toConfirm.map((r) => {
      const old = accountByUsername(r.oldUser); const neu = accountByUsername(r.newUser);
      return `<div class="list-item"><span>${personHtml(r.newUser, neu && neu.name)} requests recovery of
        <b>${esc(personDisplayName(r.oldUser, old && old.name))}</b> (${r.confirmations.length}/${RECOVERY_THRESHOLD})</span>
        <button class="btn green small-btn" data-confirm-recovery="${esc(r.id)}">I confirm, it is them</button></div>`;
    }).join("")}
    ${others.length ? `
    <label for="recoverOld">My old account</label>
    <select id="recoverOld">${others.map((a) =>
      `<option value="${esc(a.username)}">${esc(personDisplayName(a.username, a.name))} — circle ${confirmedCircle(a.username).length}</option>`).join("")}</select>
    <button class="btn secondary" id="requestRecoveryBtn">Request recovery</button>`
    : '<p class="small">No other account on this device yet.</p>'}
  </section>`;
}
function completeRecovery(r) {
  const oldUser = r.oldUser, newUser = r.newUser;
  const old = accountByUsername(oldUser); const neu = accountByUsername(newUser);
  if (!old || !neu) return;
  // History transfer
  S.goals.forEach((g) => { g.supporters = g.supporters.map((e) => e === oldUser ? newUser : e);
    if (g.createdBy === oldUser) g.createdBy = newUser; });
  S.projects.forEach((p) => {
    p.agree = [...new Set(p.agree.map((e) => e === oldUser ? newUser : e))];
    p.disagree = [...new Set(p.disagree.map((e) => e === oldUser ? newUser : e))];
    if (p.createdBy === oldUser) p.createdBy = newUser;
  });
  S.comments.forEach((c) => { if (c.authorUsername === oldUser) { c.authorUsername = newUser; c.authorName = neu.name; }
    c.mentions = [...new Set((c.mentions || []).map((u) => u === oldUser ? newUser : u))]; });
  (S.notifications || []).forEach((n) => {
    if (n.toUser === oldUser) n.toUser = newUser;
    if (n.fromUser === oldUser) { n.fromUser = newUser; n.fromName = neu.name; }
  });
  (S.deliberations || []).forEach((d) => { if (d.authorUsername === oldUser) { d.authorUsername = newUser; d.authorName = neu.name; } });
  S.messages.forEach((m) => {
    if (m.fromUser === oldUser) m.fromUser = newUser;
    if (m.toUser === oldUser) m.toUser = newUser;
  });
  S.accounts.forEach((a) => (a.vouches || []).forEach((v) => {
    if (v.byUser === oldUser) { v.byUser = newUser; v.byName = neu.name; }
  }));
  neu.vouches = [...(neu.vouches || []),
    ...(old.vouches || []).filter((v) => v.byUser !== newUser &&
      !(neu.vouches || []).some((x) => x.byUser === v.byUser))];
  if (!neu.photo && old.photo) neu.photo = old.photo;
  neu.skills = [...new Set([...(neu.skills || []), ...(old.skills || [])])];
  neu.degrees = [...(neu.degrees || []), ...(old.degrees || [])];
  neu.knowsNames = [...new Set([...(neu.knowsNames || []), ...(old.knowsNames || [])])];
  neu.guardianCandidate = !!(neu.guardianCandidate || neu.guardianVolunteer || old.guardianCandidate || old.guardianVolunteer);
  neu.guardianVolunteer = neu.guardianCandidate;
  neu.guardianCandidateTs = neu.guardianCandidateTs || old.guardianCandidateTs || 0;
  neu.coordinatorCandidate = !!(neu.coordinatorCandidate || old.coordinatorCandidate);
  neu.coordinatorCandidateTs = neu.coordinatorCandidateTs || old.coordinatorCandidateTs || 0;
  if (old.connected) { neu.connected = true; neu.country = old.country; }
  removeConnection(oldUser);
  if (neu.connected) upsertConnection(neu);
  if (S.user && S.user.username === newUser) {
    S.user = { ...S.user, country: neu.country, connected: neu.connected,
      skills: neu.skills, degrees: neu.degrees, guardianVolunteer: neu.guardianVolunteer,
      guardianCandidate: neu.guardianCandidate, guardianCandidateTs: neu.guardianCandidateTs,
      coordinatorCandidate: neu.coordinatorCandidate, coordinatorCandidateTs: neu.coordinatorCandidateTs,
      photo: neu.photo || "", knowsNames: neu.knowsNames };
  }
  S.accounts = S.accounts.filter((a) => a.username !== oldUser); // the old one is deleted
  r.status = "completed"; r.completedTs = Date.now();
}
function bindRecovery(me) {
  const req = document.getElementById("requestRecoveryBtn");
  if (req) req.onclick = () => {
    const oldUser = document.getElementById("recoverOld").value;
    if (S.recoveries.some((r) => r.oldUser === oldUser && r.newUser === me.username && r.status === "pending"))
      return toast("A pending recovery request already exists.");
    S.recoveries.push({ id: uid(), oldUser, newUser: me.username, confirmations: [], status: "pending", ts: Date.now() });
    save(); render();
    toast(`The request was sent to the old account’s circle. ${RECOVERY_THRESHOLD} confirmations are needed.`);
  };
  document.querySelectorAll("[data-confirm-recovery]").forEach((el) => {
    el.onclick = () => {
      const r = S.recoveries.find((x) => x.id === el.getAttribute("data-confirm-recovery"));
      if (!r || r.status !== "pending") return;
      if (!confirmedCircle(r.oldUser).some((a) => a.username === me.username))
        return toast("Only the old account’s confirmed circle can confirm.");
      if (!r.confirmations.includes(me.username)) r.confirmations.push(me.username);
      if (r.confirmations.length >= RECOVERY_THRESHOLD) {
        completeRecovery(r); save(); render();
        toast("🎉 Recovery complete: history and conversations moved, the old account was deleted.");
      } else {
        save(); render();
        toast(`Confirmed (${r.confirmations.length}/${RECOVERY_THRESHOLD}).`);
      }
    };
  });
}

// ---------------- Private messages ----------------
function conversationsFor(username) {
  const map = new Map();
  S.messages.filter((m) => m.fromUser === username || m.toUser === username)
    .sort((a, b) => a.ts - b.ts)
    .forEach((m) => {
      const other = m.fromUser === username ? m.toUser : m.fromUser;
      if (!map.has(other)) map.set(other, []);
      map.get(other).push(m);
    });
  return [...map.entries()].map(([other, msgs]) => ({ other, msgs, last: msgs[msgs.length - 1] }))
    .sort((a, b) => b.last.ts - a.last.ts);
}
function viewMessages() {
  const me = S.user;
  if (!me) return `<section class="card"><h2>💬 ${t("messages")}</h2>
    <p class="muted">Sign in from Home first for private messages.</p></section>${authCard()}`;
  if (ui.chatWith) return viewChat(ui.chatWith);
  const convs = conversationsFor(me.username);
  const citizens = S.accounts.filter((a) => a.username !== me.username);
  return `
  ${notificationsCard()}
  <section class="card">
    <h2>💬 ${t("messages")}</h2>
    <p class="muted">1-to-1 conversations with citizens. Conversations belong to your history and are recovered with your circle.</p>
    ${convs.length ? convs.map((c) => {
      const a = accountByUsername(c.other);
      return `<div class="list-item chat-row" data-chat="${esc(c.other)}">
        <span>${personHtml(c.other, a && a.name)}<br>
        <span class="small">${c.last.fromUser === me.username ? "You: " : ""}${esc(c.last.text.slice(0, 60))}</span></span>
        <span class="small">${new Date(c.last.ts).toLocaleDateString(CCI18N.locale())}</span></div>`;
    }).join("") : '<p class="muted">No conversations yet. Start one from the citizens list below.</p>'}
  </section>
  <section class="card">
    <h3>🕸 Citizens & safety net</h3>
    <p class="small">Tap “I know them” for people you really know — they will be asked to confirm.</p>
    ${citizens.length ? citizens.map((a) => {
      const myVouch = (a.vouches || []).find((v) => v.byUser === me.username);
      return `<div class="list-item"><span>${personHtml(a.username, a.name)} · ${esc(a.country)}<br>${trustBadge(a)}</span>
      <span class="btn-col">
        <button class="btn secondary small-btn" data-chat="${esc(a.username)}">💬 Message</button>
        ${myVouch
          ? `<span class="small">${myVouch.status === "confirmed" ? "✓ You know them" : "⏳ Waiting for confirmation"}</span>`
          : `<button class="btn green small-btn" data-know="${esc(a.username)}">I know them</button>`}
      </span></div>`;
    }).join("") : '<p class="muted">No other citizen on this device yet. Share the app from Home!</p>'}
  </section>`;
}
function viewChat(otherUser) {
  const me = S.user;
  const a = accountByUsername(otherUser);
  const msgs = S.messages
    .filter((m) => (m.fromUser === me.username && m.toUser === otherUser) ||
                   (m.fromUser === otherUser && m.toUser === me.username))
    .sort((x, y) => x.ts - y.ts);
  return `
  <button class="back-link" id="backChats">← ${t("messages")}</button>
  <section class="card">
    <h3>${personHtml(otherUser, a && a.name, "person-avatar-lg")}</h3>
    <p>${trustBadge(a)}</p>
    <div class="chat-box">
      ${msgs.length ? msgs.map((m) => `
        <div class="msg ${m.fromUser === me.username ? "mine" : "theirs"}">${esc(m.text)}
          <div class="msg-time">${new Date(m.ts).toLocaleString(CCI18N.locale(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</div>
        </div>`).join("") : '<p class="muted">No exchange yet. Say hello!</p>'}
    </div>
    <label for="msgInput">${t("messages")}</label>
    <textarea id="msgInput" rows="2" placeholder="${t("write_message")}"></textarea>
    <button class="btn" id="sendMsgBtn">${t("send")}</button>
    <p class="small">Local data in this edition; with a backend, messages will arrive in real time.</p>
  </section>`;
}
function bindMessages() {
  bindAuth(); bindMentionLinks();
  document.querySelectorAll("[data-notification]").forEach((el) => {
    el.onclick = () => {
      const n = (S.notifications || []).find((x) => x.id === el.getAttribute("data-notification"));
      if (!n) return;
      n.read = true; save();
      if (n.projectId) { ui.tab = "projects"; openProjectComments(n.projectId); }
      else { ui.tab = "goals"; openGoal(n.goalId, "comments"); }
      const item = document.getElementById("comment-" + n.commentId);
      if (item) requestAnimationFrame(() =>
        item.scrollIntoView({ behavior: "smooth", block: "center" }));
    };
  });
  const markRead = document.getElementById("markMentionsReadBtn");
  if (markRead) markRead.onclick = () => {
    myNotifications().forEach((n) => { n.read = true; });
    save(); render(); toast("Notifications marked as read.");
  };
  document.querySelectorAll("[data-chat]").forEach((el) => {
    el.onclick = () => { ui.chatWith = el.getAttribute("data-chat"); render(); window.scrollTo(0, 0); };
  });
  document.querySelectorAll("[data-know]").forEach((el) => {
    el.onclick = () => {
      const target = accountByUsername(el.getAttribute("data-know"));
      const meAcc = ensureAccount(S.user);
      if (target && meAcc) { requestVouch(meAcc, target); save(); render();
        recordAction("vouch_request", { targetUsername: target.username, targetName: target.name, fromName: meAcc.name });
        toast("Sent: @" + target.username + " will be asked to confirm they know you."); }
    };
  });
  const back = document.getElementById("backChats");
  if (back) back.onclick = () => { ui.chatWith = null; render(); };
  const send = document.getElementById("sendMsgBtn");
  if (send) send.onclick = () => {
    const text = document.getElementById("msgInput").value.trim();
    if (!text) return toast("Write a message first.");
    S.messages.push({ id: uid(), fromUser: S.user.username, toUser: ui.chatWith, text, ts: Date.now() });
    save(); render();
  };
}

// ---------------- Render / navigation ----------------
function unreadCount() {
  if (!S.user) return 0;
  return S.messages.filter((m) => m.toUser === S.user.username &&
    m.ts > (S.lastReadMessages || 0)).length + unreadMentionCount();
}
function notificationsCard() {
  const list = myNotifications();
  if (!list.length) return "";
  const unread = list.filter((n) => !n.read).length;
  return `
  <section class="card" id="notificationsSection">
    <div class="row"><h3>🔔 Mention notifications</h3>
      ${unread ? `<span class="badge">${unread} new</span>` : ""}</div>
    <p class="small">When someone mentions you with <b>@${esc(S.user.username)}</b> in a comment, it appears here.</p>
    ${list.slice(0, 20).map((n) => {
      const goal = S.goals.find((g) => g.id === n.goalId);
      const proj = n.projectId ? S.projects.find((p) => p.id === n.projectId) : null;
      const where = proj ? `project “${proj.title}”` : goal ? `goal “${goal.title}”` : "a comment";
      return `<div class="list-item notification-item ${n.read ? "" : "unread"}" data-notification="${esc(n.id)}" role="button" tabindex="0">
        <span>${n.read ? "💬" : "🔔"} ${personHtml(n.fromUser, n.fromName)} mentioned you in ${esc(where)}<br>
        <span class="small">${esc(String(n.text).slice(0, 90))}</span></span>
        <span class="small">${new Date(n.ts).toLocaleDateString(CCI18N.locale())}</span></div>`;
    }).join("")}
    ${unread ? '<button type="button" class="btn secondary" id="markMentionsReadBtn">Mark all as read</button>' : ""}
  </section>`;
}
function renderHeader() {
  const el = document.getElementById("headerUser");
  const badge = document.getElementById("msgBadge");
  const avatar = document.getElementById("headerAvatar");
  const unread = unreadCount();
  if (badge) { badge.hidden = !unread; badge.textContent = unread > 9 ? "9+" : String(unread); }
  if (avatar) avatar.innerHTML = S.user
    ? personAvatarHtml(S.user.username, S.user.name, "person-avatar-header")
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.4-3.4 4-5 7-5s5.6 1.6 7 5"/></svg>';
  document.querySelectorAll("[data-tab]").forEach((t) => {
    const tab = t.getAttribute("data-tab");
    t.classList.toggle("active", tab === ui.tab);
    if (t.classList.contains("header-action"))
      t.classList.toggle("on", tab === ui.tab);
  });
  if (!el) return;
  el.innerHTML = S.user
    ? `<span class="header-name">@${esc(S.user.username)}</span>` +
      (isModerator() ? '<span class="badge">Moderator</span>' : "")
    : "";
}
function render() {
  try { renderInner(); }
  catch (err) { showFatalError(err); }
}
function renderInner() {
  if (document.body) document.body.classList.toggle("reels-mode", ui.tab === "goals" && !ui.goalId);
  if (ui.tab === "messages" && S.user) { S.lastReadMessages = Date.now(); save(); }
  renderHeader();
  const app = document.getElementById("app");
  if (ui.tab === "home") { app.innerHTML = viewHome(); bindHome(); }
  else if (ui.tab === "goals") { app.innerHTML = viewGoals(); bindGoals(); }
  else if (ui.tab === "projects") { app.innerHTML = viewProjects(); if (ui.projectId) bindGoals(); else bindProjects(); }
  else if (ui.tab === "map") { app.innerHTML = viewMap(); bindMap(); }
  else if (ui.tab === "messages") { app.innerHTML = viewMessages(); bindMessages(); }
  else if (ui.tab === "profile") { app.innerHTML = viewProfile(); bindProfile(); }
  else if (ui.tab === "coordinators") { app.innerHTML = viewCoordinators(); bindCoordinators(); }
}
document.querySelectorAll("[data-tab]").forEach((t) => {
  t.onclick = () => {
    ui.tab = t.getAttribute("data-tab");
    if (ui.tab !== "goals") ui.goalId = null;
    ui.projectId = null;
    render(); window.scrollTo(0, 0);
  };
});

// PWA: service worker for offline + install
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return; refreshing = true; location.reload();
    });
    navigator.serviceWorker.register("sw.js?v=global4", { updateViaCache: "none" })
      .then((reg) => reg.update()).catch(() => {});
  });
}
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  toast("You can install the app: Chrome menu ⋮ → “Add to Home screen”.");
});

function showFatalError(err) {
  const appEl = document.getElementById("app");
  if (!appEl) return;
  appEl.innerHTML =
    '<section class="card"><h2>Something got stuck at startup</h2>' +
    '<p>The local data on this device may be old or corrupted. ' +
    'Tap “Reset” to clear it and reload the app from the start.</p>' +
    '<button class="btn" id="fatalResetBtn">' + t("reset") + '</button>' +
    '<p class="small">' + esc(err && err.message ? err.message : String(err || "")) + '</p></section>';
  const b = document.getElementById("fatalResetBtn");
  if (b) b.onclick = function () {
    try { localStorage.removeItem(LS_KEY); } catch (e) {}
    const done = function () { location.reload(); };
    try {
      const jobs = [];
      if ("caches" in window) jobs.push(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))));
      if ("serviceWorker" in navigator) jobs.push(navigator.serviceWorker.getRegistrations()
        .then((rs) => Promise.all(rs.map((r) => r.unregister()))));
      Promise.all(jobs).then(done, done);
    } catch (e) { done(); }
  };
}
window.__ccRender = render;
window.__cc = { DENOMINATOR, COUNTRIES, CONTINENTS, MILESTONES, LS_KEY, QR_TEXT,
  SESSION_KEY, countryStats, continentStats, personDisplayName, canSeeRealName,
  isProjectOwner, projectTermsLocked, applyProjectEdit, applyRemoteRecord,
  sanitizeState, enforceRememberMe, hasSessionMarker,
  getState: () => S, getUi: () => ui };
function boot() {
  try {
    enforceRememberMe(); // remember-me off + new browser session -> signed out
    migrate();
    if (window.CCI18N) CCI18N.applyStatic();
    render();
    if (window.CCI18N) CCI18N.applyStatic();
    ensureMyKeys().then(() => syncNow());
  } catch (err) {
    try { S = seedState(); render(); }
    catch (err2) { showFatalError(err); }
  }
}
boot();
