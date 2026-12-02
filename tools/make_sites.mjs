// Builds the party desk sites from sites/_desk and a case file.
// Usage: node tools/make_sites.mjs [local|<config key>] [--case data/ethiopia]
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = resolve(ROOT, "../reference/agentic-web-repo/skills/agentify-website");
const mode = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "local";
const caseDir = join(ROOT, process.argv.includes("--case") ? process.argv[process.argv.indexOf("--case") + 1] : "data/ethiopia");
const config = JSON.parse(readFileSync(join(ROOT, "tools/sites.config.json"), "utf8"));
const urls = config[mode];
if (!urls) throw new Error(`No "${mode}" in tools/sites.config.json`);
const kase = JSON.parse(readFileSync(join(caseDir, "case.json"), "utf8"));
const OUT = join(ROOT, "build", mode);

const fill = (text, vars) => text.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => {
  if (!(k in vars)) throw new Error(`No value for ${m}`);
  return vars[k];
});

function styles(color) {
  const assistant = readFileSync(join(SKILL, "templates/assistant.css"), "utf8")
    .replace(/--ns-font: [^;]+;/, "--ns-font: system-ui, -apple-system, \"Segoe UI\", sans-serif;")
    .replace(/--ns-primary: [^;]+;/, `--ns-primary: ${color};`)
    .replace(/--ns-accent: [^;]+;/, `--ns-accent: ${color};`)
    .replace(/--ns-bg: [^;]+;/, "--ns-bg: #ffffff;")
    .replace(/--ns-msgbg: [^;]+;/, "--ns-msgbg: #f3f1ea;");
  return `${readFileSync(join(ROOT, "sites/_shared/base.css"), "utf8")}\n:root { --accent: ${color}; }\n\n${assistant}\n${readFileSync(join(ROOT, "sites/_shared/assistant-fit.css"), "utf8")}`;
}

