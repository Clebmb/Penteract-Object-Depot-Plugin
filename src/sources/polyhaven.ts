/**
 * Poly Haven — models.
 *
 * Measured 2026-12-13: `GET https://api.polyhaven.com/assets?t=models` answers **522** records in 550,616 bytes, keyless,
 * with `Access-Control-Allow-Origin: *`. Every record carries `dimensions` in centimetres and a `polycount`, and its
 * picture is a PNG on `cdn.polyhaven.com` (also `*`), which is why that host is the plugin's one picture host.
 *
 * Two store facts shape this module:
 *
 * 1. **There is no query on the index.** `/assets` takes a type, not a search, so filtering happens here, over the whole
 *    index the panel holds. That is also why the panel needs a page of 24 rather than the store's own paging.
 * 2. **The glTF is split** (`buffers[0].uri`, `images[].uri`), and Penteract's importer refuses an external file. Packing
 *    it into one GLB is OD05's job; this module only reports the formats the store offers.
 *
 * The store asks for two things in return for its API (its `/our-api` page, read 2026-12-13): a unique User-Agent naming
 * the app, and a visible credit that the assets came from Poly Haven. The editor's fetcher sends no custom header, so the
 * User-Agent is a fact to settle before this store is live; the credit rides on every card and in the plugin's NOTICE.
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

export const POLYHAVEN_HOST = "api.polyhaven.com";
export const POLYHAVEN_INDEX = "https://api.polyhaven.com/assets?t=models";
export const POLYHAVEN_CDN = "https://cdn.polyhaven.com/asset_img/thumbs";

/** The store's own licence for its models: CC0 1.0, no attribution required. */
export const POLYHAVEN_LICENCE: ObjectLicence = Object.freeze({
  name: "CC0",
  url: "https://polyhaven.com/license",
  commercialUse: true,
  attributionRequired: false,
});

/** One record of the index, as the store serves it. */
interface StoreModel {
  readonly id: string;
  readonly name: string;
  readonly categories: readonly string[];
  readonly tags: readonly string[];
  readonly dimensions?: readonly [number, number, number];
  readonly downloadCount?: number;
  readonly polycount?: number;
  readonly thumbnailUrl?: string;
}

/**
 * A record's size in metres, from the **millimetres** the store publishes. The tallest axis is the height a person judges.
 *
 * Measured against the fixture: `ArmChair_01` is `[848.43, 765.76, 1065.09]` and a real armchair is 1.07 m tall, so the
 * unit is millimetres (÷1000), not centimetres. The first version of this function divided by 100 and the test caught a
 * 10.65 m armchair.
 */
export function heightOf(model: StoreModel): number | undefined {
  if (!Array.isArray(model.dimensions) || model.dimensions.length !== 3) return undefined;
  const values = model.dimensions.map((value) => (typeof value === "number" && Number.isFinite(value) ? value / 1000 : NaN));
  if (values.some((value) => !Number.isFinite(value) || value <= 0)) return undefined;
  return Math.round(Math.max(...values) * 100) / 100;
}

/** The store's preview for one id: a 512 px PNG on its CDN. Kept as the store wrote it. */
export function previewOf(model: StoreModel): string {
  const given = text(model.thumbnailUrl);
  if (given.startsWith(`${POLYHAVEN_CDN}/`)) return given;
  return model.id ? `${POLYHAVEN_CDN}/${encodeURIComponent(model.id)}.png?width=512&height=512` : "";
}

function readIndex(answer: unknown): StoreModel[] {
  if (!isRecord(answer)) return [];
  const out: StoreModel[] = [];
  for (const [id, raw] of Object.entries(answer)) {
    if (!isRecord(raw)) continue;
    out.push({
      id,
      name: text(raw["name"], 120) || id,
      categories: list(raw["categories"]),
      tags: list(raw["tags"]),
      dimensions: Array.isArray(raw["dimensions"]) && raw["dimensions"].length === 3
        ? (raw["dimensions"] as unknown[]).map((v) => Number(v)) as unknown as readonly [number, number, number]
        : undefined,
      downloadCount: typeof raw["download_count"] === "number" ? raw["download_count"] : undefined,
      polycount: typeof raw["polycount"] === "number" ? raw["polycount"] : undefined,
      thumbnailUrl: text(raw["thumbnail_url"], 300),
    });
  }
  return out;
}

function cardOf(model: StoreModel): ObjectCard {
  const size = heightOf(model);
  const formats = ["glTF", "FBX"];
  return {
    id: model.id,
    title: model.name,
    subtitle: subtitleOf([model.categories[0] ?? "model", "CC0", formats.join("/"), formatSize(size)]),
    image: previewOf(model),
    tags: model.tags.slice(0, 6),
    source: "polyhaven",
    sourceLabel: "Poly Haven",
    licence: POLYHAVEN_LICENCE,
    ...(size === undefined ? {} : { sizeMeters: size }),
    formats,
  };
}

export const polyhaven: ObjectSource = {
  id: "polyhaven",
  label: "Poly Haven",
  host: POLYHAVEN_HOST,
  homepage: "https://polyhaven.com/models",
  searchable: true,
  row: "522 models · CC0 · glTF and FBX · the whole index is read once, then filtered here.",
  url: () => POLYHAVEN_INDEX,
  search(answer, query) {
    const models = readIndex(answer);
    const matched = models.filter((model) =>
      matches([model.name, model.id, model.categories.join(" "), model.tags.join(" ")], query.text) &&
      (!query.category || model.categories.includes(query.category) || model.tags.includes(query.category)),
    );
    // The store's own popularity, because it publishes a download count; a tie keeps the store's order.
    const sorted = [...matched].sort((a, b) => (b.downloadCount ?? 0) - (a.downloadCount ?? 0));
    return { cards: pageOf(sorted, query).map(cardOf), total: sorted.length } satisfies ObjectAnswer;
  },
};
