import type { APIRoute } from "astro";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { root } from "../pages";

const picture = fileURLToPath(new URL("docs/images/campaign-dark.png", root));

export const GET: APIRoute = async () => {
  const png = await sharp(picture).resize(1200, 630, { position: "top" }).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
