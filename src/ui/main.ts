import { getLibrary, LibraryError, type Library } from "../core/library.ts";
import { formatRoute, parseRoute, type Route } from "../core/links.ts";
import { isModeId, MODES, type ModeId } from "../core/modes.ts";
import { newSeed } from "../core/prng.ts";
import { buildPage, type Fill } from "../core/search.ts";

// ---------------------------------------------------------------- elements

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

const modeButtons = [...document.querySelectorAll<HTMLButtonElement>(".modes button")];
const modeDesc = $("mode-desc");
const searchForm = $<HTMLFormElement>("search-form");
const queryInput = $<HTMLTextAreaElement>("query");
const searchNote = $("search-note");
const randomBtn = $<HTMLButtonElement>("random-btn");
const gotoForm = $<HTMLFormElement>("goto-form");
const gotoHex = $<HTMLTextAreaElement>("goto-hex");
const gotoWall = $<HTMLInputElement>("goto-wall");
const gotoShelf = $<HTMLInputElement>("goto-shelf");
const gotoVolume = $<HTMLInputElement>("goto-volume");
const gotoPage = $<HTMLInputElement>("goto-page");
const result = $("result");
const hexEl = $("hex");
const hexToggle = $<HTMLButtonElement>("hex-toggle");
const locWall = $("loc-wall");
const locShelf = $("loc-shelf");
const locVolume = $("loc-volume");
const locPage = $("loc-page");
const prevBtn = $<HTMLButtonElement>("prev-btn");
const nextBtn = $<HTMLButtonElement>("next-btn");
const copyShort = $<HTMLButtonElement>("copy-short");
const copyLink = $<HTMLButtonElement>("copy-link");
const copyHex = $<HTMLButtonElement>("copy-hex");
const pageEl = $("page");
const errorEl = $("error");
const stats = $("stats");
const toast = $("toast");

// ---------------------------------------------------------------- state

interface Shown {
  mode: ModeId;
  index: bigint;
  hexagon: string;
  /** Present when this page came from a search, for the short link. */
  shortLink?: string;
}

let mode: ModeId = loadMode();
let shown: Shown | null = null;
/** The short link of the most recent search, keyed by the page it found. */
let lastSearch: { mode: ModeId; index: bigint; link: string } | null = null;

function loadMode(): ModeId {
  try {
    const saved = localStorage.getItem("babel.mode");
    if (saved && isModeId(saved)) return saved;
  } catch {
    // Storage can be unavailable (private mode, sandboxed frames); the default is fine.
  }
  return "classic";
}

function setMode(next: ModeId): void {
  mode = next;
  try {
    localStorage.setItem("babel.mode", next);
  } catch {
    // ignore
  }
  for (const b of modeButtons) b.setAttribute("aria-pressed", String(b.dataset.mode === next));
  modeDesc.textContent = MODES[next].description;
  searchNote.textContent = "";
  renderStats();
}

function selectedFill(): Fill {
  const checked = searchForm.querySelector<HTMLInputElement>('input[name="fill"]:checked');
  return (checked?.value as Fill) ?? "readable";
}

// ---------------------------------------------------------------- helpers

/** Libraries take a moment to build the first time; let the UI paint first. */
function withLibrary<T>(id: ModeId, fn: (lib: Library) => T): Promise<T> {
  document.body.style.cursor = "progress";
  return new Promise((resolve, reject) => {
    requestAnimationFrame(() =>
      setTimeout(() => {
        try {
          resolve(fn(getLibrary(id)));
        } catch (e) {
          reject(e);
        } finally {
          document.body.style.cursor = "";
        }
      }, 0),
    );
  });
}

function showError(e: unknown): void {
  const message = e instanceof LibraryError ? e.message : "Something went wrong opening that page.";
  if (!(e instanceof LibraryError)) console.error(e);
  errorEl.textContent = message;
  errorEl.hidden = false;
}

let toastTimer = 0;
function flash(message: string): void {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.hidden = true), 1800);
}

async function copy(text: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  flash(`${what} copied`);
}

function absolute(hash: string): string {
  return `${location.origin}${location.pathname}${hash}`;
}

function go(route: Route): void {
  const hash = formatRoute(route);
  if (location.hash === hash) void handleRoute();
  else location.hash = hash;
}

function powerOfTen(n: bigint): string {
  return (n.toString().length - 1).toLocaleString("en-US");
}

function renderStats(): void {
  const m = MODES[mode];
  const unit = m.kind === "words" ? "words" : "characters";
  // Exponent of symbols^pageLength, without building the number.
  const exp = Math.floor(m.pageLength * Math.log10(m.symbols.length)).toLocaleString("en-US");
  stats.textContent = `The ${m.name} library: ${m.symbols.length.toLocaleString("en-US")} symbols, ${m.pageLength.toLocaleString("en-US")} ${unit} a page, about 10^${exp} pages.`;
}

// ---------------------------------------------------------------- showing a page

function showPage(lib: Library, index: bigint, highlight?: { start: number; length: number }, shortLink?: string): void {
  const tokens = lib.page(index);
  const loc = lib.locate(index);
  shown = { mode: lib.mode.id, index, hexagon: loc.hexagon, shortLink };

  hexEl.textContent = loc.hexagon;
  hexEl.classList.remove("expanded");
  hexToggle.textContent = `show all (${loc.hexagon.length.toLocaleString("en-US")})`;
  locWall.textContent = String(loc.wall);
  locShelf.textContent = String(loc.shelf);
  locVolume.textContent = String(loc.volume);
  locPage.textContent = String(loc.page);
  copyShort.hidden = !shortLink;

  pageEl.className = `page ${lib.mode.kind}`;
  pageEl.replaceChildren();
  if (highlight && highlight.length > 0 && highlight.start + highlight.length <= tokens.length) {
    const [before, marked, after] = lib.mode.renderMarked(tokens, highlight.start, highlight.length);
    const mark = document.createElement("mark");
    mark.textContent = marked;
    pageEl.append(before, mark, after);
    result.hidden = false;
    errorEl.hidden = true;
    mark.scrollIntoView({ block: "center", behavior: "smooth" });
  } else {
    pageEl.textContent = lib.mode.render(tokens);
    result.hidden = false;
    errorEl.hidden = true;
    if (result.getBoundingClientRect().top > window.innerHeight * 0.6) result.scrollIntoView({ behavior: "smooth" });
  }
}

