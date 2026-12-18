// Shared by the watcher, the drafter (Node) and the Updates page (browser).
// Nothing here calls a model or the network: callers pass text in.
import { quoteFound, normalise } from "./quote-check.js";

const DAY = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
export const today = () => iso(Date.now());

// ---------- milestones ----------
// A proposal can list dated milestones copied from its source, e.g.
// { date, kind: "closes" | "results" | "settles" | "lapses", label, source, text }.
// The page works out what is true today from them, so nothing says "open now" after it closed.
export function proposalStatus(p, on = today()) {
  if (p.outcome?.length) return { state: "decided", label: null };
  const ms = [...(p.milestones || [])].sort((a, b) => a.date.localeCompare(b.date));
  if (!ms.length) return { state: "pending", label: "outcome pending" };
  const closes = ms.find((m) => m.kind === "closes");
  const lapses = ms.find((m) => m.kind === "lapses");
  const next = ms.find((m) => m.date >= on);
  if (closes && on <= closes.date) return { state: "open", label: `open until ${short(closes.date)}`, next };
  if (lapses && on > lapses.date) return { state: "overdue", label: `no result recorded; end date ${short(lapses.date)} has passed`, next: null };
  if (closes) return { state: "closed", label: `closed ${short(closes.date)}; result not yet recorded`, next };
  return { state: "pending", label: "outcome pending", next };
}

