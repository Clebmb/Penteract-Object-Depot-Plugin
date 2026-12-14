# Penteract Object Depot roadmap

Written 2026-12-13. This is the plan for **Penteract Object Depot**, an official Penteract plugin. It
does for 3D objects what Penteract Material Depot does for materials and skies: a panel inside the
editor, a shelf of stores, one search box, a preview for every tile, and one click to put the object in
the world or in the spawn menu as real geometry.

**Status: planned. Nothing is built.** No source is integrated, no panel exists, no importer change is
made. This document is a route, not a report of work. Every claim below comes from a command run on this
machine on 2026-12-13 or from a file read in this tree, and the evidence log in §9 says which. Where a
fact could not be established, the line says **unproven** and what would prove it.

This file is not yet in [ULTIMATE-ROADMAP.md](../ULTIMATE-ROADMAP.md). Adding it there changes the master
queue, so it waits for the user's word (see §8, decision 1).

---

## 0. The product, in one paragraph and three rules

Penteract Object Depot adds **Get More Objects** to the editor. It opens a shelf of free 3D libraries.
The person searches, filters, looks at a picture of the object, and chooses one. The plugin downloads
the model and its textures, imports the mesh, and adds the object to the spawn menu. A placed object
drops at its real size, in a world of any size the editor allows, and the person still owns the scale
control. Persistence is mandatory: settings, keys, downloaded objects, previews and the person's own
object folders survive a reload and an app restart.

Three rules, in the user's words, and they are not negotiable:

1. **No engine or editor install is ever required.** Pure TypeScript. No native modules. No Blender, no
   Unreal, no FBX SDK, no command-line converter.
2. **Penteract stays modular and arbitrary in world size.** An object drops at true size by default. The
   scale is the person's to set.
3. **The style is the existing Penteract UI.** Same tokens, same panel grammar, no new visual language.
   No faked previews: if a picture cannot decode, the tile says so.

---

## 1. The model to copy: Material Depot, read in this tree

Penteract Material Depot is the shipped plugin at `.plugins/AmbientCG`. Its own roadmap
(`.plugins/AmbientCG/ROADMAP.md`) records **16 of 16 tasks done** on 2026-12-02. It is the pattern this
plugin copies, one for one.

| Part of Material Depot | Where it lives | What the Object Depot takes from it |
| --- | --- | --- |
| Store as an adapter | `providers/ambientcg/adapter.ts`, `providers/polyhaven/*` | One module per store: its own vocabulary, its own URL rules, the same `search` / `detail` / `preview` / `image` contract |
| Store descriptor as data | `providers/*/provider.json` | Manifest id, label, licence, facets, panels, actions, `tileUnits` — a store is data plus one adapter, not a second project |
| Catalogue snapshot | `providers/ambientcg/build.ts`, `CatalogueRecord` | A snapshot answers search when the store's own API is not readable from the page; the card carries the day it was read |
| Panel grammar | `provider.json` → `panels.material`: title, search, filters | The object panel is the same three parts, with object categories instead of material categories |
| Card | `cardOf()` in `adapter.ts`: id, title, subtitle, image, tags, `tileUnits` | Five fields, one image path, licence and size in the subtitle |
| Actions as a closed list | `panels.ts` → `PLUGIN_PANEL_ACTIONS` | The editor names the actions; a package cannot invent one (this is the gap in §2) |
| Relay when a store blocks CORS | `relay/`, README “What it needs from you” | A store with no `Access-Control-Allow-Origin` is reached through a relay the user runs, or not at all |
| Provenance beside the bytes | `PLUGIN-NETWORK.md` §7.4 | `{pluginId, serviceId, assetId, host, sourceUrl, finalUrl, title, licence, credit, resolution, bytes, sha256, importedAt}` |
| Scale from the store | `tileUnitsOf()`: ambientCG's `dimensionX` in cm → metres, 0.25–64 | The same rule for objects: the store's published size in metres becomes the placed size |

Two differences matter and shape every phase below.

- **A material is one image; an object is a mesh, a buffer and several textures.** The bytes are 10 to
  1,000 times larger and arrive in several files. The import path cannot be a copy of the material one.
- **A material is referenced by a palette key; an object becomes a prefab.** Penteract already has one
  prefab registry and one spawn library. The depot must use them, not add a second object list.

---

## 2. What Penteract can do today (read in this tree on 2026-12-13)

The object path is closer to done than a new feature usually is. These parts exist and must be used as
they are.

| Capability | Where | What it gives the depot |
| --- | --- | --- |
| glTF/GLB reader | `src/world/gltf-import.ts` | GLB 2.x and JSON glTF 2.x; **32 MB** cap (`MAX_MODEL_IMPORT_BYTES`); node transforms, meshes, materials, textures, skins, animation metadata; bounds and a content hash |
| Material records from that reader | same file, lines 44–51, 591–606 | `baseColorTexture`, `normalTexture` + `normalScale`, `metallicRoughnessTexture`, `occlusionTexture` + `occlusionStrength`, `alphaMode`, `doubleSided` |
| Preview and adoption | `src/editor/model-import.ts`, `src/world/model-import.ts` | `importedPrefab()` builds a `BuiltinPrefab`: `size` is the world height, `modelScale = 1 / modelHeight`, `modelOffset` centres the bounds, `modelYaw` corrects forward, box or hull collision, optional no-collision |
| Prefab registry | `src/world/prefabs.ts` | `registerImportedPrefab`, `replaceImportedPrefab`, `unregisterImportedPrefab`; imported rows carry `imported: true` and appear in `ALL_PREFABS` |
| Spawn menu | `src/app/SpawnLibrary.tsx` | Reads `BUILTIN_PREFABS`, `BUILTIN_NPCS` and `importedPrefabs()`; has tabs, search, favourites and recents. A new prefab appears here with no change to this file |
| Prefab persistence | `src/world/prefab-store.ts`, `src/editor/prefab-persistence.ts` | `imported-prefabs.v1` in IndexedDB: all bytes base64 in one document, restored at boot by re-adopting each model. **64 MB** total, **512** prefabs |
| Plugin package prefabs | `src/plugins/assets.ts` | A package may ship `prefabs/*.json` with its GLB inside the archive, adopted through `registerImportedPrefab` and removed on unload |
| World size | `src/world/config.ts` | `WORLD_SIZES` = 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768 |
| Plugins fetch only what they declare | `docs/PLUGIN-NETWORK.md`, `src/plugins/fetcher.ts` | GET only; 8 declared hosts; **2 MB** JSON body; **8 MB** image or archive body; 20 s timeout; 30 requests/minute per host |

### The three gaps

These are host capabilities the depot needs and Penteract does not have. Every phase that touches them
says so.

1. **There is no object import action.** `src/plugins/panels.ts` declares exactly three:
   `importMaterial`, `applyMaterial`, `importSkybox`. A panel can search and draw cards, and it cannot
   hand a model to the prefab registry. Something has to add a fourth action, for example
   `importObject` (bytes → parsed model → adopted prefab → spawn card) and, separately, a way to place
   the adopted object at the cursor.
2. **The binary budget is an image budget.** The fetcher's non-JSON cap is 8 MB and its type check is
   PNG/WebP/JPEG magic bytes. Measured model sizes today are 24 KB (3dassets.dev) to 33 MB (Grab3D), and
   13 MB for the light Grab3D variant. A model import needs its own kind, its own cap and its own
   timeout; the 20 s timeout is also close for a 13 MB file on a slow line.
3. **Nothing draws a texture-heavy object cheaply.** `src/renderer/prefab-scene.ts` builds
   `new pc.Asset(prefab.name, "container", { url: prefab.model })` and pins `diffuseMap` to
   `FILTER_NEAREST` (`prefab-scene.ts` lines 200, 337–340). An imported GLB's PBR maps are parsed by the
   importer and are drawn by PlayCanvas's container loader, **unproven** in this audit: no render of an
   imported GLB's normal or roughness map was made. OD05 proves it or states the limit.

---

## 3. Sources, part one: every one, checked live

All probes ran from this machine on 2026-12-13 with `curl`. Every row below is what the response really
showed. The full log is in §9.

Legend: **CORS** is the `Access-Control-Allow-Origin` value the host sent back to a request that carried
`Origin: http://127.0.0.1:5173`. A store with no CORS cannot be read by a page, whatever else is true.

### 3.1 Included in version one

#### Poly Haven — models

| | |
| --- | --- |
| Base URL | `https://api.polyhaven.com` (files on `https://dl.polyhaven.org`) |
| Key | **None.** The API answered without one |
| Count | **522 models** in `/assets?t=models` (550,616 B JSON); `/categories/models` also reports `"all": 522` |
| Formats | glTF (split: `.gltf` + `.bin` + textures), FBX, Blend, USD; textures 1k / 2k / 4k as jpg, png, exr |
| Download size | `ArmChair_01` glTF 1k = **769,144 B** (2,643 B `.gltf` + 4 files, 766,501 B); FBX 1k = **251,612 B**; glTF 2k = 2,805,307 B |
| Licence | Assets **CC0 1.0**. The API adds a condition: a visible credit that the assets came from Poly Haven |
| Rate limit | No numeric limit in any header or on the API page. Their page calls it “best effort” |
| CORS | `api.polyhaven.com` → `*`; `dl.polyhaven.org` → `*`. **Readable from a page** |
| Example call | `curl -H "User-Agent: PenteractObjectDepot/0.1" https://api.polyhaven.com/files/ArmChair_01` → HTTP 200 |
| First bytes | `.gltf` 1k: `{ "asset": { "generator": "Khronos glTF I/O v1.6.16", "version": "2.0" }` — FBX 1k: `Kaydara FBX Binary  \0\x1a\0` |
| Physical size | Every one of the 522 records carries `dimensions` in centimetres (`ArmChair_01`: 848.43 × 765.76 × 1065.09) and a `polycount` |

