// Tests for the watcher and drafter core: dates, feed matching, and the checks a draft must pass.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  proposalStatus, dueMilestones, htmlToText, pageLinks, newFeedItems, quotesBySource,
  checkSourceText, checkDraft, applyDraft, parseDraft, quoteHasDate, sourceId,
} from "../lib/watch-core.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const kase = JSON.parse(readFileSync(join(ROOT, "data/ethiopia/case.json"), "utf8"));
// These tests use the case as it stood before the exchange offer's result was published.
kase.sources = kase.sources.filter((x) => x.date < "2026-12-01");
kase.proposals.find((p) => p.id === "p8").outcome = [];
const p8 = kase.proposals.find((p) => p.id === "p8");

test("the exchange offer reads open, then closed, then overdue as the dates pass", () => {
  assert.equal(proposalStatus(p8, "2026-12-10").state, "open");
  assert.match(proposalStatus(p8, "2026-12-11").label, /open until 11 Dec/);
  assert.equal(proposalStatus(p8, "2026-12-12").state, "closed");
  assert.equal(proposalStatus(p8, "2027-01-02").state, "overdue");
  assert.equal(proposalStatus({ ...p8, outcome: [{ party: "bondholders", result: "succeeded" }] }, "2027-01-02").state, "decided");
  assert.equal(proposalStatus({ outcome: [] }, "2027-01-02").label, "outcome pending");
});

test("passed milestones on undecided proposals are listed as due", () => {
  assert.equal(dueMilestones(kase, "2026-12-10").length, 0);
  assert.deepEqual(dueMilestones(kase, "2026-12-19").map((m) => m.kind), ["closes", "settles"]);
});

test("every milestone quote is in the case's quote list", () => {
  const all = quotesBySource(kase).mof_2026_11_25.map((q) => q.where);
  assert.ok(all.includes("p8/milestone0") && all.includes("p8/milestone2"));
});

test("html becomes text without scripts, and entities are decoded", () => {
  const t = htmlToText("<head><title>x</title></head><p>Ethiopia&rsquo;s offer &amp; terms</p><script>alert(1)</script><p>Next</p>");
  assert.equal(t, "Ethiopia’s offer & terms\nNext");
});

test("feed items match the feed's words and skip pages already cited", () => {
  const html = `<a href="/blog/launch-on-exchange-offer-and-consent-solicitation-in-respect-of-ethiopias-usd-1bn-eurobond/">Launch on exchange offer</a>
    <a href="/blog/results-of-exchange-offer-eurobond/">Results of the exchange offer for the Eurobond</a>
    <a href="/blog/climate-partnership/">Ethiopia and Denmark climate partnership</a>`;
  const links = pageLinks(html, "https://www.mofed.gov.et/blog/");
  const items = newFeedItems(links, { url: "https://www.mofed.gov.et/blog/", match: ["eurobond", "exchange offer"] }, kase);
  assert.deepEqual(items.map((i) => i.url), ["https://www.mofed.gov.et/blog/results-of-exchange-offer-eurobond/"]);
});

test("a source counts as changed when one of its quotes is gone", () => {
  const q = [{ where: "a", text: "the quick brown fox jumps over" }, { where: "b", text: "a sentence that was removed later" }];
  assert.deepEqual(checkSourceText(q, "The quick  brown fox jumps over the dog."), { total: 2, found: 1, missing: ["b"] });
});

test("dates are found in quotes in the usual formats", () => {
  assert.ok(quoteHasDate("expires at 5:00 p.m. (New York Time) on 11 December 2026", "2026-12-11"));
  assert.ok(quoteHasDate("settlement on December 18, 2026", "2026-12-18"));
  assert.ok(quoteHasDate("by Dec. 31", "2026-12-31"));
  assert.ok(!quoteHasDate("the OCC considers the AIP compliant", "2026-08-20"));
  assert.ok(!quoteHasDate("on 1 December 2026", "2026-12-11"));
});

