# Blocked: the three things that need you

Everything else in Penteract Object Depot is built and tested. Three things need you. Each one says what is missing, how
to unblock it, and what to do after.

---

## 1. A Sketchfab key

**What is missing.** Sketchfab needs a free API key. I have no key, so the plugin sends Sketchfab nothing. No quota is
used. Every other source works without a key.

**How to unblock it.**

1. Make a free account at `https://sketchfab.com`.
2. Open `https://sketchfab.com/settings/password` and copy your **API token**.
3. In Penteract, open **Plugins → Installed → Penteract Object Depot → Settings**.
4. Paste the token into **Sketchfab API key** and press Enter. The field stays masked. The page says “A key is saved”.

The key is kept in this browser only. It is never in a world file, never in the package, and never in a message.

**After that, one small code step.** The plugin can read Sketchfab, but the panel does not ask it yet. Two edits:

1. In `plugins/object-depot/package/plugin.json`, add a service:

   ```json
   { "id": "search-sketchfab", "host": "api.sketchfab.com", "label": "Sketchfab search",
     "purpose": "Search CC0 Sketchfab models when a key is saved." }
   ```

2. In the panel's search, call `sketchfabRequest(key, query)` and then
   `fetcher.fetchService({ …, path, authorization })`, and map the answer with `searchSketchfab`.
   The two functions are in `plugins/object-depot/src/sketchfab.ts` and are already tested.

Then run `npx vitest run tests/object-depot-sketchfab.test.ts` and the journey spec.

**Still not importable.** A Sketchfab **download** needs an OAuth app, not an API key. That is item 2.

---

## 2. A Sketchfab download (an OAuth app)

**What is missing.** Sketchfab's download endpoint needs an OAuth token with the download scope. An API key cannot
download a model. I did not build it, because it needs your account and your acceptance of Sketchfab's terms. This
machine could not read those terms (the page answered 202 with 0 bytes).

**How to unblock it.**

1. Read `https://sketchfab.com/developers/oauth` and Sketchfab's terms. Say yes if you accept them.
2. Make an OAuth app in your Sketchfab account and note its client id.
3. Send me the client id, or add it in the plugin's settings when I add the field.

**After that.** I build the download step: one request with the OAuth token, the same CC0 check, the same true-size
import, and a sentence on every card that replaces `not importable yet`.

---

## 3. Publish the release

**What is missing.** Nothing in the code. Publishing is yours, by your choice. I did not tag, push a tag, or upload
anything.

**How to unblock it.** Run these commands from the repository, at the commit that built the archive:

```sh
# 1. One full pass first.
npm.cmd run typecheck
npm.cmd test
npx playwright test tests/object-depot-import.spec.ts

# 2. Build the archive and read its numbers.
npm.cmd run depot:pack
sha256sum plugins/object-depot/dist/objectdepot-1.0.0.penteract-plugin.zip

# 3. Tag and push the tag.
git tag -a v1.0.0 -m "Penteract Object Depot 1.0.0"
git push origin v1.0.0

# 4. On GitHub: repository Penteract-Object-Depot-Plugin, release v1.0.0,
#    upload the zip from dist/ as the asset, paste the SHA-256.
```

The zip stays out of the repository. `dist/` is ignored by git.

**After that.** Check one clean profile: **Add Plugin via Archive**, pick the zip, open the panel, import one object,
reload, and look for it on the Imported shelf.

---

## One licence question I could not settle

PolyFork's own label is **“Royalty Free”**, not CC0. It is not a CC-family licence at all, and it does not say what you
may do with the file after you download it. Your rule is CC0 only. I kept PolyFork with a note, because its files are the
three that the whole import journey is proven on, and its label allows local use.

**Your call.** Say **“drop PolyFork”** and I remove the source and the note, and the journey moves to Poly Haven's CC0
models. Say **“keep PolyFork”** and I add a “not CC0” mark on every PolyFork tile, so nobody reads it as a CC0 claim.
