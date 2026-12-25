import type { APIRoute } from "astro";
import icon from "../../../docs/images/logo.svg?raw";

export const GET: APIRoute = () => new Response(icon, { headers: { "Content-Type": "image/svg+xml" } });
