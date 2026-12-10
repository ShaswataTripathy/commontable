// Checks a case against the live web and writes <case>/status.json:
//  - is every quote still on the page it cites?
//  - has a watched news page posted something new about the case?
//  - has a deadline passed with no outcome recorded?
// Usage: node tools/watch.mjs data/ethiopia [--report report.md]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { quotesBySource, checkSourceText, pageLinks, newFeedItems, dueMilestones, today } from "../lib/watch-core.js";
import { fetchPage, blocked } from "./source-text.mjs";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node tools/watch.mjs <case folder> [--report file]");
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const kase = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
const config = existsSync(join(dir, "watch.json")) ? JSON.parse(readFileSync(join(dir, "watch.json"), "utf8")) : { feeds: [], sources: {} };
const statusFile = join(dir, "status.json");
const before = existsSync(statusFile) ? JSON.parse(readFileSync(statusFile, "utf8")) : null;
const now = new Date().toISOString();

// ---- sources ----
const byId = quotesBySource(kase);
const sources = [];
for (const s of kase.sources) {
  const quotes = byId[s.id] || [];
  const rule = config.sources?.[s.id] || {};
  const page = await fetchPage(s.url);
  let state;
  let check = null;
  if (!page.ok) state = blocked(page) ? "blocked" : "unreachable";
  else {
    check = checkSourceText(quotes, page.text);
    state = check.missing.length ? "changed" : "ok";
  }
  // Known, explained differences are reported but don't need attention.
  const known = (rule.expect === "replaced" && state === "changed") || (rule.expect === "manual" && state !== "ok");
  sources.push({
    id: s.id, title: s.title, publisher: s.publisher, date: s.date, url: s.url,
    state, http: page.status, quotes: quotes.length, found: check?.found ?? null, missing: check?.missing ?? [],
    ...(known ? { known: rule.expect, note: rule.note } : {}),
  });
  console.log(`${state.padEnd(11)} ${known ? `(${rule.expect}) ` : ""}${s.id}: ${check ? `${check.found}/${check.total} quotes` : page.error}`);
}

// ---- feeds ----
const seenBefore = new Map((before?.new_items || []).map((n) => [n.url, n]));
const feeds = [];
const fresh = [];
for (const f of config.feeds || []) {
  const page = await fetchPage(f.url);
  if (!page.ok || !page.html) {
    feeds.push({ url: f.url, state: page.ok ? "not html" : blocked(page) ? "blocked" : "unreachable", http: page.status });
    console.log(`feed ${f.url}: ${page.error || "not html"}`);
    continue;
  }
  const items = newFeedItems(pageLinks(page.html, page.finalUrl || f.url), f, kase);
  feeds.push({ url: f.url, state: "ok", http: page.status, links_matched: items.length });
  for (const it of items) {
    const prev = seenBefore.get(it.url);
    fresh.push({ ...it, publisher: f.publisher, feed: f.url, first_seen: prev?.first_seen || now, draft: prev?.draft || null });
  }
  console.log(`feed ${f.url}: ${items.length} matching items not in the case file`);
}

// ---- deadlines ----
const due = dueMilestones(kase, today()).map((m) => ({ proposal: m.proposal, title: m.title, date: m.date, kind: m.kind, label: m.label }));

const attention = sources.filter((s) => s.state !== "ok" && !s.known);
const status = {
  case: kase.id,
  checked_at: now,
  summary: {
    sources: sources.length,
    ok: sources.filter((s) => s.state === "ok").length,
    known: sources.filter((s) => s.known).length,
    attention: attention.length,
    quotes: sources.reduce((n, s) => n + s.quotes, 0),
    quotes_live: sources.reduce((n, s) => n + (s.found ?? 0), 0),
    new_items: fresh.length,
    due: due.length,
  },
  sources,
  feeds,
  new_items: fresh,
  due,
};
writeFileSync(statusFile, JSON.stringify(status, null, 2) + "\n");

// ---- report, for the GitHub issue ----
const lines = [`Checked ${now.slice(0, 16).replace("T", " ")} UTC.`, ""];
lines.push(`**Sources:** ${status.summary.ok} of ${sources.length} still show every quote we cite (${status.summary.quotes_live} of ${status.summary.quotes} quotes found on the live pages).`);
if (attention.length) {
  lines.push("", "**Need a look**");
  for (const s of attention) lines.push(`- ${s.state}: [${s.title}](${s.url})${s.missing.length ? `, missing ${s.missing.join(", ")}` : ` (HTTP ${s.http})`}`);
}
const known = sources.filter((s) => s.known);
if (known.length) {
  lines.push("", "**Known differences**");
  for (const s of known) lines.push(`- ${s.id}: ${s.note}`);
}
if (fresh.length) {
  lines.push("", "**New statements not in the case file**");
  for (const n of fresh) lines.push(`- [${n.title}](${n.url}), first seen ${n.first_seen.slice(0, 10)}`);
}
if (due.length) {
  lines.push("", "**Dates passed with no outcome recorded**");
  for (const d of due) lines.push(`- ${d.title}: ${d.label} (${d.date})`);
}
const needs = attention.length + fresh.length + due.length;
lines.push("", needs ? `${needs} item(s) need attention.` : "Nothing needs attention.");
const report = lines.join("\n");
if (arg("--report")) writeFileSync(arg("--report"), report + "\n");
console.log(`\n${report}`);
