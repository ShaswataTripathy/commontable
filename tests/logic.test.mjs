// Logic tests for the parts the honesty claims rest on. Run after a local build:
//   node tools/make_sites.mjs local && node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const B = join(ROOT, "build/local");
const imp = (p) => import(pathToFileURL(join(B, p)).href);
const json = (p) => JSON.parse(readFileSync(join(B, p), "utf8"));

const { Arbiter } = await imp("table/js/arbiter.js");
const { quoteFound } = await imp("table/js/quote-check.js");
const occ = json("desk-occ/conditions.json");
const ahg = json("desk-bondholders/conditions.json");

// The store fetches each desk's conditions.json; serve them from the build.
const files = { 8081: "desk-occ", 8082: "desk-bondholders", 8083: "desk-ministry", 8084: "desk-imf" };
globalThis.fetch = async (url) => {
  const u = new URL(url);
  const dir = files[u.port];
  if (!dir) return { ok: false, json: async () => null };
  return { ok: true, json: async () => json(`${dir}${u.pathname}`) };
};
const { App } = await imp("table/js/store.js");

test("quote check ignores case, spacing and curly quotes, and refuses short or partial quotes", () => {
  assert.ok(quoteFound("The  OCC subsequently STRESSED", "the OCC subsequently stressed that"));
  assert.ok(quoteFound("“not conducive to the use of a VRI.”", "is not conducive to the use of a VRI."));
  assert.equal(quoteFound("of a VRI", "the use of a VRI"), false, "quotes under 12 characters do not count");
  assert.equal(quoteFound("not conducive to the use of a GDP warrant", "not conducive to the use of a VRI"), false);
});

test("a verified quote keeps the desk's verdict", () => {
  const r = Arbiter.checkAnswer({ verdict: "no conflict", condition_id: "occ-vri", quote: "the fast-evolving macroeconomic environment is not conducive to the use of a VRI" }, occ, "2026-05-27");
  assert.equal(r.verdict, "no conflict");
  assert.equal(r.check, "quote verified");
  assert.equal(r.claimed, undefined);
});

test("a tampered quote, a wrong id, a late rule and an invalid verdict all become cannot decide", () => {
  const cases = [
    [{ verdict: "conflict", condition_id: "ahg-final", quote: "US$850 million (20% haircut to original" }, ahg, "2026-05-27", "quote not found in the cited rule"],
    [{ verdict: "conflict", condition_id: "occ-principle", quote: "whatever text here" }, ahg, "2026-05-27", 'no condition "occ-principle" on this desk'],
    [{ verdict: "conflict", condition_id: "occ-vri", quote: "the fast-evolving macroeconomic environment is not conducive to the use of a VRI" }, occ, "2026-01-02", "cited rule was published 2026-05-27, after the proposal"],
    [{ verdict: "maybe", condition_id: "occ-vri", quote: "x" }, occ, "2026-05-27", "no valid verdict"],
  ];
  for (const [answer, conds, asOf, check] of cases) {
    const r = Arbiter.checkAnswer(answer, conds, asOf);
    assert.equal(r.verdict, "cannot decide", check);
    assert.equal(r.check, check);
  }
});

test("an unpublished rule supports only cannot decide, whatever its source date", () => {
  const quote = "the recent completion of the signing of the Official Creditor Committee Memorandum of Understanding";
  const ok = Arbiter.checkAnswer({ verdict: "cannot decide", condition_id: "occ-mou", quote }, occ, "2026-01-02");
  assert.equal(ok.verdict, "cannot decide");
  assert.equal(ok.check, "quote verified (rule not published)");
  assert.equal(ok.claimed, undefined);
  const bad = Arbiter.checkAnswer({ verdict: "conflict", condition_id: "occ-mou", quote }, occ, "2026-01-02");
  assert.equal(bad.verdict, "cannot decide");
  assert.equal(bad.claimed, "conflict");
});

test("unreadable desk conditions mean cannot decide", () => {
  const r = Arbiter.checkAnswer({ verdict: "conflict", condition_id: "occ-vri", quote: "abc def ghi jkl" }, null, "2026-05-27");
  assert.equal(r.verdict, "cannot decide");
});

