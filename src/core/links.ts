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
    const [, mode, fill, seed, ...textParts] = parts;
    if (!isModeId(mode) || !(FILLS as readonly string[]).includes(fill)) return null;
    try {
      // The text may itself contain encoded slashes; rejoin defensively.
      return { kind: "search", mode, fill: fill as Fill, seed: decodeURIComponent(seed), text: decodeURIComponent(textParts.join("/")) };
    } catch {
      return null;
    }
  }

  if (parts.length === 6 && isModeId(parts[0])) {
    const [mode, hexagon, ...nums] = parts;
    const [wall, shelf, volume, page] = nums.map(Number);
    if (![wall, shelf, volume, page].every(Number.isInteger)) return null;
    const route: Route = { kind: "page", mode, location: { hexagon, wall, shelf, volume, page } };
    const m = /(?:^|&)h=(\d+)-(\d+)/.exec(query);
    if (m) route.highlight = { start: Number(m[1]), length: Number(m[2]) };
    return route;
  }
  return null;
}

function splitOnce(s: string, sep: string): [string, string?] {
  const i = s.indexOf(sep);
  return i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)];
}
