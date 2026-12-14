/**
 * Gobkit — free CC0 GLB library.
 *
 * Measured 2026-12-13: `GET https://gobkit.com/api/free` answers 658,017 bytes keyless with `Access-Control-Allow-Origin:
 * *` and a preflight that allows `GET, HEAD, OPTIONS`. It lists **453 GLBs** in `glbs[]` and **44 packs** in `packs[]`;
 * `models[]` carries the name, the rig, the animation ranges and the licence. `GET /api/urls` is a three-item sample and
 * is not used here. A GLB answers `Content-Type: model/gltf-binary` and starts with `glTF\x02\0\0\0` (188,700 B for the
 * first one, `minion-a01`).
 *
 * **The licence is the reason this module is careful.** The API's own sentence is “CC0 1.0 (public domain) — free for
 * any use, commercial or personal, no attribution required.” The store's Terms of Service §5 (read the same day) says
 * the free tier is “for evaluation and non-commercial use” with an embedded attribution credit, and that commercial use
 * without attribution is a paid plan. So the depot shows **the stricter text first**, the API's claim beside it as what
 * they also say, and every tile says “check before commercial use”. The looser sentence never appears alone.
 *
 * There are no preview pictures in the record, so a card has no image and says so. That is the truth about this store,
 * not a missing feature.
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

export const GOBKIT_HOST = "gobkit.com";
export const GOBKIT_FREE = "https://gobkit.com/api/free";

/** What the store's API says. Shown beside the stricter sentence, never instead of it. */
export const GOBKIT_API_CLAIM = "CC0 1.0 (public domain) — free for any use, commercial or personal, no attribution required.";

/** What the store's Terms of Service §5 says about the free tier. This is the licence the tile shows. */
export const GOBKIT_FREE_TIER = "Free tier: non-commercial use, credit Gobkit in the file. Commercial use needs a paid plan.";

export const GOBKIT_LICENCE: ObjectLicence = Object.freeze({
  name: "Gobkit free tier (non-commercial, credit required)",
  url: "https://gobkit.com/terms",
  commercialUse: false,
  attributionRequired: true,
});

/** The one sentence a person reads before using a Gobkit object commercially. */
export const GOBKIT_NOTICE = "Gobkit free tier: credit required, commercial use needs a paid plan — check before commercial use.";

interface StoreModel {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly pack: string;
  readonly rigged: boolean;
  readonly animations: readonly string[];
}

function readModels(answer: unknown): StoreModel[] {
  if (!isRecord(answer) || !Array.isArray(answer["packs"])) return [];
  const out: StoreModel[] = [];
  for (const pack of answer["packs"]) {
    if (!isRecord(pack)) continue;
    const packName = text(pack["name"], 80) || text(pack["id"], 80);
    const models = Array.isArray(pack["models"]) ? pack["models"] : [];
    for (const model of models) {
      if (!isRecord(model)) continue;
      const id = text(model["id"], 80);
      const url = text(model["url"], 300);
      if (!id || !url) continue;
      out.push({
        id,
        name: text(model["name"], 120) || id,
        url,
        pack: packName,
        rigged: model["rigged"] === true || pack["rigged"] === true,
        animations: Array.isArray(model["animations"])
          ? model["animations"].flatMap((entry) => (isRecord(entry) ? [text(entry["name"], 40)] : []))
          : list(pack["animations"]).slice(0, 6),
      });
    }
  }
  return out;
}

function cardOf(model: StoreModel): ObjectCard {
  const formats = ["GLB"];
  const clips = model.animations.filter(Boolean);
  return {
    id: model.id,
    title: model.name,
    // Licence first, because this is the store where the licence needs reading.
    subtitle: subtitleOf([
      model.pack,
      "free tier: non-commercial, credit required",
      formats.join("/"),
      model.rigged ? `rigged${clips.length ? ` (${clips.slice(0, 3).join(", ")})` : ""}` : "",
    ]),
    image: "",
    imageReason: "Gobkit's record has no preview picture.",
    tags: [model.rigged ? "rigged" : "static", ...clips.slice(0, 4)],
    source: "gobkit",
    sourceLabel: "Gobkit",
    licence: GOBKIT_LICENCE,
    formats,
  };
}

export const gobkit: ObjectSource = {
  id: "gobkit",
  label: "Gobkit",
  host: GOBKIT_HOST,
  homepage: "https://gobkit.com/free",
  searchable: true,
  row: "453 game models · GLB · free tier is non-commercial with credit — check before commercial use.",
  url: () => GOBKIT_FREE,
  search(answer, query) {
    const models = readModels(answer);
    const matched = models.filter((model) =>
      matches([model.name, model.id, model.pack, model.animations.join(" ")], query.text),
    );
    return { cards: pageOf(matched, query).map(cardOf), total: matched.length } satisfies ObjectAnswer;
  },
};

/** The store's own total, for the row: `totalFreeModels` on the free library. */
export function gobkitTotal(answer: unknown): number {
  return isRecord(answer) && typeof answer["totalFreeModels"] === "number" ? answer["totalFreeModels"] : 0;
}
