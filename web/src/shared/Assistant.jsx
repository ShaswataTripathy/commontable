// The assistant dock and the AI settings drawer. React renders the mount markup once; the
// agent runtime fills the four data-ns-slot elements, and React never touches their insides.
import { memo, useEffect, useRef, useState } from "react";
import { KeyRound, PlayCircle, Settings2, X } from "lucide-react";
import { bootAssistant } from "./core.js";
import { SettingsForm } from "./Settings.jsx";

// Watches the status line site.js writes, to know whether a key is connected.
export function useKeyStatus() {
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    let el = null;
    let obs = null;
    const read = () => {
      const t = el?.textContent || "";
      setStatus(/needs your AI provider key/i.test(t) ? "needs-key" : /connected/i.test(t) ? "connected" : /could not load/i.test(t) ? "failed" : "loading");
    };
    const timer = setInterval(() => {
      el = document.querySelector("#assistant-status");
      if (el) {
        clearInterval(timer);
        obs = new MutationObserver(read);
        obs.observe(el, { childList: true, characterData: true, subtree: true });
        read();
      }
    }, 50);
    return () => { clearInterval(timer); obs?.disconnect(); };
  }, []);
  return status;
}

const MountPoint = memo(function MountPoint({ drawerOpen, onClose }) {
  return (
    <div id="agent-app">
      <div data-ns-slot="header" />
      <div className="assistant-panels">
        <div data-ns-slot="chat" />
        <div data-ns-slot="agents" />
      </div>
      <div
        id="settings-drawer"
        role="dialog"
        aria-labelledby="settings-title"
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
        className={`fixed top-14 right-0 bottom-0 z-40 w-[min(440px,100vw)] overflow-y-auto border-l border-line bg-surface p-5 shadow-overlay transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] ${drawerOpen ? "translate-x-0" : "translate-x-[105%]"}`}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="settings-title" className="flex items-center gap-2 font-display text-lg font-bold"><Settings2 className="size-5" aria-hidden="true" />AI settings</h2>
          <button type="button" onClick={onClose} className="rounded-md border border-line p-1.5 hover:bg-surface-2" aria-label="Close settings"><X className="size-4" /></button>
        </div>
        <p className="mb-4 rounded-md bg-surface-2 p-3 text-[13px] leading-[19px] text-ink-2">Your messages and this page's data go to the AI provider you choose. Your key stays in this browser and is sent only to that provider, never to the desks.</p>
        <SettingsForm />
        <details className="mt-4 border-t border-line pt-3">
          <summary className="cursor-pointer font-display text-[13px] font-semibold text-ink-2">All options (saved setups, provider address, export)</summary>
          <div className="mt-2"><div data-ns-slot="settings" /></div>
        </details>
      </div>
    </div>
  );
});

export function AssistantDock({ title, intro, drawerOpen, setDrawerOpen, onReplay, canReplay }) {
  const status = useKeyStatus();
  const statusRef = useRef(null);
  useEffect(() => {
    if (statusRef.current && !statusRef.current.textContent) statusRef.current.textContent = "Connecting the assistant…";
    bootAssistant();
  }, []);
  return (
    <section id="assistant" aria-labelledby="assistant-heading" className="flex h-full min-h-0 flex-col bg-surface">
      <div className="flex-none border-b border-line px-4 pt-3 pb-2">
        <h2 id="assistant-heading" className="font-display text-[15px] font-semibold">{title}</h2>
        <p id="assistant-status" ref={statusRef} role="status" className={`text-xs ${status === "needs-key" ? "text-open" : status === "failed" ? "text-fail" : "text-ink-2"}`} />
      </div>
      {status === "needs-key" && (
        <div className="mx-3 mt-3 flex-none rounded-lg border border-accent/30 bg-accent-soft/60 p-3">
          <p className="font-display text-sm font-bold text-ink">No AI key? You can still explore.</p>
          <p className="mt-1 text-[13px] leading-[19px] text-ink-2">{intro}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => setDrawerOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-graphite px-3 py-1.5 font-display text-[13px] font-semibold text-white hover:bg-ink"><KeyRound className="size-4" aria-hidden="true" />Connect a key</button>
            {canReplay && <button type="button" onClick={onReplay} className="inline-flex items-center gap-1.5 rounded-md border border-line-2 bg-surface px-3 py-1.5 font-display text-[13px] font-semibold hover:bg-surface-2"><PlayCircle className="size-4" aria-hidden="true" />Watch a recorded replay</button>}
          </div>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col px-3 pt-2 pb-3">
        <MountPoint drawerOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
      </div>
      <div onClick={() => setDrawerOpen(false)} className={`fixed inset-0 top-14 z-30 bg-ink/20 transition-opacity ${drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"}`} />
    </section>
  );
}

export function KeyPill({ onClick, expanded }) {
  const status = useKeyStatus();
  const on = status === "connected";
  return (
    <button type="button" onClick={onClick} aria-expanded={expanded} aria-controls="settings-drawer" className="inline-flex items-center gap-2 rounded-md border border-line-2 bg-surface px-3 py-1.5 font-display text-[13px] font-semibold text-ink hover:bg-surface-2">
      <span className={`size-2 rounded-full ${on ? "bg-pass" : "bg-open"}`} aria-hidden="true" />
      <span className="whitespace-nowrap"><span className="hidden sm:inline">AI key: </span>{on ? "connected" : "not set"}</span>
      <Settings2 className="size-4 text-ink-2" aria-hidden="true" />
    </button>
  );
}