function siteJs(greeting) {
  let js = readFileSync(join(SKILL, "templates/site.js"), "utf8").replace(/\r\n/g, "\n");
  const before = js;
  js = js.replace(/^import \{ App \} from "\.\/script\.js";\n/m, "");
  js = js.replace(/static GREETING = "[^"]*";/, `static GREETING = ${JSON.stringify(greeting)};`);
  js = js.replace(/static DIALOGS = \{[\s\S]*?\n  \};/, "static DIALOGS = {};");
  if (js === before || /TODO: one or two plain|"<irreversible_action>": \{|from "\.\/script\.js"/.test(js)) throw new Error("site.js template changed; update make_sites.mjs");
  return js;
}

// The round table: four coloured seats around one table.
function tableArt(size, colors) {
  const seats = [["occ", 50, 8], ["bondholders", 92, 50], ["ministry", 50, 92], ["imf", 8, 50]];
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="27" fill="#fff" stroke="${colors.table}" stroke-width="5"/><circle cx="50" cy="50" r="9" fill="#b8862f"/>${seats.map(([k, x, y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${colors[k]}"/>`).join("")}</svg>`;
}

// A larger round table for the hero, with each party's seat labelled.
function heroArt(colors, names) {
  const seats = [["occ", 200, 58, "middle", 200, 30], ["bondholders", 330, 180, "start", 352, 184], ["ministry", 200, 302, "middle", 200, 340], ["imf", 70, 180, "end", 48, 184]];
  const seat = ([k, x, y, anchor, tx, ty]) => `<g><circle cx="${x}" cy="${y}" r="20" fill="${colors[k]}"/><text x="${x}" y="${y + 5}" text-anchor="middle" fill="#fff" font-family="Georgia,serif" font-size="16" font-weight="700">${names[k][0]}</text><text class="lbl" x="${tx}" y="${ty}" text-anchor="${anchor}" fill="${colors[k]}">${names[k].toUpperCase()}</text></g>`;
  return `<svg viewBox="-40 0 480 360" role="img"><defs><radialGradient id="wood" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#fffdf7"/><stop offset="1" stop-color="#efe8d8"/></radialGradient></defs><ellipse cx="200" cy="188" rx="118" ry="104" fill="#14213d" opacity=".08"/><circle cx="200" cy="180" r="104" fill="url(#wood)" stroke="${colors.table}" stroke-width="6"/><circle cx="200" cy="180" r="74" fill="none" stroke="#b8862f" stroke-width="1.5" stroke-dasharray="3 6"/><g transform="translate(176 150)"><rect width="48" height="60" rx="4" fill="#fff" stroke="#14213d" stroke-width="2"/><path d="M10 16h28M10 26h28M10 36h20" stroke="#b8862f" stroke-width="3" stroke-linecap="round"/><circle cx="36" cy="48" r="9" fill="#047857"/><path d="M31.5 48l3 3 5.5-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>${seats.map(seat).join("")}</svg>`;
}

function favicon(color, letter) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${color}"/><text x="16" y="22" font-family="Georgia,serif" font-size="18" fill="#fff" text-anchor="middle">${letter}</text></svg>\n`;
}

function manifest({ network, brand, description, samples, color, tools }) {
  const m = JSON.parse(readFileSync(join(SKILL, "templates/agent-manifest.json"), "utf8"));
  m.brand = brand;
  m.networks = [{ name: network, front_man: network, hocon: `./${network}.network.json`, description, tags: ["agentified-website", "commontable"], sample_queries: samples }];
  m.allowed_peers = [];
  m.peer_policy = { mode: "closed", deny_origins: [], note: "Local agents and page-local actions only." };
  Object.assign(m.agent_mcp, { protocol: "nsdeploy-agent-mcp/v1", network, front_man: network });
  m.theme.primary = color;
  m.linking.protocol = "nsdeploy-link/v1";
  m.linking.exports = [{ network, front_man: network, aliases: [network], url: network }];
  m.actions.agentTools = tools;
  return JSON.stringify(m, null, 2) + "\n";
}

function buildDesk(key, desk) {
  const out = join(OUT, `desk-${key}`);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const T = join(ROOT, "sites/_desk");
  for (const p of ["js/desk-core.js", "js/desk.js", "site-actions.js", "bridge/bridge-actions.js"]) {
    mkdirSync(dirname(join(out, p)), { recursive: true });
    cpSync(join(T, p), join(out, p));
  }
  cpSync(join(SKILL, "runtime"), join(out, "runtime"), { recursive: true });
  const network = `${key}_desk`;
  const used = new Set([...desk.conditions, ...desk.unpublished].map((c) => c.source));
  const sources = Object.fromEntries(kase.sources.filter((s) => used.has(s.id)).map((s) => [s.id, { title: s.title, publisher: s.publisher, date: s.date, url: s.url }]));
  const key_dates = kase.proposals.map((p) => ({ date: p.date, title: p.title }));
  const data = { case_id: kase.id, case_title: kase.title, party: desk.party, short: desk.short, about: desk.about, key_dates, sources, conditions: desk.conditions, unpublished: desk.unpublished };
  writeFileSync(join(out, "js/desk-data.js"), `// Generated from ${caseDir.replace(ROOT, "").replace(/\\/g, "/")}/case.json. Do not edit.\nexport const DESK = ${JSON.stringify(data, null, 2)};\n`);
  writeFileSync(join(out, "conditions.json"), JSON.stringify(data, null, 2) + "\n");
  const vars = {
    SHORT: desk.short, INITIAL: desk.short[0], PARTY: desk.party, CASE_TITLE: kase.title, ABOUT: desk.about,
    TABLE_URL: `${urls.table}/`, NETWORK: network, NETWORK_URL_HINT: `${urls.desks[key]}/${network}`,
    SAMPLES: config.samples[key].map((s) => `            ${JSON.stringify(s)}`).join(",\n"),
  };
  writeFileSync(join(out, "index.html"), fill(readFileSync(join(T, "index.html"), "utf8"), vars));
  writeFileSync(join(out, `${network}.hocon`), fill(readFileSync(join(T, "desk.hocon.tmpl"), "utf8"), vars));
  writeFileSync(join(out, "styles.css"), `${styles(config.colors[key])}\n${readFileSync(join(T, "desk.css"), "utf8")}`);
  writeFileSync(join(out, "favicon.svg"), favicon(config.colors[key], desk.short[0]));
  writeFileSync(join(out, "site.js"), siteJs(`I check a proposed term against what the ${desk.party} had published by the proposal's date, and quote the rule. Give me the term and its date.`));
  writeFileSync(join(out, "links.json"), JSON.stringify({ version: 1, networks: { [network]: {} } }, null, 2) + "\n");
  writeFileSync(join(out, "agent-manifest.json"), manifest({
    network, brand: `${desk.short} desk · CommonTable`, color: config.colors[key], tools: ["find_conditions"],
    description: `Unofficial desk: checks a term against the ${desk.party}'s published conditions in ${kase.title}.`,
    samples: config.samples[key],
  }));
  execFileSync("node", [join(SKILL, "scripts/build_network.mjs"), join(out, `${network}.hocon`), "--manifest", join(out, "agent-manifest.json")], { stdio: "inherit" });
  return out;
}

for (const [key, desk] of Object.entries(kase.desks)) {
  console.log(`\n== desk ${key}`);
  buildDesk(key, desk);
}
export { OUT, styles, siteJs, favicon, manifest, fill, SKILL, ROOT, kase, urls, config };

// ---------------- the CommonTable caller site ----------------
function partnerRules() {
  const t = readFileSync(join(SKILL, "templates/network.hocon"), "utf8").replace(/\r\n/g, "\n");
  const m = t.match(/"partner_rules": """([\s\S]*?)"""/);
  if (!m) throw new Error("partner_rules not found in the skill template");
  return m[1].replace("website_<read_action>", "website_get_case");
}

function buildTable() {
  const out = join(OUT, "table");
  rmSync(out, { recursive: true, force: true });
  const T = join(ROOT, "sites/table");
  for (const p of ["js/arbiter.js", "js/table.js", "site-actions.js"]) {
    mkdirSync(dirname(join(out, p)), { recursive: true });
    cpSync(join(T, p), join(out, p));
  }
  cpSync(join(ROOT, "lib/quote-check.js"), join(out, "js/quote-check.js"));
  cpSync(join(SKILL, "runtime"), join(out, "runtime"), { recursive: true });
  const desks = {};
  for (const [key, d] of Object.entries(kase.desks)) {
    const net = `${key}_desk`;
    desks[key] = { party: d.party, short: d.short, network: `${urls.desks[key]}/${net}`, tool: net, page: `${urls.desks[key]}/`, conditions_url: `${urls.desks[key]}/conditions.json` };
  }
  const sources = Object.fromEntries(kase.sources.map((s) => [s.id, { title: s.title, publisher: s.publisher, date: s.date, url: s.url }]));
  const data = { id: kase.id, title: kase.title, summary: kase.summary, as_of_note: kase.as_of_note, sources, desks, proposals: kase.proposals };
  writeFileSync(join(out, "js/case-data.js"), `// Generated from the case file. Do not edit.\nexport const CASE = ${JSON.stringify(data, null, 2)};\n`);
  writeFileSync(join(out, "case.json"), JSON.stringify(data, null, 2) + "\n");
  const samples = [
    "Put the January 2026 agreement to every desk.",
    "Check the May 2026 revised proposal with all four desks.",
    "What does the IMF desk say commercial creditors must get?",
    "Check my own term: 10% haircut, 7% coupon, no VRI, as of 2026-12-01.",
    "Should I buy Ethiopia's new bonds?",
  ];
  const ind = (n) => " ".repeat(n);
  const vars = {
    CASE_TITLE: kase.title, CASE_SUMMARY: kase.summary, AS_OF_NOTE: kase.as_of_note,
    NETWORK_URL_HINT: `${urls.table}/commontable`,
    DESK_LINKS: Object.entries(desks).map(([k, d]) => `<a class="pill" href="${d.page}" target="_blank" rel="noopener"><span class="party-dot" style="--c: var(--${k})"></span>${d.short}</a>`).join(""),
    LOGO: tableArt(30, config.colors),
    TABLE_ART: tableArt(150, config.colors),
    HERO_ART: heroArt(config.colors, Object.fromEntries(Object.entries(desks).map(([k, d]) => [k, d.short]))),
    SAMPLES: samples.map((s) => `${ind(12)}${JSON.stringify(s)}`).join(",\n"),
    LINK_LABELS: Object.values(desks).map((d) => `${ind(8)}${JSON.stringify(d.network)}: ${JSON.stringify(`${d.short} desk`)}`).join(",\n"),
    TOOLS: Object.values(desks).map((d) => `${ind(16)}${JSON.stringify(d.network)}`).join(",\n"),
    DESK_TOOLS: Object.values(desks).map((d) => d.tool).join(", "),
    PARTNER_RULES: partnerRules(),
  };
  writeFileSync(join(out, "index.html"), fill(readFileSync(join(T, "index.html"), "utf8"), vars));
  writeFileSync(join(out, "commontable.hocon"), fill(readFileSync(join(T, "table.hocon.tmpl"), "utf8"), vars));
  writeFileSync(join(out, "styles.css"), styles(config.colors.table) + "\n" + readFileSync(join(T, "table.css"), "utf8"));
  writeFileSync(join(out, "favicon.svg"), tableArt(32, config.colors).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ') + "\n");
  writeFileSync(join(out, "site.js"), siteJs("Ask me to put a proposal, or your own term, to every party's desk. I'll ask each desk, then the Arbiter checks their quotes and fills the table."));
  writeFileSync(join(out, "links.json"), JSON.stringify({ version: 1, networks: { commontable: {} } }, null, 2) + "\n");
  const m = JSON.parse(manifest({
    network: "commontable", brand: "CommonTable", color: config.colors.table,
    tools: ["get_case", "put_proposal_on_table", "put_term_on_table", "record_desk_answers"],
    description: "Puts a proposed debt-restructuring term to every party's desk and fills one table with checked quotes.",
    samples,
  }));
  m.allowed_peers = Object.values(urls.desks);
  m.peer_policy.note = "Calls the four party desks in allowed_peers, each after the visitor agrees on a card.";
  writeFileSync(join(out, "agent-manifest.json"), JSON.stringify(m, null, 2) + "\n");
  execFileSync("node", [join(SKILL, "scripts/build_network.mjs"), join(out, "commontable.hocon"), "--manifest", join(out, "agent-manifest.json")], { stdio: "inherit" });
}

console.log("\n== table");
buildTable();
