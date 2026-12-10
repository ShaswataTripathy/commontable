// CommonTable's site actions. Only names in the manifest's actions.agentTools become
// model tools, called website_<name>.
import { App, VERDICTS } from "./js/store.js";
import { proposalStatus } from "./js/watch-core.js";

// The watch commits its result here every few hours; the copy served with the site is the fallback.
const LIVE_STATUS = "https://raw.githubusercontent.com/ShaswataTripathy/commontable/main/data/ethiopia/status.json";

export class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getCaseAction());
    actions.register(SiteActions.selectAction());
    actions.register(SiteActions.customAction());
    actions.register(SiteActions.recordAction());
  }

  static getCaseAction() {
    return {
      name: "get_case",
      description: "Read the case file: the parties' desks (with their tool names and page links), the proposals with dates and terms, what is on the table now, its version, and the desks' recorded answers with the Arbiter's result. Changes nothing. Call it first in each turn that needs any of this.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static selectAction() {
    return {
      name: "put_proposal_on_table",
      description: "Call it only when the visitor asks to check a proposal. Puts one proposal on the visible table and clears earlier answers. Returns the proposal with its date.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: { id: { type: "string", enum: App.page.proposalIds(), description: "Proposal id from website_get_case." } },
      },
      execute: (args) => App.page.select(args.id),
    };
  }

  static customAction() {
    return {
      name: "put_term_on_table",
      description: "Call it only when the visitor asks to check a term of their own. Puts it on the visible table with the date to judge it at, and clears earlier answers.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text", "date"],
        properties: {
          text: { type: "string", minLength: 1, maxLength: 200, description: "The term in the visitor's words, under 160 characters." },
          date: { type: "string", maxLength: 10, description: "Date to judge it at, YYYY-MM-DD. Ask the visitor if they gave none." },
        },
      },
      execute: (args) => App.page.setCustom(args.text, args.date),
    };
  }

  static recordAction() {
    return {
      name: "record_desk_answers",
      description: "After asking the desks, call it once with every desk's answer exactly as the desk gave it. The site checks each quote against that desk's published rules, then the fixed-rule Arbiter fills the visible table. Returns the checked rows and the Arbiter's result; report those, not your own view.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["target", "answers"],
        properties: {
          target: { type: "string", maxLength: 20, description: "The id of what is on the table, from website_get_case (a proposal id, or custom)." },
          answers: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["party", "verdict"],
              properties: {
                party: { type: "string", enum: App.page.deskKeys(), description: "The desk's party key from website_get_case." },
                verdict: { type: "string", enum: VERDICTS, description: "The desk's verdict, lower case. Use cannot decide if the desk did not answer." },
                condition_id: { type: "string", maxLength: 40, description: "The condition id the desk cited, or leave out." },
                quote: { type: "string", maxLength: 400, description: "The desk's quote, unchanged, or leave out." },
                reason: { type: "string", maxLength: 300, description: "The desk's one-sentence reason, or why it did not answer." },
              },
            },
          },
        },
      },
      execute: (args) => App.page.record(args.target, args.answers),
    };
  }

  // Shared with other agent sites. Public data only: the case file and the watch's latest
  // check, never what a visitor has put on the table.
  static caseStatusAction() {
    return {
      name: "get_case_status",
      description: "Read where the case stands today: each proposal with its date, its recorded outcomes or what its dates say now (open, closed, overdue), and when the sources were last checked against the live web. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: async () => {
        const c = App.page.case;
        const get = (u) => fetch(u, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        const watch = (await get(LIVE_STATUS)) || (await get(new URL("./status.json", import.meta.url)));
        return {
          case: c.title,
          proposals: c.proposals.map((p) => ({
            id: p.id, date: p.date, title: p.title, by: p.by, terms: p.short,
            outcome: p.outcome.map((o) => ({ party: c.desks[o.party].short, result: o.result, quote: o.text, source: c.sources[o.source]?.url })),
            status: proposalStatus(p).label || "decided",
            dates: (p.milestones || []).map((m) => ({ date: m.date, what: m.label, quote: m.text })),
          })),
          desks: Object.values(c.desks).map((d) => ({ party: d.party, network: d.network })),
          sources_checked: watch && { at: watch.checked_at, quotes_found_live: `${watch.summary.quotes_live} of ${watch.summary.quotes}`, needing_review: watch.summary.attention + watch.summary.new_items + watch.summary.due },
        };
      },
    };
  }
}

export const registerActions = SiteActions.registerActions;
