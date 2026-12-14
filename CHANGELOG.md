# Changelog

## 1.0.0 — 14 December 2026

The first release. Everything below was run, not planned.

### Find

- One search over the sources the plugin declares, with the count each one reports.
- A source that cannot filter or page says so in one sentence, including that 3dassets.dev is offered by link because its
  API sends no CORS header.

### Look

- Preview pictures from hosts the plugin declares, read once and kept in a 16 MB / 512 picture cache.
- A tile with no picture says why: no picture offered, a host not allowed, or bytes that would not decode.

### Import

- GLB, FBX and OBJ, parsed by the plugin's own readers. An FBX with deflated arrays is inflated with
  `DecompressionStream`.
- **True size**: scale 1, the mesh's own height in metres, stated on the panel. The store's published size is compared,
  never applied.
- An object bigger than the world is refused with both numbers.
- Every import state is one sentence: fetching, parsing, too big, refused, no textures, wrong format.
- An import is placed through the Transform tool's own “Place prop”, and one undo removes exactly one entity.

### Keep

- Imported objects live on the **Imported** shelf, and a reload adopts them again.
- **256 MB** object library, one row per object with the bytes stored raw (no base64), with the budget on the panel and a
  refusal that names both figures.
- A v1 library document is still read in full and removed by the first v2 save.

### Licence

- **CC0 only.** Attribution, non-commercial, share-alike, no-derivatives, Sketchfab's `st` terms, Gobkit's free tier and
  an unnamed licence are refused by name, at the moment of import.

### Sketchfab, ready for a key

- A secret `sketchfabKey` setting: masked in the form, never echoed back, never in a world or a package.
- The request path (`Authorization: Token …`) and the CC0 filter, tested with a fake key.
- **Without a key, nothing is sent.** No download is built: it needs an OAuth app. Cards say `not importable yet`.

### The release asset

Built with `npm.cmd run depot:pack`, at this change: **5 entries**, **6,273 bytes**, SHA-256
`d62fb9f106a03c6ace6189ecfd71e8f270f8d9ae940c3a2dd416bae2d3f0235c`. The archive is a release asset; it is not in the
repository.

### Not in this release

- Sketchfab import (needs OAuth and a key).
- The **My objects** folder picker.
- Settings for enabled stores, the last filter and the tile size.
- A storage-full sentence for a browser that refuses the write.
