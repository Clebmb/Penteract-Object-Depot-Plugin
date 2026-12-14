/**
 * 3dassets.dev — **offered by link, not searched**.
 *
 * Measured 2026-12-13: `GET https://3dassets.dev/api/v1/assets?q=chair&limit=3` answers 10,055 bytes of clean JSON
 * (22,849 assets in the catalogue, CC0 1.0 per record, `stats.sizeMeters` published for every asset). Its bytes are on
 * `cdn.3dassets.dev`, which sends `Access-Control-Allow-Origin: *` with a one-year immutable cache.
 *
 * **Problem, measured:** the API itself sends no `Access-Control-Allow-Origin`, even on a request that carries `Origin`,
 * and its `OPTIONS` preflight answers 204 without the header. A page cannot read a search answer. The user's decision for
 * version one is no relay and no snapshot, so this store is not in the search box: it is a row that opens the store's own
 * page, by slug or by link.
 *
 * The parsing below therefore takes a saved answer and says what it would give, so the day a relay or a read path exists
 * the work is already done — but `searchable` is `false` and the panel never calls it.
 */
import {
  formatSize,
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

export const THREEDASSETS_HOST = "3dassets.dev";
export const THREEDASSETS_API = "https://3dassets.dev/api/v1/assets";
export const THREEDASSETS_BASE = "https://3dassets.dev/assets";

/** Per asset, on every record checked: CC0 1.0 with no attribution required. */
export const THREEDASSETS_LICENCE: ObjectLicence = Object.freeze({
  name: "CC0 1.0",
  url: "https://creativecommons.org/publicdomain/zero/1.0/",
  commercialUse: true,
  attributionRequired: false,
});

/** The page a person opens for one asset, by the store's own slug. */
export function threedassetsLink(slug: string): string {
  const clean = slug.trim().replace(/^\/+|\/+$/g, "");
  return clean ? `${THREEDASSETS_BASE}/${encodeURIComponent(clean)}` : THREEDASSETS_BASE;
}

function cardOf(raw: unknown): ObjectCard | null {
  if (!isRecord(raw)) return null;
  const slug = text(raw["slug"], 120);
  const title = text(raw["title"], 120);
  if (!slug || !title) return null;
  const stats = isRecord(raw["stats"]) ? raw["stats"] : {};
  const sizeMeters = Array.isArray(stats["sizeMeters"]) && typeof stats["sizeMeters"][1] === "number"
    ? stats["sizeMeters"][1]
    : undefined;
  const category = isRecord(raw["category"]) ? text(raw["category"]["title"], 60) : "";
  const triangles = typeof stats["triangles"] === "number" ? stats["triangles"] : undefined;
  return {
    id: slug,
    title,
    subtitle: subtitleOf([
      category,
      "CC0",
      "GLB",
      formatSize(sizeMeters),
      triangles === undefined ? "" : `${triangles} triangles`,
    ]),
    // The CDN picture is on a host this plugin does not declare (no relay, v1), so the tile says so rather than blank.
    image: "",
    imageReason: "Opens on 3dassets.dev: this store is not searched, and its pictures are on a host the plugin does not read.",
    tags: Array.isArray(raw["tags"]) ? list(raw["tags"].flatMap((tag) => (isRecord(tag) ? [text(tag["title"], 40)] : []))) : [],
    source: "threedassets",
    sourceLabel: "3dassets.dev",
    licence: THREEDASSETS_LICENCE,
    ...(sizeMeters === undefined ? {} : { sizeMeters }),
    formats: ["GLB"],
  };
}

export const threedassets: ObjectSource = {
  id: "threedassets",
  label: "3dassets.dev",
  host: THREEDASSETS_HOST,
  homepage: THREEDASSETS_BASE,
  searchable: false,
  row: "22,849 web-ready GLB · CC0 · opens by link or slug: this store is not in the search box, because its API sends no CORS header and version one has no relay.",
  // Not a search URL: the link a person opens. `url()` is still total, so a caller never has to special-case it.
  url: (query) => (query.text.trim() ? `${THREEDASSETS_BASE}?q=${encodeURIComponent(query.text.trim())}` : THREEDASSETS_BASE),
  search(answer, query) {
    const rows = isRecord(answer) && Array.isArray(answer["data"]) ? answer["data"] : [];
    const cards = rows.map(cardOf).filter((card): card is ObjectCard => card !== null);
    const matched = cards.filter((card) => matches([card.title, card.id, card.tags.join(" ")], query.text));
    const total = isRecord(answer) && typeof answer["total"] === "number" ? answer["total"] : matched.length;
    return { cards: pageOf(matched, query), total } satisfies ObjectAnswer;
  },
};