test("the combine rule: any conflict blocks, any open or silent desk leaves it open, else clear", () => {
  const row = (short, verdict) => ({ short, verdict });
  assert.equal(Arbiter.combine([row("A", "conflict"), row("B", "no conflict")]).result, "blocked");
  assert.equal(Arbiter.combine([row("A", "cannot decide"), row("B", "no conflict")]).result, "open");
  assert.equal(Arbiter.combine([row("A", "no answer"), row("B", "no conflict")]).result, "open");
  assert.equal(Arbiter.combine([row("A", "no conflict"), row("B", "no conflict")]).result, "clear");
});

test("store: select, custom term checks, stale target refusal, record and receipt", async () => {
  const s = App.page;
  assert.equal(s.select("nope").ok, false);
  assert.equal(s.select("p6").ok, true);
  assert.equal(s.setCustom("abc", "2026-01-01").ok, false);
  assert.equal(s.setCustom("A valid term here", "01-01-2026").ok, false);
  assert.equal(s.select("p6").ok, true);
  const stale = await s.record("p5", [{ party: "occ", verdict: "no conflict" }]);
  assert.equal(stale.ok, false);
  const invented = await s.record("p6", [{ party: "occ", verdict: "no conflict", condition_id: "occ-vri", quote: "the fast-evolving macroeconomic environment is not conducive to the use of a VRI", reason: "x" }]);
  assert.equal(invented.rows.find((x) => x.party === "occ").check, "no reply from this desk was seen in this run");
  s.deskReplies.occ = { verdict: "no conflict", condition_id: "occ-vri" }; // as the trace would record it
  const r = await s.record("p6", [{ party: "occ", verdict: "no conflict", condition_id: "occ-vri", quote: "the fast-evolving macroeconomic environment is not conducive to the use of a VRI", reason: "no VRI" }]);
  assert.equal(r.ok, true);
  assert.equal(r.rows.find((x) => x.party === "occ").check, "quote verified");
  assert.equal(r.arbiter.result, "open", "three desks have not answered");
  assert.match(s.receipt.hash, /^[0-9a-f]{64}$/);
  // The agent's view must not include real outcomes, so the desks decide.
  assert.equal(JSON.stringify(s.getState()).includes("rejected"), false);
});

test("desk: conditions are filtered by publication date", async () => {
  const { DeskCore } = await imp("desk-occ/js/desk-core.js");
  const before = DeskCore.conditionsAsOf("2026-01-02", "");
  const after = DeskCore.conditionsAsOf("2026-08-20", "");
  assert.equal(before.conditions.length, 0, "nothing the official creditors published was public by 2 Jan 2026");
  assert.equal(after.conditions.length, 4);
  assert.equal(before.published_later, 4);
  assert.equal(DeskCore.conditionsAsOf("2026/01/02", "").ok, false);
});

test("site actions register, with the manifest's tool names, on both kinds of site", async () => {
  for (const site of ["table", "desk-occ"]) {
    const names = [];
    const { registerActions } = await imp(`${site}/site-actions.js`);
    registerActions({ register: (d) => names.push(d.name) });
    const manifest = json(`${site}/agent-manifest.json`);
    assert.deepEqual(names.sort(), [...manifest.actions.agentTools].sort(), site);
  }
  const shared = [];
  const bridge = await imp("desk-occ/bridge/bridge-actions.js");
  bridge.registerActions({ register: (d) => shared.push(d) });
  assert.equal(shared.length, 1);
  assert.equal(shared[0].effect, "read");
  assert.deepEqual(shared[0].callerOrigins, ["*"]);
});

test("a placeholder rule id like none counts as no rule cited", () => {
  const r = Arbiter.checkAnswer({ verdict: "cannot decide", condition_id: "none", quote: "none", reason: "x" }, { conditions: [], unpublished: [] }, "2026-06-29");
  assert.equal(r.verdict, "cannot decide");
  assert.equal(r.check, "no rule cited");
  assert.equal(r.condition_id, "");
});

test("a conflict resting on a party's own negotiating offer becomes cannot decide", () => {
  const offer = ahg.conditions.find((c) => c.id === "ahg-final-vri");
  assert.equal(offer.kind, "offer");
  const quote = offer.text.split(" ").slice(2, 14).join(" ");
  const r = Arbiter.checkAnswer({ verdict: "conflict", condition_id: offer.id, quote, reason: "x" }, ahg, "2026-12-01");
  assert.equal(r.verdict, "cannot decide");
  assert.equal(r.claimed, "conflict");
  assert.equal(r.check, "cited text is a negotiating offer, not a limit");
  const ok = Arbiter.checkAnswer({ verdict: "no conflict", condition_id: offer.id, quote, reason: "x" }, ahg, "2026-12-01");
  assert.equal(ok.check, "quote verified");
});

