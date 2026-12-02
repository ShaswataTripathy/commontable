// CommonTable page: the case file, the proposals, and the table of desk answers.
import { CASE } from "./case-data.js";
import { Arbiter, VERDICTS } from "./arbiter.js";
import { RECORDED } from "./recorded-data.js";

const MARK = { "conflict": "✕", "no conflict": "✓", "cannot decide": "?", "no answer": "–" };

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
    this.replayMeta = null;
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
    this.replayMeta = null;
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
    this.asking = false;
    this.render();
    this.updateReceipt();
    const rows = this.rows().map(({ rule_text, ...r }) => r);
    return { ok: true, target, rows, arbiter: Arbiter.combine(this.rows()) };
  }

  clear() {
    this.answers = {};
    this.replayMeta = null;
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

  static fmt(date) {
    const d = new Date(`${date}T00:00:00Z`);
    return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }

  link(source, label) {
    const a = this.el("a", "src", label || `${source.publisher} · ${App.fmt(source.date)}`);
    a.href = source.url;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  }

  renderTimeline() {
    const list = document.querySelector("#timeline");
    list.replaceChildren(...CASE.proposals.map((p) => {
      const li = this.el("li");
      const b = this.el("button", "node");
      b.type = "button";
      b.setAttribute("aria-pressed", String(this.selected?.id === p.id));
      b.append(this.el("span", "n-date", App.fmt(p.date)), this.el("span", "n-title", p.title), this.el("span", "n-by", `by ${p.by}`));
      const out = this.el("span", "n-out");
      for (const o of p.outcome) out.append(this.el("span", `mini ${o.result.replace(" ", "-")}`, `${CASE.desks[o.party].short}: ${o.result}`));
      if (!p.outcome.length) out.append(this.el("span", "mini pending", "outcome pending"));
      b.append(out);
      b.addEventListener("click", () => {
        this.select(p.id);
        document.querySelector("#board").scrollIntoView({ behavior: "smooth", block: "start" });
      });
      li.append(b);
      return li;
    }));
  }

  seat(r, proposal) {
    const d = CASE.desks[r.party];
    const s = this.el("article", "seat");
    s.style.setProperty("--c", `var(--${r.party})`);
    s.dataset.party = r.party;
    const head = this.el("div", "seat-head");
    const who = this.el("div", "who");
    const a = this.el("a", "", d.short);
    a.href = d.page;
    a.target = "_blank";
    a.rel = "noopener";
    who.append(a, this.el("small", "", `${d.party} · desk`));
    head.append(this.el("span", "avatar", d.short[0]), who);
    const v = this.el("span", `verdict v-${r.verdict.replace(" ", "-")}`);
    v.append(this.el("span", "ic", MARK[r.verdict]), { "no answer": "Waiting for the desk", "cannot decide": "Can't decide", "no conflict": "No conflict", conflict: "Conflict" }[r.verdict]);
    s.append(head, v);
    if (r.claimed) s.append(this.el("span", "claimed", `The desk said "${r.claimed}", but the Arbiter could not verify it.`));
    if (r.verdict === "no answer") {
      s.append(this.el("p", "waiting", "Not asked yet."));
    } else {
      const rule = this.el("div", "rule");
      if (r.quote) rule.append(this.el("p", "quote", r.quote));
      if (r.source) rule.append(this.link(r.source));
      if (r.reason) rule.append(this.el("p", "reason", r.reason));
      s.append(rule);
      const ok = r.check === "quote verified";
      s.append(this.el("span", `check ${ok ? "good" : r.check === "no rule cited" ? "none" : "badq"}`, ok ? "✓ Quote verified" : r.check ? `✕ ${r.check}` : ""));
    }
    if (proposal) {
      const actual = this.el("div", "actual");
      actual.append(this.el("span", "kicker", "What happened"));
      const outs = proposal.outcome.filter((o) => o.party === r.party);
      for (const o of outs) actual.append(this.el("span", `mini ${o.result.replace(" ", "-")}`, o.result), this.link(CASE.sources[o.source], App.fmt(CASE.sources[o.source].date)));
      if (!outs.length) actual.append(this.el("span", "", "nothing public"));
      s.append(actual);
    }
    return s;
  }

  renderBoard() {
    const target = this.target();
    document.querySelector("#board-empty").hidden = !!target;
    document.querySelector("#board-full").hidden = !target;
    if (!target) return;
    const p = CASE.proposals.find((x) => x.id === target.id);
    document.querySelector("#target-title").textContent = target.title;
    document.querySelector("#target-date").textContent = `judged as of ${App.fmt(target.date)}`;
    document.querySelector("#target-chips").replaceChildren(...target.short.split(/,\s*|;\s*/).filter(Boolean).map((t) => this.el("span", "chip", t)));
    const terms = document.querySelector("#target-terms");
    terms.replaceChildren(...(p ? p.terms : []).map((t) => {
      const li = this.el("li");
      li.append(this.el("p", "quote", t.text), this.link(CASE.sources[t.source]));
      return li;
    }));
    document.querySelector(".terms-box").hidden = !p;
    document.querySelector("#seats").replaceChildren(...this.rows().map((r) => this.seat(r, p)));
    const verdict = Arbiter.combine(this.rows());
    const banner = document.querySelector("#arbiter");
    const answered = Object.keys(this.answers).length > 0;
    banner.className = `arbiter ${answered ? `a-${verdict.result}` : ""}`;
    banner.replaceChildren(this.el("b", "", answered ? `Arbiter: ${verdict.result}` : "Arbiter"), answered ? verdict.text.replace(/^\w+: /, "") : "Waiting for the desks. Select \"Ask every desk\", or ask in the chat.");
  }

  render() {
    this.renderTimeline();
    this.renderBoard();
    if (this.target()) {
      this.renderTests();
      this.renderTopo();
      const rec = RECORDED.find((r) => r.target === this.target().id);
      document.querySelector("#replay").hidden = !rec;
      const note = document.querySelector("#replay-note");
      note.hidden = !this.replayMeta;
      note.textContent = this.replayMeta ? `Replay of a recorded run: ${this.replayMeta.model}, ${App.fmt(this.replayMeta.date)}. The desks' answers go through the same Arbiter as a live run.` : "";
      if (!Object.keys(this.answers).length) document.querySelector("#receipt").hidden = true;
    }
  }

  state(party) {
    const a = this.answers[party];
    if (!a) return this.asking ? "asking" : "waiting";
    return { conflict: "fail", "no conflict": "pass", "cannot decide": "open" }[a.verdict];
  }

  renderTests() {
    const tests = CASE.tests;
    const box = document.querySelector("#tests");
    document.querySelector("#tests-intro").textContent = tests ? tests.intro : "";
    if (!tests) {
      box.replaceChildren();
      return;
    }
    const words = { pass: "Pass", fail: "Fail", open: "Open", waiting: "Waiting", asking: "Asking…" };
    const icons = { pass: "✓", fail: "✕", open: "?", waiting: "·", asking: "…" };
    box.replaceChildren(...tests.items.map((t) => {
      const st = this.state(t.desk);
      const g = this.el("article", `gauge g-${st}`);
      const ring = this.el("div", "ring");
      ring.append(this.el("span", "", icons[st]));
      const body = this.el("div", "g-body");
      body.append(this.el("p", "g-label", t.label), this.el("p", "g-word", `${words[st]} · ${CASE.desks[t.desk].short} desk`), this.el("p", "quote g-quote", t.text));
      g.append(ring, body);
      return g;
    }));
    const src = CASE.sources[tests.source];
    box.append(this.link(src, `Source: ${src.publisher}, ${App.fmt(src.date)}`));
  }

  renderTopo() {
    const pos = { occ: [150, 34], bondholders: [266, 120], ministry: [150, 206], imf: [34, 120] };
    const col = { pass: "#047857", fail: "#b42318", open: "#a15c07", waiting: "#c9b8aa", asking: "#c2410c" };
    const mark = { pass: "✓", fail: "✕", open: "?", waiting: "", asking: "…" };
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 300 240");
    const add = (tag, attrs, parent = svg) => {
      const e = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      parent.append(e);
      return e;
    };
    const defs = add("defs", {});
    const lg = add("linearGradient", { id: "tg", x1: 0, x2: 1, y1: 0, y2: 1 }, defs);
    add("stop", { offset: 0, "stop-color": "#2b0a2e" }, lg);
    add("stop", { offset: 1, "stop-color": "#c2410c" }, lg);
    for (const k of this.deskKeys()) {
      const st = this.state(k);
      const [x, y] = pos[k];
      add("line", { x1: 150, y1: 120, x2: x, y2: y, stroke: col[st], "stroke-width": st === "waiting" ? 2 : 3.5, "stroke-dasharray": st === "waiting" || st === "asking" ? "5 5" : "none", class: st === "asking" ? "flow" : "" });
    }
    add("circle", { cx: 150, cy: 120, r: 36, fill: "url(#tg)" });
    const t = add("text", { x: 150, y: 117, "text-anchor": "middle", fill: "#fff", "font-size": 11, "font-weight": 700 });
    t.textContent = "Arbiter";
    const t2 = add("text", { x: 150, y: 132, "text-anchor": "middle", fill: "#ffe9dc", "font-size": 8.5 });
    t2.textContent = "code, not a model";
    for (const k of this.deskKeys()) {
      const st = this.state(k);
      const [x, y] = pos[k];
      const g = add("g", { class: st === "asking" ? "pulse" : "" });
      add("circle", { cx: x, cy: y, r: 22, fill: `var(--${k})`, stroke: "#fff", "stroke-width": 3 }, g);
      const l = add("text", { x, y: y + 5, "text-anchor": "middle", fill: k === "occ" ? "#1f1418" : "#fff", "font-size": 14, "font-weight": 700, "font-family": "Georgia, serif" }, g);
      l.textContent = CASE.desks[k].short[0];
      if (mark[st]) {
        add("circle", { cx: x + 16, cy: y - 15, r: 9, fill: col[st], stroke: "#fff", "stroke-width": 2 }, g);
        const m = add("text", { x: x + 16, y: y - 11.5, "text-anchor": "middle", fill: "#fff", "font-size": 10, "font-weight": 700 }, g);
        m.textContent = mark[st];
      }
    }
    document.querySelector("#topo").replaceChildren(svg);
  }

  // The receipt covers everything the table shows, so anyone can recompute it.
  async updateReceipt() {
    const target = this.target();
    if (!target || !Object.keys(this.answers).length) return;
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
    document.querySelector("#fingerprint").textContent = hash;
    document.querySelector("#receipt").hidden = false;
  }

  downloadReceipt() {
    if (!this.receipt) return;
    const file = { sha256_of_receipt_text: this.receipt.hash, receipt_text: this.receipt.text };
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `commontable-receipt-${this.target().id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Replays a recorded live run's desk answers, one desk at a time, through the Arbiter.
  async replay() {
    const target = this.target();
    const rec = RECORDED.find((r) => r.target === target?.id);
    if (!rec) return;
    this.answers = {};
    this.replayMeta = { model: rec.model, date: rec.date };
    this.asking = true;
    this.render();
    for (let i = 0; i < rec.answers.length; i += 1) {
      await new Promise((r) => setTimeout(r, 900));
      await this.record(target.id, [rec.answers[i]]);
      this.asking = i < rec.answers.length - 1;
      this.render();
    }
  }


  // Sends a prepared request through the runtime's own chat box, as if typed.
  askEveryDesk() {
    const target = this.target();
    const input = document.querySelector("#ns-input");
    const send = document.querySelector("#ns-send");
    if (!target || !input || !send) {
      document.querySelector("#assistant").scrollIntoView({ behavior: "smooth" });
      return;
    }
    input.value = target.id === "custom"
      ? `Put my term on the table to every desk: ${target.short}, as of ${target.date}.`
      : `Put "${target.title}" (${target.id}) to every desk.`;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    this.asking = true;
    this.render();
    send.click();
    document.querySelector("#assistant").scrollIntoView({ behavior: "smooth", block: "nearest" });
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
      } else {
        document.querySelector("#board").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
    document.querySelector("#clear").addEventListener("click", () => this.clear());
    document.querySelector("#ask-all").addEventListener("click", () => this.askEveryDesk());
    document.querySelector("#replay").addEventListener("click", () => this.replay());
    document.querySelector("#download-receipt").addEventListener("click", () => this.downloadReceipt());
  }
}

export { VERDICTS };
App.page = new App();
App.page.render();
App.page.bind();
