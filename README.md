# Collective Coordination — 100% of Earth (Open Agora v2, global edition)

Citizen-coordination PWA that runs **without Muse**: it can be uploaded to any
static hosting and installed on a phone like a normal app (PWA).

> **Not deployed yet.** This global edition has no live URL. Nothing has been
> uploaded. The QR on Home is a placeholder that only contains the text
> “Collective Coordination Global”; replace it with the real site QR when the
> global edition goes live. Do not confuse it with the Greek edition.

**The principle:** coordination first, then the work. Connection without
payment until **100% of Earth** is connected. Goals give the direction;
projects are the concrete steps with a cost: “I agree / I disagree”, equal
contribution for everyone, activation when the cost is covered by those who
agree — no majority and no veto. Groups of 100 with a guardian holding up to
100; coordinators only coordinate, they hold no money. We are citizens, not
an organisation: autonomous entities operating cooperatively.

## What is in here

- `index.html`, `app.js`, `styles.css` — the app (vanilla JS, English by
  default, mobile-first). Bottom bar: Home · Goals · Projects · Map.
  Messages and the avatar (opens Profile, with Settings inside) are on top.
- `i18n.js` — language dictionary and selector (see “Languages” below).
- `qr.js` — local QR encoder (no external API). Used for the placeholder QR.
- `ledger.js` — local-first signed records (ECDSA P-256 via WebCrypto);
  the private key stays on the device.
- `manifest.webmanifest`, `sw.js`, `icons/` — installable PWA, offline shell.
- `server/` — optional shared sync server (Node, no dependencies), not live.

Features carried over unchanged from the Greek edition (v12): profile from
the avatar, profile photo, project attachments (images/PDF), public
`@username` with real name visible only to the confirmed circle, goals as
full-screen reels, comments separate from projects with a comment space per
project, `@username` mentions with notifications, guardian/coordinator
candidacies, coordinators space (groups of 10 → final 10–20), moderator
announcements only (no deleting projects or goals), safety net, account
recovery with 5 confirmations, private messages, local-first signatures.
No email/Gmail anywhere: real name + username + password only.

Global changes: English by default; world counter (below); a **country**
field in the profile instead of a municipality; world map with continents
and countries; language selector; separate storage keys and service-worker
cache so this edition never mixes with the Greek one
(`cc_global_state_v1`, `cc_global_lang_v1`, `cc_global_ledger_v1`,
cache `cc-global-v4`).

## World counter and denominator

- Denominator: **8,100,000,000** people — a UN estimate (~8.1–8.2 billion,
  2024–2026). It is an estimate, shown as such in the app, and **will be
  updated** as UN figures change.
- To update it: change `DENOMINATOR` at the top of `app.js` (and
  `denominator` in `server/server.js` if you run the server). Milestones and
  the guardian count (1 per 100 people → 81,000,000 guardians at 100%) are
  computed from it.
- Country and continent populations in `COUNTRIES` / `CONTINENTS` (top of
  `app.js`) are rounded estimates (~2024–2026). “Other / not listed” is the
  remainder of world population not in the listed countries, so everyone can
  pick something. Connection % per country/continent is based on the country
  declared in each profile. Update the lists there when better figures come.

## Languages

Visible language selector in the top bar and in Profile. Choice is saved in
`localStorage` (`cc_global_lang_v1`) and applied immediately without reload;
Arabic switches the layout to RTL (`dir="rtl"`).

- **Main UI fully translated** (navigation, home counter, goals / projects /
  comments / profile / messages headings and buttons, basic form labels):
  English (default), Greek, Spanish, French, German, Portuguese, Arabic,
  Hindi, Chinese — see the dictionaries in `i18n.js`.
- **Deeper strings** (long explanations, toasts, error messages) are in
  English for now and fall back to English in every language. That part is
  partial for all non-English languages.
- Content written by citizens (goals, projects, comments, messages, names)
  is **not translated**.
- To add or complete a language: add an entry to `CC_LANGS` and a dictionary
  in `i18n.js` with the same keys as `en` (partial dictionaries are fine —
  missing keys fall back to English), and add an `<option>` in `index.html`.

