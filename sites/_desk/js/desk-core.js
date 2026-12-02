// The desk's data and rules, with no page code, so the action bridge can use it too.
import { DESK } from "./desk-data.js";

export class DeskCore {
  static DATA = DESK;

  static topics() {
    return [...new Set(DESK.conditions.map((c) => c.topic))];
  }

  static source(id) {
    const s = DESK.sources[id];
    return s ? { title: s.title, publisher: s.publisher, date: s.date, url: s.url } : null;
  }

  // Conditions this party had published on or before asOf (YYYY-MM-DD). No date means all.
  static conditionsAsOf(asOf, topic) {
    if (asOf && !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) {
      return { ok: false, reason: "as_of must be a date written YYYY-MM-DD.", field: "as_of" };
    }
    if (topic && !DeskCore.topics().includes(topic)) {
      return { ok: false, reason: `Unknown topic. Topics: ${DeskCore.topics().join("; ")}.`, field: "topic" };
    }
    const inTime = (item) => !asOf || DESK.sources[item.source].date <= asOf;
    const shape = (item) => ({
      id: item.id,
      topic: item.topic,
      published: DESK.sources[item.source].date,
      text: item.text,
      source: DeskCore.source(item.source),
    });
    const all = DESK.conditions.filter((c) => !topic || c.topic === topic);
    const conditions = all.filter(inTime).map(shape);
    return {
      ok: true,
      party: DESK.party,
      case: DESK.case_title,
      as_of: asOf || "all dates",
      conditions,
      published_later: all.length - conditions.length,
      not_published: DESK.unpublished.map((u) => ({ ...shape(u), note: u.note })),
    };
  }
}
