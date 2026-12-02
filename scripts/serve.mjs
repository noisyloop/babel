// A tiny static file server for dist/, for local development only.
// It listens on 127.0.0.1 so it isn't reachable from other machines; set HOST to change that.
import { createServer } from "node:http";
import { readFile, realpath } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 5173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".map": "application/json",
  ".svg": "image/svg+xml",
};
const headers = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cache-control": "no-store",
};

/** Maps a URL path to a file inside dist/, or null if it would land outside it. */
async function fileFor(urlPath) {
  let path;
  try {
    path = decodeURIComponent(urlPath);
  } catch {
    return null; // malformed percent-encoding
  }
  if (path.includes("\0")) return null;
  const file = resolve(root, "." + (path.endsWith("/") ? path + "index.html" : path));
  if (!file.startsWith(root)) return null;
  // Follow symlinks and check again, so a link inside dist/ can't point outside it.
  const real = await realpath(file).catch(() => null);
  const realRoot = await realpath(root);
  return real && (real + sep).startsWith(realRoot + sep) ? real : null;
}

createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { ...headers, allow: "GET, HEAD" }).end();
      return;
    }
    const file = await fileFor(new URL(req.url ?? "/", "http://localhost").pathname);
    if (!file) {
      res.writeHead(404, { ...headers, "content-type": "text/plain" }).end("Not found");
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { ...headers, "content-type": types[extname(file)] ?? "application/octet-stream" });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    if (!res.headersSent) res.writeHead(404, { ...headers, "content-type": "text/plain" });
    res.end("Not found");
  }
}).listen(port, host, () => console.log(`Library of Babel at http://${host === "127.0.0.1" ? "localhost" : host}:${port}/`));
