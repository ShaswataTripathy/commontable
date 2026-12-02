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

  item(c, extra) {
    const li = this.el("li", "condition");
    const meta = this.el("p", "meta");
    meta.append(this.el("span", "topic", c.topic), this.el("span", "date", `published ${c.published}`));
    li.append(meta);
    if (extra) li.append(this.el("p", "note", extra));
    li.append(this.el("blockquote", "", c.text));
    const cite = this.el("p", "cite");
    const a = this.el("a", "", `${c.source.publisher}: ${c.source.title}`);
    a.href = c.source.url;
    a.rel = "noopener";
    cite.append(a);
    li.append(cite);
    return li;
  }

  render() {
    const data = DeskCore.conditionsAsOf(this.asOf, "");
    const list = document.querySelector("#conditions");
    const hidden = document.querySelector("#later");
    const missing = document.querySelector("#unpublished");
    list.replaceChildren(...data.conditions.map((c) => this.item(c)));
    if (!data.conditions.length) list.append(this.el("li", "empty", "Nothing published by this date."));
    hidden.textContent = data.published_later
      ? `${data.published_later} more published after ${this.asOf}.`
      : "";
    missing.replaceChildren(...data.not_published.map((u) => this.item(u, u.note)));
    if (!data.not_published.length) missing.append(this.el("li", "empty", "None recorded."));
  }

  bind() {
    const form = document.querySelector("#asof-form");
    form.addEventListener("submit", (event) => {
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
App.page.render();
App.page.bind();
