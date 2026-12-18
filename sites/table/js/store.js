// CommonTable state, with no page code. The React interface and the runtime's site actions
// share this one instance (both import it by the same URL).
import { CASE } from "./case-data.js";
import { Arbiter, VERDICTS } from "./arbiter.js";
import { RECORDED } from "./recorded-data.js";

export class App {
  static page = null;

  constructor() {
    this.selected = null;
    this.answers = {};
    this.version = 0;
    this.cache = {};
    this.asking = false;
    this.replayMeta = null;
    this.receipt = null;
    this.runNote = null;
    this.listeners = new Set();
    this.deskReplies = {};
    this.watchDeskReplies();
  }

  // Keeps what each desk actually replied, read from the runtime's trace (remote_call spans),
  // so record() can refuse answers no desk gave.
  watchDeskReplies() {
    if (typeof window === "undefined") return;
    const byHost = Object.fromEntries(Object.entries(CASE.desks).map(([k, d]) => [new URL(d.page).host, k]));
    const hook = () => {
      const trace = window.__nsweb?.trace;
      if (!trace) return false;
      trace.addEventListener("event", ({ detail: ev }) => {
        if (ev.kind !== "remote_call" || ev.phase !== "end" || ev.status === "error") return;
        const party = byHost[ev.peerOrigin];
        if (party) this.deskReplies[party] = Arbiter.parseReply(ev.responseText ?? ev.responsePreview);
      });
      return true;
    };
    if (!hook()) {
      const t = setInterval(() => hook() && clearInterval(t), 500);
    }
  }

