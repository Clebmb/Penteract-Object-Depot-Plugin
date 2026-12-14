# Penteract Object Depot

I made this plugin so I can find a free 3D object, look at it, and put it in the world at its real size. It is a panel
inside Penteract. It is not a download site: it asks the sources I allowed, shows what they answer, and imports the file
itself.

- Plugin id: `moreobjects.depot`
- Version: 1.0.0
- Panel: **Object Depot** (Plugins → Installed → Penteract Object Depot → Open)

## What it does

1. Search four sources at once and see how many each one has.
2. Read a result's preview picture once and keep it in a cache in this browser.
3. Import the file itself — GLB, FBX or OBJ — and place it as real geometry.
4. An imported object appears on my **Imported** shelf and stays there after a reload.

## The rules it keeps

- **True size.** An object enters the world at scale 1. The panel shows what it measures. The scale is mine to change
  afterwards; the import never guesses one.
- **CC0 only.** I hand over objects whose licence says public domain. A licence with attribution, non-commercial,
  share-alike or no-derivatives terms is refused with its name in the sentence. PolyFork's own label, “Royalty Free”, is
  kept, and the record says it is not a CC0 claim.
- **No fake previews.** A picture is drawn only from bytes this plugin actually read. A tile without one says why.
- **256 MB of objects**, one row per object in this browser, and the panel states the number.
- **No key, no request.** Sketchfab needs a free API key. Without one, the plugin sends it nothing and spends no quota.
  See `BLOCKED.md`.

## What it cannot do

- **Sketchfab cannot be imported.** With a key it can list CC0 results, but its download endpoint needs an OAuth app,
  which I do not have. A Sketchfab card says `not importable yet`.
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
# 1. One more full pass.
npm.cmd run typecheck
npm.cmd test
npx playwright test tests/object-depot-import.spec.ts

# 2. Build the archive and read its numbers.
npm.cmd run plugin:pack -- plugins/object-depot/package --out plugins/object-depot/dist/objectdepot-1.0.0.penteract-plugin.zip
sha256sum plugins/object-depot/dist/objectdepot-1.0.0.penteract-plugin.zip

# 3. Tag and push, from the commit that built it.
git tag -a v1.0.0 -m "Penteract Object Depot 1.0.0"
git push origin v1.0.0

# 4. On GitHub: repo Penteract-Object-Depot-Plugin, release v1.0.0, upload the ZIP as the asset, paste the SHA-256.
```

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

The roadmap holds 11 phases and **all 11 are built (100%)**. Three things are still open, and each one needs you.

- **Sketchfab search.** The request path and the CC0 filter are built and tested. They need a free Sketchfab API key in the plugin's settings, and one small step: the panel does not call Sketchfab yet.
- **Sketchfab download.** The download endpoint needs an OAuth app on your Sketchfab account, and your yes to Sketchfab's terms. Until then a card says `not importable yet`.
- **The first release.** Nothing in the code waits: tag `v1.0.0`, upload the archive from `dist/` and paste its SHA-256. The archive is never committed.
- **The last test gaps.** Two pictures and one clean-profile install are still open in the roadmap.
- **PolyFork's label.** Its “Royalty Free” label is not CC0. Keep the source with a “not CC0” mark on every tile, or drop it; the roadmap waits on that choice.

## Docs

- [docs/ROADMAP.md](docs/ROADMAP.md) is the plan: 11 phases, what each one builds and what proves it.
- [BLOCKED.md](BLOCKED.md) names the three things that need you, and what each one needs.

The tests live in Penteract's tree (`tests/object-*.test.ts`), because they drive a running editor. Their fixtures
are not copied here: the models come from stores whose licences differ, and this repository does not redistribute
them.
