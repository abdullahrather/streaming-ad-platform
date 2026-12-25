import { readFileSync } from "node:fs";
import type { APIRoute } from "astro";
import { root } from "../pages";

export const GET: APIRoute = () => new Response(readFileSync(new URL("docs/demo.mp4", root)), { headers: { "Content-Type": "video/mp4" } });
