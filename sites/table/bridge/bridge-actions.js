// The read CommonTable shares with other agent sites. It returns the public case file and the
// watch's latest check, nothing a visitor typed, so every site may call it.
import { SiteActions } from "../site-actions.js";

class BridgeActions {
  static registerActions(actions) {
    actions.register({
      ...SiteActions.caseStatusAction(),
      availability: "bridge",
      callerOrigins: ["*"],
    });
  }
}

export const registerActions = BridgeActions.registerActions;
