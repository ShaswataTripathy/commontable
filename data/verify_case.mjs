// Checks that every quote in a case file is copied exactly from its source.
// Uses the saved copy in <case>/src when there is one, otherwise the live page.
// Usage: node data/verify_case.mjs data/ethiopia [--live]
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { quotesBySource, checkSourceText } from "../lib/watch-core.js";
import { fetchPage } from "../tools/source-text.mjs";

const dir = process.argv[2];
const live = process.argv.includes("--live");
const kase = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
const sources = new Map(kase.sources.map((s) => [s.id, s]));
let bad = 0;
let count = 0;
let unchecked = 0;

for (const [id, quotes] of Object.entries(quotesBySource(kase))) {
  count += quotes.length;
  const src = sources.get(id);
  if (!src) {
    console.log(`unknown source ${id}: ${quotes.map((q) => q.where).join(", ")}`);
    bad += quotes.length;
    continue;
  }
  const file = join(dir, "src", src.file);
  let text;
  if (!live && existsSync(file)) text = readFileSync(file, "utf8");
  else {
    const page = await fetchPage(src.url);
    if (!page.ok) {
      console.log(`${id}: no saved copy and the live page answered ${page.error}; ${quotes.length} quotes not checked`);
      unchecked += quotes.length;
      continue;
    }
    text = page.text;
  }
  const r = checkSourceText(quotes, text);
  for (const where of r.missing) {
    console.log(`${where}: not found in ${src.file}: ${quotes.find((q) => q.where === where).text.slice(0, 90)}`);
    bad += 1;
  }
}
console.log(`${count} quotes, ${bad} problems${unchecked ? `, ${unchecked} not checked` : ""}`);
process.exit(bad ? 1 : 0);
