import { docsSchema } from "@astrojs/starlight/schema";
import { defineCollection } from "astro:content";
import type { Loader } from "astro/loaders";
import { fileURLToPath } from "node:url";
import { files, prepared } from "./pages";

const fromTheRepository: Loader = {
  name: "repository",
  load: async ({ config, store, parseData, renderMarkdown, generateDigest, watcher }) => {
    const load = async () => {
      store.clear();
      for (const { id, text, ...page } of prepared(config.base.replace(/\/$/, ""))) {
        const data = await parseData({ id, data: page });
        const rendered = await renderMarkdown(text);
        // Wide tables scroll by themselves instead of the page, also with the keyboard.
        rendered.html = rendered.html.replaceAll("<table>", '<div class="wide" tabindex="0"><table>').replaceAll("</table>", "</table></div>");
        store.set({ id, data, body: text, digest: generateDigest(text), rendered });
      }
    };
    await load();
    const watched = files().map((file) => fileURLToPath(file));
    watcher?.add(watched);
    watcher?.on("change", (file) => void (watched.includes(file) && load()));
  },
};

export const collections = { docs: defineCollection({ loader: fromTheRepository, schema: docsSchema() }) };
