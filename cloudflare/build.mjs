#!/usr/bin/env node
/**
 * Builds the site as plain files in out/ for Cloudflare, then writes the
 * redirects and headers from next.config.ts in Cloudflare's own format, so
 * both hosts always follow the same rules.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
// The live branch hides draft posts and may ping search engines; other branches act as previews.
const live = (process.env.WORKERS_CI_BRANCH ?? "main") === "main";
const env = { ...process.env, STATIC_EXPORT: "1", VERCEL_ENV: live ? "production" : "preview" };
fs.rmSync(path.join(root, "out"), { recursive: true, force: true });

// These need a server, which a plain-file build can't include. They are put back even if the build fails.
const aside = path.join(root, ".cloudflare-aside");
if (fs.existsSync(aside)) throw new Error("An earlier build was cut off. Move what's in .cloudflare-aside back where it belongs, then try again");
const SERVER_ONLY = ["app/api", "app/keystatic", "cloudflare/worker.ts"];
const asidePath = (file) => path.join(aside, path.basename(file));
process.on("SIGINT", () => {}); // Ctrl-C stops the build below; this script then tidies up
fs.mkdirSync(aside);
try {
  for (const file of SERVER_ONLY) fs.renameSync(path.join(root, file), asidePath(file));
  execFileSync("pnpm", ["build"], { cwd: root, env, stdio: "inherit" });
} finally {
  for (const file of SERVER_ONLY) if (fs.existsSync(asidePath(file))) fs.renameSync(asidePath(file), path.join(root, file));
  fs.rmdirSync(aside);
}

const { redirects, headers } = JSON.parse(fs.readFileSync(path.join(root, ".next/routes-manifest.json"), "utf8"));

const rules = redirects.filter((r) => !r.internal).map((r) => {
  if (r.has || r.missing) throw new Error(`Redirect ${r.source} has a condition that _redirects can't express`);
  return `${r.source} ${r.destination} ${r.statusCode}`;
});
fs.writeFileSync(path.join(root, "out/_redirects"), `${rules.join("\n")}\n`);

const SITE = "/((?!keystatic|api/keystatic).*)";
const blocks = headers.flatMap(({ source, headers: list }) => {
  if (source.startsWith("/(keystatic")) return []; // the editor isn't part of this build
  const url = source === SITE ? "/*" : source.replace("/:path*", "/*");
  if (/[()?]|:/.test(url)) throw new Error(`Header rule ${source} can't be expressed in _headers`);
  return [`${url}\n${list.map((h) => `  ${h.key}: ${h.value}`).join("\n")}`];
});
blocks.push("/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable");
blocks.push("/blog/rss.xml\n  Content-Type: application/rss+xml; charset=utf-8");
const text = `${blocks.join("\n\n")}\n`;
if (text.split("\n").some((line) => line.length > 2000)) throw new Error("A header is over Cloudflare's 2,000-character limit");
fs.writeFileSync(path.join(root, "out/_headers"), text);
console.log(`✓ cloudflare: ${rules.length} redirects and ${blocks.length} header rules written to out/`);