const statement = "Ethiopia announces that holders of 91 per cent. of the outstanding principal amount of Existing Notes delivered valid Participation Instructions, so the Requisite Consents have been obtained. Settlement is expected on 18 December 2026.";

test("a draft keeps only items quoted word for word, with known ids and values", () => {
  const draft = parseDraft("Here you go:\n" + JSON.stringify({
    relevant: true, title: "Results", date: "2026-12-14",
    outcomes: [
      { proposal: "p8", party: "bondholders", result: "succeeded", text: "holders of 91 per cent. of the outstanding principal amount of Existing Notes delivered valid Participation Instructions, so the Requisite Consents have been obtained" },
      { proposal: "p8", party: "bondholders", result: "succeeded", text: "Most holders agreed to the exchange offer and it passed" },
      { proposal: "p99", party: "bondholders", result: "succeeded", text: "holders of 91 per cent. of the outstanding principal amount of Existing Notes delivered valid Participation Instructions, so the Requisite Consents have been obtained" },
      { proposal: "p8", party: "bondholders", result: "won", text: "holders of 91 per cent. of the outstanding principal amount of Existing Notes delivered valid Participation Instructions, so the Requisite Consents have been obtained" },
      { proposal: "p8", party: "imf", result: "accepted", text: "holders of 91 per cent. of the outstanding principal amount of Existing Notes delivered valid Participation Instructions, so the Requisite Consents have been obtained" },
    ],
    milestones: [
      { proposal: "p8", date: "2026-12-18", kind: "settles", label: "Settlement", text: "Settlement is expected on 18 December 2026" },
      { proposal: "p8", date: "2026-12-20", kind: "settles", label: "Settlement", text: "Settlement is expected on 18 December 2026" },
    ],
    conditions: [{ party: "nobody", topic: "x", text: "so the Requisite Consents have been obtained" }],
  }) + "\nDone.");
  const r = checkDraft(draft, kase, statement);
  assert.equal(r.accepted.length, 1);
  assert.deepEqual(r.rejected.map((x) => x.why), [
    "quote not found word for word in the statement",
    "unknown proposal p99",
    "result must be one of accepted, rejected, no agreement, succeeded, failed, withdrawn",
    "the quote does not name the imf party",
    "the quote does not contain that date",
    "unknown party nobody",
    "that date is already in the case file",
  ]);
});

test("a statement can't decide a proposal made after it", () => {
  const text = "The Official Creditor Committee rejected the proposal made by the bondholders in full.";
  const draft = { relevant: true, outcomes: [{ proposal: "p7", party: "occ", result: "rejected", text }] };
  assert.equal(checkDraft(draft, kase, text, "2026-05-27").rejected[0].why, "p7 was made after this statement");
  assert.equal(checkDraft(draft, kase, text, "2026-07-01").accepted.length, 1);
});

test("an outcome's quote must state its result", async () => {
  const { quoteStatesResult } = await import("../lib/watch-core.js");
  assert.ok(quoteStatesResult("the OCC considers that, at this stage, the AIP is compliant with the principle", "accepted"));
  assert.ok(!quoteStatesResult("informed Ethiopia that the AIP is noncompliant with the principle", "accepted"));
  assert.ok(quoteStatesResult("informed Ethiopia that the AIP is noncompliant with the principle", "rejected"));
  assert.ok(!quoteStatesResult("the Co-Chairs provided their non-objection, subject to approval by the wider committee", "accepted"));
  assert.ok(quoteStatesResult("The Parties have jointly decided to terminate the restricted discussions without reaching an agreement", "no agreement"));
  assert.ok(!quoteStatesResult("The Parties have jointly decided to terminate the restricted discussions without reaching an agreement", "rejected"));
  assert.ok(quoteStatesResult("its assessment that the AIP does not fully meet the requirements of the principle", "rejected"));
  assert.ok(quoteStatesResult("the Co-chairs of the OCC, who confirmed that in their view it satisfied the CoT principle", "accepted"));
  assert.ok(!quoteStatesResult("the committee was not satisfied with the proposal", "accepted"));
});

