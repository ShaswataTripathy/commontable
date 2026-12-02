// The read this desk shares with other agent sites, such as CommonTable. It returns only
// what the public page shows (published quotes and sources), so every site may call it.
import { SiteActions } from "../site-actions.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      ...SiteActions.findConditionsAction(),
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
    });
  }
}

export const registerActions = BridgeActions.registerActions;
