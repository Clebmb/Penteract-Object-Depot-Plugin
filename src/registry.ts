/**
 * Penteract Object Depot — the source registry.
 *
 * Four sources, one row each, in the order a person should meet them. Three are searched; 3dassets.dev is offered by link
 * because its API answers no CORS header and version one has no relay (measured, 2026-12-13). Grab3D is **not** in this
 * list at all: its `robots.txt` says `Disallow: /api/`, and this plugin respects that.
 *
 * The registry is pure. It owns no `fetch`: a caller fetches a source's `url()` through the editor's own fetcher and hands
 * the answer to `searchOne`, so every test can run against a saved real answer and the panel is the only thing that talks
 * to the network. That split is what makes the live tests optional and the offline ones complete.
 */
import { gobkit, gobkitTotal, GOBKIT_NOTICE } from "./sources/gobkit";
import { polyhaven } from "./sources/polyhaven";
import { threedassets, threedassetsLink } from "./sources/threedassets";
import { shep } from "./sources/shep";
import type { ObjectAnswer, ObjectCard, ObjectQuery, ObjectSource } from "./types";

/** The plugin id this registry serves; the key prefix of every imported object. */
export const PLUGIN_ID = "moreobjects.depot";

export const SOURCES: readonly ObjectSource[] = Object.freeze([polyhaven, gobkit, shep, threedassets]);

/** What the search box asks. 3dassets.dev is deliberately absent. */
export const SEARCHABLE: readonly ObjectSource[] = Object.freeze(SOURCES.filter((source) => source.searchable));

/** The same list as a function, for callers that prefer a call to a constant. */
export const searchableSources = (): readonly ObjectSource[] => SEARCHABLE;

export function sourceById(id: string): ObjectSource | undefined {
  return SOURCES.find((source) => source.id === id);
}

/** The row text for one store, with the one extra fact each store needs said out loud. */
export function rowOf(source: ObjectSource): string {
  if (source.id === "gobkit") return `${source.row} ${GOBKIT_NOTICE}`;
  return source.row;
}

/** A link for a store that is offered by link (3dassets.dev), by slug or by a free-text query. */
export function linkFor(sourceId: string, slugOrQuery = ""): string | null {
  if (sourceId !== threedassets.id) return null;
  return slugOrQuery.includes("/") || !/\s/.test(slugOrQuery)
    ? threedassetsLink(slugOrQuery)
    : `${threedassets.homepage}?q=${encodeURIComponent(slugOrQuery.trim())}`;
}

/**
 * The depot's stable key for one object. It is what an import records and what a re-import matches, so it is built from
 * ids only: `plugin-<pluginId>-<source>-<assetId>` reduced to the registry's alphabet.
 */
export function objectKey(sourceId: string, assetId: string): string {
  const slug = (value: string): string =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return `plugin-${slug(PLUGIN_ID)}-${slug(sourceId)}-${slug(assetId)}`.replace(/-+/g, "-");
}

/** One source's answer, mapped. A store that is not searchable answers empty rather than pretending. */
export function searchOne(sourceId: string, answer: unknown, query: ObjectQuery): ObjectAnswer {
  const source = sourceById(sourceId);
  if (!source || !source.searchable) return { cards: [], total: 0 };
  return source.search(answer, query);
}

/**
 * Every searchable store's page, in registry order. Ids carry their store, so two stores naming one asset cannot collide;
 * a repeated id inside one store is dropped, because a grid of the same tile twice wastes a page.
 */
export function searchAll(
  answers: Readonly<Record<string, unknown>>,
  query: ObjectQuery,
): { cards: readonly ObjectCard[]; total: number; searched: readonly string[] } {
  const cards: ObjectCard[] = [];
  const seen = new Set<string>();
  const searched: string[] = [];
  let total = 0;
  for (const source of SEARCHABLE) {
    const answer = answers[source.id];
    if (answer === undefined) continue;
    searched.push(source.id);
    const mapped = source.search(answer, query);
    total += mapped.total;
    for (const card of mapped.cards) {
      const key = `${card.source}:${card.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      cards.push(card);
    }
  }
  return { cards, total, searched };
}

/** The store's own count for one answer, when it publishes one; `null` when it does not. */
export function storeTotal(sourceId: string, answer: unknown): number | null {
  if (sourceId === "gobkit") {
    const total = gobkitTotal(answer);
    return total || null;
  }
  if (sourceId === "polyhaven" && answer && typeof answer === "object" && !Array.isArray(answer)) {
    return Object.keys(answer as Record<string, unknown>).length;
  }
  if (sourceId === "threedassets" && answer && typeof answer === "object") {
    const total = (answer as Record<string, unknown>)["total"];
    return typeof total === "number" ? total : null;
  }
  return null;
}
