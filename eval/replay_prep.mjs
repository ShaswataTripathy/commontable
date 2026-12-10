// Builds the replay test: for each source, a copy of the case without that source's items,
// plus the source text. A drafter that works should put the items back.
// Usage: node eval/replay_prep.mjs data/ethiopia <out dir>
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [dir, out] = process.argv.slice(2);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const kase = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
mkdirSync(out, { recursive: true });
const cases = [];
for (const s of kase.sources) {
  const k = structuredClone(kase);
  const gone = [];
  for (const p of k.proposals) {
    p.outcome = p.outcome.filter((o) => (o.source === s.id ? (gone.push({ type: "outcome", proposal: p.id, party: o.party, result: o.result, text: o.text }), false) : true));
    p.milestones = (p.milestones || []).filter((m) => (m.source === s.id ? (gone.push({ type: "milestone", proposal: p.id, date: m.date, text: m.text }), false) : true));
  }
  for (const [key, d] of Object.entries(k.desks)) {
    for (const list of ["conditions", "unpublished"]) {
      d[list] = d[list].filter((c) => (c.source === s.id && c.kind !== "offer" ? (gone.push({ type: "condition", party: key, text: c.text }), false) : true));
    }
  }
  if (!gone.length) continue;
  const file = join(dir, "src", s.file);
  if (!existsSync(file)) continue;
  writeFileSync(join(out, `${s.id}.case.json`), JSON.stringify(k));
  writeFileSync(join(out, `${s.id}.txt`), readFileSync(file, "utf8"));
  cases.push({ id: s.id, publisher: s.publisher, date: s.date, url: s.url, title: s.title, expected: gone });
}
writeFileSync(join(out, "index.json"), JSON.stringify(cases, null, 2));
for (const f of ["watch-core.js", "quote-check.js"]) cpSync(join(ROOT, "lib", f), join(out, f));
cpSync(join(ROOT, "eval/replay_run.js"), join(out, "replay_run.js"));
console.log(`${cases.length} statements, ${cases.reduce((n, c) => n + c.expected.length, 0)} items to recover`);
