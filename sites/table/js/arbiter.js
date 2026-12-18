// The fixed-rule Arbiter. No model is involved here.
// 1. A desk's answer counts only if its quote is found, word for word, in the condition it
//    names, and that condition was published on or before the proposal's date.
//    Otherwise the answer becomes "cannot decide".
// 2. Any CONFLICT blocks the term. Otherwise any CANNOT DECIDE (or no answer) leaves it open.
//    Only when every desk says NO CONFLICT is the term clear.
import { quoteFound } from "./quote-check.js";

export const VERDICTS = ["conflict", "no conflict", "cannot decide"];

export class Arbiter {
  // answer: {verdict, condition_id, quote, reason}; conditions: the desk's published file.
  static checkAnswer(answer, conditions, asOf) {
    // Models often write "none" or "n/a" for "no rule cited".
    const blank = (v) => (/^(none|n\/?a|null|-|—)?$/i.test(String(v ?? "").trim()) ? "" : v);
    answer = { ...answer, condition_id: blank(answer.condition_id), quote: blank(answer.quote) };
    const verdict = String(answer.verdict || "").toLowerCase();
    const base = { verdict, condition_id: answer.condition_id || "", quote: answer.quote || "", reason: answer.reason || "" };
    if (!VERDICTS.includes(verdict)) {
      return { ...base, verdict: "cannot decide", claimed: verdict, check: "no valid verdict" };
    }
    if (!conditions) {
      return { ...base, verdict: "cannot decide", claimed: verdict, check: "desk's published conditions could not be read" };
    }
    if (verdict === "cannot decide" && !answer.condition_id) {
      return { ...base, check: "no rule cited" };
    }
    const all = [...conditions.conditions, ...conditions.unpublished];
    const cited = all.find((c) => c.id === answer.condition_id);
    if (!cited) {
      return { ...base, verdict: "cannot decide", claimed: verdict, check: `no condition "${answer.condition_id}" on this desk` };
    }
    // Citing a rule that is known but not published supports only "cannot decide".
    // Its source date shows when the rule became known, so the "as of" check does not apply.
    if (conditions.unpublished.some((u) => u.id === cited.id)) {
      if (!quoteFound(answer.quote, cited.text)) {
        return { ...base, verdict: "cannot decide", claimed: verdict === "cannot decide" ? undefined : verdict, check: "quote not found in the cited rule" };
      }
      const src = conditions.sources[cited.source];
      const source = { title: src.title, publisher: src.publisher, date: src.date, url: src.url };
      if (verdict !== "cannot decide") {
        return { ...base, verdict: "cannot decide", claimed: verdict, check: "cited rule is marked not published", source };
      }
      return { ...base, check: "quote verified (rule not published)", rule_text: cited.text, source };
    }
    const published = conditions.sources[cited.source]?.date || "";
    if (asOf && published > asOf) {
      return { ...base, verdict: "cannot decide", claimed: verdict, check: `cited rule was published ${published}, after the proposal` };
    }
    if (!quoteFound(answer.quote, cited.text)) {
      return { ...base, verdict: "cannot decide", claimed: verdict, check: "quote not found in the cited rule" };
    }
    const src = conditions.sources[cited.source];
    const source = { title: src.title, publisher: src.publisher, date: src.date, url: src.url };
    // A party's own negotiating offer says what it proposed, not the least it would accept.
    if (cited.kind === "offer" && verdict === "conflict") {
      return { ...base, verdict: "cannot decide", claimed: verdict, check: "cited text is a negotiating offer, not a limit", rule_text: cited.text, source };
    }
    return { ...base, check: "quote verified", rule_text: cited.text, source };
  }

  // Reads the verdict and rule id from a desk's own reply ("Verdict: …", "Condition: …").
  // Some models think aloud first, so only the last block that starts a line counts.
  static parseReply(text) {
    const all = String(text || "").replace(/\*/g, "");
    const starts = [...all.matchAll(/^[ \t>#-]*Verdict:\s*(?:no conflict|conflict|cannot decide)\b/gim)];
    const s = starts.length ? all.slice(starts.at(-1).index) : all;
    const v = s.match(/Verdict:\s*(no conflict|conflict|cannot decide)/i);
    const c = s.match(/Condition:\s*([^\s,;]+)/i);
    return { verdict: v ? v[1].toLowerCase() : null, condition_id: c && !/^(none|n\/?a|-)$/i.test(c[1]) ? c[1] : "" };
  }

  // The table's model relays each desk's answer. It counts only if that desk really replied in
  // this run, with the same verdict and rule, so an injected or invented answer can't fill a row.
  // reply: what the desk returned (from the runtime's trace), or null if no reply was seen.
  static checkRelay(answer, reply) {
    const verdict = String(answer.verdict || "").toLowerCase();
    if (!reply) return { ok: false, check: "no reply from this desk was seen in this run" };
    if (!reply.verdict) return { ok: false, check: "the desk's reply has no readable verdict" };
    const cid = String(answer.condition_id || "").trim();
    const blank = /^(none|n\/?a|null|-|—)?$/i;
    if (reply.verdict !== verdict || (reply.condition_id || "") !== (blank.test(cid) ? "" : cid)) {
      return { ok: false, check: `does not match the desk's own reply (${reply.verdict}${reply.condition_id ? `, ${reply.condition_id}` : ""})` };
    }
    return { ok: true };
  }

  static combine(rows) {
    const blocked = rows.filter((r) => r.verdict === "conflict").map((r) => r.short);
    const open = rows.filter((r) => r.verdict === "cannot decide").map((r) => r.short);
    const silent = rows.filter((r) => r.verdict === "no answer").map((r) => r.short);
    const parts = [];
    if (open.length) parts.push(`${open.join(", ")} cannot decide from what they have published`);
    if (silent.length) parts.push(`${silent.join(", ")} gave no answer`);
    if (blocked.length) return { result: "blocked", text: `Blocked: ${blocked.join(", ")} published a rule this term breaks.${parts.length ? ` Also, ${parts.join("; ")}.` : ""}`, blocked, open, silent };
    if (parts.length) return { result: "open", text: `Open: ${parts.join("; ")}.`, blocked, open, silent };
    return { result: "clear", text: "Clear: every party's published conditions are met.", blocked, open, silent };
  }
}