test("a quote already in the case file is not added twice", () => {
  const text = p8.terms[0].text;
  const r = checkDraft({ relevant: true, conditions: [{ party: "ministry", topic: "threshold", text }] }, kase, `Intro. ${text}. End.`);
  assert.equal(r.accepted.length, 0);
  assert.equal(r.rejected[0].why, "already in the case file");
});

test("a repeat with curly quotes or extra words is still a repeat", () => {
  const p7imf = kase.proposals.find((p) => p.id === "p7").outcome.find((o) => o.party === "imf").text;
  const curly = p7imf.replace(/'/g, "’") + ", and other words";
  const r = checkDraft({ relevant: true, outcomes: [{ proposal: "p7", party: "imf", result: "accepted", text: curly }] }, kase, `Intro. ${curly}. End.`, "2026-06-29");
  assert.equal(r.rejected[0]?.why, "already in the case file");
});

// Quotes from the watch's first real draft (pull request 3, 15 Dec 2026). It filed the result
// under Ethiopia, which is still dropped; filed under the bondholders it is kept.
test("the real 14 December statement: the result needs the right party, repeated dates are dropped", () => {
  const consents = "Accordingly, the Requisite Consents have been obtained and the Written Resolution has been passed.";
  const dates = [
    ["2026-12-11", "closes", "The Invitation expired at 5:00 p.m. (New York Time) on 11 December 2026 (the “ Expiration Time ”)."],
    ["2026-12-18", "settles", "Settlement is expected on 18 December 2026 (the “ Settlement Date ”), subject to satisfaction or, where permitted, waiver of the remaining Settlement Conditions."],
    ["2026-12-31", "lapses", "If settlement does not occur by 31 December 2026, the Invitation will automatically terminate and the Existing Notes will be released from Blocking."],
  ];
  const text = [consents, ...dates.map((d) => d[2])].join(" ");
  const draft = { relevant: true, outcomes: [{ proposal: "p8", party: "bondholders", result: "succeeded", text: consents }], milestones: dates.map(([date, kind, t]) => ({ proposal: "p8", date, kind, label: kind, text: t })) };
  const r = checkDraft(draft, kase, text, "2026-12-14");
  assert.deepEqual(r.accepted.map((a) => a.type), ["outcome"]);
  assert.deepEqual(r.rejected.map((x) => x.why), Array(3).fill("that date is already in the case file"));
  const asFiled = { relevant: true, outcomes: [{ proposal: "p8", party: "ministry", result: "succeeded", text: consents }] };
  assert.equal(checkDraft(asFiled, kase, text, "2026-12-14").rejected[0].why, "the quote does not name the ethiopia party");
});

test("applying a draft adds the source and items without changing the original", () => {
  const r = checkDraft({ relevant: true, outcomes: [{ proposal: "p8", party: "bondholders", result: "succeeded", text: "holders of 91 per cent. of the outstanding principal amount of Existing Notes delivered valid Participation Instructions, so the Requisite Consents have been obtained" }] }, kase, statement);
  const src = { publisher: "Ethiopia Ministry of Finance", date: "2026-12-14", title: "Results", url: "https://example.org/results" };
  const { kase: next, sourceId: id } = applyDraft(kase, src, r.accepted);
  assert.equal(id, "mof_2026_12_14");
  assert.equal(next.proposals.find((p) => p.id === "p8").outcome[0].source, id);
  assert.equal(p8.outcome.length, 0);
  assert.equal(proposalStatus(next.proposals.find((p) => p.id === "p8"), "2027-01-02").state, "decided");
  assert.equal(sourceId("Ethiopia Ministry of Finance", "2026-11-25", kase), "mof_2026_11_25_2");
});