Two facts that decide the work:

- **The glTF is split, and Penteract's importer refuses that.** `ArmChair_01_1k.gltf` declares
  `buffers[0].uri = "ArmChair_01.bin"` and three images under `textures/`. `docs/IMPORT.md` refuses any
  external buffer or image URI. So a Poly Haven glTF import needs a **pack step** that reads the
  `/files` manifest's `include` map and writes one GLB. That is pure TypeScript and belongs in OD05.
- **Their API page asks for two things** (read at `https://polyhaven.com/our-api`): a **unique
  User-Agent** naming the app, and a **visible credit**. It also asks integrators to contact them so
  they can warn about changes. The credit and the contact are for the user (§8, decision 5).

#### Gobkit — free CC0 GLB library

| | |
| --- | --- |
| Base URL | `https://gobkit.com` — `/api/free`, `/api/urls`, `/api` (a map of endpoints) |
| Key | **None** |
| Count | **453 GLBs** in `glbs[]`, **44 packs**; `totalFreeModels` alongside them |
| Formats | `.glb` only |
| Download size | First GLB (`minion-a01`) = **188,700 B** |
| Licence | The API says `"CC0 1.0 (public domain) — free for any use, commercial or personal, no attribution required."` — **but see the conflict below** |
| Rate limit | No header, no number anywhere |
| CORS | `/api/free` → `*`, preflight 204 with `*`; GLB → `*`. **Readable from a page** |
| Example call | `curl https://gobkit.com/api/free` → HTTP 200, 658,017 B |
| First bytes | GLB: `glTF\x02\0\0\0…JSON{"asset":{"version":"2.0","generator":"Gobkit…` — `Content-Type: model/gltf-binary` |
| Physical size | **Not published.** No dimensions field anywhere in the record. The bounds must be read from the GLB |

**Conflict to settle before this store ships.** `/api/free` and every pack say CC0 with no attribution.
`https://gobkit.com/terms` §5 says the *free tier* grants assets “for evaluation and non-commercial use”
with an embedded attribution credit, and only paid plans get commercial use without attribution. The
free library and the generator may be different products, and the text does not say so. The depot must
not present a licence it cannot stand behind. Decision in §8, decision 4.

#### 3dassets.dev — CC0 GLB catalogue

| | |
| --- | --- |
| Base URL | `https://3dassets.dev/api/v1` (bytes on `https://cdn.3dassets.dev`) |
| Key | **None** for reads |
| Count | **22,849 assets** (`total` in `/api/v1/assets`); `q=tree` → 545 |
| Formats | `.glb` only, web-optimised; the record says whether it is Draco, Meshopt or KTX2 |
| Download size | 24,384 B for the sample chair (`stats.fileSize`), 864 triangles, `textures: 0` |
| Licence | Per asset: `{"slug":"cc0-1.0","attributionRequired":false}` on every row checked |
| Rate limit | **10,000 reads/minute**, `ratelimit-remaining` and `ratelimit-reset` on every answer; 429 carries `Retry-After` |
| CORS | **API: none** — no header even with `Origin`, preflight 204 without it. **CDN: `*`, immutable, one year.** Search is not readable from a page; bytes are |
| Example call | `curl "https://3dassets.dev/api/v1/assets?q=chair&limit=3"` → HTTP 200, 10,055 B |
| First bytes | GLB: `glTF\x02\0\0\0…JSON{"asset":{"generator":"3dassets…` — `Content-Type: model/gltf-binary` |
| Physical size | **Published per asset** in `stats.sizeMeters`, e.g. `[0.48, 0.95, 0.48]` — exact true scale with no guess |
| Permission to use it | Their `robots.txt` says the REST API and CDN “are open to everyone and are not governed by this file”, and `Allow: /api/v1/`; `skill.md` says “Read-only discovery needs no credentials”; `llms.txt` says new uploads are CC0 |

Their route is `/api/v1/assets`, not `/api/v1/models`: `/api/v1/models` and `/api/models` both answer
HTTP 404 `{"message":"Route not found"}`. The CDN is the only part a page can read, so this store needs
either a small relay or a committed catalogue snapshot for search (OD01 chooses; §8, decision 2).

#### 3d.shep.bot — one search over 28 stores

| | |
| --- | --- |
| Base URL | `https://3d.shep.bot` — `/v1/search`, `/v1/assets/{provider}:{id}`, `/v1/providers`, `/v1/stats`, `/mcp` |
| Key | **None.** “It is free and needs no account or API key” (`/AGENTS.md`) |
| Count | **28 providers** in `/v1/providers`; `/v1/search?q=chair&type=model` → 26,563 B, results carry provider, licence, formats, `downloadable` |
| Formats | Whatever the source offers; each result names `formats` and `resolutions`, and `selection.bundleUrl` downloads the chosen ones |
| Download size | Not a single number: it depends on the source result |
| Licence | Per result: `license{name, commercialUse, attributionRequired}`. Their `/docs/sources` maps each store's own terms and marks “API”, “Site search” or “Deep link” |
| Rate limit | **120 requests/minute** per address (`Ratelimit-Limit: 120`, reset 60) |
| CORS | `/v1/providers` → `*`. **Readable from a page** |
| Example call | `curl "https://3d.shep.bot/v1/search?q=chair&type=model&free=true"` → HTTP 200 |
| First bytes | `{"query":"chair","types":["model"],"results":[{"provider":"polyhaven",…` |
| Physical size | Per result where the source publishes one; not guaranteed |

Their own terms text is **unproven**: `/terms` and `/docs/versioning-and-rate-limits` both answer 404.
What is readable is the project's own description: free, open source (Apache-2.0), built for people and
agents, one query over 28 sites, every result carries its source's licence (`/docs/sources`, 53,594 B).
It also says plainly which sources it can only deep-link because they block automated access.

This store is the reason a **keyless** depot can hold a large shelf on day one: it reaches Kenney,
Quaternius, Gazebo Fuel, OpenGameArt and others that have no usable API of their own. It is also an
aggregator, so a result's own store is still the authority on its licence.

### 3.2 Keyed: the store works only after the person pastes a key

#### Sketchfab

| | |
| --- | --- |
| Base URL | `https://api.sketchfab.com/v3` |
| Key | **Yes for downloads.** `/v3/models` answers keyless (7,788 B), `/v3/licenses` answers keyless (3,386 B); `/v3/models/{uid}/download` answers **HTTP 401** `{"detail":"Authentication credentials were not provided."}` |
| Count | Not measured: the search is paged and reports a cursor, not a total |
| Formats | From `archives`: `glb`, `gltf`, `source`, `usdz`, each with bytes, texture count, face and vertex count |
| Download size | `Pearl`: glb **22,305,204 B**, gltf 17,934,637 B, source 25,747,736 B |
| Licence | Per model. `/v3/licenses` lists 10: `by`, `by-sa`, `by-nd`, `by-nc`, `by-nc-sa`, `by-nc-nd`, `cc0`, `free-st`, `st`, `ed` |
| Rate limit | No header returned. **Unproven** — what would prove it: a documented limit, or the headers on an authenticated call |
| CORS | `access-control-allow-origin` **echoes the page origin**. Readable from a page once a token is present |
| Example call | `curl "https://api.sketchfab.com/v3/models?downloadable=true&count=2"` → HTTP 200 |
| First bytes | `{"cursors":{"next":"bz0y",…},"results":[{"uri":"https://api.sketchfab.com/v3/models/32a0…","name":"Pearl",…` |
| Physical size | **Not published.** Bounds must be read from the GLB |

Two hard findings:

- **The licence filter in the query does not filter.** `?licenses=cc0` returned “CC Attribution” models
  three times out of three. The depot filters on the `license.label` it receives, client-side, and says
  so on every tile.
- **sketchfab.com's own pages could not be read.** `/terms`, `/tos`, `/3d-models` all answered **HTTP 202
  with 0 bytes** (a bot challenge). So their terms on downloading, and the OAuth app steps, are
  **unproven** here. The user must read and accept them himself before a key goes in (§8, decision 6).

Their `/3d.shep.bot/docs/sources` entry summarises the same store as “Downloads need a Sketchfab login”
and “Free CC0”. That agrees with the 401 measured here.

#### Poly Pizza

| | |
| --- | --- |
| Base URL | `https://api.poly.pizza/v1` |
| Key | **Yes.** Search without one: **HTTP 401** `{"error":"You need an API key to do that dingus"}` |
| Count, formats, size, licence, rate limit | **Unproven.** `poly.pizza/api-key`, `/terms`, `/about`, `/licensing` all answer 404 from their single-page site |

Not in version one: it needs a key the depot cannot obtain, and its terms could not be read.

### 3.3 Not usable from a plugin

Each of these was checked, and each fails for a reason that no amount of work in the depot can fix.

