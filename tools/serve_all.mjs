// Serves every built site on its own port, on loopback only, for local checks.
// Usage: node tools/serve_all.mjs [local]
// Like the skill's serve_site.mjs, but also sends CORS on conditions.json and case.json,
// which CommonTable's Arbiter reads from each desk to check quotes.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, normalize, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] || "local";
const urls = JSON.parse(readFileSync(join(ROOT, "tools/sites.config.json"), "utf8"))[mode];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };
const PUBLIC = /^\/(agent-manifest\.json|links\.json|agent-mcp\.json|[a-z_]+\.network\.json|conditions\.json|case\.json|\.well-known\/nsdeploy(-agent)?\.json)$/;

function serve(dir, url) {
  const { port } = new URL(url);
  const handler = async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, url).pathname);
    let file = normalize(join(dir, path));
    if (!file.startsWith(dir)) { res.writeHead(403).end(); return; }
    try {
      if ((await stat(file)).isDirectory()) file = join(file, "index.html");
      const body = await readFile(file);
      const headers = { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Cache-Control": "no-store" };
      if (PUBLIC.test(path)) headers["Access-Control-Allow-Origin"] = "*";
      if (path === "/runtime/sandbox-worker.js") headers["Content-Security-Policy"] = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";
      // HTML pages get the CSP the build wrote for static hosts.
      if (extname(file) === ".html") {
        const csp = (await readFile(join(dir, "_headers"), "utf8").catch(() => "")).match(/\n\/\n  Content-Security-Policy: (.+)/);
        if (csp) Object.assign(headers, { "Content-Security-Policy": csp[1], "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" });
      }
      res.writeHead(200, headers).end(body);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
    }
  };
  for (const host of ["127.0.0.1", "::1"]) {
    createServer(handler).listen(Number(port), host).on("error", (e) => { if (host === "127.0.0.1") throw e; });
  }
  console.log(`${url}/  ->  ${dir}`);
}

const sites = { table: urls.table, ...Object.fromEntries(Object.entries(urls.desks).map(([k, v]) => [`desk-${k}`, v])) };
for (const [name, url] of Object.entries(sites)) {
  const dir = join(ROOT, "build", mode, name);
  if (existsSync(dir)) serve(dir, url);
  else console.log(`(not built yet: ${name})`);
}
