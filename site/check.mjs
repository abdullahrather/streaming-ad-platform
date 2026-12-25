// After `npm run build`: every link and picture on the site leads to something that is there.
import { readdirSync, readFileSync } from "node:fs";

const base = "/";
const files = readdirSync("dist", { recursive: true }).map((file) => file.replaceAll("\\", "/"));
const pages = new Map(files.filter((file) => file.endsWith(".html")).map((file) => [file, readFileSync(`dist/${file}`, "utf8")]));
const wrong = [];
for (const [page, html] of pages) {
  for (const [, link] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(?:https?|mailto|data):/.test(link)) continue;
    const url = new URL(link, `http://x${base}${page.replace(/index\.html$/, "")}`);
    const path = decodeURIComponent(url.pathname).slice(base.length);
    const file = path === "" || path.endsWith("/") ? `${path}index.html` : path;
    if (!url.pathname.startsWith(base) || !files.includes(file)) wrong.push(`${page}: ${link}`);
    else if (url.hash && !pages.get(file)?.includes(` id="${decodeURIComponent(url.hash.slice(1))}"`)) wrong.push(`${page}: ${link} (no such place on the page)`);
  }
}
if (wrong.length) {
  console.error([...new Set(wrong)].join("\n"));
  process.exit(1);
}
console.log(`${pages.size} pages, no broken links`);