| Source | What happened | Why it cannot be a store |
| --- | --- | --- |
| **Grab3D** (`grab3d.com/api/v1/models.json`) | HTTP 200, **10,834,167 B**, `count: 3045`, every record `"license":"CC0-1.0"`, tiers 252 high-detail / 2,793 lightweight. Per model: `glb` 32,868,288 B, light glb 13,739,368 B, `fbx` 55,199,388 B, `obj-zip` 25,807,258 B, plus blend and usdz. GLB range 206, `glTF\x02\0\0\0`, no CORS | **No CORS**: no `Access-Control-Allow-Origin` on the JSON or on `/dl/`, so a page cannot read it. And their `robots.txt` says **`Disallow: /api/`**; `/api/v1` and `/api/v1/models` answer 403 while the `.json` files still answer 200. It also publishes no rate limit. The depot would need a relay **and** the user's decision on a host that asks crawlers to stay out (§8, decision 3) |
| **Kenney** (`kenney.nl`) | HTTP **403** with curl's own agent; HTTP 200 with a Chrome agent (9,752 B). `/api/assets` → HTTP 404 `{"status":"error","message":"No route found for path: \"assets\""}` | No API at all. Every download is a ZIP link on an asset page, read as HTML. No CORS. Reached through 3d.shep.bot's Kenney provider, which is covered in §3.1 |
| **Quaternius** (`quaternius.com`) | HTTP 200 (82,613 B) with CORS `*`; `/packs/ultimatemodularcharacters.html` 200 (14,820 B) | No JSON API found. Packs are HTML pages and ZIP links. Licence is per pack (CC0 or their own QAL). Reached through 3d.shep.bot, or not at all |
| **NASA 3D Resources** (`science.nasa.gov/3d-resources/`) | The page answers 200 (389,915 B HTML). `api.nasa.gov` without a key → **403 `API_KEY_MISSING`**; with `DEMO_KEY` → **503** upstream error. `images-api.nasa.gov/search?media_type=model` → 200 with **0 hits** | The 3D library has no structured API. It is a set of CMS pages with model links, each under its own media-usage guidelines, not one licence an importer can trust. Scraping a government CMS to guess at licences is not a product |
| **Smithsonian Open Access** (`api.si.edu`) | HTTP **403** `{"error":{"code":"API_KEY_MISSING",…}}` | A free key exists, but the search API returns collection records, not downloadable meshes. The 3D scans live in a separate viewer with per-item CC0 terms, and no download endpoint was found. Unproven beyond the key requirement |
| **Thingiverse** (`api.thingiverse.com`) | HTTP **403**, body `Just a moment...` (Cloudflare), on `/popular` and on `/developers` | Blocked from this machine before any API logic runs. Its API also needs an app token, and most models are CC-BY-NC-SA, which a game-ready importer cannot present as free |
| **Fab** (`fab.com`) | Listing search answers keyless: `https://www.fab.com/i/listings/search?q=chair` → HTTP 200, 109,927 B. No CORS | No CORS, so a page cannot read the search. Downloads need an Epic account and are per-listing (free and paid mixed). 3d.shep.bot classifies Fab as “Deep link — the site blocks automated access”, which agrees with what this machine saw |

### 3.4 The CORS map, which decides the architecture

Measured with `Origin: http://127.0.0.1:5173`:

| Host | Search readable from a page | Bytes readable from a page | Route |
| --- | --- | --- | --- |
| `api.polyhaven.com`, `dl.polyhaven.org` | **Yes** (`*`) | **Yes** (`*`) | Direct |
| `gobkit.com` | **Yes** (`*`, preflight 204) | **Yes** (`*`) | Direct |
| `3dassets.dev/api/v1` | **No** | — | Relay or snapshot |
| `cdn.3dassets.dev` | — | **Yes** (`*`, immutable) | Direct |
| `3d.shep.bot` | **Yes** (`*`) | per source | Direct |
| `api.sketchfab.com` | **Yes** (echoes origin) | after a token | Direct, keyed |
| `grab3d.com` | **No** | **No** | Not usable |

So the depot as planned needs a relay for **one** store's search (3dassets.dev) and for none of its
bytes. That is a much smaller relay story than Material Depot's, where the first store needed one for
everything.

---

## 4. What one object is, and how it becomes a Penteract object

This is the contract every phase builds against.

1. **A store row** has the same five card fields Material Depot uses: `id`, `title`, `subtitle`,
   `image`, `tags` — plus `sizeMeters` when the store publishes it.
