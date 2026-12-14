/**
 * 3d.shep.bot — one search over 28 stores.
 *
 * Measured 2026-12-13: `GET /v1/search?q=chair&type=model&free=true` answers 26,563 bytes keyless with
 * `Access-Control-Allow-Origin: *`; `/v1/providers` lists **28** providers; the rate limit is **120 requests/minute**
 * per address, stated in `Ratelimit-Limit` and enforced with `Retry-After`. Every result carries `provider`, `licence`
 * (name, commercial use, attribution) and `downloadable`, and the project's own docs describe it as free, open source
 * (Apache-2.0) and built for people and agents. Its own terms page could not be read (`/terms` answers 404).
 *
 * This is the one store whose answer is already an array of cards, so it is what a declarative panel can search today.
 * Its preview pictures are **not** on its own host — measured on one answer, the ten thumbnails came from ten different
 * hosts (`cdn.polyhaven.com`, `huggingface.co`, `media.sketchfab.com`, …). The editor draws a tile only from a host the
 * plugin declares, so a card keeps its picture only when that host is one of `PICTURE_HOSTS`; otherwise the tile says
 * where the picture lives instead of drawing an unrelated one.
 *
 * A result's licence is the **source store's** licence, carried through. The depot shows that, not this store's own
 * position, and never turns an unknown licence into a free one.
 */
import {
  isRecord,
  list,
  matches,
  pageOf,
  subtitleOf,
  text,
  type ObjectAnswer,
  type ObjectCard,
  type ObjectLicence,
  type ObjectSource,
} from "../types";
import { PICTURE_HOSTS } from "../types";

export const SHEP_HOST = "3d.shep.bot";
export const SHEP_SEARCH = "https://3d.shep.bot/v1/search";

const PICTURE_HOST_SET = new Set<string>(PICTURE_HOSTS);

/**
 * Providers this depot drops from an aggregate answer, whatever the answer says.
 *
 * Grab3D's `robots.txt` says `Disallow: /api/` (read 2026-12-13), so the depot does not use it. Another store's index
 * returning its links does not change that decision, and a result a person cannot open in this store is noise.
 */
export const EXCLUDED_PROVIDERS: readonly string[] = ["grab3d"];

/** The search URL: the store's own three parameters, and its page size. */
export function shepUrl(text: string, pageSize = 24): string {
  const url = new URL(SHEP_SEARCH);
  url.searchParams.set("q", text.trim());
  url.searchParams.set("type", "model");
  url.searchParams.set("free", "true");
  url.searchParams.set("limit", String(Math.min(50, Math.max(1, pageSize))));
  return url.toString();
}

function licenceOf(raw: unknown): ObjectLicence {
  if (!isRecord(raw)) return { name: "unknown licence" };
  const name = text(raw["name"], 80);
  const url = text(raw["url"], 200);
  return {
    // An anonymous licence is named as unknown, never shown as CC0.
    name: name || "unknown licence",
    ...(url ? { url } : {}),
    ...(typeof raw["commercialUse"] === "boolean" ? { commercialUse: raw["commercialUse"] } : {}),
    ...(typeof raw["attributionRequired"] === "boolean" ? { attributionRequired: raw["attributionRequired"] } : {}),
  };
}

function pictureOf(raw: unknown): { image: string; imageReason?: string } {
  const value = text(raw, 400);
  if (!value) return { image: "", imageReason: "This result has no preview picture." };
  try {
    const host = new URL(value).hostname.toLowerCase();
    if (PICTURE_HOST_SET.has(host)) return { image: value };
    return {
      image: "",
      imageReason: `The preview is on ${host}, a host this plugin does not read.`,
    };
  } catch {
    return { image: "", imageReason: "This result's preview link could not be read." };
  }
}

function cardOf(raw: unknown): ObjectCard | null {
  if (!isRecord(raw)) return null;
  const provider = text(raw["provider"], 40);
  const nativeId = text(raw["nativeId"], 120);
  const title = text(raw["title"], 120);
  if (!provider || !nativeId || !title) return null;
  if (EXCLUDED_PROVIDERS.includes(provider.toLowerCase())) return null;
  if (text(raw["type"], 20) && text(raw["type"], 20) !== "model") return null;
  const licence = licenceOf(raw["license"]);
  const formats = list(raw["formats"]).map((entry) => entry.toUpperCase());
  const picture = pictureOf(raw["thumbnailUrl"]);
  return {
    id: `${provider}:${nativeId}`,
    title,
    subtitle: subtitleOf([provider, licence.name, formats.slice(0, 3).join("/")]),
    image: picture.image,
    ...(picture.imageReason ? { imageReason: picture.imageReason } : {}),
    tags: list(raw["tags"]).slice(0, 6),
    source: "shep",
    sourceLabel: "3d.shep.bot",
    licence,
    formats,
  };
}

export const shep: ObjectSource = {
  id: "shep",
  label: "3D Asset Server",
  host: SHEP_HOST,
  homepage: "https://3d.shep.bot",
  searchable: true,
  row: "28 stores in one search · every result keeps its own store's licence · 120 requests a minute.",
  url: (query) => shepUrl(query.text, query.pageSize),
  search(answer, query) {
    const results = isRecord(answer) && Array.isArray(answer["results"]) ? answer["results"] : [];
    const cards = results.map(cardOf).filter((card): card is ObjectCard => card !== null);
    // The store answers one page per request and reports no total, so the count is what arrived.
    const matched = cards.filter((card) => matches([card.title, card.id, card.tags.join(" ")], query.text));
    return { cards: pageOf(matched, query), total: matched.length } satisfies ObjectAnswer;
  },
};
