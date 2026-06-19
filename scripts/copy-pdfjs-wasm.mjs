import {
  copyFileSync,
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import { get } from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pdfjsVersion = require("pdfjs-dist/package.json").version;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const srcWasm = path.join(root, "node_modules", "pdfjs-dist", "wasm");
const destWasm = path.join(root, "public", "pdfjs", "wasm");

const CDN_WASM_FILES = [
  "jbig2.wasm",
  "openjpeg.wasm",
  "qcms_bg.wasm",
  "quickjs-eval.wasm",
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = createWriteStream(dest);
    get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download ${url} (${response.statusCode})`));
        return;
      }
      response.pipe(file);
      file.on("finish", () => {
        file.close(() => resolve(undefined));
      });
    }).on("error", reject);
  });
}

mkdirSync(destWasm, { recursive: true });

for (const file of readdirSync(srcWasm)) {
  copyFileSync(path.join(srcWasm, file), path.join(destWasm, file));
}

const base = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsVersion}/wasm`;
for (const file of CDN_WASM_FILES) {
  const dest = path.join(destWasm, file);
  if (existsSync(dest)) continue;
  await download(`${base}/${file}`, dest);
  console.log(`Downloaded ${file}`);
}

console.log(`pdf.js wasm assets ready in public/pdfjs/wasm (${pdfjsVersion})`);
