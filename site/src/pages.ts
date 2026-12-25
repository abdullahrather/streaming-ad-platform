import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import GithubSlugger from "github-slugger";

/** The pages are the Markdown files of this repository, read from where they are. */

export const repository = "https://github.com/abdullahrather/streaming-ad-platform";
// Building moves this file, but always runs in the folder of the site.
export const root = pathToFileURL(`${resolve("..")}/`);

type Page = { slug: string; file: string };

const pages: Page[] = [
  { slug: "features", file: "docs/features.md" },
  { slug: "how-it-works", file: "docs/how-it-works.md" },
  { slug: "run-locally", file: "docs/run-locally.md" },
  { slug: "security", file: "docs/security.md" },
  { slug: "api", file: "docs/api.md" },
  { slug: "limits", file: "docs/limits.md" },
  { slug: "ai", file: "docs/ai.md" },
  { slug: "billing", file: "docs/billing.md" },
  { slug: "forecasting", file: "docs/forecasting.md" },
  { slug: "reporting", file: "docs/reporting.md" },
  { slug: "load-test", file: "docs/load-test.md" },
  { slug: "operations", file: "docs/operations.md" },
  { slug: "privacy", file: "docs/privacy.md" },
];

export const read = (file: string) => readFileSync(new URL(file, root), "utf8");

/** Text and blocks of code in turns, so that nothing is changed in code. */
const inTurns = (text: string) => text.split(/^(```[^]*?^```)$/m);

/** The title, and the text without it. */
function opened({ file }: Page) {
  const text = read(file);
  const [heading] = text.match(/^# .+\n/)!;
  return { title: heading.slice(2).trim(), body: text.slice(heading.length).trim() };
}

const anchorsOf = (text: string) => {
  const slugger = new GithubSlugger();
  return inTurns(text)
    .filter((part) => !part.startsWith("```"))
    .flatMap((part) => [...part.matchAll(/^#{2,6} (.+)$/gm)].map(([, heading]) => slugger.slug(heading.replaceAll("`", ""))));
};

/** Where a link in one of the files leads to on this site, or else on GitHub. */
function target(link: string, from: Page, base: string): string {
  if (/^[a-z]+:/.test(link)) return link;
  const url = new URL(link, new URL(from.file, "file:///"));
  const file = decodeURIComponent(url.pathname).slice(1);
  const anchor = url.hash.slice(1);
  if (/^docs\/images\//.test(file)) return `${base}/screenshots/${file.split("/").pop()}`;
  const same = pages.filter((page) => page.file === file);
  for (const page of same) {
    const { title, body } = opened(page);
    const top = !anchor || new GithubSlugger().slug(title) === anchor;
    if (top || anchorsOf(body).includes(anchor)) return `${base}/${page.slug}/${top ? "" : `#${anchor}`}`;
  }
  if (same.length) throw new Error(`${from.file}: nothing is called #${anchor} in ${file}`);
  if (!existsSync(new URL(file, root))) throw new Error(`${from.file}: there is no ${file}`);
  return `${repository}/blob/main/${file}${url.hash}`;
}

const plain = (text: string) => text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`]/g, "");

export function prepared(base: string) {
  return pages.map((page) => {
    const { title, body } = opened(page);
    const text = inTurns(body)
      .map((part) => (part.startsWith("```") ? part : part.replace(/\]\(([^)\s]+)\)/g, (_, link) => `](${target(link, page, base)})`)))
      .join("");
    const first = plain(body.split("\n\n").find((paragraph) => /^[A-Z]/.test(paragraph)) ?? "").replace(/\s+/g, " ");
    return { id: page.slug, title, text, description: first, editUrl: `${repository}/edit/main/${page.file}` };
  });
}

export const files = () => [...new Set(pages.map(({ file }) => new URL(file, root)))];

/** A figure that is said in one of the files. The site isn't built once it isn't there any more. */
export function said(file: string, figure: string): string {
  if (!plain(read(file)).includes(figure)) throw new Error(`${file} doesn't say "${figure}" any more`);
  return figure;
}