async function handleRoute(): Promise<void> {
  const route = parseRoute(location.hash);
  if (!route) {
    showError(new LibraryError("That link doesn't look like a library address."));
    return;
  }
  if (route.kind === "home") {
    result.hidden = true;
    shown = null;
    return;
  }
  if (route.mode !== mode) setMode(route.mode);

  try {
    if (route.kind === "page") {
      await withLibrary(route.mode, (lib) => {
        const index = lib.indexAt(route.location);
        const shortLink = lastSearch && lastSearch.mode === route.mode && lastSearch.index === index ? lastSearch.link : undefined;
        showPage(lib, index, route.highlight, shortLink);
      });
    } else {
      // A short link: rebuild the search, then show the page it lands on.
      queryInput.value = route.text;
      const radio = searchForm.querySelector<HTMLInputElement>(`input[name="fill"][value="${route.fill}"]`);
      if (radio) radio.checked = true;
      await withLibrary(route.mode, (lib) => {
        const { tokens } = lib.mode.tokenize(route.text);
        const found = buildPage(lib.mode, tokens, route.fill, route.seed);
        const index = lib.indexOf(found.tokens);
        showPage(lib, index, { start: found.start, length: found.length }, absolute(formatRoute(route)));
      });
    }
  } catch (e) {
    showError(e);
  }
}

// ---------------------------------------------------------------- actions

async function search(): Promise<void> {
  const text = queryInput.value;
  const m = MODES[mode];
  const { tokens, unknown } = m.tokenize(text);
  if (unknown.length) {
    const list = unknown.slice(0, 12).map((u) => (u === "\n" ? "line breaks" : `“${u}”`)).join(", ");
    searchNote.textContent =
      m.kind === "words"
        ? `Not in the Words library, so left out: ${list}${unknown.length > 12 ? "…" : ""}. Try the Full library for any text.`
        : `This library has no ${list}${unknown.length > 12 ? "…" : ""}, so ${unknown.length === 1 ? "it was" : "they were"} left out.`;
  } else {
    searchNote.textContent = "";
  }
  if (tokens.length === 0) {
    if (!unknown.length) searchNote.textContent = "Type something to search for.";
    return;
  }

  const fill = selectedFill();
  const seed = fill === "exact" ? "0" : newSeed();
  try {
    await withLibrary(mode, (lib) => {
      const found = buildPage(lib.mode, tokens, fill, seed);
      const index = lib.indexOf(found.tokens);
      const loc = lib.locate(index);
      lastSearch = { mode, index, link: absolute(formatRoute({ kind: "search", mode, fill, seed, text })) };
      go({ kind: "page", mode, location: loc, highlight: { start: found.start, length: found.length } });
    });
  } catch (e) {
    if (e instanceof LibraryError) searchNote.textContent = e.message;
    else showError(e);
  }
}

async function openRandom(): Promise<void> {
  try {
    await withLibrary(mode, (lib) => go({ kind: "page", mode, location: lib.locate(lib.randomIndex()) }));
  } catch (e) {
    showError(e);
  }
}

async function step(delta: 1n | -1n): Promise<void> {
  if (!shown) return;
  const { mode: m, index } = shown;
  await withLibrary(m, (lib) => {
    const next = (((index + delta) % lib.size) + lib.size) % lib.size;
    go({ kind: "page", mode: m, location: lib.locate(next) });
  });
}

// ---------------------------------------------------------------- wiring

for (const b of modeButtons) {
  b.addEventListener("click", () => {
    const id = b.dataset.mode ?? "";
    if (!isModeId(id) || id === mode) return;
    setMode(id);
    if (shown) go({ kind: "home" });
  });
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  void search();
});

queryInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    void search();
  }
});

randomBtn.addEventListener("click", () => void openRandom());
prevBtn.addEventListener("click", () => void step(-1n));
nextBtn.addEventListener("click", () => void step(1n));

gotoForm.addEventListener("submit", (e) => {
  e.preventDefault();
  go({
    kind: "page",
    mode,
    location: {
      hexagon: gotoHex.value.replace(/\s+/g, ""),
      wall: Number(gotoWall.value),
      shelf: Number(gotoShelf.value),
      volume: Number(gotoVolume.value),
      page: Number(gotoPage.value),
    },
  });
});

hexToggle.addEventListener("click", () => {
  const expanded = hexEl.classList.toggle("expanded");
  hexToggle.textContent = expanded ? "show less" : `show all (${(hexEl.textContent ?? "").length.toLocaleString("en-US")})`;
});

copyLink.addEventListener("click", () => void copy(location.href, "Link"));
copyHex.addEventListener("click", () => shown && void copy(shown.hexagon, "Hexagon"));
copyShort.addEventListener("click", () => shown?.shortLink && void copy(shown.shortLink, "Short link"));

window.addEventListener("hashchange", () => void handleRoute());

setMode(mode);
void handleRoute();

// Exposed for curious people with a console open.
Object.assign(globalThis, { babel: { getLibrary, MODES, powerOfTen } });
