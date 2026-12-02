// The desk page: lists the party's published conditions, with an "as of" filter.
import { DeskCore } from "./desk-core.js";

export class App {
  static page = null;

  constructor() {
    this.asOf = "";
  }

  getState() {
    return { as_of: this.asOf || "all dates", ...DeskCore.conditionsAsOf(this.asOf, "") };
  }

  // Shared by the page's date filter.
  setAsOf(date) {
    const result = DeskCore.conditionsAsOf(date, "");
    if (!result.ok) return result;
    this.asOf = date;
    this.render();
    return result;
  }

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

  item(c, note) {
    const li = this.el("li");
    const box = this.el("div", "cond");
    const meta = this.el("div", "meta");
    meta.append(this.el("span", "topic", c.topic), this.el("span", "when", `published ${App.fmt(c.published)}`), this.el("span", "id", c.id));
    box.append(meta);
    if (note) box.append(this.el("p", "note", note));
    box.append(this.el("p", "quote", c.text));
    const a = this.el("a", "src", `${c.source.publisher} · ${c.source.title}`);
    a.href = c.source.url;
    a.target = "_blank";
    a.rel = "noopener";
    box.append(a);
    li.append(box);
    return li;
  }

  render() {
    const data = DeskCore.conditionsAsOf(this.asOf, "");
    const all = DeskCore.conditionsAsOf("", "");
    document.querySelector("#stat-published").textContent = all.conditions.length;
    document.querySelector("#stat-missing").textContent = all.not_published.length;
    document.querySelector("#stat-sources").textContent = Object.keys(DeskCore.DATA.sources).length;
    document.querySelector("#asof-label").textContent = this.asOf ? `as public on ${App.fmt(this.asOf)}` : "all dates";
    const list = document.querySelector("#conditions");
    list.replaceChildren(...data.conditions.map((c) => this.item(c)));
    if (!data.conditions.length) list.append(this.el("li", "empty", "Nothing published by this date. A desk asked about this date can only answer \"can't decide\"."));
    document.querySelector("#later").textContent = data.published_later
      ? `${data.published_later} more published after ${App.fmt(this.asOf)}.`
      : "";
    const missing = document.querySelector("#unpublished");
    missing.replaceChildren(...data.not_published.map((u) => this.item(u, u.note)));
    if (!data.not_published.length) missing.append(this.el("li", "empty", "None recorded."));
    for (const b of document.querySelectorAll("#quick-dates button")) b.setAttribute("aria-pressed", String(b.dataset.date === this.asOf));
  }

  bind() {
    const quick = document.querySelector("#quick-dates");
    for (const k of DeskCore.DATA.key_dates || []) {
      const b = this.el("button", "", App.fmt(k.date));
      b.type = "button";
      b.title = k.title;
      b.dataset.date = k.date;
      b.addEventListener("click", () => this.setAsOf(k.date));
      quick.append(b);
    }
    document.querySelector("#asof-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = document.querySelector("#asof");
      const result = this.setAsOf(input.value);
      input.setCustomValidity(result.ok ? "" : result.reason);
      input.reportValidity();
    });
    document.querySelector("#asof-clear").addEventListener("click", () => {
      document.querySelector("#asof").value = "";
      this.setAsOf("");
    });
  }
}

App.page = new App();
App.page.bind();
App.page.render();