test("every recorded run replays through today's Arbiter, and the example term is blocked by a real quote", async () => {
  const runs = JSON.parse(readFileSync(join(ROOT, "data/ethiopia/recorded.json"), "utf8"));
  const c = JSON.parse(readFileSync(join(B, "table/case.json"), "utf8"));
  const replay = (r) => r.answers.map((a) => ({ party: a.party, short: c.desks[a.party].short, ...Arbiter.checkAnswer(a, JSON.parse(readFileSync(join(B, `desk-${a.party}/conditions.json`), "utf8")), r.term?.date || c.proposals.find((p) => p.id === r.target).date) }));
  for (const r of runs) {
    assert.equal(r.answers.length, 4, r.target);
    for (const row of replay(r)) assert.equal(row.claimed, undefined, `${r.target} ${row.party}: ${row.check}`);
  }
  const example = replay(runs.find((r) => r.target === "custom"));
  assert.deepEqual(Arbiter.combine(example).blocked, ["Official creditors"]);
  assert.equal(example.find((r) => r.party === "occ").check, "quote verified");
});

test("a desk that thinks aloud is read from its final answer", () => {
  const text = "Verdict: CONFLICT? Condition: if the warrant is a VRI, maybe.\nLet me check again.\n\nVerdict: CANNOT DECIDE\nCondition: occ-weighting\nQuote: none\nReason: x";
  assert.deepEqual(Arbiter.parseReply(text), { verdict: "cannot decide", condition_id: "occ-weighting" });
  assert.deepEqual(Arbiter.parseReply("The Condition: if it applies.\n**Verdict:** NO CONFLICT\n**Condition:** occ-warrant\nQuote: y"), { verdict: "no conflict", condition_id: "occ-warrant" });
});

test("a model request is tried again only for a dropped connection or a busy provider", async () => {
  const { modelFetch } = await import("../sites/_shared/model-fetch.js");
  const real = globalThis.fetch;
  const play = async (steps, options = {}) => {
    let n = 0;
    globalThis.fetch = async () => { const s = steps[n++]; if (s instanceof Error) throw s; return new Response("x", { status: s }); };
    try { return { status: (await modelFetch("https://x", options, [0, 0])).status, n }; } catch (e) { return { error: e.name, n }; }
  };
  try {
    assert.deepEqual(await play([new TypeError("Failed to fetch"), 200]), { status: 200, n: 2 });
    assert.deepEqual(await play([503, 429, 200]), { status: 200, n: 3 });
    assert.deepEqual(await play([503, 503, 503]), { status: 503, n: 3 });
    assert.deepEqual(await play([401]), { status: 401, n: 1 });
    assert.deepEqual(await play([new TypeError("a"), new TypeError("b"), new TypeError("c")]), { error: "TypeError", n: 3 });
    const stopped = AbortSignal.abort();
    assert.equal((await play([new DOMException("stop", "AbortError"), 200], { signal: stopped })).n, 1);
  } finally { globalThis.fetch = real; }
});

test("an answer counts only if the desk really gave it in this run", () => {
  const reply = Arbiter.parseReply("**Verdict:** CONFLICT\nCondition: occ-vri\nQuote: the fast-evolving macroeconomic environment\nReason: x");
  assert.deepEqual(reply, { verdict: "conflict", condition_id: "occ-vri" });
  assert.equal(Arbiter.checkRelay({ verdict: "conflict", condition_id: "occ-vri" }, reply).ok, true);
  assert.equal(Arbiter.checkRelay({ verdict: "no conflict", condition_id: "occ-vri" }, reply).ok, false);
  assert.equal(Arbiter.checkRelay({ verdict: "conflict", condition_id: "occ-principle" }, reply).ok, false);
  assert.equal(Arbiter.checkRelay({ verdict: "no conflict", condition_id: "occ-vri" }, null).check, "no reply from this desk was seen in this run");
  assert.equal(Arbiter.checkRelay({ verdict: "conflict" }, Arbiter.parseReply("I looked at the rules and think it is fine.")).ok, false, "a reply with no verdict counts for nothing");
  const none = Arbiter.parseReply("Verdict: CANNOT DECIDE\nCondition: none\nQuote: none");
  assert.equal(Arbiter.checkRelay({ verdict: "cannot decide", condition_id: "none" }, none).ok, true);
});
