# babel

A Library of Babel: every page that could ever be written, already on a shelf. Search for any text and you get the
exact hexagon, wall, shelf, volume and page where it sits. Open any address and you get the page that lives there.

Inspired by Jorge Luis Borges' 1941 story and [libraryofbabel.info](https://libraryofbabel.info), with a few additions:

- **Three libraries.** *Classic* (29 symbols, like the original), *Full* (capitals, numbers, all keyboard
  punctuation, line breaks, accented letters, Greek, Cyrillic and emoji) and *Words* (every sequence of about 2,200
  common English words, endings like -ing and -ed, and punctuation, so pages read like strange prose).
- **Readable hiding places.** Search results can bury your text among real words and sentences, among random
  letters, or show it alone on an otherwise blank page.
- **Shareable links.** Every page has a full link. A search result also gets a *short link* that stores your text
  and a seed rather than the whole address, and rebuilds the same page when opened.
- **No database, no server.** It's a static site. Nothing is stored anywhere.

## How it works

A page is a fixed-length list of symbols, so it can be read as one enormous number written in base *N* (*N* = the
number of symbols). `src/core/permutation.ts` shuffles every such number into a different one, reversibly:
a few rounds of `x → (a·x + b) mod Nᴸ` (with `a` sharing no factor with `N`, so it can be undone) alternating with
reversing the digits. Pages that differ by one letter end up at unrelated addresses, and neighbouring addresses
hold unrelated pages.

That shuffled number *is* the page's place in the library. It is split into page (1–410), volume (1–32),
shelf (1–5) and wall (1–4) as in the story, and what's left names the hexagon, written in base 62. Going from an
address to a page runs the same steps backwards. All of it uses JavaScript's built-in `BigInt`.

An address can never be shorter than the page it names, because it carries the same amount of information. That's
why short links store the search text instead.

| Library | Symbols | Page length | Pages (about) |
| ------- | ------: | ----------: | ------------: |
| Classic |      29 | 3,200 chars |    10^4,679 |
| Full    |     338 | 3,200 chars |    10^8,092 |
| Words   |   2,219 |   500 words |    10^1,673 |

## Layout

```
src/core/digits.ts       BigInt <-> base-N digit arrays (chunked for speed)
src/core/permutation.ts  the reversible shuffle
src/core/prng.ts         seeded random numbers (for repeatable search results)
src/core/modes.ts        the three alphabets: tokenizing input and rendering pages
src/core/wordlist.ts     the Words vocabulary
src/core/library.ts      pages <-> addresses (hexagon, wall, shelf, volume, page)
src/core/search.ts       builds the page that holds a search (exact / random / readable)
src/core/links.ts        URL routes
src/ui/main.ts           the browser app
public/                  HTML, CSS, icon
test/                    node:test suites
```

## Development

Needs Node 22.18 or newer (tests run TypeScript directly).

```sh
npm install
npm test          # round-trip, stability and search tests
npm run typecheck
npm run dev       # build, then serve dist/ at http://localhost:5173
```

## Deploying

`npm run build` writes a static site to `dist/`. On Vercel, import the repo and it picks up `vercel.json`. Netlify,
Cloudflare Pages and GitHub Pages work the same way: build command `npm run build`, output directory `dist`.

## Security and privacy

- **Searches never leave the browser.** Everything after `#` in a URL stays on the device and is never sent to
  the server, so the host never sees what anyone searched for.
- **But links aren't secret.** A short link contains the searched text in plain view, and anyone with a full link
  can open the page. The library is a reversible shuffle, not encryption, so don't put anything private in it.
- **Untrusted text is never treated as HTML.** Pages and search text are inserted with `textContent` only, and a
  Content Security Policy allows only the site's own scripts and styles (`vercel.json` sends it as a header; a
  `<meta>` copy in `index.html` covers hosts that can't set headers).
- **Links are size-checked before any math.** Shared links can come from anyone, so oversized hexagons, texts and
  seeds are rejected up front instead of freezing the tab.
- **The dev server is local-only.** `npm run dev` listens on `127.0.0.1` and serves only files inside `dist/`.
  It's for development, not production.

## Keeping links working

Every address depends on the alphabets, the word list, the page lengths and `LIBRARY_VERSION`. Changing any of
them moves every page and breaks shared links. The "addresses are stable" test pins a few known addresses so this
can't happen by accident; if you change the library on purpose, bump `LIBRARY_VERSION` and update the test.
