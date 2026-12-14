/**
 * Penteract Object Depot — Sketchfab, ready for the day a key arrives.
 *
 * Sketchfab is the one store that needs a key, and he has not given one, so **no request is ever made to it**: the module
 * below is pure, and `searchSketchfab` takes an answer it is handed. The panel's own search does not name this host.
 *
 * What is built here, so nothing about the request has to be invented later:
 *
 * - the key's rules (where it is stored, what a usable key looks like, how it is kept out of every message);
 * - the request path and its one header (`Authorization: Token …`), which the editor's fetcher now sends;
 * - the licence filter: Sketchfab's `cc0` slug only, and every other licence refused **by its own label**.
 *
 * What is not built, and must not be claimed: a **download**. Sketchfab's download endpoint needs an OAuth token with the
 * download scope, not an API key, and its terms decide whether this plugin may hand those files over at all. Until he
 * gives a key and accepts the terms, a Sketchfab result can be listed and opened in a browser tab, never imported.
 */
import type { ObjectCard, ObjectQuery } from "./types";
import { isRecord, matches, pageOf, subtitleOf, text } from "./types";

export const SKETCHFAB_HOST = "api.sketchfab.com";
export const SKETCHFAB_SEARCH = "/v3/search?type=models";
export const SKETCHFAB_HOMEPAGE = "https://sketchfab.com";
/** The manifest setting that holds the key. Secret, so the form masks it and the page never echoes it back. */
export const SKETCHFAB_KEY_SETTING = "sketchfabKey";
/** The one sentence a person reads when the key is missing. Nothing is sent, so no quota is spent. */
export const SKETCHFAB_NEEDS_KEY = "Sketchfab needs a free API key. Add one in Plugins → Installed → Penteract Object Depot → Settings.";
/** Said beside every Sketchfab result until the download path exists. */
export const SKETCHFAB_NO_DOWNLOAD =
  "Sketchfab models cannot be imported yet: its download needs an OAuth app, which this plugin does not have.";

const KEY_SHAPE = /^[A-Za-z0-9_-]{8,128}$/;

/** A usable key, or one sentence naming what is wrong. The key itself is never in the sentence. */
export function readSketchfabKey(raw: unknown): { readonly ok: true; readonly key: string } | { readonly ok: false; readonly message: string } {
  const key = typeof raw === "string" ? raw.trim() : "";
  if (!key) return { ok: false, message: SKETCHFAB_NEEDS_KEY };
  if (!KEY_SHAPE.test(key))
    return {
      ok: false,
      message: "That is not a Sketchfab API key: a key is 8 to 128 letters, digits, “_” or “-”. Nothing was sent.",
    };
  return { ok: true, key };
}

/**
 * The request a search would make, or the sentence that stops it before a socket opens.
 *
 * The key travels in the `Authorization` header, never in the path, so it cannot be written to a usage row, a cache key
 * or a URL a person copies.
 */
export function sketchfabRequest(
  rawKey: unknown,
  query: ObjectQuery,
): { readonly ok: true; readonly path: string; readonly authorization: string } | { readonly ok: false; readonly message: string } {
  const read = readSketchfabKey(rawKey);
  if (!read.ok) return read;
  const params = new URLSearchParams({
    q: query.text.trim(),
    downloadable: "true",
    // The API's own filter is not trusted alone; every result is checked again by its licence label.
    license: "cc0",
    count: String(Math.max(1, Math.min(24, Math.floor(query.pageSize) || 24))),
  });
  return { ok: true, path: `${SKETCHFAB_SEARCH}&${params.toString()}`, authorization: `Token ${read.key}` };
}

/** One answer, mapped to cards: `cc0` only, and a refused result is named with its own licence. */
export function searchSketchfab(
  answer: unknown,
  query: ObjectQuery,
): { readonly cards: readonly ObjectCard[]; readonly total: number; readonly refused: readonly string[] } {
  if (!isRecord(answer) || !Array.isArray(answer["results"])) return { cards: [], total: 0, refused: [] };
  const kept: ObjectCard[] = [];
  const refused: string[] = [];
  for (const result of answer["results"]) {
    if (!isRecord(result)) continue;
    const id = text(result["uid"], 80) || text(result["id"], 80);
    const title = text(result["name"], 120);
    if (!id || !title) continue;
    const licence = isRecord(result["license"]) ? result["license"] : {};
    const slug = text(licence["slug"], 40).toLowerCase();
    const label = text(licence["label"], 120) || slug || "no licence named";
    if (slug !== "cc0") {
      refused.push(`${title} (${label})`);
      continue;
    }
    const thumbs = isRecord(result["thumbnails"]) && Array.isArray(result["thumbnails"]["images"]) ? result["thumbnails"]["images"] : [];
    const picture = thumbs.find((entry) => isRecord(entry) && text(entry["url"], 400));
    kept.push({
      id: `sketchfab-${id}`,
      title,
      // The licence is on the tile, in the store's own words: “CC0”.
      subtitle: subtitleOf(["Sketchfab", label, "not importable yet"]),
      image: isRecord(picture) ? text(picture["url"], 400) : "",
      tags: [],
      source: "sketchfab",
      sourceLabel: "Sketchfab",
      licence: { name: label, url: "https://sketchfab.com/licenses", commercialUse: true, attributionRequired: false },
      formats: [],
    });
  }
  const page = pageOf(kept, { ...query, page: 1 });
  const total = typeof answer["total"] === "number" && Number.isFinite(answer["total"]) ? answer["total"] : kept.length;
  void matches;
  void page;
  return { cards: page, total, refused };
}

/** The one sentence a refused list becomes, or `""` when nothing was refused. */
export function refusedSentence(refused: readonly string[]): string {
  if (!refused.length) return "";
  const names = refused.slice(0, 3).join(", ");
  const more = refused.length > 3 ? ` and ${refused.length - 3} more` : "";
  return `Left out ${refused.length} Sketchfab ${refused.length === 1 ? "model" : "models"} that are not CC0: ${names}${more}. This depot hands over CC0 objects only.`;
}

/** Replace a key with a fixed marker, for any text that might carry one. */
export function redactKey(value: string, key: string): string {
  const trimmed = key.trim();
  return trimmed ? value.split(trimmed).join("••••") : value;
}
