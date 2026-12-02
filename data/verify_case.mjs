// Checks that every quote in a case file is copied exactly from its saved source.
// Usage: node data/verify_case.mjs data/ethiopia
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { quoteFound } from "../lib/quote-check.js";

const dir = process.argv[2];
const kase = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
const sources = new Map(kase.sources.map((s) => [s.id, s]));
const text = new Map();
let bad = 0;
let count = 0;

function check(where, item) {
  count += 1;
  const src = sources.get(item.source);
  if (!src) {
    console.log(`${where}: unknown source ${item.source}`);
    bad += 1;
    return;
  }
  if (!text.has(src.id)) text.set(src.id, readFileSync(join(dir, "src", src.file), "utf8"));
  if (!quoteFound(item.text, text.get(src.id))) {
    console.log(`${where}: not found in ${src.file}: ${item.text.slice(0, 90)}`);
    bad += 1;
  }
}

for (const [key, desk] of Object.entries(kase.desks)) {
  for (const c of desk.conditions) check(`${key}/${c.id}`, c);
  for (const u of desk.unpublished) check(`${key}/${u.id}`, u);
}
for (const p of kase.proposals) {
  p.terms.forEach((t, i) => check(`${p.id}/term${i}`, t));
  p.outcome.forEach((o, i) => check(`${p.id}/outcome${i}`, o));
}
for (const t of kase.tests?.items || []) check(`tests/${t.id}`, { source: kase.tests.source, text: t.text });
console.log(`${count} quotes, ${bad} problems`);
process.exit(bad ? 1 : 0);
