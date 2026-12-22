/**
 * The only code Cloudflare runs for misehotel.com. Every page is a plain file
 * served for free; this handles the lead forms, with the same code as before.
 */
import { POST } from "../app/api/lead/route.server";

type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname !== "/api/lead") return env.ASSETS.fetch(request);
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });

    // The rate limit counts by the address Cloudflare saw, not one the visitor claims.
    const headers = new Headers(request.headers);
    headers.set("x-forwarded-for", request.headers.get("cf-connecting-ip") ?? "unknown");
    const answer = await POST(new Request(request, { headers }));
    answer.headers.set("cache-control", "no-store");
    answer.headers.set("x-content-type-options", "nosniff");
    return answer;
  },
};

export default worker;
