// Copies the static files (HTML, CSS) next to the compiled JavaScript in dist/.
import { cpSync, mkdirSync } from "node:fs";

mkdirSync("dist", { recursive: true });
cpSync("public", "dist", { recursive: true });
console.log("Copied public/ to dist/");
