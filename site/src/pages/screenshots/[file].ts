import type { APIRoute } from "astro";
import { readdirSync, readFileSync } from "node:fs";
import { root } from "../../pages";

const folder = new URL("docs/images/", root);

export const getStaticPaths = () => readdirSync(folder).filter((file) => file.endsWith(".png")).map((file) => ({ params: { file } }));

export const GET: APIRoute = ({ params }) => new Response(readFileSync(new URL(params.file!, folder)), { headers: { "Content-Type": "image/png" } });