function short(date) {
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

// Milestones whose date has passed on a proposal with no outcome: someone should look.
export function dueMilestones(kase, on = today()) {
  const out = [];
  for (const p of kase.proposals) {
    if (p.outcome?.length) continue;
    for (const m of p.milestones || []) if (m.date < on) out.push({ proposal: p.id, title: p.title, ...m });
  }
  return out;
}

// ---------- page text ----------
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…" };

export function htmlToText(html) {
  return String(html)
    .replace(/<(script|style|noscript|svg|head)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr|td|th|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/\n\s*/g, "\n")
    .trim();
}

// Links on a news page: [{ url, title }], absolute, de-duplicated.
export function pageLinks(html, base) {
  const seen = new Map();
  for (const m of String(html).matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let url;
    try { url = new URL(m[1], base).href; } catch { continue; }
    const title = htmlToText(m[2]).replace(/\s+/g, " ").trim();
    if (!/^https?:/.test(url) || title.length < 8) continue;
    if (!seen.has(url) || seen.get(url).length < title.length) seen.set(url, title);
  }
  return [...seen].map(([url, title]) => ({ url, title }));
}

const sameUrl = (a, b) => a.replace(/\/+$/, "").toLowerCase() === b.replace(/\/+$/, "").toLowerCase();

// New items on a feed page that match the feed's words and aren't cited yet.
export function newFeedItems(links, feed, kase) {
  const words = (feed.match || []).map((w) => w.toLowerCase());
  const known = kase.sources.map((s) => s.url);
  return links.filter(({ url, title }) => {
    const hay = `${title} ${decodeURIComponent(url).replace(/[-_/]/g, " ")}`.toLowerCase();
    return words.some((w) => hay.includes(w)) && !known.some((k) => sameUrl(k, url)) && !sameUrl(url, feed.url);
  });
}

// Every quote in the case file, grouped by source id.
export function quotesBySource(kase) {
  const by = {};
  const add = (where, item, source = item.source) => (by[source] ||= []).push({ where, text: item.text });
  for (const [key, d] of Object.entries(kase.desks)) {
    for (const c of d.conditions) add(`${key}/${c.id}`, c);
    for (const u of d.unpublished) add(`${key}/${u.id}`, u);
  }
  for (const p of kase.proposals) {
    p.terms.forEach((t, i) => add(`${p.id}/term${i}`, t));
    p.outcome.forEach((o, i) => add(`${p.id}/outcome${i}`, o));
    (p.milestones || []).forEach((m, i) => add(`${p.id}/milestone${i}`, m));
  }
  for (const t of kase.tests?.items || []) add(`tests/${t.id}`, t, kase.tests.source);
  return by;
}

// Which of a source's quotes are still on the live page.
export function checkSourceText(quotes, text) {
  const missing = quotes.filter((q) => !quoteFound(q.text, text));
  return { total: quotes.length, found: quotes.length - missing.length, missing: missing.map((q) => q.where) };
}

// ---------- drafting an update ----------
export const RESULTS = ["accepted", "rejected", "no agreement", "succeeded", "failed", "withdrawn"];
export const KINDS = ["closes", "results", "settles", "lapses"];

export function draftPrompt(kase, src, text) {
  const props = kase.proposals.map((p) => `${p.id} | ${p.date} | ${p.title} | by ${p.by} | ${p.short} | outcome so far: ${p.outcome.map((o) => `${o.party} ${o.result}`).join(", ") || "none"}`).join("\n");
  const desks = Object.entries(kase.desks).map(([k, d]) => `${k} = ${d.party}`).join("\n");
  const sys = `You update a case file on a sovereign debt restructuring. You get one new public statement. Report only what it states. Every "text" field must be copied character for character from the statement: a full sentence or a clause of at least 8 words. Never paraphrase, summarise, translate or join two passages. A script rejects any text it cannot find in the statement. If the statement has nothing new for this case, set relevant to false and leave the lists empty. Reply with JSON only.`;
  const user = `Case: ${kase.title}

Parties (use these keys):
${desks}

Proposals so far:
${props}

New statement
publisher: ${src.publisher || "unknown"}
date: ${src.date || "unknown: take it from the statement"}
url: ${src.url || "none"}
---
${text.slice(0, 24000)}
---

Reply with this JSON:
{
  "relevant": true or false,
  "summary": "one plain sentence on what is new",
  "title": "short title for this statement",
  "date": "YYYY-MM-DD the statement was issued",
  "outcomes": [{ "proposal": "an id above", "party": "a party key", "result": one of ${JSON.stringify(RESULTS)}, "text": "exact quote that states it" }],
  "milestones": [{ "proposal": "an id above", "date": "YYYY-MM-DD", "kind": one of ${JSON.stringify(KINDS)}, "label": "few words", "text": "exact quote with that date" }],
  "conditions": [{ "party": "a party key", "topic": "two to four words", "text": "exact quote of a condition that party set" }]
}
Rules:
- Report every item the statement supports. A statement often holds several outcomes and conditions; list them all.
- "party" is whose decision or condition it is, not who is mentioned. Ethiopia's own commitments belong to ministry, the official creditors' to occ, the bondholder committee's to bondholders, the IMF's to imf, even when another party's statement reports them.
- The result of a vote, offer or consent request belongs to the party that voted or accepted, not to the one that made the offer or announced it. An exchange offer or written resolution passed by holders is the bondholders' outcome.
- Match an outcome to the proposal it is about, using the dates and terms above. A statement that ends talks without agreement is "no agreement" on the proposal being discussed.
- If the statement reports a party's decision on a proposal listed above (for example that a committee found it compliant, agreed to it or rejected it, or that an offer succeeded, failed or was terminated), add an outcome for that proposal and party. Use "accepted" for compliant, agreed or approved.
- If it gives a new date for a listed proposal (a deadline, settlement, expiry), add a milestone.
- A condition needs a quote of a requirement the party itself states.
- Leave a list empty only if the statement has nothing of that kind.`;
  return [{ role: "system", content: sys }, { role: "user", content: user }];
}

export function parseDraft(reply) {
  const s = String(reply ?? "");
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("The model did not reply with JSON.");
  return JSON.parse(s.slice(start, end + 1));
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

// "11 December 2026", "December 11, 2026", "Dec. 11" and "2026-12-11" all count.
export function quoteHasDate(text, date) {
  const [y, m, d] = date.split("-").map(Number);
  const t = String(text).toLowerCase();
  if (t.includes(date)) return true;
  const mon = MONTHS[m - 1];
  return new RegExp(`\\b${d}(st|nd|rd|th)?\\s+(${mon}|${mon.slice(0, 3)}\\.?)\\b|\\b(${mon}|${mon.slice(0, 3)}\\.?)\\s+${d}\\b`).test(t);
}

// An outcome is filed under a party, so its quote must name that party. Stops a real quote
// about one party being filed as another party's decision.
const PARTY_WORDS = {
  occ: ["occ", "official creditor", "co-chair", "common framework", "official bilateral"],
  // Only holders of the notes can give the requisite consents.
  bondholders: ["ad hoc committee", "bondholder", "committee", "holders", "noteholder", "requisite consents"],
  ministry: ["ethiopia", "mof", "ministry", "government", "authorities", "parties"],
  imf: ["imf", "fund", "executive board", "staff"],
};
// The quote itself must state the result: "accepted" needs words of agreement and no refusal,
// "rejected" needs a refusal, and so on. A real quote with the wrong label fails here.
const NEG = /non-?compliant|not (fully )?compliant|not (fully )?comply|did not accept|not accept|\breject|not (fully )?meet|declin|not consistent|inconsistent|not (been )?satisf/;
const SAYS = {
  accepted: (t) => !NEG.test(t) && !/non-?objection|not object|subject to (the )?(\w+ )*approval/.test(t) && /\baccept|\bagree|agreement|\bcompliant|\bcomply|consisten(t|cy) with|approv|\bsupport|endorse|satisf(ied|ies|y)/.test(t),
  rejected: (t) => NEG.test(t),
  "no agreement": (t) => /without reaching|did not result in|terminate|no agreement|not reach|unsuccessful/.test(t),
  succeeded: (t) => !NEG.test(t) && /requisite consents have been obtained|succeed|successful|settlement (has )?occurred|became effective|has been completed/.test(t),
  failed: (t) => /\bfail|not (been )?obtained|terminat|lapse|not (been )?satisfied/.test(t),
  withdrawn: (t) => /withdr[ae]w|terminat/.test(t),
};
export const quoteStatesResult = (text, result) => !!SAYS[result]?.(normalise(text));

export function quoteNamesParty(text, party, kase) {
  const t = normalise(text);
  const words = [...(PARTY_WORDS[party] || []), ...(kase?.desks?.[party] ? [kase.desks[party].short.toLowerCase()] : [])];
  return words.some((w) => t.includes(w));
}

// Splits a draft into items that pass every check and items that don't, with the reason.
export function checkDraft(draft, kase, text, asOf = null) {
  const ids = new Set(kase.proposals.map((p) => p.id));
  const parties = new Set(Object.keys(kase.desks));
  const accepted = [];
  const rejected = [];
  const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !Number.isNaN(Date.parse(d));
  // A statement can't decide a proposal made after it. The caller's date wins over the model's.
  const statementDate = () => asOf || (isDate(draft.date) ? draft.date : null);
  const judge = (type, item, extra) => {
    const why = (!quoteFound(item.text, text) ? "quote not found word for word in the statement" : null) || (String(item.text).trim().split(/\s+/).length < 6 ? "quote too short to stand on its own" : null) || extra(item);
    (why ? rejected : accepted).push({ type, item, ...(why ? { why } : {}) });
  };
  for (const o of draft.outcomes || []) judge("outcome", o, (x) => (!ids.has(x.proposal) ? `unknown proposal ${x.proposal}` : !parties.has(x.party) ? `unknown party ${x.party}` : !RESULTS.includes(x.result) ? `result must be one of ${RESULTS.join(", ")}` : !quoteNamesParty(x.text, x.party, kase) ? `the quote does not name the ${kase.desks[x.party].short.toLowerCase()} party` : !quoteStatesResult(x.text, x.result) ? `the quote does not say "${x.result}"` : statementDate(x) && kase.proposals.find((p) => p.id === x.proposal).date > statementDate(x) ? `${x.proposal} was made after this statement` : null));
  for (const m of draft.milestones || []) judge("milestone", m, (x) => (!ids.has(x.proposal) ? `unknown proposal ${x.proposal}` : !isDate(x.date) ? "date must be YYYY-MM-DD" : !KINDS.includes(x.kind) ? `kind must be one of ${KINDS.join(", ")}` : !quoteHasDate(x.text, x.date) ? "the quote does not contain that date" : null));
  for (const c of draft.conditions || []) judge("condition", c, (x) => (!parties.has(x.party) ? `unknown party ${x.party}` : !x.topic ? "no topic" : null));
  // Drop repeats of what the case file already says.
  // Same words after normalising, or one quote inside the other, counts as a repeat.
  const have = Object.values(quotesBySource(kase)).flat().map((q) => normalise(q.text));
  // A date already recorded for the same proposal and step is a repeat, however it is worded.
  const haveDate = ({ type, item }) => type === "milestone" && (kase.proposals.find((p) => p.id === item.proposal).milestones || []).some((m) => m.date === item.date && m.kind === item.kind);
  for (let i = accepted.length - 1; i >= 0; i--) {
    if (haveDate(accepted[i])) {
      rejected.push({ ...accepted.splice(i, 1)[0], why: "that date is already in the case file" });
      continue;
    }
    const q = normalise(accepted[i].item.text);
    if (have.some((h) => h === q || (q.length > 40 && h.includes(q)) || (h.length > 40 && q.includes(h)))) rejected.push({ ...accepted.splice(i, 1)[0], why: "already in the case file" });
  }
  return { accepted, rejected, relevant: !!draft.relevant, summary: draft.summary || "", title: draft.title || "", date: isDate(draft.date) ? draft.date : null };
}

export function sourceId(publisher, date, kase) {
  const p = (publisher || "src").toLowerCase();
  const base = `${p.includes("ministry") || p.includes("mof") ? "mof" : p.includes("imf") ? "imf" : p.includes("bondholder") ? "ahg" : p.replace(/[^a-z]+/g, "").slice(0, 6) || "src"}_${(date || today()).replace(/-/g, "_")}`;
  let id = base;
  for (let n = 2; kase.sources.some((s) => s.id === id); n++) id = `${base}_${n}`;
  return id;
}

// Returns a new case object with the accepted items added. The input is not changed.
export function applyDraft(kase, src, accepted) {
  const k = structuredClone(kase);
  const id = src.id || sourceId(src.publisher, src.date, k);
  if (!k.sources.some((s) => s.id === id)) k.sources.push({ id, file: src.file || `${id}.txt`, publisher: src.publisher, date: src.date, title: src.title, url: src.url });
  for (const { type, item } of accepted) {
    if (type === "outcome") k.proposals.find((p) => p.id === item.proposal).outcome.push({ party: item.party, result: item.result, source: id, text: item.text });
    if (type === "milestone") {
      const p = k.proposals.find((x) => x.id === item.proposal);
      (p.milestones ||= []).push({ date: item.date, kind: item.kind, label: item.label || item.kind, source: id, text: item.text });
      p.milestones.sort((a, b) => a.date.localeCompare(b.date));
    }
    if (type === "condition") {
      const d = k.desks[item.party];
      const n = d.conditions.filter((c) => c.id.startsWith(`${item.party}-new`)).length + 1;
      d.conditions.push({ id: `${item.party}-new${n}-${(src.date || "").slice(0, 7)}`, topic: item.topic, source: id, text: item.text });
    }
  }
  return { kase: k, sourceId: id };
}

export const ageDays = (when, now = Date.now()) => Math.floor((now - Date.parse(when)) / DAY);
