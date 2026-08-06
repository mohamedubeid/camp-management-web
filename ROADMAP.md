# Camp Management — Frontend-First Roadmap

Offline-first web app. Build and demo the full UX against Dexie before Laravel. Backend later focuses on auth + sync, not basic CRUD.

## Architecture rule

Pages must not talk to Dexie directly.

```
Page → Hook → Service → Repository → Dexie
                      ↘ sync_queue (outbox)
```

Today:

```ts
await familyService.create(input)
// → familyRepository.create → IndexedDB + enqueue sync op
```

Later, services/sync engine push the same outbox to Laravel without rewriting pages.

Camps and sections live under **Settings** (standalone `/camps` / `/sections` routes redirect there).

---

## What we can ship without a backend

- [x] Auth screens (Sanctum login; first login online, then offline reopen)
- [x] Dashboard (real IndexedDB aggregates + online / pending sync)
- [x] Camp management CRUD (Settings)
- [x] Sections CRUD (Settings, per camp)
- [x] Families CRUD (+ archive)
- [x] People CRUD
- [x] Diseases / disabilities / special conditions (+ person links)
- [x] Search and filtering (families + people; camp/section as filter dims)
- [x] Reports (calculated locally + export)
- [x] Forms + validation (Zod + RHF on camps, sections, household/people)
- [x] RTL / Arabic (i18n)
- [x] Offline persistence (IndexedDB / Dexie)
- [x] PWA install + offline app shell
- [x] Aid distributions (extra; Dexie schema v2)

**Needs backend for multi-device:** sync push/pull is implemented; harden conflict/QA next. Client already does Sanctum login + soft 401 + local outbox.

---

## Phase 1 — Frontend foundation

Status: **done**

- [x] React + Vite
- [x] Tailwind + shadcn/ui
- [x] Routing + protected routes
- [x] Zustand stores (auth / app / ui)
- [x] Dexie schema (v1 core + v2 aid; aligned with Laravel data model)
- [x] Repositories + thin services
- [x] Sync engine skeleton + outbox
- [x] PWA (vite-plugin-pwa)
- [x] i18n scaffolding (en/ar + RTL + persisted locale)

### Follow-ups in this phase

- [x] Ensure `camp_management` IndexedDB opens on first authenticated session
- [x] Persistent Sanctum session (first login online; reopen offline without API)
- [x] Auto-sync when logged in + online + valid token
- [x] Soft 401 (keep local data, pause sync, re-login to resume)

---

## Phase 2 — Complete offline application

Status: **feature-complete — demo / polish deferred** (come back after Phase 3–4)

Goal: a demable product with no Laravel.

### 2.1 Authentication

- [x] First login requires internet (Laravel Sanctum)
- [x] Persist session across refresh / reopen (no server call on startup)
- [x] Logout clears local auth session
- [x] Auto-sync when online with valid token (+ Sync Now)
- [x] Soft 401 keeps IndexedDB data

### 2.2 Core CRUD (via services only)

- [x] Camps (`isActive`, description, soft delete)
- [x] Sections (per camp, code, notes)
- [x] Families (phones, origin governorate/city, head person flow)
- [x] People (roles, names, health flags, validation rules)
- [x] Governorates + cities (lookup data from Laravel seeders via sync)
- [x] Diseases / disability types / special conditions
- [x] Person junction links (diseases, disabilities, conditions)
- [x] Aid distributions (create, add families, detail; schema v2)

### 2.3 UX product features

- [x] Search + filters (families, people; camp/section filters — no standalone sections list)
- [x] Dashboard counts / pending sync / online status
- [x] Local reports (aggregations from IndexedDB + XLSX / BLDA export)
- [x] Form validation (Zod + react-hook-form on core entity forms)
- [~] Empty / loading / error states (EmptyState + skeletons in places; not fully consistent — e.g. dashboard loading, shared error UI, Zod on lookups/aid/login)

### 2.4 i18n + RTL

- [x] English + Arabic strings (shell + feature pages; dynamic data unchanged)
- [x] RTL layout support
- [x] Locale persisted in settings

### 2.5 Offline demo checklist — deferred

Manual QA — code is ready; revisit after backend/sync (or when needed for a demo):

- [ ] Install PWA
- [ ] Create camp → sections → families → people
- [ ] Search and open a report
- [ ] Close browser, reopen, data still present offline

### 2.6 Optional polish — deferred

Come back after Phase 3–4 (or whenever UX gaps block work):

- [ ] Dashboard full-page loading skeleton (avoid zeroed stats flash)
- [ ] Shared error / load-failure pattern across pages
- [ ] Zod + RHF on Settings lookups and aid forms
- [ ] Tighten any remaining i18n gaps on newer surfaces (aid, archive, reports)

---

## Phase 3 — Backend

Status: **done**

- [x] Laravel app + MySQL (`camp-management-api`)
- [x] Sanctum auth (API must be running for first login / sync)
- [x] REST API matching frontend entities (snake_case on wire)
- [x] Soft deletes, UUID PKs, same business rules as schema v1 (+ aid)
- [x] Seeders for lookups (governorates, cities, diseases, …)
- [x] Person health junction write APIs
- [x] Aid `distribution_id` aligned with PWA

API docs: `camp-management-api/docs/api-overview.md`, `docs/auth-api.md`

---

## Phase 4 — Synchronization

Status: **current focus** (push/pull working; polish remaining)

Client-side soft 401 + auto-sync + outbox exist; server push/pull apply snake_case payloads.

- [x] Soft 401 + auto-sync when online with valid token (client-side)
- [x] Real login against a running Laravel API
- [x] Initial pull (download server snapshot into Dexie)
- [x] Push pending `sync_queue` operations (endpoints)
- [x] Mark local rows `synced` / handle failures (accepted ops cleared; failed kept)
- [x] Conflict policy (last-write-wins by `updated_at`)
- [x] Keep UI usable when API is down (queue + retry)
- [ ] Multi-device / stress QA
- [ ] Conflict UX if needed beyond LWW

---

## Suggested build order

### Done (Phase 1–3 + sync core)

1. [x] Persistent auth + auto-sync (no demo login)
2. [x] Camps + sections UI (Settings)
3. [x] Families + people UI (including head-of-household flow)
4. [x] Settings (camps, sections, reference data) + person health links
5. [x] Search / filters (families + people)
6. [x] Dashboard + local reports
7. [x] i18n + RTL (feature pages)
8. [x] Aid distributions
9. [x] Phase 3 — Laravel API
10. [x] Phase 4 — push/pull sync (LWW)

### Now / next

11. [ ] Multi-device sync QA + edge cases
12. [ ] Offline demo checklist (2.5)
13. [ ] Optional UX polish (2.6)
14. [ ] Full end-to-end QA

---

## Notes

- Dexie schema: **v1** core entities + **v2** aid tables; camelCase in JS, snake_case on the Laravel wire.
- Soft delete / archive is **families only**. Other entities hard-delete (with reference guards). People stay when a family is archived so restore works; removing a household member hard-deletes that person.
- `syncStatus` + `sync_queue` are frontend-only offline extras.
- If IndexedDB was created from an older shape, delete the `camp_management` DB in DevTools and reload.
- Do not call `db.*` from pages or feature components — always go through services.
- Backend path: `D:\me\projects\camp-management-api`
`}