## Run locally

```bash
cd collective-coordination-global
python3 -m http.server 8000
# open http://localhost:8000
```

(Opening `index.html` by double-click works for a look, but the service
worker needs http/https.)

## Deploying later (not done yet)

Any static hosting works (drag & drop the folder or the zip): Cloudflare
Pages, Netlify, Vercel, GitHub Pages. No build step. When it goes live:
replace the placeholder QR text (`QR_TEXT` in `app.js`) with the real URL,
and decide on a shared sync server (`server/README.md`) so everyone sees the
same counter. Until then data is local to each device (`localStorage`), which
is ideal for testing and presenting, not yet a shared world counter.

## Rules the code implements

- Coordination first; connection without payment; denominator 8.1 billion
  (UN estimate, updated over time).
- Goal ≠ project: a goal gathers support/comments/ideas; a project has a
  cost and a consent button.
- Equal contribution per project, amount/frequency set by the project, no
  upper limit. Activation when the cost is covered by those who agree;
  those who disagree neither pay nor block.
- Guardian up to 100; for larger amounts, more guardians (total/100,
  rounded up). Coordinators hold no money and have no veto.
- Moderator (username `catscene13`) posts announcements only, cannot delete
  projects or goals, and does not vote unless elected to the final 10.
- Safety net: real name + who you know, mutual “I know them” confirmation;
  `@username` and photo are public, real name only for the confirmed circle.
- Recovery: new account + 5 confirmations from the old account’s confirmed
  circle; history and conversations move, the old account is deleted.

## Virality algorithm (agreement prediction)

Goal reels and projects are not shown in plain order, but ranked for the
specific user: `Score = Σ wᵢ·fᵢ / Σ wᵢ(available)`, each `fᵢ ∈ [0,1]`.

| Signal | Weight | Definition |
|---|---|---|
| affinity | 0.22 | token-cosine similarity with goals/projects you supported, agreed with or commented on |
| circle | 0.18 | share of your confirmed circle supporting/agreeing/commenting |
| momentum | 0.14 | recent comments (exp decay τ=7d) + backers per day of age, log |
| popularity | 0.12 | log1p(backers), normalised by feed maximum |
| discussion | 0.08 | recent comment activity (τ=14d) |
| locality | 0.08 | share of backers from your own country |
| skills | 0.06 | overlap of profile skills/degrees with item text |
| lowCost | 0.05 | `1/(1+per-person contribution)` — cheaper, likelier agreement |
| freshness | 0.04 | `exp(-ageDays/30)` |
| explore | 0.03 | novelty `1/√(1+n)` + deterministic daily jitter (variety) |

- **Cold start** (new/guest): affinity/circle/locality/skills unavailable,
  their weights are dropped and the rest renormalised — ranking falls back
  to momentum/popularity/discussion/freshness.
- Already supported/agreed ×0.35, disagreed projects ×0.1, so discovery
  comes first. Ties: newest first, then id (stable deterministic order).
- **Transparency:** every reel/project shows "Why you see this" with its top
  contributing signals. No paid promotion, no hidden manipulation; the
  algorithm runs locally on the phone.
- Cache version `?v=global4` / service worker `cc-global-v4`. Not deployed.

## Editing projects & saving your password

- The proposer of a project (and only the proposer — not even the moderator)
  gets an **✏️ Edit project** button: title, description, proof text and
  attachments (photos/PDF) can always be edited, with an “✏️ Edited …”
  marker. Cost / contribution / frequency apply directly only while nobody
  else has agreed and the cost is not covered; after that, changed terms are
  saved as a clearly marked **proposed change (not applied)** and the
  original terms stay in force. Edits are signed `project_edit` ledger
  records; other devices apply them only when the author is the proposer.
- Sign-in is a real login form, so Chrome/Android may offer to **save the
  password** in the browser. The app itself never stores the plain password,
  only a local hash. **Remember me** (ticked by default) keeps you signed in
  on this device; unticked, you are signed out when the browser session ends.
