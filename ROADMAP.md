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

---

## What we can ship without a backend

- [x] Auth screens (mock / demo login)
- [ ] Dashboard (real data)
- [ ] Camp management CRUD
- [ ] Sections CRUD
- [ ] Families CRUD
- [ ] People CRUD
- [ ] Diseases / disabilities / special conditions (+ person links)
- [ ] Search and filtering
- [ ] Reports (calculated locally)
- [ ] Forms + validation (Zod)
- [ ] RTL / Arabic (i18n)
- [x] Offline persistence (IndexedDB / Dexie)
- [x] PWA install + offline app shell

**Needs backend later:** real login, sync push/pull, server storage, multi-user management.

---

## Phase 1 — Frontend foundation

Status: **mostly done**

- [x] React + Vite
- [x] Tailwind + shadcn/ui
- [x] Routing + protected routes
- [x] Zustand stores (auth / app / ui)
- [x] Dexie schema v1 (aligned with Laravel data model)
- [x] Repositories + thin services
- [x] Sync engine skeleton + outbox
- [x] PWA (vite-plugin-pwa)
- [ ] i18n scaffolding (placeholder only)

### Follow-ups in this phase

- [ ] Demo login that works **while online** when the API is down (don’t require Chrome Offline)
- [ ] Ensure `camp_management` IndexedDB opens on first authenticated session

---

## Phase 2 — Complete offline application

Status: **current focus**

Goal: a demable product with no Laravel.

### 2.1 Mock authentication

- [ ] Reliable local/demo sign-in without Network → Offline
- [ ] Persist session across refresh
- [ ] Logout clears session

### 2.2 Core CRUD (via services only)

- [ ] Camps (`isActive`, description, soft delete)
- [ ] Sections (per camp, code, notes)
- [ ] Families (phones, origin governorate/city, head person flow)
- [ ] People (roles, names, health flags, validation rules)
- [ ] Governorates + cities (lookup data, seedable locally)
- [ ] Diseases / disability types / special conditions
- [ ] Person junction links (diseases, disabilities, conditions)

### 2.3 UX product features

- [ ] Search + filters (families, people, sections)
- [ ] Dashboard counts / pending sync / online status
- [ ] Local reports (aggregations from IndexedDB)
- [ ] Form validation (Zod + react-hook-form)
- [ ] Empty / loading / error states

### 2.4 i18n + RTL

- [ ] English + Arabic strings
- [ ] RTL layout support
- [ ] Locale persisted in settings

### 2.5 Offline demo checklist

- [ ] Install PWA
- [ ] Create camp → sections → families → people
- [ ] Search and open a report
- [ ] Close browser, reopen, data still present offline

---

## Phase 3 — Backend

- [ ] Laravel app + MySQL
- [ ] Sanctum (or equivalent) auth
- [ ] REST API matching frontend entities (snake_case on wire)
- [ ] Soft deletes, UUID PKs, same business rules as schema v1
- [ ] Seeders for lookups (governorates, cities, diseases, …)

---

## Phase 4 — Synchronization

- [ ] Real login replaces mock when API is available
- [ ] Initial pull (download server snapshot into Dexie)
- [ ] Push pending `sync_queue` operations
- [ ] Mark local rows `synced` / handle failures
- [ ] Conflict policy (if needed; start simple: last-write or server-wins)
- [ ] Keep UI usable when API is down (queue + retry)

---

## Suggested build order (Phase 2)

1. Fix mock auth for online-without-API demos  
2. Camps + sections UI  
3. Families + people UI (including head-of-household flow)  
4. Lookups + person health links  
5. Search / filters  
6. Dashboard + local reports  
7. i18n + RTL polish  

---

## Notes

- Dexie schema is **version 1**, aligned with the Laravel schema (camelCase in JS).
- `syncStatus` + `sync_queue` are frontend-only offline extras.
- If IndexedDB was created from an older v1 shape, delete the `camp_management` DB in DevTools and reload.
- Do not call `db.*` from pages or feature components — always go through services.
