// Runs in the browser on the local CommonTable site, with the visitor's saved AI setup.
// import("./replay/replay_run.js").then((m) => m.run())
import { draftPrompt, parseDraft, checkDraft } from "./watch-core.js";
import { normalise } from "./quote-check.js";

const overlap = (a, b) => {
  const x = normalise(a), y = normalise(b);
  if (x.includes(y) || y.includes(x)) return true;
  const A = new Set(x.split(" ")), B = y.split(" ");
  return B.filter((w) => A.has(w)).length / Math.max(A.size, B.length) >= 0.6;
};
// An item counts as recovered when it says the same thing, even from another sentence:
// outcomes by proposal and party, dates by proposal and date, conditions by party and wording.
const same = (got, want) => {
  if (got.type !== want.type) return false;
  if (want.type === "outcome") return got.item.proposal === want.proposal && got.item.party === want.party;
  if (want.type === "milestone") return got.item.proposal === want.proposal && got.item.date === want.date;
  return got.item.party === want.party && overlap(got.item.text, want.text);
};

export async function run({ only } = {}) {
  const byok = await import("../runtime/byok.js");
  const { LlmClient } = await import("../runtime/llm.js");
  const s = byok.loadTabByokSetup();
  const model = s.model || "deepseek/deepseek-v4-flash";
  const client = new LlmClient({ baseUrl: s.router || "https://api.otari.ai/api/v1", apiKey: s.key });
  const index = await fetch("./replay/index.json").then((r) => r.json());
  const rows = [];
  for (const c of index.filter((x) => !only || only.includes(x.id))) {
    const kase = await fetch(`./replay/${c.id}.case.json`).then((r) => r.json());
    const text = await fetch(`./replay/${c.id}.txt`).then((r) => r.text());
    let r;
    try {
      const reply = await client.chat({ model, messages: draftPrompt(kase, { publisher: c.publisher, date: c.date, url: c.url }, text) });
      r = checkDraft(parseDraft(reply.content), kase, text, c.date);
    } catch (e) {
      rows.push({ id: c.id, error: String(e.message || e) });
      continue;
    }
    const found = c.expected.filter((w) => r.accepted.some((g) => same(g, w)));
    const extra = r.accepted.filter((g) => !c.expected.some((w) => same(g, w)));
    // A wrong result on a matched outcome is the worst error: count it apart.
    const wrongResult = r.accepted.filter((g) => g.type === "outcome" && c.expected.some((w) => same(g, w) && g.item.result !== w.result));
    rows.push({
      id: c.id, expected: c.expected.length, recovered: found.length, extra: extra.length, wrong_result: wrongResult.length,
      rejected: r.rejected.length, rejected_why: r.rejected.map((x) => x.why),
      missed: c.expected.filter((w) => !found.includes(w)).map((w) => `${w.type} ${w.party || w.proposal}: ${w.text.slice(0, 70)}`),
      accepted_items: r.accepted.map((g) => g.item),
      extra_items: extra.map((g) => `${g.type} ${g.item.proposal || ""} ${g.item.party || ""} ${g.item.result || g.item.kind || g.item.topic || ""}: ${g.item.text.slice(0, 90)}`),
    });
  }
  const total = (k) => rows.reduce((n, r) => n + (r[k] || 0), 0);
  return { model, at: new Date().toISOString(), statements: rows.length, expected: total("expected"), recovered: total("recovered"), extra: total("extra"), wrong_result: total("wrong_result"), rejected: total("rejected"), rows };
}
