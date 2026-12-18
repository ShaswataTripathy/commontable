// "Ask every desk": sends the term on the table through the assistant's own chat.
import { settingsLink } from "../shared/Assistant.jsx";

export function askEveryDesk(store, keyStatus) {
  const t = store.target();
  const input = document.querySelector("#ns-input");
  const send = document.querySelector("#ns-send");
  if (!t) return false;
  if (keyStatus !== "connected" || !input || !send) {
    location.href = settingsLink();
    return false;
  }
  input.value = t.id === "custom" ? `Put my term on the table to every desk: ${t.short}, as of ${t.date}.` : `Put "${t.title}" (${t.id}) to every desk.`;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  store.setAsking(true);
  send.click();
  // Watch the runtime's turn. If it ends with no answers recorded (an error, a declined
  // desk, a timeout), leave the "asking" state and say so instead of spinning forever.
  let seenActive = false;
  const watch = setInterval(() => {
    const active = document.querySelector(".ns-inputbar")?.dataset.turnActive === "true";
    if (active) seenActive = true;
    else if (seenActive) {
      clearInterval(watch);
      store.endRunWithoutAnswers("The run ended without answers from the desks. The chat shows why; you can ask again.");
    }
  }, 600);
  setTimeout(() => clearInterval(watch), 180000);
  return true;
}
