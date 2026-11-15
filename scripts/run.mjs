// Runs the Next.js CLI from the project root regardless of the caller's cwd.
// Usage: node scripts/run.mjs dev -p 5320   (needs Node >= 22.12)
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
// Child processes (PostCSS/Tailwind workers) must use this same Node, not an older one on PATH.
const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === "path") ?? "PATH";
process.env[pathKey] = path.dirname(process.execPath) + path.delimiter + (process.env[pathKey] ?? "");
createRequire(import.meta.url)(path.join(root, "node_modules/next/dist/bin/next"));
