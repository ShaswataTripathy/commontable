// Registers the desk's one read with the agent runtime. Only names in the manifest's
// actions.agentTools become model tools, called website_<name>.
import { DeskCore } from "./js/desk-core.js";

export class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.findConditionsAction());
  }

  static findConditionsAction() {
    return {
      name: "find_conditions",
      description: "Read this party's published conditions for the restructuring, as published on or before as_of, each with its exact text, date and source, plus the rules this party has not published. Changes nothing. Call it before judging any term, and again in each turn that needs it.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          as_of: {
            type: "string",
            maxLength: 10,
            description: "The proposal's date, YYYY-MM-DD, from the request. Leave it out to read every date.",
          },
          topic: {
            type: "string",
            enum: DeskCore.topics(),
            description: "Optional: only this topic.",
          },
        },
      },
      execute: SiteActions.findConditions,
    };
  }

  static findConditions(args) {
    return DeskCore.conditionsAsOf(args.as_of || "", args.topic || "");
  }
}

export const registerActions = SiteActions.registerActions;
