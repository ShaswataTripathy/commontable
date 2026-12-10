// Drafts case-file updates from new statements. A model proposes; the quote check decides.
// Only items whose quote is found word for word in the statement are written.
// Usage:
//   node tools/draft.mjs data/ethiopia                 drafts every new item in status.json
//   node tools/draft.mjs data/ethiopia --url <page>    drafts one page
//   options: --dry (write nothing)  --report draft.md
// Model: any OpenAI-compatible API. LLM_API_KEY, LLM_BASE_URL (default Otari), LLM_MODEL.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { draftPrompt, parseDraft, checkDraft, applyDraft, sourceId } from "../lib/watch-core.js";
import { fetchPage } from "./source-text.mjs";

const dir = process.argv[2];
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const dry = process.argv.includes("--dry");
const BASE = (process.env.LLM_BASE_URL || "https://api.otari.ai/api/v1").replace(/\/$/, "");
const MODEL = process.env.LLM_MODEL || "deepseek/deepseek-v4-flash";
const KEY = (process.env.LLM_API_KEY || "").trim();
if (!KEY && !/localhost|127\.0\.0\.1/.test(BASE)) throw new Error("Set LLM_API_KEY (or LLM_BASE_URL to a local model).");

const caseFile = join(dir, "case.json");
const statusFile = join(dir, "status.json");
let kase = JSON.parse(readFileSync(caseFile, "utf8"));
const status = existsSync(statusFile) ? JSON.parse(readFileSync(statusFile, "utf8")) : null;

// Busy or rate-limited providers get four more tries, 10 s to 80 s apart.
async function ask(messages) {
  for (let i = 0; ; i++) {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(KEY ? { authorization: `Bearer ${KEY}` } : {}) },
      body: JSON.stringify({ model: MODEL, messages, temperature: 0, stream: false }),
      signal: AbortSignal.timeout(300000),
    });
    if (res.ok) return (await res.json()).choices?.[0]?.message?.content ?? "";
    const body = (await res.text()).slice(0, 200);
    if (i < 4 && (res.status === 429 || res.status >= 500)) {
      console.log(`  model HTTP ${res.status}, retrying in ${10 * 2 ** i}s`);
      await new Promise((r) => setTimeout(r, 10000 * 2 ** i));
      continue;
    }
    throw new Error(`model HTTP ${res.status}: ${body}`);
  }
}

const items = arg("--url")
  ? [{ url: arg("--url"), title: arg("--title") || "", publisher: arg("--publisher") || "", first_seen: new Date().toISOString() }]
  : (status?.new_items || []).filter((n) => !n.draft);
if (!items.length) console.log("No new statements to draft.");

const report = [];
for (const it of items) {
  console.log(`\n== ${it.title || it.url}`);
  const page = await fetchPage(it.url);
  if (!page.ok) {
    console.log(`  could not read it: ${page.error}`);
    report.push(`### [${it.title || it.url}](${it.url})\nCould not read the page (${page.error}).`);
    continue;
  }
  // A page the case already cites keeps its id, publisher and date.
  const norm = (u) => u.replace(/\/+$/, "").toLowerCase();
  const known = kase.sources.find((s) => norm(s.url) === norm(it.url));
  const src = known ? { ...known } : { url: it.url, publisher: it.publisher || "unknown", date: null, title: it.title };
  let draft;
  try {
    const raw = await ask(draftPrompt(kase, src, page.text));
    if (process.argv.includes("--debug")) console.log(raw);
    draft = parseDraft(raw);
  } catch (e) {
    console.log(`  model failed: ${e.message}`);
    report.push(`### [${it.title || it.url}](${it.url})\nThe model failed: ${e.message}`);
    process.exitCode = 1;
    continue;
  }
  const r = checkDraft(draft, kase, page.text, src.date);
  if (!known) {
    src.date = r.date || it.first_seen.slice(0, 10);
    src.title = r.title || it.title || it.url;
    src.id = sourceId(src.publisher, src.date, kase);
    src.file = `${src.id}.txt`;
  }
  console.log(`  relevant: ${r.relevant}; ${r.accepted.length} passed the quote check, ${r.rejected.length} rejected`);
  for (const a of r.accepted) console.log(`  + ${a.type} ${a.item.proposal || a.item.party}: ${a.item.text.slice(0, 100)}`);
  for (const x of r.rejected) console.log(`  - ${x.type}: ${x.why}: ${String(x.item.text).slice(0, 80)}`);

  const lines = [`### [${src.title}](${src.url})`, `${src.publisher}, ${src.date}. ${r.summary}`, ""];
  if (r.accepted.length) {
    lines.push("Added (each quote found word for word in the statement):");
    for (const a of r.accepted) lines.push(`- **${a.type}** ${[a.item.proposal, a.item.party, a.item.result, a.item.kind, a.item.date, a.item.topic].filter(Boolean).join(" · ")}: "${a.item.text}"`);
  } else lines.push("Nothing added.");
  if (r.rejected.length) {
    lines.push("", "Rejected by the checks:");
    for (const x of r.rejected) lines.push(`- ${x.type}: ${x.why}. "${String(x.item.text).slice(0, 160)}"`);
  }
  report.push(lines.join("\n"));

  if (r.accepted.length && r.relevant && !dry) {
    kase = applyDraft(kase, src, r.accepted).kase;
    mkdirSync(join(dir, "src"), { recursive: true });
    if (!known) writeFileSync(join(dir, "src", src.file), `${src.title}\n${src.url}\nSaved ${new Date().toISOString().slice(0, 10)} by tools/draft.mjs\n\n${page.text}\n`);
  }
  it.draft = { at: new Date().toISOString(), model: MODEL, added: r.accepted.length, rejected: r.rejected.length, relevant: r.relevant };
}

if (!dry && items.length) {
  writeFileSync(caseFile, JSON.stringify(kase, null, 2) + "\n");
  if (status && !arg("--url")) writeFileSync(statusFile, JSON.stringify(status, null, 2) + "\n");
}
const out = report.join("\n\n");
if (arg("--report")) writeFileSync(arg("--report"), out + "\n");
