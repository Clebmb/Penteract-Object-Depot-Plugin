# Penteract Object Depot

This plugin finds a free 3D object, shows it, and puts it in the world at its real size. It is a panel inside Penteract.
It is not a download site: it asks the sources it is allowed to ask, shows what they answer, and imports the file
itself.

- Plugin id: `moreobjects.depot`
- Version: 1.0.0
- Panel: **Object Depot** (Plugins → Installed → Penteract Object Depot → Open)

## What it does

1. Search four sources at once and see how many each one has.
2. Read a result's preview picture once and keep it in a cache in this browser.
3. Import the file itself (GLB, FBX or OBJ) and place it as real geometry.
4. Put the imported object on the **Imported** shelf, where it stays after a reload.

## The rules it keeps

- **True size.** An object enters the world at scale 1. The panel shows what it measures. The scale can be changed
  afterwards; the import never guesses one.
- **CC0 only.** Only objects whose licence says public domain are handed over. A licence with attribution,
  non-commercial, share-alike or no-derivatives terms is refused with its name in the sentence. PolyFork's own label,
  “Royalty Free”, is kept, and the record says it is not a CC0 claim.
- **No fake previews.** A picture is drawn only from bytes this plugin actually read. A tile without one says why.
- **256 MB of objects**, one row per object in this browser, and the panel states the number.
- **No key, no request.** Sketchfab needs a free API key; without one the plugin sends it nothing and spends no quota.
  `BLOCKED.md` has the details.

## What it cannot do

- **Sketchfab cannot be imported.** With a key it can list CC0 results, but its download endpoint needs an OAuth app on
  a Sketchfab account. A Sketchfab card says `not importable yet`.
- **A model with no texture comes in plain.** The three shipped fixtures carry no image, and the notice says so.
- **An object bigger than the world is refused**, with both sizes in the sentence.

## Where the data lives

- Objects: `imported-prefabs.v2` rows in IndexedDB (index, record, raw bytes per object).
- Pictures: the plugin's preview cache, capped at 16 MB and 512 pictures.
- The Sketchfab key: the plugin's own settings, in this browser only. Never in a world file, never in the package.

## Install

Build the archive, then use **Add Plugin via Archive** in Penteract:

```sh
npm.cmd run plugin:pack -- plugins/object-depot/package --out plugins/object-depot/dist/objectdepot-1.0.0.penteract-plugin.zip
```

## Test

```sh
npm.cmd run typecheck
npx vitest run tests/object-licence.test.ts tests/object-library.test.ts tests/object-depot-import.test.ts
npx playwright test tests/object-depot-import.spec.ts
```

The browser run does the whole journey: search, three imports, a placed object, a reload, and the spawn shelf.
It uses the real GLBs in `fixtures/`.

## Release

The ZIP is a release asset. It is never committed.

```sh
npm.cmd run typecheck
npm.cmd test
npx playwright test tests/object-depot-import.spec.ts

npm.cmd run plugin:pack -- plugins/object-depot/package --out plugins/object-depot/dist/objectdepot-1.0.0.penteract-plugin.zip
sha256sum plugins/object-depot/dist/objectdepot-1.0.0.penteract-plugin.zip
```

A release runs that pass, packs the archive, reads its SHA-256, tags the commit that built it (`v1.0.0`), and uploads
the ZIP to the repository's release page with the hash beside it.

`dist/` is in `.gitignore`, so the archive stays out of the repository.

## Sources and their licences

| Source | Host | Licence, in the source's own words |
| --- | --- | --- |
| Poly Haven | `api.polyhaven.com`, `dl.polyhaven.org`, `cdn.polyhaven.com` | “CC0” — `https://polyhaven.com/license`, read 13 Dec 2026 |
| PolyFork | `polyfork.dev` | “Royalty Free”, the aggregator's label, read 13 Dec 2026 |
| Gobkit | `gobkit.com` | “Free tier: non-commercial use, credit Gobkit in the file” — `https://gobkit.com/terms`, read 13 Dec 2026. **Refused by the CC0 rule.** |
| 3D Asset Server | `3d.shep.bot` | an index of the stores above; it publishes their labels, not its own |
| Sketchfab | not called | CC0 only would be offered; a download needs OAuth. See `BLOCKED.md` |

## Planned features

The roadmap holds 11 phases and all 11 are built (100 %).

- **Sketchfab search.** The request path and the CC0 filter are built and tested, and the plugin's settings already hold the key they need. The panel does not call Sketchfab yet.
- **Sketchfab download.** The download endpoint needs an OAuth app on a Sketchfab account. Until then a card says `not importable yet`.
- **PolyFork's label.** “Royalty Free” is not a CC0 claim. The source either keeps a “not CC0” mark on every tile or comes out of the list.
- **The last test gaps.** Two pictures and one clean-profile install are still open in the roadmap.

## Docs

- [docs/ROADMAP.md](docs/ROADMAP.md) is the plan: 11 phases, what each one builds and what proves it.
- [BLOCKED.md](BLOCKED.md) names each open item and what it waits on.

The tests live in Penteract's tree (`tests/object-*.test.ts`), because they drive a running editor. Their fixtures
are not copied here: the models come from stores whose licences differ, and this repository does not redistribute
them.
