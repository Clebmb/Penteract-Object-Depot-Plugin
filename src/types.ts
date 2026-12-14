/**
 * Penteract Object Depot — the shapes every store shares.
 *
 * One store is a row here plus one module that knows that store's own vocabulary. The editor never sees a store's JSON:
 * a source answers `search()` with `ObjectCard`s, which are the same five fields the material shelf already draws
 * (id, title, subtitle, image, tags) plus the three facts an object needs — its licence, its published size and its
 * formats.
 *
 * Nothing in this folder fetches. A `search()` takes the answer it is given, so every test runs against a saved real
 * answer, and the panel's one live request is the editor's own fetcher ([PLUGIN-NETWORK.md](../../../docs/PLUGIN-NETWORK.md)).
 */

/** What a store says about the licence of one object, in the store's own words. */
export interface ObjectLicence {
  /** The store's label, e.g. `CC0` or `CC-BY-4.0`. */
  readonly name: string;
  readonly url?: string;
  readonly commercialUse?: boolean;
  readonly attributionRequired?: boolean;
}

export interface ObjectCard {
  /** Stable inside its own store. The depot's key is `plugin-penteract-objectdepot-<source>-<id>`. */
  readonly id: string;
  readonly title: string;
  /** The one line under the title: store, licence, formats, size. */
  readonly subtitle: string;
  /** A picture on a host the plugin declares, or `""` — never a stand-in. */
  readonly image: string;
  readonly tags: readonly string[];
  readonly source: string;
  readonly sourceLabel: string;
  readonly licence: ObjectLicence;
  /** The size the store publishes, in metres, when it publishes one. */
  readonly sizeMeters?: number;
  readonly formats: readonly string[];
  /** Why there is no picture, when `image` is empty and the store does have one. */
  readonly imageReason?: string;
}

export interface ObjectQuery {
  readonly text: string;
  readonly category?: string;
  readonly page: number;
  readonly pageSize: number;
}

export interface ObjectAnswer {
  readonly cards: readonly ObjectCard[];
  /** How many the store has for this query, so a grid can say “12 of 522”. */
  readonly total: number;
}

export interface ObjectSource {
  readonly id: string;
  readonly label: string;
  /** The host the editor would ask. A source the depot cannot read from a page is `searchable: false`. */
  readonly host: string;
  readonly homepage: string;
  readonly searchable: boolean;
  /** The one sentence shown on this store's row, including what it cannot do. */
  readonly row: string;
  /** The URL a search would request, or the link a person opens when the store is not searchable. */
  readonly url: (query: ObjectQuery) => string;
  /** Map one saved or live answer into cards. Pure: same answer, same cards. */
  readonly search: (answer: unknown, query: ObjectQuery) => ObjectAnswer;
}

/** The hosts whose pictures this plugin may draw. A card image on any other host is dropped, not shown. */
export const PICTURE_HOSTS = ["cdn.polyhaven.com"] as const;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

export const text = (value: unknown, limit = 400): string =>
  typeof value === "string" ? value.trim().slice(0, limit) : "";

export const list = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string").map((entry) => entry.trim()) : [];

export const round = (value: number): number => Math.round(value * 100) / 100;

/** Every word of a query must appear in the object's own text; an empty query matches everything. */
export function matches(haystack: readonly string[], query: string): boolean {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return true;
  const joined = haystack.join(" ").toLowerCase();
  return words.every((word) => joined.includes(word));
}

export function pageOf<T>(items: readonly T[], query: ObjectQuery): T[] {
  const size = Math.max(1, Math.floor(query.pageSize) || 24);
  const page = Math.max(1, Math.floor(query.page) || 1);
  return items.slice((page - 1) * size, page * size);
}

/** The subtitle every card carries: source · licence · formats · size, missing parts left out. */
export function subtitleOf(parts: readonly string[]): string {
  return parts.filter((part) => part.trim()).join(" · ");
}

export const formatSize = (metres: number | undefined): string =>
  metres === undefined ? "" : `${metres < 1 ? (metres * 100).toFixed(0) + " cm" : metres.toFixed(2) + " m"}`;
