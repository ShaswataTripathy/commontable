// The assistant dock. React renders the mount markup once; the agent runtime fills the
// data-ns-slot elements, and React never touches their insides. Settings live on their
// own page (settings.html); the runtime's settings slot is kept hidden for it to drive.
import { memo, useEffect, useRef, useState } from "react";
import { KeyRound, PlayCircle } from "lucide-react";
import { bootAssistant, loadModule } from "./core.js";
import { SettingsForm } from "./Settings.jsx";

// Whether this site has an AI key. Pages with the assistant read its status line; other
// pages read the saved setup directly.
export function useKeyStatus() {
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    let obs = null;
    let tries = 0;
    const read = (el) => {
      const t = el?.textContent || "";
      setStatus(/needs your AI provider key/i.test(t) ? "needs-key" : /connected/i.test(t) ? "connected" : /could not load/i.test(t) ? "failed" : "loading");
    };
    const timer = setInterval(() => {
      const el = document.querySelector("#assistant-status");
      if (el) {
        clearInterval(timer);
        obs = new MutationObserver(() => read(el));
        obs.observe(el, { childList: true, characterData: true, subtree: true });
        read(el);
      } else if ((tries += 1) > 10) {
        clearInterval(timer);
        loadModule("./runtime/byok.js")
          .then((b) => setStatus(b.loadTabByokSetup()?.key || b.getSelectedByokProfile()?.key ? "connected" : "needs-key"))
          .catch(() => setStatus("needs-key"));
      }
    }, 100);
    return () => { clearInterval(timer); obs?.disconnect(); };
  }, []);
  return status;
}

export function settingsLink() {
  const page = location.pathname.split("/").pop();
  // On the settings page itself, keep its own return address instead of nesting it.
  if (page === "settings.html") return page + location.search;
  const back = page + location.search;
  return `settings.html?back=${encodeURIComponent(back || "./")}`;
}

export const MountPoint = memo(function MountPoint({ hidden = false }) {
  return (
    <div id="agent-app" hidden={hidden}>
      <div data-ns-slot="header" />
      <div className="assistant-panels">
        <div data-ns-slot="chat" />
        <div data-ns-slot="agents" />
      </div>
      <div hidden><div data-ns-slot="settings" /></div>
    </div>
  );
});

// Writes the first status text outside React, so site.js can replace it freely.
export function StatusLine({ className = "" }) {
  const status = useKeyStatus();
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && !ref.current.textContent) ref.current.textContent = "Connecting the assistant…";
    bootAssistant();
  }, []);
  return <p id="assistant-status" ref={ref} role="status" className={`text-xs ${status === "needs-key" ? "text-open" : status === "failed" ? "text-fail" : "text-ink-2"} ${className}`} />;
}

export function AssistantDock({ title, intro, onReplay, canReplay }) {
  const status = useKeyStatus();
  return (
    <section id="assistant" aria-labelledby="assistant-heading" className="flex h-full min-h-0 flex-col bg-surface">
      <div className="flex-none border-b border-line px-4 pt-3 pb-2">
        <div className="flex items-center justify-between gap-2">
          <h2 id="assistant-heading" className="font-display text-[15px] font-semibold">{title}</h2>
          <button type="button" onClick={() => document.querySelector("#ns-devtoggle")?.click()} title="Show what each agent and tool did" className="rounded-sm border border-line px-2 py-0.5 font-mono text-[11px] text-ink-2 hover:bg-surface-2">Trace</button>
        </div>
        <StatusLine />
        <p className="mt-0.5 text-[11px] leading-4 text-ink-2">Answers are written by an AI model and can be wrong. Check the quoted source.</p>
      </div>
      {status === "needs-key" && (
        <div className="mx-3 mt-3 max-h-[60%] flex-none overflow-y-auto rounded-lg border border-accent/30 bg-accent-soft/60 p-3">
          <p className="font-display text-sm font-bold text-ink">No AI key? You can still explore.</p>
          <p className="mt-1 text-[13px] leading-[19px] text-ink-2">{intro}</p>
          <div className="mt-3"><SettingsForm compact /></div>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={settingsLink()} className="inline-flex items-center gap-1.5 rounded-md border border-line-2 bg-surface px-3 py-1.5 font-display text-[13px] font-semibold hover:bg-surface-2"><KeyRound className="size-4" aria-hidden="true" />All settings</a>
            {canReplay && <button type="button" onClick={onReplay} className="inline-flex items-center gap-1.5 rounded-md border border-line-2 bg-surface px-3 py-1.5 font-display text-[13px] font-semibold hover:bg-surface-2"><PlayCircle className="size-4" aria-hidden="true" />Watch a recorded replay</button>}
          </div>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col px-3 pt-2 pb-3">
        <MountPoint />
      </div>
    </section>
  );
}