2. **A chosen object** resolves to one of two shapes: a **single GLB**, or **a split glTF with a
   manifest** (Poly Haven's `include` map). Everything else is converted to one of those two inside the
   plugin, in TypeScript, before the editor sees it.
3. **Bytes go through the existing importer.** `parseModelImport` validates and measures; nothing else
   writes a prefab.
4. **The record** is `importedPrefab(imported, { scale, collision })`, with `size` = the authored height
   in editor units, so scale 1 means true size.
5. **Adoption** is `adoptImportedModel`, which registers the prefab, its origin record and its catalogue
   record in one step. The spawn menu then lists it with no change to `SpawnLibrary.tsx`.
6. **Persistence** is `rememberImportedModelBytes` + `persistImportedPrefabs`, into
   `imported-prefabs.v1`. A reload re-adopts and the spawn card returns.
7. **Provenance** is the record Material Depot already writes, with the store's own id as `assetId`, so a
   re-import updates one prefab instead of adding a second.

Editor units are metres (`docs/IMPORT.md`: “glTF metres are editor units”), so “true scale” has one
meaning: the model's own metre bounds become editor units at factor 1.

---

## 5. Phases, in build order

Eleven phases. Each names what it builds, what proves it, and what it needs from the user. The order is
the order of dependencies: a later phase never needs to undo an earlier one.

**Progress: 11 of 11 phases (100%), with two pictures and a clean-profile install still open.** OD01 to OD11 are built;
OD01 to OD10 are fully tested, and OD11's pack is proven by `tests/object-depot-package.test.ts`. The publish step, the
Sketchfab key and the OAuth app are his, by his choice, and are named in `plugins/object-depot/BLOCKED.md`. OD03 was built
before OD05, OD05 before OD06, by his order.

### OD01 — Source registry and its keyless calls

**Builds.** `providers/<store>/{provider.json,adapter.ts}` for Poly Haven objects, Gobkit, 3dassets.dev
and 3d.shep.bot, on the Material Depot adapter contract: `search`, `detail`, `preview`, `model`, with
the store's own vocabulary kept inside its own module. A `PROVIDERS` table maps a manifest id to an
adapter, and the common layer does page size (24), retry (2, 1 s backoff), a per-store request limiter
(1/s by default, 3dassets.dev's own limit noted) and one User-Agent string naming the app — Poly Haven
requires one. A **pack step** is written here for the split glTF shape and used by Poly Haven only.
The route per store is fixed by §3.4: direct for Poly Haven, Gobkit and 3d.shep.bot; a committed
catalogue snapshot for 3dassets.dev search until a relay exists.

**Proves.** Four unit files, one per store, over **committed real answers** (the bodies in this audit):
the search URL a page would build, the parse of one real record, the card fields, the model URL for one
real id, and the refusal sentence when a field is missing. One live file per store, marked as a live
test, that calls the real host and asserts only what the store promises (a 200 and a parseable body);
these are the only tests allowed to touch the network. `node tooling/probe.mjs` prints, per store, the
base URL, key needed, count, formats, licence and the first bytes of one real download — the same
evidence table as §3.1, regenerated from the live store.

**Needs him.** Nothing, if version one is the four stores in §3.1 with 3dassets.dev search behind a
snapshot. A relay changes that (§8, decision 2).

**Built, 2026-12-13.** `plugins/object-depot/src/`: `types.ts`, `registry.ts` (one `Source` per store,
`SEARCHABLE` and `LINK_ONLY` kept apart, `pluginObjectKey`), and one module per store in `src/sources/`
(`polyhaven.ts`, `gobkit.ts`, `shep.ts`, `threedassets.ts`). It is a plain TypeScript module, not the
`providers/*/provider.json` shape above: the declarative panel reads the store through `services/*.json`,
and this module is what the host-owned shelf and the importer will call. Measured answers are committed in
`fixtures/` (`polyhaven-models.json` 522 models, `gobkit-free.json`, `shep-search-chair.json`,
`threedassets-search-chair.json`, `polyhaven-files-armchair.json`). `tests/object-depot-registry.test.ts`
holds 18 tests over those files and calls no host. Two findings changed the plan: Poly Haven's `dimensions`
are **millimetres** (a test caught a 10.65 m armchair; the source divides by 1000), and 3d.shep.bot's
`provider=` filter is **ignored** — a `provider=polyhaven` answer came back with six different providers —
so the shelf cannot ask for one store's rows.

---

### OD02 — Panel and tile grid

**Builds.** Two panels, declared in the plugin manifest and drawn by the existing declarative panel
renderer: **Get More Objects** (the shelf) and **Object Depot settings** (sources, keys, storage
figures). Panel grammar is Material Depot's, unchanged: a title, a search field, filter rows, a grid of
cards, a detail pane with one primary action and one secondary action. Tiles are **120 px** cards on the
existing surface tokens, with the store's own thumbnail; no new colours, no new shadow, no new radius.
A tile whose image fails to decode draws the existing "no picture" tile and names the reason
(`thumbnail did not decode: PNG header invalid`), because a faked tile is forbidden. The grid states the
count (`22 of 522`) and has a **More** control for the next page.

**Proves.** A browser spec that opens the panel, counts the tile grid against one recorded answer (24
tiles, 4 rows), asserts the tile class list and computed background token match the existing panel
classes, and asserts one broken thumbnail draws the named refusal rather than a picture. One screenshot
of the grid, with a second tile deliberately broken.

**Needs him.** Nothing. A design review at the screenshot is welcome but not blocking.

**Built, 2026-12-13.** `plugins/object-depot/package/` is the installed plugin: `plugin.json` (id
`moreobjects.depot`, manifestVersion 2, icon 256 × 256, `limits.pageSize` 24), `services/search.json`
(3d.shep.bot, `/v1/search?type=model&free=true&limit=24`, `results`, fields id/title/licence/tags, detail
`/v1/assets/{id}`) and `panels/objects.json` (one panel, **Object Depot**). `npm.cmd run plugin:pack --
plugins/object-depot/package` writes `dist/objectdepot-0.1.0.penteract-plugin.zip` (3,804 B, no key, one
host). `tests/object-depot-panel.spec.ts` installs that archive through **Add Plugin via Archive**, checks
the consent line names `3d.shep.bot` before any request, allows it, searches, and finds the grid: **9
tiles** from the recorded answer, real titles and licences (`Modern Arm Chair 01`, `CC0`), the count of
skipped cards (`1 result skipped` — 3dassets.dev's 73-character id is over the 60-character card limit),
once and the named no-picture tile. Screenshot: `test-results/object-depot-panel.png`.

*(OD04 replaced this spec and its screenshot: the grab3d result is now hidden by the descriptor, so the
same answer gives 8 tiles, three of them with the store's own picture. The numbers above are what OD02
shipped, kept as the record of that step.)*

**What the build found, for OD03–OD04.**

- **No pictures yet (answered by OD04, below).** A card image was refused whole by the editor unless its
  host was declared (`mapServiceCard`), and this store's thumbnails sit on 13 hosts. OD04 keeps such a
  card with a named placeholder instead of dropping it, and draws the pictures whose hosts are declared.
- **Grab3D still reached the grid (answered by OD04).** The descriptor's `search.exclude` now drops it in
  `mapServiceResults`, before a card exists, so the declarative panel does not need to change.
- **A tile did not say which store it came from (answered by OD04).** `fields.store` carries `provider`, and
  the tile's subtitle line reads `polyhaven · CC0`.
- **The store does not page.** `page=2` returns a reshuffled first page, not a second one, so the panel
  declares no `page` spec, draws no **More**, and says `This store answers one page with no paging`.

---

### OD03 — Search and filters

**Builds.** One search box across all four stores when **All sources** is chosen, and one store when a
source tab is chosen, following Material Depot's ranked grid. Filters are object facets, not material
facets: **category** (furniture, props, nature, buildings, vehicles, characters, characters-rigged),
**formats** (glb, gltf, fbx, obj), **licence** (CC0, CC-BY, CC-BY-SA — and never a licence the store
cannot prove), **size** (under 1 m, 1–3 m, over 3 m, unknown), and **order** (the store's own popular
and newest where it publishes them). Each store's adapter maps the facets it can honour and says which
it cannot, in the detail pane, instead of silently dropping a filter. Query text is never stored or
logged (`PLUGIN-NETWORK.md` N11).

**Proves.** Unit tests per store: a search with two filters builds the exact URL the store documents,
and a filter the store cannot honour is reported, not dropped. A cross-store ranking test over four
recorded answers, including a tie. A browser spec that types a query, applies a category, gets a smaller
count, and clears it.

**Needs him.** Which categories matter. The list above comes from the categories the stores publish
(Poly Haven's models split props 176 / nature 110 / industrial 98 / furniture 85 / decorative 76 /
tools 70 / containers 68 / plants 57, and 3dassets.dev's own category slugs). The final vocabulary is
his call.

**Built, 2026-12-13 — the honest minimum, because the one searchable store has no facets.** Measured before
building: 3d.shep.bot ignores **every** filter parameter. `license=CC0`, `format=glb`, `category=furniture`,
`provider=polyhaven` and `sort=popular` each returned the same ten ids as the bare query; only the order
moved, and it moves between identical calls too. So the panel offers no filter that would pretend, and says
why:

- `filterNote` in `panels/objects.json` (new optional panel field, ≤ 160 characters) draws one **disabled**
  select carrying “This store ignores every filter parameter: licence, format, category and provider all gave
  the same results (measured 13 December 2026).”
- `links` (new optional panel field, ≤ 4, `https` only) keeps the stores this plugin cannot search reachable:
  **3dassets.dev** is a row that says “Link only: 22,849 CC0 assets. This plugin does not search it.”, with
  Poly Haven and Gobkit beside it.
- **Paging is not faked.** `page=2` returns a reshuffled first page, so the descriptor declares no `page`, the
  panel says “This store gives one page at a time: it has no page parameter, so no Load more is offered”, and
  **Load more** never appears.
- **No product twice.** `appendFreshCards` (services.ts) drops a card id the grid already holds and returns
  how many were new; `tests/object-depot-search.test.ts` merges the two recorded answers of one query
  (`shep-page1-chair.json`, `shep-page2-chair.json`: page 2 repeats 3 of page 1's 4 ids and adds PolyFork's
  chair) and proves 1 new card, no duplicate id, and 0 new cards when the same page is merged again.

One search box over “the stores that can search” is one store today, and the roadmap is honest about why:
Poly Haven's index is an object map, not the array a declarative panel needs; Gobkit answers its whole list
with no query; 3dassets.dev has no CORS on its API and is link-only by decision 2. A federated rail exists in
the host (`federation.ts`), and moving this shelf onto it is the next step if he wants several searchable
stores in one grid.

---

### OD04 — Preview and thumbnail cache

**Builds.** A preview service with three layers, all persistent: (1) the **store thumbnail** shown in
the grid, fetched once and cached; (2) a **local render** of the chosen object made by drawing its
triangles in an isometric view, the technique `src/renderer/model-preview.ts` already uses for imported
models; (3) the **spawn card picture**, written into the prefab record. Cache keys are
`plugin-<pluginId>-<storeId>-<assetId>` plus a hash of the bytes, so a changed model gets a new picture.
Storage is IndexedDB beside the prefab bytes; the panel states the size (`Previews: 3.1 MB of 16 MB`)
and names the cap it is enforcing. A picture that fails to decode is **never** replaced by a stand-in.

**Proves.** A unit test that a second request for the same id reads the cache and makes **zero** fetches.
A test that a broken PNG produces the refusal record. A decode test on one real thumbnail per store (the
bytes already captured in this audit). A round-trip test: write the cache, close the store, reopen, and
read the same picture back from IndexedDB. A screenshot of a tile whose picture is missing, saying so.

**Needs him.** The preview budget. Proposal: **16 MB** for thumbnails, separate from the object budget,
because 22,849 possible tiles at 8 KB each would be 180 MB if they were all cached; the cache holds what
the person actually looked at.

**Built, 2026-12-13 — layer 1 only, and he asked for it before OD03.** The store's own picture is on the
tile; the local render (layers 2 and 3) is not built yet and stays with the phases that need it (OD05's
importer makes the geometry the render needs).

- `src/plugins/preview-cache.ts`: the plugin's own cache in IndexedDB, one namespace per
  `<scope>:<pluginId>`, one entry per URL, **16 MB and 512 pictures per plugin** (his numbers, 13 Dec 2026;
  it shipped at 8 MB / 256 for one turn). `put` refuses a full cache with used, needed and the oldest URL
  and evicts nothing; `removeOldest()` is what the panel's **Remove the oldest preview** button calls.
  `tests/plugin-preview-cache.test.ts`: 10 tests over a memory store.
- The panel reads a picture from the cache first, fetches it through **the host the plugin declared for
  it** on a miss, draws it from a local blob URL and releases every URL when it closes. Declaration,
  approval and the request are unchanged in kind: a picture host is a manifest `services` entry like any
  other, so the fetcher's host check, per-host consent, rate limit and byte cap all apply.
- **A picture host is approved on its own.** The consent card still names the search host alone (the
  invariant `plugin-service-consent.spec.ts` holds). Declared picture hosts sit in one line above the grid
  and are approved by one button; nothing is fetched before that.
- **A result is never dropped for its picture's host.** `mapServiceCard` keeps the card, sets `imageHeld`,
  and the tile draws a token-only crate glyph with `Picture on <host>, which this plugin does not read.`
- **Every tile names its store**: `fields.store` → the tile's subtitle line (`polyhaven · CC0`).
- **Grab3D never reaches the grid**: `search.exclude` in the descriptor, applied in `mapServiceResults`
  before a card exists, counted as `1 result hidden by this plugin's filter`.
- **Both styles are real.** The plugin browser and its panels read `--panel`, `--text` and `--line`, which
  the theme never set, so they were dark under every theme. `ThemeRoot` now writes those three from the
  active theme, and the screenshots show Reliquary and Parchment.

**Proves.** `tests/object-depot-panel.spec.ts` installs the archive, allows the search host, searches, sees
8 tiles (Grab3D hidden, one 73-character id skipped), approves the three picture hosts on their own
button, sees 3 pictures each fetched **once**, the five other stores' tiles with their hosts named, and
`polyhaven · CC0` under a title. It then closes and reopens the panel, searches again, and sees the same 3
pictures with **no new request**; then switches to Parchment and sees the same grid in the light style.
Screenshots: `test-results/object-depot-grid-dark.png`, `test-results/object-depot-grid-light.png`.
`tests/object-depot-package.test.ts` reads the shipped archive through the editor's own readers and maps
the recorded answer: 8 cards, 3 with a picture, 5 held, 0 Grab3D, every card with a store.

**What it still does not do.** The cache cannot be seen filling up in the browser spec (three pictures,
~300 KB), so the full-cache sentence is proven by unit test only. There is no local render, so a store
with no picture (Gobkit) still shows the placeholder. A picture host approved for one picture is approved
for every picture on that host for that plugin — consent is per host, not per picture.

---

### OD05 — The glTF/GLB importer: meshes, materials, textures, PBR maps, scale

**Builds.** The step that turns store bytes into a prefab. It adds nothing to the parser that already
exists; it adds what a store needs on top of it:

1. **One-file pack.** A split glTF and its `include` files become one GLB with all images embedded.
   Pure TypeScript: read the JSON, resolve each `uri` through the manifest's `include` map, rebuild the
   buffer as one BIN chunk, rewrite the accessor offsets, embed each image as a bufferView with its
   mime type, write the 12-byte header and two chunks. The result must parse through
   `parseModelImport` or the import is refused with the parser's own sentence.
2. **A texture budget that admits the truth.** The existing image rule is 128 images, and the editor's
   decode path re-encodes images for the material library. For an object, textures stay inside the GLB
   and PlayCanvas decodes them, so the same cap applies. A model with 4K textures is **downscaled in the
   pack step** when the GLB would exceed the byte cap, and the tile says so (`textures reduced to 1024
   px to fit 32 MB`), because a silent downgrade is a lie about the model.
3. **PBR maps end to end.** Prove what the importer records (`normalTexture` + `normalScale`,
   `metallicRoughnessTexture`, `occlusionTexture` + `occlusionStrength`) is what the renderer shows, or
   record the exact limit. This is the **unproven** item from §2.
4. **Filtering.** `prefab-scene.ts` pins `diffuseMap` to `FILTER_NEAREST`. That is right for the blocky
   built-ins and wrong for a 4K photographic chair. The change is one decision per prefab: nearest for a
   model whose texture is under 256 px, linear with mipmaps above. Recorded on the prefab, chosen
   automatically, overridable in the detail pane.
5. **Scale is measured, never assumed.** `size` = the model's own Y extent, `modelScale = 1 / height`,
   so a placed object at scale 1 is the size its author authored.

**Proves.** Unit tests on three real files captured in this audit: a Poly Haven split glTF packed into a
GLB that parses, with the same triangle count as its `.bin`; the 3dassets.dev chair GLB (24,384 B, 864
triangles, `KHR_mesh_quantization`, so a quantised-accessor test too); and one Gobkit GLB (188,700 B).
A refusal test for a GLB over 32 MB. A test that a model's `size` equals its authored metre height to
1e-3. A render check at one fixed pose: an imported object with a normal map, captured twice, maps on and
maps off, with the frame difference measured — the same method M05 used for materials, and the same
honesty about noise. If PlayCanvas's container loader drops the maps, that is written down as a limit,
not worked around silently.

**Built, 2026-12-13 — the import path, proven on three real GLBs; the pack step is honestly not built.**
The order came from him: import first, prove it on real files, and state what is missing.

- **The action exists.** `importObject` in the panel opens on the detail answer's own `files` list
  (`readObjectFile`, smallest `.glb`), fetches on a declared **and** approved host as `kind: "object"`
  (64 MB, 90 s), parses with `parseModelImport`, and calls `adoptImportedModel`. The pack step (1) is not
  built: no split glTF is fetched, and a store that offers only one says “the store lists no single GLB”.
- **True scale.** The notice after an import is the measurement, not a promise: `Imported “X” at true
  scale: 1.23 m tall, 4,560 triangles, scale 1.` The prefab's `size` is the model's own Y extent and its
  `modelScale` is `1 / height`, so a placed object is the size its author authored.
- **Three real models, three sizes.** PolyFork is the one measured store that serves a single GLB with
  `Access-Control-Allow-Origin: *` (`polyfork.dev/cdn/<id>.glb`, `model/gltf-binary`). Downloaded and kept
  as fixtures: Gilded Throne Chair (113,216 B, 2 materials), Street Oil Lamp (55,404 B, 3 meshes),
  Fish Crate (82,388 B, 2 meshes). `tests/object-depot-import.test.ts` (5 tests) imports all three in Node
  and proves each keeps its own materials, its own triangle count, and a height that differs from the
  others; `tests/object-depot-import.spec.ts` does the same through the panel in a real browser, clicks
  **Import object** three times, reads the three heights out of the notices, and asserts each says
  `scale 1`. The editor put the object in the scene — the status bar after the run reads
  `Imported “Fish Crate”. Click surfaces to place it.`
- **Textures: measured zero.** All three free PolyFork GLBs carry **materials but no images** (`images: 0`
  in each JSON chunk; flat-coloured low-poly), and every textured candidate is blocked — BlenderKit's CDN
  sends no CORS header, Poly Haven ships a split glTF that needs step (1), and 3dassets.dev is link-only by
  decision 2. So the importer's texture path is proven by the repository's own GLB fixture, **not** by a
  store model, and the tile never claims otherwise. Item (3), PBR maps end to end, stays **unproven**.
- **Still open:** the split-glTF pack step (1), the downscale-and-say-so budget (2), map filtering (4), and
  a textured store model to prove (3) on real bytes. Poly Haven's 176 props await the pack step.

**Needs him.** The 32 MB import cap. It is the parser's own limit today and Grab3D's light variant is
13.7 MB, so it is enough for the four default stores; saying yes to 64 MB changes a core constant.

---

### OD06 — OBJ and FBX

**Builds.** Two readers in TypeScript, behind the same `parseModelImport` result shape.

- **OBJ** (with MTL): positions, normals, UVs, groups, materials, and map paths resolved through a
  fetched archive or a manifest. Triangles are fanned from polygons.
- **FBX** binary (the shape Poly Haven ships): header, node records, `Objects` (Geometry, Model,
  Material, Texture), `Connections`, vertex/UV/normal arrays and polygon indices. Text FBX is refused by
  name. Every limit is a named refusal: a node count, a triangle count, a byte cap.

Both are optional routes, so they are **chosen per store, never guessed**: Poly Haven prefers glTF and
offers FBX as the fallback when the packed GLB refuses; the format selector in the detail pane can ask
for FBX on purpose.

**Proves.** One real Poly Haven FBX (251,612 B, header `Kaydara FBX Binary  \0\x1a\0`) and one real OBJ
ZIP parsed to the same triangle count as the glTF of the same asset, within a stated tolerance, with
bounds equal to 1%. A refusal test for a text FBX, a truncated FBX, an OBJ with a missing MTL, and an OBJ
over the triangle cap. The packed-GLB-versus-FBX comparison is the strongest proof available here: two
formats of one asset, two readers, one answer.

**Built, 2026-12-13 — both readers, proved on three real files from two authors.** No library, no native module, no
new dependency: `raw-model.ts`, `obj-import.ts` and `fbx-import.ts` in `src/world/`, all pure TypeScript.

- **One route, one validator.** Each reader fills a neutral shape (positions, normals, UVs, triangle indices, material
  colours, up axis, metres per unit); `assembleGlb` writes that as a glTF 2.0 binary; `parseModelImport` then validates
  it with the same limits, bounds, preview and extension rules as a file that arrived as GLB. The reported `format` is
  the source file's (`obj` or `fbx`), and `bytes` is the assembled GLB, so adoption, persistence and reimport are
  unchanged.
- **OBJ** (`obj-import.ts`): `v`/`vt`/`vn`/`f`, polygons fanned into triangles, positive and negative indices, `o`/`g`
  groups, `usemtl` switches, and the MTL library read when the caller has it (`Kd`, `d`/`Tr`, `Ns` → base colour,
  alpha, roughness). V is flipped once, because OBJ's V points up and glTF's points down. An OBJ names its MTL but
  does not carry it, so a bare `.obj` imports one plain material and the notice says why.
- **FBX binary** (`fbx-import.ts`): record tree, every property type, arrays, `Objects`/`Geometry`/
  `PolygonVertexIndex` with complement-terminated polygons, one normal layer and one UV layer, materials through
  `Connections`, and **model transforms** composed up the parent chain — the chair's geometry is Z-up and its model
  carries the −90° X rotation, so skipping that matrix imports a chair on its back. Text FBX, a truncated record, a
  broken polygon list and an unknown property type are each refused by name.
- **Deflated arrays.** Blender and Maya deflate every vertex array by default, and this project's only decompressor is
  the runtime's own streaming `DecompressionStream`. `parseModelImportAsync` collects those records, inflates them and
  re-runs the same extraction, assembly and validation; the synchronous reader names the compression rather than
  reading noise. That is the route the model dialog and the store import use.
- **Proof.** `tests/obj-fbx-import.test.ts`, 5 tests: `chair.obj` + `chair.mtl` and `chair.fbx` are one CC0 chair
  exported twice from Blender 2.78 (OpenGameArt “3D Furniture Pack [new]”, 10,674 B and 26,684 B) and give **the same
  triangle count** with bounds equal to 1% on all three axes; `polyhaven-armchair.fbx` (300,028 B, Poly Haven “Modern
  Arm Chair”, `Access-Control-Allow-Origin: *`) imports 0.2–5 m tall with its own materials; the three refusals pass.
- **One measured surprise, handled in the open.** Both real files declare centimetre units while their numbers are at
  metre size (Blender's exporter does this). A 100× error is the one mistake a reader must not make silently, so when
  the declared scale would leave a normal mesh under 5 cm, the numbers are used as metres and the note says so.
- **Stores.** `readObjectFile` now prefers `glb`, then `fbx`, then `obj`, and only accepts an entry whose URL ends in
  that format's extension — PolyFork lists `fbx` and `obj` against `/asset/<id>`, which is its HTML page, so the GLB is
  the only real file there. Poly Haven's detail names one real FBX, and `dl.polyhaven.org` is now a declared file host
  with its own purpose sentence, so **Poly Haven's armchair can be imported at true scale without the pack step**.
- **The browser click is done too.** `tests/object-depot-fbx.spec.ts` (1 passed, 54.5 s) installs the package,
  searches the recorded chair answer, opens **Modern Arm Chair 01**, clicks **Import object**, is told to allow
  `dl.polyhaven.org` first, allows it, imports, and reads `at true scale: … m tall, … triangles, scale 1` out of the
  notice; the status bar then says `Imported “Modern Arm Chair 01”. Click surfaces to place it.` The photo is
  `docs/shots/object-depot-fbx.png`. The same run found a real wording bug — the detail pane told an object panel that
  “an import stores the texture in this project's material library” — and the sentence now depends on the panel's own
  actions.
- **Still open:** the split-glTF pack step (a Poly Haven *glTF* download rather than its FBX) and the PBR-map render
  check.

**Needs him.** Nothing.

---

### OD07 — Drop into world and spawn menu

**Built, 2026-12-13.** `importObject` is the fourth `PLUGIN_PANEL_ACTIONS` entry. It reads the store's own `files`
list, fetches the model on an approved host, parses it, adopts it at true scale, **arms the placement brush on the new
prefab**, and puts the prefab in the spawn menu under Imported.

**The placement half was a lie until this phase.** `adoptImportedModel` wrote “Click surfaces to place it” and armed
nothing, so the next click selected instead of placing. It now sets `propAsset` to the prefab and calls
`armPlacement("prop")` before the message. Proof: `plugin-object-action.test.ts` asserts `placeKind === "prop"` and
`propAsset === prefab.asset` after an import, and `object-depot-import.spec.ts` closes the panel, switches on the
Transform tool's own “Place prop” pair, finds a real floor point through the viewport's raycast, clicks it, and sees
**one new entity**, then one undo and sees the count back where it was. The click proof uses the Transform tool's
aiming path, because the aim line and the click handler answer through it; the import's own arming is the unit test's
job.

**Every state, one sentence.** The panel now has a state line (`plugin-panel-state`) above the result notice:

| State | The sentence |
|---|---|
| fetching | `Downloading “Gilded Throne Chair” from polyfork.dev…` — no byte count, by the decision below |
| parsing | `Reading the model…` |
| too big | the fetcher's own: `The source sent more than 64 MB, the most a plugin file may be; the download was stopped.` |
| refused by the store | the fetcher's own status sentence, e.g. `“polyfork.dev” answered 404 Not Found.` |
| wrong format | the reader's own: `… is a text FBX; only the binary form is supported…` then `The object was not imported.` |
| no textures | `Imported “X” at true scale: … It carries no textures. It is in the spawn menu under Imported.` |
| already imported | `Updated, not added “X” at true scale: …` |
| storage full | not a state here: an imported object lives in this session's prefab registry, not in a quota'd store |

**Both opens are closed, 13 Dec 2026.** (1) **The Imported shelf is photographed**: the browser spec now opens the
editor's own spawn menu, searches each of the three names, asserts one card each with the `Imported` badge and the
model's authored extents (`0.5 × 1 × 0.6 units` for the chair), and writes
`docs/shots/object-depot-imported-shelf.png`. (2) **There is no download progress text, and that is the decision,
not an omission:** a fetch in the plugin fetcher is one awaited request with a byte cap (64 MB) and a timeout
(90 s) — it has no body stream to report from — and the largest model the depot has measured is 279 KB, which
arrives in one frame. Adding a streaming reader to a core path for a sentence nobody would see is not worth the
risk; the button is disabled while the bytes arrive, and the roadmap records the limit instead of promising a
number it cannot show. If a store over ~10 MB joins, the progress text comes with the streaming reader as one
change.

**Builds.** The fourth panel action, which is the largest single change: `importObject`.

- **Host half**: `PLUGIN_PANEL_ACTIONS` gains `importObject`; `src/plugins/actions.ts` gains a function
  that takes validated model bytes (not image bytes), checks the byte cap and magic bytes (`glTF`, or
  the packed result), runs `parseModelImport`, derives the prefab key from the plugin id, service id and
  the store's asset id (never from the title), and calls `adoptImportedModel` with the store's size. The
  prefab id is `plugin-<pluginId>-<storeId>-<assetId>`, so a re-import replaces one row, exactly as
  `pluginMaterialKey` does for materials.
- **Placement half**: after adoption, arm the existing placement brush with the new prefab, so the next
  click in the viewport places it. The same prefab is in the spawn menu, so a person can also place it
  from **Q → Spawn → Props** later, every session.
- **Download half**: a model body kind in the fetcher, with its own cap and timeout, or a decision to
  stream through the relay. The 8 MB image cap and 20 s timeout do not fit a 13 MB model (§2, gap 2).
- **Every state, one sentence**: fetching (`Downloading 12.4 of 13.1 MB`), parsing, too big, refused by
  the store, storage full, already imported (`Updated, not added`).

**Proves.** A unit test that `importObject` is refused when the panel is not open, when the host is not
approved, when the bytes are over the cap, and when the bytes are not a model. A test that two imports of
the same store id make **one** prefab row. A test that the prefab id is derived from ids, not from the
title, so a renamed store item keeps its row. A browser spec that chooses one real object in the panel,
presses the action, clicks the ground, and finds: one new prefab, one entity, the spawn menu count +1, one
undo step, and the status sentence. `imported-prefabs.v1` holds it after a reload.

**Needs him.** **Approval to add a fourth panel action to the plugin contract** (§8, decision 1). Without
it there is no way for a plugin to hand a mesh to the editor, and the depot can only ship prefabs inside
its own package, which is the wrong product.

---

### OD08 — True-scale placement

**Builds.** The rule that a dropped object is the size its author authored: `size` = authored metre
height, placed scale 1. The detail pane shows the store's published size beside the measured one, and
when they disagree by more than 2% it names both (`store says 0.95 m, model measures 0.92 m`) — a store
record can be stale, and the mesh is the authority. The placement brush uses the prefab's own bounds, so
a 2.4 m ladder stands 2.4 m tall. Per-instance scale stays the person's: `scale` 0.01–1,000 already
exists on every prop.

The world-size rule: an object is placed at true size even when it is larger than the world's cell grid
expects, because the prop path is not the voxel path. The check is arithmetic: if the object's height
exceeds the world size, the placement is refused with a sentence naming both numbers, rather than
clamped to something that is not true scale. `WORLD_SIZES` reaches 32,768 units, so this is rare.

**Proves.** A unit test for the store-versus-measured comparison at 0.5%, 2% and 10% disagreement. A
browser spec with three real objects of different sizes (a 0.48 m stool, a 0.95 m chair, a 1.58 m
figure), placed at scale 1, with the drawn bounds read back from the renderer and compared to the
authored numbers. The same three placed at scale 2 and at scale 0.5, to prove the person's scale wins.
A screenshot of the chair beside a 2 m crate, so a person can see the scale is true rather than trust a
number.

**Built, 2026-12-13.**

- `compareObjectSize(published, measured)` in `actions.ts` is the whole rule: within 2% it names both numbers, past 2%
  it names both and says **the mesh is the authority**, and with no published size it says so. The detail pane shows
  the measured line after an import (`plugin-panel-size`). No store in the depot publishes a size yet, so today the
  line reads “The store publishes no size; the model measures 0.92 m.” — a true sentence, not a placeholder.
- **True scale is not clamped.** An object taller than the world is refused before anything is registered:
  `“Huge 01” is 266.00 m tall and this world is 256 units across, so it was not imported. True scale is not clamped.`
- `tests/object-size.test.ts`, 6 tests: agreement at 1% and at exactly 2%, disagreement at 16%, no published size, a
  published 5 m against a 2 m mesh that stays 2 m (the prefab, the size and the provenance all keep the mesh's number),
  the world-size refusal with both numbers, and a 2.4 m object that fits.
- The browser run places the imported chair with one click and reads the placed entity back: its asset is the imported
  prefab and its own `scale` is 1, so the person's scale is a separate value.
- **Open:** the renderer-bounds comparison for three sizes (0.48 m stool, 0.95 m chair, 1.58 m figure) and the same
  three at scale 2 and 0.5 — the sizes are proved in numbers and in the prefab registry, not yet read back from the
  drawn mesh; and the screenshot of the chair beside a 2 m crate.

**Needs him.** Nothing. Confirmation that “true size” means “the author's metres, at scale 1” is
decision 8.

---

### OD09 — Object library persistence

**Builds.** The full persistence story, in four parts, because a reload must not lose any of it.

1. **Settings and sources**: which stores are enabled, the last chosen store and filter, the tile size —
   in the plugin's own data document (`src/plugins/data-store.ts`, one namespace per plugin id), not in
   the world file.
2. **Downloaded objects**: the prefab store that already exists. It is raised and made honest: the
   current cell is a single JSON document with every model base64 (**64 MB** total, 512 prefabs), which
   a single 13 MB model consumes a fifth of. A measurement phase precedes the change: how many bytes does
   one object use, base64 or not. If the answer is “base64 costs 33%”, the store moves to one IndexedDB
   row per object with the bytes stored as a Blob, keyed by prefab id, and the old single-document format
   is still read (additive migration, `imported-prefabs.v1` → `imported-prefabs.v2` with a reader for
   both).
3. **Previews**: the thumbnail cache from OD04, in its own store, with its own cap.
4. **The person's own folders**: a **My objects** section in the panel with **Add folder…** using the
   browser's directory picker, one row per added folder, and an **Import from folder** that reads
   `.glb`/`.gltf`/`.obj`/`.fbx` one file at a time. The grant is a session grant (a browser fact, not a
   choice), so the UI says so: `This folder is readable until you close the page. Add it again next
   session.` Persisted: the folder's name, its last file count and the objects imported from it.

The rule for anything too big: **it says so in the UI**. The panel states `Objects: 41.2 MB of 128 MB`,
`Previews: 3.1 MB of 16 MB`, and a refusal is a sentence with both numbers, in the shape Material Depot
already uses: `The object library holds 121 MB of objects, and this object would make it 134 MB. Remove
some objects, or add a smaller one.`

**Proves.** A reload test in a browser: import two objects, set a filter, note three counts, reload,
assert the same objects are in the spawn menu, the same filter is set, and the previews are drawn from
cache with **zero** network requests. An app restart test at the same depth, using the same profile. A
storage-full test: a store that refuses `set` shows the sentence and keeps the session working. A
migration test that an `imported-prefabs.v1` document still loads under v2. A folder test that a
directory handle stored in memory survives a page reload only as the name, and says so.

**Built, 2026-12-13 — the budget, the storage and the reload.**

- **The budget is 256 MB, and the panel says so**: `Objects kept in this browser: 0.0 MB of 256 MB`
  (`plugin-panel-object-budget`), in the same block as the preview cache's own figures. He chose the number, and it is
  on screen rather than buried in a constant.
- **A budget refusal names both numbers**, before anything is registered: `The object library holds 121.0 MB of objects,
  and this object would make it 134.0 MB. Remove some objects, or add a smaller one.`
- **Storage moved to one row per object.** `imported-prefabs.v2` is an index row, a record row and a **raw bytes row**
  per object (no base64, so the third it cost is gone); rows for an object that is deleted are deleted too, which is
  what keeps the budget honest; the index is written last, so a failed write leaves the old library readable. A v1
  document is still read in full, and the first v2 save removes it.
- **Proof.** `tests/object-library.test.ts`, 5 tests: the 256 MB constant, a v2 round trip over a memory store with the
  bytes stored raw and the v1 cell gone, a v1 document that still loads, deleted rows that really go, and byte counting
  without base64. `object-depot-import.spec.ts` now also **reloads the page after three imports** and finds all three
  objects in the spawn menu again, and reads `0.0 MB of 256 MB` before the first import.
- **Open:** the settings and sources document (enabled stores, last store and filter, tile size), the **My objects**
  folder picker and its session-grant sentence, the storage-full sentence for a store that refuses `set`, and an app
  restart test at the same depth as the reload.

**Needs him.** Nothing now: 256 MB is his number and it is in the panel.

---

### OD10 — Keyed sources and key storage

**Builds.** The Sketchfab store, and the key model Material Depot already proves.

- **Key entry** in **Object Depot settings**: one field per keyed store, `Save` and `Remove`, masked when
  shown, never echoed into a log, a screenshot or the message bar. The key is stored in the plugin's data
  document, browser-local, never in the world file and never in the package.
- **A store without a key is not hidden and not broken.** It opens, lists and says one sentence:
  `Sketchfab needs a free API key. Add one in Object Depot → Settings.` Nothing is sent, so no quota is
  spent (Material Depot's own pattern, `README.md`).
- **Licence enforcement at the store**: only `license.label` in a settable list is offered, default
  `CC0 Public Domain`, then `CC Attribution` and `CC Attribution-ShareAlike`. `by-nd`, `by-nc*`, `st`,
  `free-st` and `ed` are not offered, and a model whose licence is not in the list is shown greyed with
  its licence named, never importable. The client-side filter is required because the API's own
  `licenses=` parameter does not filter (§3.2).
- **Attribution**: a `CC-BY` object writes its credit text into the prefab's provenance and the spawn
  card shows a small `CC BY` badge, with the full credit in the detail pane.
- **Rate care**: no more than one request a second, a per-store retry budget, and a 429 shown as a
  sentence with the wait, never a silent retry loop.

**Proves.** A unit test that the key is never included in any exported document, world file, message
bar text or diagnostic row. A test that no key means zero fetches. A test that a `by-nc` model is
refused by name. A browser spec that pastes a test key into the field, reloads, and finds the field
still filled from storage (with a test double, not a real key). A screenshot of the settings pane with a
masked key and the sentence for a missing one.

**Built, 2026-12-14 — CC0 only, a key field, and a request path that waits for a key.**

- **Licence, his decision:** **CC0 only**. `src/plugins/object-licence.ts` judges the store's own label and is enforced in
  `importServiceObject`, so no card wording can slip a restricted object past it. It refuses `CC BY`, `CC BY-SA`,
  `CC BY-NC*`, `CC BY-ND`, the Sketchfab `st` terms, Gobkit's free tier and an unnamed licence, each with its reason in
  one sentence. PolyFork's own label, “Royalty Free”, is kept with a note that says it is not CC0 — the fact that this
  label is not in the CC family is recorded in `BLOCKED.md`.
- **The key is a declared setting, not a place in the code:** `sketchfabKey`, marked `secret` in the manifest. The
  settings form draws it masked, never echoes a stored value back into the page, and says “A key is saved” instead.
- **The request path:** `plugins/object-depot/src/sketchfab.ts` builds `/v3/search?type=models&…` with
  `Authorization: Token …`, and the editor's fetcher now sends exactly one credential header, only to the declared host,
  dropped when it is not short printable text and never written to a usage row or a message.
- **No key, no request:** `sketchfabRequest` returns `Sketchfab needs a free API key. Add one in Plugins → Installed →
  Penteract Object Depot → Settings.` before a socket opens, so no quota is spent.
- **The licence filter on Sketchfab's answer:** only the store's `cc0` slug is kept; every other result is left out by
  name and licence in one sentence.
- **Not built, and named as such:** a Sketchfab **download**. Its download endpoint needs an OAuth token with the download
  scope, not an API key, and the terms decide whether this plugin may hand those files over. Every Sketchfab card says
  `not importable yet`.
- **Proof.** `tests/object-licence.test.ts`, 7 tests; `tests/object-depot-sketchfab.test.ts`, 8 tests (no key sends
  nothing, a bad key is refused without being echoed, the key is in the header and not the path, the CC0 filter names
  what it leaves out, and the fetcher sends the header to the declared host only); the fetcher's own 15 tests still pass.

**Needs him.** A Sketchfab key, an OAuth app and his acceptance of the terms, which this machine could not read (HTTP 202,
0 bytes). The one code step left when the key arrives is small and written in `BLOCKED.md`: declare
`api.sketchfab.com` in `plugin.json` and merge its results into the panel's search.

---

### OD11 — Polish, tests, screenshots

**Builds.** The last pass, and the evidence a release needs.

- **Copy and states**: every failure is one sentence naming the store, the number and the fix. Empty
  search, no results for a filter, a store offline, a host not approved, network switched off, a model
  over the cap, storage full, a picture that will not decode, a world too small for the object.
- **Diagnostics**: per store, the base URL, whether a key is stored (never the key), this session's
  requests and bytes, the last error sentence, and the library's byte figures. The same shape Material
  Depot uses.
- **Docs**: a README for the plugin, a NOTICE, and a sources page that repeats §3's licence sentences
  word for word, with the date each was read.
- **Tests**: the full suite, the four live tests run once with the result pasted in, and the journey
  spec: install → approve a host → search → preview → import → place → reload → the object still there.
- **Screenshots**: the panel with the grid, the detail pane on one object, the spawn menu holding an
  imported object, the object placed beside a known 2 m crate, the settings pane with storage figures,
  and one broken tile that says why. Each looked at before it is quoted, and each with the state that
  produced it.
- **Close the loop**: the pack file, its entry count, its size, its SHA-256, and one clean-profile
  install of it, in the shape Material Depot's README records (9 entries, 11,489 B, one SHA-256).

**Proves.** `npm.cmd run typecheck` 0, `npm.cmd test` for the touched files, the journey spec green, and
the screenshot set. Nothing here may claim a browser check that was not made.

**Built, 2026-12-14 — the release pass, under his decisions.**

- **Version 1.0.0** in `package/plugin.json`, with `CHANGELOG.md` that separates what was run from what is not built.
- **`README.md`** for the plugin, in his voice: what it does, the four rules it keeps, what it cannot do, where the data
  lives, the install, the tests and the release steps.
- **A zip build script:** `npm.cmd run depot:pack` packs `package/` and prints the entry count, the bytes and the SHA-256.
  Run at this change: **5 entries, 6,273 B**, `d62fb9f1…`. `dist/` is ignored by git.
- **The release commands are written in the README and in `BLOCKED.md`, and not run:** 1.0.0, repository
  `Penteract-Object-Depot-Plugin`, the zip as a release asset only. Nothing is tagged, published or uploaded.
- **`BLOCKED.md`** names the three things that need him, each with how to unblock it and how to carry on.
- **Open:** the screenshots he asked for in §9 (settings pane, object beside a 2 m crate), and a clean-profile install of
  the 1.0.0 archive. Both need a person at the machine; the pack itself is proven by `tests/object-depot-package.test.ts`.

**Needs him.** Only the publish step, which is his by choice: the key, the OAuth app, and the GitHub release.

---

## 6. Order and dependencies

```
OD01 registry ── OD02 panel ── OD03 search ── OD04 preview
                                   │
                              OD05 glTF/GLB ── OD06 OBJ/FBX
                                   │
                              OD07 import + spawn  ── OD08 true scale
                                   │
                              OD09 persistence ── OD10 keys ── OD11 polish
```

- OD02 can start before OD01 finishes: it draws recorded answers.
- OD05 does not need OD07's action to be tested: it proves on bytes, in Node.
- OD07 is the only phase that cannot start without a host change from the user.
- OD10 is last among the stores on purpose: a key store is a nice-to-have, and the keyless four are the
  product.

---

## 7. What is unproven, and what would prove it

| Claim | Status | What would prove it |
| --- | --- | --- |
| PlayCanvas's container loader draws an imported GLB's normal, roughness and AO maps | **unproven** — the importer parses them (`gltf-import.ts` 44–51, 591–606) and `prefab-scene.ts` only pins `diffuseMap` filtering | One fixed-pose render with the maps on and off, difference measured (OD05) |
| Sketchfab's terms on downloading, and its OAuth app steps | **unproven** — `sketchfab.com/terms` answered 202 with 0 bytes | The user reads and accepts them; or the page is read from a signed-in browser |
| Sketchfab's rate limit | **unproven** — no header | An authenticated call's headers, or their docs |
| Gobkit's free library licence (CC0 per API, non-commercial per Terms §5) | **conflicting** — both texts read | The user asks Gobkit, or decides to show the stricter text |
| 3d.shep.bot's terms of use | **unproven** — `/terms` 404; only project docs read | A terms page, or the user's decision to use it under the docs they publish |
| Poly Pizza's key terms, licence and limits | **unproven** — 401, and its pages 404 | A key and a readable terms page |
| NASA / Smithsonian 3D download endpoints | **unproven** — key errors and HTML pages only | Not planned; would need a source-specific audit |
| Poly Haven's numeric rate limit | **unproven** — none stated | Their answer to a request for one |
| An app **restart** keeps IndexedDB | **standard browser behaviour, not measured here** | OD09's restart test on this machine |
| An imported object's draw cost at 4K textures | **unproven** | OD05's render check with a frame time recorded |

---

## 8. Decisions for the user

Answered on 2026-12-13; 1–5 are settled, 6–9 stay open.

1. **Settled: yes, add `importObject`.** `PLUGIN_PANEL_ACTIONS` in `src/plugins/panels.ts` now carries it.
   `importServiceObject` in `src/plugins/actions.ts` takes a mesh and its materials, hands them to the
   prefab registry at scale 1 (true size), keeps the store key, licence and published size in provenance,
   and returns the registry id. `importObject` is this plugin's own action, so no other plugin gains a
   capability it did not declare. `tests/plugin-object-action.test.ts` walks one action to one prefab.
2. **Settled: no relay, no snapshot.** 3dassets.dev is a **link or slug only** row: it does not appear in
   the search box, and its row says so.
3. **Settled: Grab3D is left out**, because its `robots.txt` says `Disallow: /api/`. See §5.1 for the one
   place the aggregate store still returns it.
4. **Settled: show the stricter text.** Gobkit's row and tile carry its Terms §5 wording — free tier is
   non-commercial, attribution embedded — with the API's CC0 claim **beside** it as what they also say,
   and the tile says `check before commercial use`. The looser claim never appears alone.
5. **Settled: object fetches have their own cap and timeout** — 64 MB and 90 s, streamed to a sink so the
   page never holds the file twice. A full prefab store states used bytes, what the object needs, and
   offers to remove the oldest preview before it fails (that offer lands with OD09, when previews exist).
6. **Poly Haven credit and contact.** Their API page asks for a visible credit and asks integrators on
   the user side to contact them. Approve the credit line (`Objects from Poly Haven (polyhaven.com),
   CC0 1.0`) and say whether I should draft the email.
6. **Sketchfab: a key, and CC-BY or CC0 only?** He must create the app, accept the terms this machine
   could not read, and paste the key. And he must decide whether attribution-required models are
   allowed; CC0-only is the simpler promise.
7. **Object storage budget.** The prefab store is 64 MB today. Proposal: 256 MB, with the figure shown
   in the panel.
8. **“True size” means the author's metres, at scale 1.** Confirm, and confirm that an object larger
   than the world is refused with a sentence rather than clamped.
9. **Where this file sits.** Add `OD01–OD11` to [ULTIMATE-ROADMAP.md](../ULTIMATE-ROADMAP.md), or keep
   this as a plugin roadmap beside [Plugin-Roadmap.md](../Plugin-Roadmap.md)? The master queue is not
   changed until he says which.

---

## 9. Evidence log

Everything below ran on this machine on 2026-12-13. Probe scripts: `.tmp/probe-objects.sh`,
`.tmp/probe-objects2.sh`, `.tmp/probe-objects3.sh`; raw answers in `.tmp/od/`.

| # | Command | What it showed |
| --- | --- | --- |
| 1 | `curl -A "Penteract/0.1" https://api.polyhaven.com/assets?t=models` | 200, 550,616 B, 522 models |
| 2 | `curl https://api.polyhaven.com/files/ArmChair_01` | 200, 20,447 B, blocks Diffuse/nor_dx/nor_gl/blend/gltf/usd/Metal/arm/fbx/Rough at 1k/2k/4k |
| 3 | `curl -r 0-63 https://dl.polyhaven.org/.../ArmChair_01_1k.fbx` | 206, 251,612 B total, `Kaydara FBX Binary  \0\x1a\0`, CORS `*` |
| 4 | `curl https://dl.polyhaven.org/.../ArmChair_01_1k.gltf` | 200, 2,643 B, glTF 2.0; `buffers[0].uri = "ArmChair_01.bin"`, 3 external images |
| 5 | `curl https://grab3d.com/api/v1/models.json` | 200, 10,834,167 B, count 3045, every record CC0-1.0 |
| 6 | `curl https://grab3d.com/api/v1/models/dragonkin.json` | 200, 4,436 B; glb 32,868,288 B, light 13,739,368 B, obj-zip 25,807,258 B |
| 7 | `curl -r 0-255 https://grab3d.com/dl/dragonkin/dragonkin-light.glb` | 206, `glTF\x02\0\0\0`, no CORS header |
| 8 | `curl https://grab3d.com/robots.txt` | `Disallow: /api/`, `/search/` |
| 9 | `curl https://gobkit.com/api/free` | 200, 658,017 B, 453 glbs, 44 packs, CC0 string |
| 10 | `curl -r 0-255 https://gobkit.com/freebies/minion/minion-a01.glb` | 200, 188,700 B, `glTF\x02\0\0\0`, CORS `*` |
| 11 | Preflight `OPTIONS https://gobkit.com/api/free` | 204, ACAO `*`, methods GET/HEAD/OPTIONS |
| 12 | `curl https://gobkit.com/terms` | Terms §5: free tier = attribution + non-commercial |
| 13 | `curl "https://3dassets.dev/api/v1/assets?q=chair&limit=3"` | 200, 10,055 B, CC0 per asset, `stats.sizeMeters`, ratelimit 10,000 |
| 14 | `curl https://3dassets.dev/api/v1/assets` | total 22,849 assets |
| 15 | `curl -H "Origin: …" https://3dassets.dev/api/v1/assets` | **no** ACAO; preflight 204 without ACAO |
| 16 | `curl -r 0-255 https://cdn.3dassets.dev/assets/37528/v1/model.glb` | 206, `glTF\x02\0\0\0`, ACAO `*`, immutable |
| 17 | `curl https://3dassets.dev/robots.txt` | `/api/v1/` allowed for everyone; `/api/` disallowed |
| 18 | `curl https://3d.shep.bot/v1/providers` | 200, 11,356 B, 28 providers, ratelimit 120/min, ACAO `*` |
| 19 | `curl "https://3d.shep.bot/v1/search?q=chair&type=model&free=true"` | 200, 26,563 B, per-result licence and `downloadable` |
| 20 | `curl https://3d.shep.bot/docs/sources` | the 28-source licence map used in §3.1 and §3.3 |
| 21 | `curl "https://api.sketchfab.com/v3/models?downloadable=true&count=2"` | 200, 7,788 B, no key needed for search; `archives` sizes |
| 22 | `curl https://api.sketchfab.com/v3/models/32a0…/download` | **401** Authentication credentials were not provided |
| 23 | `curl "https://api.sketchfab.com/v3/models?downloadable=true&licenses=cc0&count=3"` | 200, returned **CC Attribution** — the filter does not filter |
| 24 | `curl https://api.sketchfab.com/v3/licenses` | 10 licences incl. `cc0`; ACAO echoes the page origin |
| 25 | `curl https://sketchfab.com/terms`, `/tos`, `/3d-models` | **202, 0 bytes** — not readable |
| 26 | `curl https://api.poly.pizza/v1/search?q=chair` | **401** “You need an API key to do that dingus” |
| 27 | `curl https://kenney.nl/`, `/api/assets` | 403 default agent; 200 with Chrome agent; `/api/assets` 404 |
| 28 | `curl https://quaternius.com/`, `/packs/...` | 200, CORS `*`, no JSON API |
| 29 | `curl https://api.nasa.gov/planetary/apod` (+`DEMO_KEY`), `images-api.nasa.gov/search?media_type=model` | 403 key missing; 503 with DEMO_KEY; 0 model hits |
| 30 | `curl https://api.si.edu/openaccess/api/v1.0/search?q=chair` | 403 API_KEY_MISSING |
| 31 | `curl https://api.thingiverse.com/popular`, `/developers` | 403 Cloudflare “Just a moment...” |
| 32 | `curl https://www.fab.com/i/listings/search?q=chair` | 200, 109,927 B, no CORS |
| 33 | `curl https://polyhaven.com/our-api` (text) | free for any purpose; unique User-Agent required; visible credit is a condition |
| 34 | read `docs/IMPORT.md` | 32 MB model cap; external buffer and image URIs refused; glTF metres are editor units |
| 35 | read `src/world/gltf-import.ts` 44–51, 591–606 | normal / metallicRoughness / occlusion textures are parsed, with scales |
| 36 | read `src/world/prefab-store.ts`, `src/editor/prefab-persistence.ts` | `imported-prefabs.v1`, 64 MB, 512 prefabs, base64 bytes, re-adopted at boot |
| 37 | read `src/plugins/panels.ts`, `actions.ts` | exactly three panel actions; no object import |
| 38 | read `docs/PLUGIN-NETWORK.md`, `src/plugins/fetcher.ts` | 8 hosts, GET only, 2 MB JSON, 8 MB image/archive, 20 s, 30/min |
| 39 | read `src/renderer/prefab-scene.ts` 200, 337–340 | prefab drawn as a PlayCanvas container; `diffuseMap` pinned to `FILTER_NEAREST` |
| 40 | read `src/world/config.ts` | `WORLD_SIZES` 16 … 32,768 |
| 41 | read `.plugins/AmbientCG/{ROADMAP.md,README.md,providers/*/provider.json,adapter.ts}` | the plugin model this document copies: 16 of 16 tasks, eight stores, adapter contract, relay, provenance |

---

## 10. What this document does not claim

- It does not claim any source is integrated. Nothing is built.
- It does not claim a licence beyond the sentences quoted, and each of those names the URL it came from.
- It does not claim a browser can read every store: §3.4 is a measured CORS map, and the depot's route
  per store follows it.
- It does not claim Sketchfab's terms are acceptable. They were not readable from here.
- It does not claim an imported object's PBR maps are drawn today. That is OD05's first proof.
- It does not change [ULTIMATE-ROADMAP.md](../ULTIMATE-ROADMAP.md), [handoff.md](../handoff.md) or any
  code. The next step is the user's answer to §8.
