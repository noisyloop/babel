import type { Location } from "./library.ts";
import { isModeId, type ModeId } from "./modes.ts";
import { FILLS, type Fill } from "./search.ts";

/**
 * Everything the app can show lives in the URL hash, so any view can be shared.
 *
 *   #/                                              home
 *   #/<mode>/<hexagon>/<wall>/<shelf>/<volume>/<page>[?h=<start>-<length>]
 *                                                   a page by its full address
 *   #/s/<mode>/<fill>/<seed>/<text>                 short link: rebuilds a search result
 *
 * A full address can never be shorter than the page it names (it holds the
 * same amount of information). A short link stays short because it stores the
 * searched text and a seed instead, and recomputes the page from them.
 */
/**
 * Upper bounds for anything read from a URL. Links can come from anyone, so
 * nothing in one is trusted to be a sensible size.
 */
export const MAX_TEXT_LENGTH = 20_000; // comfortably more than one page in any mode
export const MAX_HEXAGON_LENGTH = 5_000; // the longest real name is 4,512 (Full)
const MAX_SEED_LENGTH = 64;

export type Route =
  | { kind: "home" }
  | { kind: "page"; mode: ModeId; location: Location; highlight?: { start: number; length: number } }
  | { kind: "search"; mode: ModeId; fill: Fill; seed: string; text: string };

export function formatRoute(route: Route): string {
  switch (route.kind) {
    case "home":
      return "#/";
    case "page": {
      const { hexagon, wall, shelf, volume, page } = route.location;
      const h = route.highlight ? `?h=${route.highlight.start}-${route.highlight.length}` : "";
      return `#/${route.mode}/${hexagon}/${wall}/${shelf}/${volume}/${page}${h}`;
    }
    case "search":
      return `#/s/${route.mode}/${route.fill}/${encodeURIComponent(route.seed)}/${encodeURIComponent(route.text)}`;
  }
}

/** Returns null for a hash that doesn't match any route. */
export function parseRoute(hash: string): Route | null {
  const raw = hash.replace(/^#\/?/, "");
  if (raw === "") return { kind: "home" };
  const [path, query = ""] = splitOnce(raw, "?");
  const parts = path.split("/");

  if (parts[0] === "s") {
    if (parts.length < 5) return null;
    const [, mode, fill, rawSeed, ...textParts] = parts;
    if (!isModeId(mode) || !(FILLS as readonly string[]).includes(fill)) return null;
    let seed: string;
    let text: string;
    try {
      // The text may itself contain encoded slashes; rejoin defensively.
      seed = decodeURIComponent(rawSeed);
      text = decodeURIComponent(textParts.join("/"));
    } catch {
      return null;
    }
    if (!/^[0-9a-z]+$/i.test(seed) || seed.length > MAX_SEED_LENGTH || text.length > MAX_TEXT_LENGTH) return null;
    return { kind: "search", mode, fill: fill as Fill, seed, text };
  }

  if (parts.length === 6 && isModeId(parts[0])) {
    const [mode, hexagon, ...nums] = parts;
    if (hexagon.length > MAX_HEXAGON_LENGTH || !/^[0-9a-zA-Z]+$/.test(hexagon)) return null;
    if (!nums.every((n) => /^\d{1,3}$/.test(n))) return null;
    const [wall, shelf, volume, page] = nums.map(Number);
    const route: Route = { kind: "page", mode, location: { hexagon, wall, shelf, volume, page } };
    const m = /(?:^|&)h=(\d{1,6})-(\d{1,6})(?:&|$)/.exec(query);
    if (m) route.highlight = { start: Number(m[1]), length: Number(m[2]) };
    return route;
  }
  return null;
}

function splitOnce(s: string, sep: string): [string, string?] {
  const i = s.indexOf(sep);
  return i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)];
}
