import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://adplatform.abdullahrather.com",
  trailingSlash: "always",
  integrations: [
    starlight({
      title: "Ad Platform Docs",
      logo: { src: "../docs/images/logo.svg" },
      favicon: "/favicon.svg",
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/abdullahrather/streaming-ad-platform" }],
      customCss: ["@fontsource-variable/geist", "./src/styles/theme.css"],
      components: { Hero: "./src/components/Hero.astro" },
      credits: false,
      head: [
        { tag: "meta", attrs: { property: "og:image", content: "https://adplatform.abdullahrather.com/preview.png" } },
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
      ],
      sidebar: [
        { label: "Start", items: ["features", "run-locally", "limits"] },
        { label: "How it works", items: ["how-it-works", "forecasting", "reporting", "billing", "ai"] },
        { label: "Running it", items: ["operations", "security", "privacy", "api"] },
        { label: "Results", items: ["load-test"] },
      ],
    }),
  ],
});
