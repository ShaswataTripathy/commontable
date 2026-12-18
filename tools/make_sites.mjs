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
  return `${readFileSync(join(ROOT, "sites/_shared/base.css"), "utf8")}\n:root { --accent: ${color}; }\n\n${assistant}\n${readFileSync(join(ROOT, "sites/_shared/assistant-fit.css"), "utf8")}\n${readFileSync(join(ROOT, "sites/_shared/app.css"), "utf8")}`;
}

// The runtime asks the model once per step; a dropped connection lost a whole desk's answer.
function patchModelCalls(out) {
  const file = join(out, "runtime/llm.js");
  const js = readFileSync(file, "utf8");
  const call = "const resp = await fetch(`${this.baseUrl}/chat/completions`, {";
  const first = 'import { ProviderError } from "./provider-error.js";';
  if (js.split(call).length !== 2 || !js.includes(first)) throw new Error("runtime llm.js changed; update make_sites.mjs");
  writeFileSync(file, js.replace(call, call.replace("fetch(", "modelFetch(")).replace(first, `${first}\nimport { modelFetch } from "../js/model-fetch.js";`));
  cpSync(join(ROOT, "sites/_shared/model-fetch.js"), join(out, "js/model-fetch.js"));
}

function siteJs(greeting) {
  let js = readFileSync(join(SKILL, "templates/site.js"), "utf8").replace(/\r\n/g, "\n");
  const before = js;
  js = js.replace(/^import \{ App \} from "\.\/script\.js";\n/m, "");
  js = js.replace(/static GREETING = "[^"]*";/, `static GREETING = ${JSON.stringify(greeting)};`);
  js = js.replace(/static DIALOGS = \{[\s\S]*?\n  \};/, "static DIALOGS = {};");
  // Extra providers (Gemini label, xAI Grok) must load before the runtime builds its panel.
  js = js.replace('      const { boot } = await import("./runtime/index.js");', '      await import("./js/providers.js");\n      const { boot } = await import("./runtime/index.js");');
  if (!js.includes("./js/providers.js")) throw new Error("site.js template changed: providers hook not added");
  if (js === before || /TODO: one or two plain|"<irreversible_action>": \{|from "\.\/script\.js"/.test(js)) throw new Error("site.js template changed; update make_sites.mjs");
  return js;
}

// The round table: four coloured seats around one table.
function tableArt(size, colors) {
  const seats = [["occ", 50, 8], ["bondholders", 92, 50], ["ministry", 50, 92], ["imf", 8, 50]];
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="27" fill="#fff" stroke="${colors.table}" stroke-width="5"/><circle cx="50" cy="50" r="9" fill="#b8862f"/>${seats.map(([k, x, y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${colors[k]}"/>`).join("")}</svg>`;
}


// Figure 1: term -> four desks on their own sites -> Arbiter -> table.
function teaser(colors, desks, urls) {
  const keys = Object.keys(desks);
  const ys = [40, 112, 184, 256];
  const host = (k) => new URL(urls.desks[k]).host;
  const mark = { occ: ["?", "#d97706"], bondholders: ["✓", "#047857"], ministry: ["✓", "#047857"], imf: ["?", "#d97706"] };
  const deskBoxes = keys.map((k, i) => `
    <path d="M232 170 C 290 170, 300 ${ys[i] + 26}, 352 ${ys[i] + 26}" fill="none" stroke="${colors[k]}" stroke-width="2.5" stroke-dasharray="6 5"/>
    <g transform="translate(352 ${ys[i]})"><rect width="250" height="52" rx="12" fill="#fff" stroke="${colors[k]}" stroke-width="2"/><rect width="10" height="52" rx="5" fill="${colors[k]}"/>
    <circle cx="34" cy="26" r="14" fill="${colors[k]}"/><text x="34" y="31" text-anchor="middle" class="t-white"${k === "occ" ? ' style="fill:#16201c"' : ""}>${desks[k].short[0]}</text>
    <text x="58" y="23" class="t-lbl">${desks[k].short} desk</text><text x="58" y="40" class="t-sub">own site · ${host(k)}</text></g>
    <path d="M602 ${ys[i] + 26} C 640 ${ys[i] + 26}, 650 170, 690 170" fill="none" stroke="${colors[k]}" stroke-width="2.5"/>`).join("");
  const rows = keys.map((k, i) => `<g transform="translate(838 ${108 + i * 30})"><circle cx="8" cy="8" r="7" fill="${colors[k]}"/><text x="22" y="13" class="t-sub" style="fill:#16201c;font-weight:600">${desks[k].short}</text><circle cx="128" cy="8" r="9" fill="${mark[k][1]}"/><text x="128" y="12.5" text-anchor="middle" class="t-white" style="font-size:11px">${mark[k][0]}</text></g>`).join("");
  return `<svg viewBox="0 0 1000 330" role="img" aria-label="Diagram: a proposed term is sent to four party desks on separate sites; their quoted answers go to a fixed-rule Arbiter, which fills one table.">
  <defs><linearGradient id="g1" x1="0" x2="1"><stop offset="0" stop-color="#0b241e"/><stop offset=".5" stop-color="#123d32"/><stop offset="1" stop-color="#1d5747"/></linearGradient></defs>
  <g transform="translate(20 108)"><rect width="212" height="124" rx="14" fill="#f2f5f1" stroke="#123d32" stroke-width="2"/>
    <text x="18" y="30" class="t-lbl">Proposed term</text><text x="18" y="50" class="t-sub">Jan 2026 agreement, as of 2 Jan 2026</text>
    <g transform="translate(18 64)"><rect width="78" height="24" rx="12" fill="#fff" stroke="#cfd4cc"/><text x="39" y="16" text-anchor="middle" class="t-sub" style="fill:#16201c">15% haircut</text>
    <rect x="84" width="92" height="24" rx="12" fill="#fff" stroke="#cfd4cc"/><text x="130" y="16" text-anchor="middle" class="t-sub" style="fill:#16201c">6.125% coupon</text>
    <rect y="30" width="110" height="24" rx="12" fill="#fff" stroke="#cfd4cc"/><text x="55" y="46" text-anchor="middle" class="t-sub" style="fill:#16201c">VRI on exports</text></g></g>
  ${deskBoxes}
  <g transform="translate(690 120)"><rect width="120" height="100" rx="16" fill="url(#g1)"/><text x="60" y="44" text-anchor="middle" style="font-size:26px">⚖</text><text x="60" y="68" text-anchor="middle" class="t-white">Arbiter</text><text x="60" y="85" text-anchor="middle" class="t-white" style="font-size:10px;font-weight:500">fixed rules · quote check</text></g>
  <path d="M810 170 L 828 170" stroke="#123d32" stroke-width="2.5"/>
  <g><rect x="828" y="64" width="160" height="196" rx="14" fill="#fff" stroke="#cfd4cc" stroke-width="2"/><rect x="828" y="64" width="160" height="32" rx="14" fill="#fff5e0"/><text x="908" y="85" text-anchor="middle" class="t-lbl" style="fill:#a15c07">OPEN</text>${rows}<text x="908" y="246" text-anchor="middle" class="t-sub">? = rule not published</text></g>
</svg>`;
}

// Results: grouped horizontal bars, one group per test, with a legend, tips and a table view.
function resultsChart(r) {
  const series = [["strong", "Strong model (Claude Sonnet, blind run)", "var(--violet)"], ["small", "Small model (Qwen3-VL 4B)", "var(--sky)"], ["baseline", "Best simple baseline", "#a3a8b8"]];
  const groups = r.rows.map((row) => `<div class="c-group"><div class="c-label">${row.test}</div><div class="c-bars">${series.map(([k, name, c]) => `<div class="c-row" tabindex="0"><div class="c-bar" style="width:${row[k]}%;background:${c}"></div><span class="c-val">${row[k]}%</span><span class="tip">${name}: ${row[k]}%</span></div>`).join("")}</div></div>`).join("");
  const table = `<table><thead><tr><th>Test</th>${series.map(([, n]) => `<th>${n}</th>`).join("")}</tr></thead><tbody>${r.rows.map((row) => `<tr><td>${row.test}</td>${series.map(([k]) => `<td>${row[k]}%</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  return `<div class="chart"><p class="chart-title">${r.title}</p><div class="legend">${series.map(([, n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}</div>${groups}<div class="c-axis"><span></span><div><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div></div><details><summary>Show as a table</summary>${table}</details></div>`;
}

// A larger round table for the hero, with each party's seat labelled.
function heroArt(colors, names) {
  const seats = [["occ", 200, 58, "middle", 200, 30], ["bondholders", 330, 180, "start", 352, 184], ["ministry", 200, 302, "middle", 200, 340], ["imf", 70, 180, "end", 48, 184]];
  const seat = ([k, x, y, anchor, tx, ty]) => `<g><circle cx="${x}" cy="${y}" r="20" fill="${colors[k]}"/><text x="${x}" y="${y + 5}" text-anchor="middle" fill="#fff" font-family="Georgia,serif" font-size="16" font-weight="700">${names[k][0]}</text><text class="lbl" x="${tx}" y="${ty}" text-anchor="${anchor}" fill="${colors[k]}">${names[k].toUpperCase()}</text></g>`;
  return `<svg viewBox="-40 0 480 360" role="img"><defs><radialGradient id="wood" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#fffdf7"/><stop offset="1" stop-color="#efe8d8"/></radialGradient></defs><ellipse cx="200" cy="188" rx="118" ry="104" fill="#163029" opacity=".08"/><circle cx="200" cy="180" r="104" fill="url(#wood)" stroke="${colors.table}" stroke-width="6"/><circle cx="200" cy="180" r="74" fill="none" stroke="#b8862f" stroke-width="1.5" stroke-dasharray="3 6"/><g transform="translate(176 150)"><rect width="48" height="60" rx="4" fill="#fff" stroke="#163029" stroke-width="2"/><path d="M10 16h28M10 26h28M10 36h20" stroke="#b8862f" stroke-width="3" stroke-linecap="round"/><circle cx="36" cy="48" r="9" fill="#047857"/><path d="M31.5 48l3 3 5.5-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>${seats.map(seat).join("")}</svg>`;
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
  patchModelCalls(out);
  cpSync(join(ROOT, "sites/_shared/shell.js"), join(out, "js/shell.js"));
  cpSync(join(ROOT, "sites/_shared/providers.js"), join(out, "js/providers.js"));
  const network = `${key}_desk`;
  const used = new Set([...desk.conditions, ...desk.unpublished].map((c) => c.source));
  const sources = Object.fromEntries(kase.sources.filter((s) => used.has(s.id)).map((s) => [s.id, { title: s.title, publisher: s.publisher, date: s.date, url: s.url }]));
  const key_dates = kase.proposals.map((p) => ({ date: p.date, title: p.title }));
  const data = { case_id: kase.id, case_title: kase.title, party_key: key, party: desk.party, short: desk.short, about: desk.about, table_url: `${urls.table}/`, network_url: `${urls.desks[key]}/${key}_desk`, key_dates, sources, conditions: desk.conditions, unpublished: desk.unpublished };
  writeFileSync(join(out, "js/desk-data.js"), `// Generated from ${caseDir.replace(ROOT, "").replace(/\\/g, "/")}/case.json. Do not edit.\nexport const DESK = ${JSON.stringify(data, null, 2)};\n`);
  writeFileSync(join(out, "conditions.json"), JSON.stringify(data, null, 2) + "\n");
  const vars = {
    SHORT: desk.short, INITIAL: desk.short[0], PARTY: desk.party, CASE_TITLE: kase.title, ABOUT: desk.about,
    TABLE_URL: `${urls.table}/`, NETWORK: network, NETWORK_URL_HINT: `${urls.desks[key]}/${network}`,
    SAMPLES: config.samples[key].map((s) => `            ${JSON.stringify(s)}`).join(",\n"),
  };
  writeFileSync(join(out, "index.html"), fill(readFileSync(join(T, "index.html"), "utf8"), vars));
  writeFileSync(join(out, `${network}.hocon`), fill(readFileSync(join(T, "desk.hocon.tmpl"), "utf8"), vars));
  writeFileSync(join(out, "styles.css"), `${styles(config.ui?.[key] || config.colors[key])}\n${readFileSync(join(T, "desk.css"), "utf8")}`);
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
  for (const p of ["js/arbiter.js", "js/table.js", "js/spec.js", "site-actions.js", "bridge/bridge-actions.js"]) {
    mkdirSync(dirname(join(out, p)), { recursive: true });
    cpSync(join(T, p), join(out, p));
  }
  cpSync(join(ROOT, "lib/quote-check.js"), join(out, "js/quote-check.js"));
  cpSync(join(ROOT, "lib/watch-core.js"), join(out, "js/watch-core.js"));
  cpSync(join(ROOT, "sites/_shared/shell.js"), join(out, "js/shell.js"));
  cpSync(join(ROOT, "sites/_shared/providers.js"), join(out, "js/providers.js"));
  cpSync(join(SKILL, "runtime"), join(out, "runtime"), { recursive: true });
  patchModelCalls(out);
  // 90 s covers the four consent clicks plus four desk runs only with fast models.
  // Reasoning models (Kimi K2.6) need longer, so the table allows 4 minutes.
  const enginePath = join(out, "runtime/engine.js");
  const engine = readFileSync(enginePath, "utf8");
  if (!engine.includes("deadline: Date.now() + 90_000")) throw new Error("runtime deadline line changed; update make_sites.mjs");
  writeFileSync(enginePath, engine.replace("deadline: Date.now() + 90_000", "deadline: Date.now() + 240_000"));
  // Keep each desk's full reply in the trace, so the page can check relayed answers against it.
  const preview = "responsePreview: result.text.slice(0, 300),";
  const patched = readFileSync(enginePath, "utf8");
  if (!patched.includes(preview)) throw new Error("runtime remote_call line changed; update make_sites.mjs");
  writeFileSync(enginePath, patched.replace(preview, `${preview} responseText: result.text,`));
  const runnerPath = join(out, "runtime/runner.js");
  writeFileSync(runnerPath, readFileSync(runnerPath, "utf8").replace("the 90-second query deadline", "the 4-minute query deadline"));
  const desks = {};
  for (const [key, d] of Object.entries(kase.desks)) {
    const net = `${key}_desk`;
    desks[key] = { party: d.party, short: d.short, network: `${urls.desks[key]}/${net}`, tool: net, page: `${urls.desks[key]}/`, conditions_url: `${urls.desks[key]}/conditions.json` };
  }
  const sources = Object.fromEntries(kase.sources.map((s) => [s.id, { title: s.title, publisher: s.publisher, date: s.date, url: s.url }]));
  const data = { id: kase.id, title: kase.title, short_title: kase.short_title || kase.title, summary: kase.summary, as_of_note: kase.as_of_note, sources, desks, proposals: kase.proposals, tests: kase.tests || null };
  const recFile = join(caseDir, "recorded.json");
  const recorded = existsSync(recFile) ? JSON.parse(readFileSync(recFile, "utf8")) : [];
  writeFileSync(join(out, "js/recorded-data.js"), `// Recorded live runs, replayed through the same Arbiter. Do not edit.
export const RECORDED = ${JSON.stringify(recorded, null, 2)};
`);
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
    CASE_SHORT: kase.short_title || kase.title,
    DESK_MENU: Object.entries(desks).map(([k, d]) => `<a href="${d.page}"><span class="party-dot" style="--c: var(--${k})"></span><span>${d.short} desk<small>${d.party}</small></span></a>`).join(""),
    TEASER: teaser(config.colors, desks, urls),
    RESULTS: resultsChart(config.results),
    REPO: config.repo,
    HERO_ART: heroArt(config.colors, Object.fromEntries(Object.entries(desks).map(([k, d]) => [k, d.short]))),
    SAMPLES: samples.map((s) => `${ind(12)}${JSON.stringify(s)}`).join(",\n"),
    LINK_LABELS: Object.values(desks).map((d) => `${ind(8)}${JSON.stringify(d.network)}: ${JSON.stringify(`${d.short} desk`)}`).join(",\n"),
    TOOLS: Object.values(desks).map((d) => `${ind(16)}${JSON.stringify(d.network)}`).join(",\n"),
    DESK_TOOLS: Object.values(desks).map((d) => d.tool).join(", "),
    PARTNER_RULES: partnerRules(),
  };
  writeFileSync(join(out, "index.html"), fill(readFileSync(join(T, "index.html"), "utf8"), vars));
  writeFileSync(join(out, "about.html"), fill(readFileSync(join(T, "about.html"), "utf8"), vars));
  writeFileSync(join(out, "commontable.hocon"), fill(readFileSync(join(T, "table.hocon.tmpl"), "utf8"), vars));
  writeFileSync(join(out, "styles.css"), [styles(config.colors.table), readFileSync(join(T, "table.css"), "utf8"), readFileSync(join(T, "research.css"), "utf8")].join("\n"));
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

// The React desk page is the same file for every desk, so crawlers and agents that don't run
// JavaScript saw four identical pages. Give each its own title, description and plain-text conditions.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function deskStaticText(out, key) {
  const desk = kase.desks[key];
  const src = Object.fromEntries(kase.sources.map((s) => [s.id, s]));
  const item = (c) => `<li><b>${esc(c.topic)}</b>: "${esc(c.text)}" (${esc(src[c.source]?.title || c.source)}, ${esc(src[c.source]?.date || "")})${c.note ? ` ${esc(c.note)}` : ""}</li>`;
  const text = `<noscript>
    <h1>${esc(desk.party)}</h1>
    <p>Unofficial desk for ${esc(kase.title)}. ${esc(desk.about)}</p>
    <h2>Published conditions</h2>
    <ul>${desk.conditions.map(item).join("")}</ul>
    <h2>Known but not published</h2>
    <ul>${desk.unpublished.map(item).join("")}</ul>
    <p>The same data as JSON: <a href="conditions.json">conditions.json</a>. Agent network: ${esc(`${urls.desks[key]}/${key}_desk`)}. Not advice.</p>
  </noscript>`;
  const file = join(out, "index.html");
  const html = readFileSync(file, "utf8")
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(desk.short)} desk · CommonTable</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(`Unofficial desk: the ${desk.party}'s published conditions in ${kase.title}, quoted from public documents.`)}">`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, text);
  writeFileSync(file, html);
}

// ---------------- the React interface (web/dist) ----------------
// The agent files above stay as built; only the pages and their styles are replaced.
function applyReactUi() {
  const DIST = join(ROOT, "web/dist");
  if (!existsSync(join(DIST, "index.html"))) throw new Error("Build the interface first: cd web && npx vite build");
  const swap = (out, pages) => {
    for (const f of ["styles.css", "about.html", "js/table.js", "js/spec.js", "js/shell.js", "js/desk.js"]) rmSync(join(out, f), { force: true });
    rmSync(join(out, "app"), { recursive: true, force: true });
    cpSync(join(DIST, "app"), join(out, "app"), { recursive: true });
    for (const [from, to] of pages) cpSync(join(DIST, from), join(out, to));
  };
  const table = join(OUT, "table");
  swap(table, [["index.html", "index.html"], ["workbench.html", "workbench.html"], ["about.html", "about.html"], ["settings.html", "settings.html"], ["updates.html", "updates.html"]]);
  // The Updates page checks drafts against the full case file, and shows the watcher's status.
  cpSync(join(caseDir, "case.json"), join(table, "case-file.json"));
  for (const f of ["status.json", "watch.json"]) if (existsSync(join(caseDir, f))) cpSync(join(caseDir, f), join(table, f));
  cpSync(join(ROOT, "sites/table/js/store.js"), join(table, "js/store.js"));
  for (const key of Object.keys(kase.desks)) {
    const out = join(OUT, `desk-${key}`);
    swap(out, [["desk.html", "index.html"], ["settings.html", "settings.html"]]);
    deskStaticText(out, key);
  }
  console.log("React interface applied to all sites");
}
applyReactUi();

// Same headers serve_all.mjs sends, for static hosts that read a _headers file (Cloudflare Pages, Netlify).
const PUBLIC_FILES = ["/agent-manifest.json", "/links.json", "/agent-mcp.json", "/*.network.json", "/conditions.json", "/case.json", "/case-file.json", "/status.json", "/watch.json", "/.well-known/*"];
const headers = [
  ...PUBLIC_FILES.map((p) => `${p}\n  Access-Control-Allow-Origin: *\n`),
  "/runtime/sandbox-worker.js\n  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'\n",
].join("\n");
// Pages get a CSP: code, styles and fonts only from this origin; model calls to any https address
// (the visitor may name their own provider); frames only for this site's own allowed peers.
const csp = (peers) => [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'",
  "connect-src 'self' https: http://localhost:* http://127.0.0.1:*", `frame-src 'self' ${peers.join(" ")}`.trim(), "worker-src 'self'",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join("; ");
const PAGES = ["/", "/index.html", "/workbench", "/workbench.html", "/about", "/about.html", "/settings", "/settings.html", "/updates", "/updates.html", "/bridge/action-bridge", "/bridge/action-bridge.html"];
for (const dir of ["table", ...Object.keys(kase.desks).map((k) => `desk-${k}`)]) {
  const peers = JSON.parse(readFileSync(join(OUT, dir, "agent-manifest.json"), "utf8")).allowed_peers || [];
  const pageRules = PAGES.map((p) => `${p}\n  Content-Security-Policy: ${csp(peers)}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
  writeFileSync(join(OUT, dir, "_headers"), [headers, ...pageRules].join("\n"));
}
