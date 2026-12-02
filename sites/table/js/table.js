// CommonTable page: the case file, the proposals, and the table of desk answers.
import { CASE } from "./case-data.js";
import { Arbiter, VERDICTS } from "./arbiter.js";

const MARK = { "conflict": "✕", "no conflict": "✓", "cannot decide": "?", "no answer": "–" };

export class App {
  static page = null;

  constructor() {
    this.selected = null;
    this.answers = {};
    this.version = 0;
    this.cache = {};
  }

  deskKeys() { return Object.keys(CASE.desks); }
  proposalIds() { return CASE.proposals.map((p) => p.id); }

  target() {
    if (!this.selected) return null;
    if (this.selected.kind === "custom") return { id: "custom", date: this.selected.date, title: "Your term", short: this.selected.text };
    const p = CASE.proposals.find((x) => x.id === this.selected.id);
    return { id: p.id, date: p.date, title: p.title, short: p.short, by: p.by };
  }

  rows() {
    return this.deskKeys().map((key) => {
      const d = CASE.desks[key];
      const a = this.answers[key];
      return { party: key, short: d.short, verdict: a ? a.verdict : "no answer", ...(a || {}) };
    });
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

  select(id) {
    if (!this.proposalIds().includes(id)) return { ok: false, reason: `Unknown proposal. Use one of: ${this.proposalIds().join(", ")}.`, field: "id" };
    this.selected = { kind: "proposal", id };
    this.answers = {};
    this.version += 1;
    this.render();
    return { ok: true, selected: this.target(), version: this.version };
  }

  setCustom(text, date) {
    const t = String(text || "").trim();
    if (t.length < 5) return { ok: false, reason: "Describe the term in a few words.", field: "text" };
    if (t.length > 160) return { ok: false, reason: "Keep the term under 160 characters.", field: "text" };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return { ok: false, reason: "Give the date as YYYY-MM-DD.", field: "date" };
    this.selected = { kind: "custom", text: t, date };
    this.answers = {};
    this.version += 1;
    this.render();
    return { ok: true, selected: this.target(), version: this.version };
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
      this.answers[a.party] = Arbiter.checkAnswer(a, await this.conditions(a.party), target.date);
    }
    this.render();
    const rows = this.rows().map(({ rule_text, ...r }) => r);
    return { ok: true, target, rows, arbiter: Arbiter.combine(this.rows()) };
  }

  clear() {
    this.answers = {};
    this.render();
    return { ok: true };
  }

  // ---- page rendering ----
  el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  link(source, label) {
    const a = this.el("a", "", label || `${source.publisher}, ${source.date}`);
    a.href = source.url;
    a.rel = "noopener";
    return a;
  }

  renderTimeline() {
    const list = document.querySelector("#timeline");
    list.replaceChildren(...CASE.proposals.map((p) => {
      const li = this.el("li", `proposal${this.selected?.id === p.id ? " selected" : ""}`);
      const head = this.el("div", "phead");
      head.append(this.el("span", "pdate", p.date), this.el("span", "pby", p.by));
      li.append(head, this.el("h3", "", p.title), this.el("p", "pshort", p.short));
      const btn = this.el("button", "", this.selected?.id === p.id ? "Selected" : "Put on the table");
      btn.type = "button";
      btn.addEventListener("click", () => this.select(p.id));
      li.append(btn);
      return li;
    }));
  }

  renderTable() {
    const box = document.querySelector("#table-box");
    const target = this.target();
    box.hidden = !target;
    if (!target) return;
    document.querySelector("#target-title").textContent = `${target.title} · ${target.date}`;
    document.querySelector("#target-short").textContent = target.short;
    const terms = document.querySelector("#target-terms");
    terms.replaceChildren();
    const p = CASE.proposals.find((x) => x.id === target.id);
    for (const t of p ? p.terms : []) {
      const li = this.el("li");
      li.append(this.el("q", "", t.text), " ", this.link(CASE.sources[t.source]));
      terms.append(li);
    }
    const body = document.querySelector("#rows");
    body.replaceChildren(...this.rows().map((r) => {
      const tr = this.el("tr", `v-${r.verdict.replace(" ", "-")}`);
      const v = this.el("td", "verdict");
      v.append(this.el("span", "mark", MARK[r.verdict]), ` ${r.verdict}`);
      if (r.claimed) v.append(this.el("small", "claimed", `desk said ${r.claimed}`));
      const name = this.el("th", "", CASE.desks[r.party].short);
      name.scope = "row";
      const rule = this.el("td", "rule");
      if (r.quote) rule.append(this.el("q", "", r.quote));
      if (r.source) rule.append(" ", this.link(r.source));
      if (r.reason) rule.append(this.el("small", "reason", r.reason));
      const check = this.el("td", "check", r.check || "");
      const actual = this.el("td", "actual");
      for (const o of (p ? p.outcome : []).filter((x) => x.party === r.party)) {
        actual.append(this.el("strong", "", o.result), " ", this.link(CASE.sources[o.source], CASE.sources[o.source].date));
      }
      if (!actual.childNodes.length) actual.textContent = p ? "nothing public" : "";
      tr.append(name, v, rule, check, actual);
      return tr;
    }));
    const verdict = Arbiter.combine(this.rows());
    const banner = document.querySelector("#arbiter");
    banner.className = `arbiter a-${verdict.result}`;
    banner.textContent = Object.keys(this.answers).length ? verdict.text : "No desk has answered yet. Ask the assistant below to put this term to every desk.";
  }

  render() {
    this.renderTimeline();
    this.renderTable();
  }

  bind() {
    document.querySelector("#custom-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const text = document.querySelector("#custom-text");
      const date = document.querySelector("#custom-date");
      const result = this.setCustom(text.value, date.value);
      const field = result.field === "date" ? date : text;
      text.setCustomValidity("");
      date.setCustomValidity("");
      if (!result.ok) {
        field.setCustomValidity(result.reason);
        field.reportValidity();
      }
    });
    document.querySelector("#clear").addEventListener("click", () => this.clear());
  }
}

export { VERDICTS };
App.page = new App();
App.page.render();
App.page.bind();
