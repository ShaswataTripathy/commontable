// App shell shared by every CommonTable site: the AI settings drawer and the key status.

const body = document.body;

function setOpen(open) {
  body.classList.toggle("settings-open", open);
  for (const b of document.querySelectorAll("[data-open-settings]")) b.setAttribute("aria-expanded", String(open));
  if (open) {
    // The runtime puts its settings in a <details>; open it so nothing is hidden.
    const d = document.querySelector('[data-ns-slot="settings"] details');
    if (d) d.open = true;
    document.querySelector("#settings-drawer")?.focus?.();
  }
}

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-open-settings]")) setOpen(!body.classList.contains("settings-open"));
  else if (event.target.closest("[data-close-settings]")) setOpen(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && body.classList.contains("settings-open")) setOpen(false);
});

// The assistant's status line says whether a key is needed (site.js writes it).
function syncKeyState() {
  const status = document.querySelector("#assistant-status");
  const needsKey = /needs your AI provider key/i.test(status?.textContent || "");
  const connected = /connected/i.test(status?.textContent || "");
  body.classList.toggle("needs-key", needsKey);
  const dot = document.querySelector("#key-dot");
  if (dot) {
    dot.className = `key-dot ${connected ? "on" : needsKey ? "off" : ""}`;
    dot.title = connected ? "AI provider connected" : "No AI key yet";
  }
  const card = document.querySelector("#connect-card");
  if (card) card.hidden = !needsKey;
}
const status = document.querySelector("#assistant-status");
if (status) new MutationObserver(syncKeyState).observe(status, { childList: true, characterData: true, subtree: true });
syncKeyState();