  // ---- subscription for the interface ----
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn();
  }

  // ---- data ----
  get case() { return CASE; }
  deskKeys() { return Object.keys(CASE.desks); }
  proposalIds() { return CASE.proposals.map((p) => p.id); }
  // A typed term has a recording only if it is word for word the recorded example term.
  recordedFor(id) {
    return RECORDED.find((r) => r.target === id && (id !== "custom" || (r.term.text === this.selected?.text && r.term.date === this.selected?.date))) || null;
  }

  // Puts the recorded example term on the table. It is a made-up term, not a real proposal.
  selectExample() {
    const ex = RECORDED.find((r) => r.target === "custom");
    return ex ? this.setCustom(ex.term.text, ex.term.date) : { ok: false, reason: "No example is recorded." };
  }

  target() {
    if (!this.selected) return null;
    if (this.selected.kind === "custom") return { id: "custom", date: this.selected.date, title: this.recordedFor("custom") ? "Example term: not a real proposal" : "Your term", short: this.selected.text };
    const p = CASE.proposals.find((x) => x.id === this.selected.id);
    return { id: p.id, date: p.date, title: p.title, short: p.short, by: p.by };
  }

  proposal() {
    const t = this.target();
    return t ? CASE.proposals.find((p) => p.id === t.id) || null : null;
  }

  rows() {
    return this.deskKeys().map((key) => {
      const d = CASE.desks[key];
      const a = this.answers[key];
      return { party: key, short: d.short, verdict: a ? a.verdict : "no answer", ...(a || {}) };
    });
  }

  state(party) {
    const a = this.answers[party];
    if (!a) return this.asking ? "asking" : "waiting";
    return { conflict: "fail", "no conflict": "pass", "cannot decide": "open" }[a.verdict];
  }

  arbiter() {
    return Object.keys(this.answers).length ? Arbiter.combine(this.rows()) : null;
  }

  // What the agent reads. Real outcomes are left out on purpose: the desks decide.
  getState() {
    const target = this.target();
    return {
      case: CASE.title,
      rule: CASE.as_of_note,
      desks: this.deskKeys().map((k) => ({ party: k, name: CASE.desks[k].party, tool: CASE.desks[k].tool, page: CASE.desks[k].page })),
      proposals: CASE.proposals.map((p) => ({ id: p.id, date: p.date, by: p.by, title: p.title, terms: p.short })),
      selected: target,
      version: this.version,
      table: target ? { rows: this.rows().map(({ rule_text, ...r }) => r), arbiter: Arbiter.combine(this.rows()) } : null,
    };
  }

  // ---- operations (shared by the interface and the site actions) ----
  select(id) {
    if (!this.proposalIds().includes(id)) return { ok: false, reason: `Unknown proposal. Use one of: ${this.proposalIds().join(", ")}.`, field: "id" };
    this.selected = { kind: "proposal", id };
    this.reset();
    return { ok: true, selected: this.target(), version: this.version };
  }

  setCustom(text, date) {
    const t = String(text || "").trim();
    if (t.length < 5) return { ok: false, reason: "Describe the term in a few words.", field: "text" };
    if (t.length > 160) return { ok: false, reason: "Keep the term under 160 characters.", field: "text" };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return { ok: false, reason: "Give the date as YYYY-MM-DD.", field: "date" };
    this.selected = { kind: "custom", text: t, date };
    this.reset();
    return { ok: true, selected: this.target(), version: this.version };
  }

  reset() {
    this.runNote = null;
    this.answers = {};
    this.deskReplies = {};
    this.replayMeta = null;
    this.receipt = null;
    this.asking = false;
    this.version += 1;
    this.notify();
  }

  setAsking(on) {
    this.asking = on;
    if (on) this.runNote = null;
    this.notify();
  }

  // Called when a run ends without any desk answer being recorded.
  endRunWithoutAnswers(note) {
    if (!this.asking) return;
    this.asking = false;
    this.runNote = note;
    this.notify();
  }

  async conditions(key) {
    if (!this.cache[key]) {
      this.cache[key] = fetch(CASE.desks[key].conditions_url, { credentials: "omit" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    }
    return this.cache[key];
  }

  async record(targetId, answers) {
    const target = this.target();
    if (!target) return { ok: false, reason: "Nothing is selected. Pick a proposal or write a term first.", field: "target" };
    if (targetId !== target.id) return { ok: false, reason: `The table now shows ${target.id}, not ${targetId}. Read the state again.`, field: "target" };
    for (const a of answers) {
      if (!this.deskKeys().includes(a.party)) return { ok: false, reason: `Unknown party ${a.party}.`, field: "party" };
    }
    for (const a of answers) {
      // A recorded replay has no live desk calls; its answers come from a saved real run.
      const relay = this.replayMeta ? { ok: true } : Arbiter.checkRelay(a, this.deskReplies[a.party]);
      this.answers[a.party] = relay.ok
        ? Arbiter.checkAnswer(a, await this.conditions(a.party), target.date)
        : { verdict: "cannot decide", claimed: String(a.verdict || "").toLowerCase(), condition_id: a.condition_id || "", quote: a.quote || "", reason: a.reason || "", check: relay.check };
    }
    this.asking = false;
    this.runNote = null;
    await this.updateReceipt();
    this.notify();
    const rows = this.rows().map(({ rule_text, ...r }) => r);
    return { ok: true, target, rows, arbiter: Arbiter.combine(this.rows()) };
  }

  clear() {
    this.runNote = null;
    this.answers = {};
    this.replayMeta = null;
    this.receipt = null;
    this.asking = false;
    this.notify();
    return { ok: true };
  }

  // The receipt covers everything the table shows, so anyone can recompute it.
  async updateReceipt() {
    const target = this.target();
    if (!target || !Object.keys(this.answers).length) {
      this.receipt = null;
      return;
    }
    const body = {
      kind: "commontable-arbiter-receipt",
      version: 1,
      case: CASE.id,
      target,
      replay: this.replayMeta,
      rows: this.rows().map((r) => ({ party: r.party, verdict: r.verdict, claimed: r.claimed || null, condition_id: r.condition_id || null, quote: r.quote || null, check: r.check || null, source: r.source ? r.source.url : null })),
      arbiter: Arbiter.combine(this.rows()),
      rule: "An answer counts only if its quote is found word for word in the cited rule, published by the target date. Any conflict blocks; any cannot decide or missing answer leaves it open.",
    };
    const text = JSON.stringify(body, null, 2);
    let hash = "unavailable (needs a secure context)";
    if (globalThis.crypto?.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      hash = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    this.receipt = { text, hash };
  }

  // Replays a recorded live run's desk answers, one desk at a time, through the Arbiter.
  async replay() {
    const target = this.target();
    const rec = target && this.recordedFor(target.id);
    if (!rec) return;
    this.answers = {};
    this.receipt = null;
    this.replayMeta = { model: rec.model, date: rec.date };
    this.asking = true;
    this.notify();
    for (let i = 0; i < rec.answers.length; i += 1) {
      await new Promise((r) => setTimeout(r, 900));
      await this.record(target.id, [rec.answers[i]]);
      this.asking = i < rec.answers.length - 1;
      this.notify();
    }
  }
}

export { VERDICTS, Arbiter };
App.page = new App();
