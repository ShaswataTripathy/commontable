// Deploys build/pages/* to Cloudflare Pages, one project per site (separate origins).
// Needs: npx wrangler login. Then: node tools/deploy_pages.mjs
// --force on create keeps classic Pages (pages.dev names, _headers); wrangler 4.170 would otherwise move it to Workers.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const urls = JSON.parse(readFileSync(join(ROOT, "tools/sites.config.json"), "utf8")).pages;
const sites = { table: urls.table, ...Object.fromEntries(Object.entries(urls.desks).map(([k, v]) => [`desk-${k}`, v])) };
const run = (cmd, quiet) => execSync(cmd, { cwd: ROOT, stdio: quiet ? "pipe" : "inherit", encoding: "utf8" });

const names = Object.fromEntries(Object.entries(sites).map(([dir, url]) => [dir, new URL(url).hostname]));
let list = run("npx wrangler pages project list --json", true);
for (const host of Object.values(names)) {
  const name = host.split(".")[0];
  if (!list.includes(`"${name}"`)) run(`npx wrangler pages project create ${name} --production-branch main --force`);
}
list = run("npx wrangler pages project list --json", true);
const missing = Object.values(names).filter((h) => !list.includes(h));
if (missing.length) {
  console.log(list);
  throw new Error(`Cloudflare gave other domains than ${missing.join(", ")}. Put the real ones in tools/sites.config.json "pages", rebuild, rerun.`);
}
for (const [dir, host] of Object.entries(names)) run(`npx wrangler pages deploy build/pages/${dir} --project-name ${host.split(".")[0]} --branch main --commit-dirty=true`);
