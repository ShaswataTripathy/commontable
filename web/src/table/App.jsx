import { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { fmtDate, useStore } from "../shared/core.js";
import { Kicker } from "../shared/ui.jsx";
import { AssistantDock, useKeyStatus, settingsLink } from "../shared/Assistant.jsx";
import { SiteHeader } from "../shared/SiteHeader.jsx";
import { Workbench } from "./Workbench.jsx";
import { proposalStatus } from "../../../lib/watch-core.js";

const OUTCOME = { accepted: "bg-pass", rejected: "bg-fail" };

function ProposalRow({ store, p, on }) {
  const c = store.case;
  return (
    <button type="button" aria-pressed={on} onClick={() => store.select(p.id)} className={`group w-full rounded-md border px-3 py-2 text-left transition-colors duration-100 ${on ? "border-graphite bg-surface ring-1 ring-graphite" : "border-transparent hover:border-line hover:bg-surface"}`}>
      <span className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] whitespace-nowrap text-ink-2 tnum">{fmtDate(p.date)}</span>
        <span className="flex items-center gap-1" aria-label={p.outcome.length ? p.outcome.map((o) => `${c.desks[o.party].short} ${o.result}`).join(", ") : proposalStatus(p).label}>
          {p.outcome.length
            ? p.outcome.map((o) => <span key={o.party + o.result} title={`${c.desks[o.party].short}: ${o.result}`} className={`size-2 rounded-full ${OUTCOME[o.result] || "bg-outline"}`} />)
            : <span title="outcome pending" className="size-2 rounded-full border border-outline" />}
        </span>
      </span>
      <span className="mt-0.5 block font-display text-[14px] leading-[18px] font-semibold text-ink">{p.title}</span>
      <span className="mt-0.5 line-clamp-1 text-xs text-ink-2">{p.short}</span>
      {!p.outcome.length && p.milestones?.length > 0 && <span className="mt-1 inline-block rounded-sm bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent-2">{proposalStatus(p).label}</span>}
    </button>
  );
}

function LeftRail({ store }) {
  const c = store.case;
  const [text, setText] = useState("");
  const [date, setDate] = useState("2026-12-01");
  const [error, setError] = useState("");
  const selected = store.target()?.id;
  const submit = (e) => {
    e.preventDefault();
    const r = store.setCustom(text, date);
    setError(r.ok ? "" : r.reason);
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg border border-line bg-surface p-4">
        <div className="flex items-baseline justify-between"><Kicker>Case file</Kicker><span className="font-mono text-[11px] text-ink-2">2025–2026</span></div>
        <h2 className="mt-1 font-display text-base leading-5 font-bold">{c.short_title || c.title}</h2>
        <p className="mt-1 line-clamp-3 text-xs leading-[17px] text-ink-2" title={c.summary}>{c.summary}</p>
        <p className="mt-2 text-xs leading-[17px] font-bold text-ink">{c.as_of_note}</p>
      </div>
      <div className="rounded-lg border border-line bg-surface p-2">
        <div className="flex items-center justify-between px-2 pt-1 pb-1.5">
          <Kicker>Proposals</Kicker>
          <span className="flex items-center gap-2 text-[11px] text-ink-2"><span className="flex items-center gap-1"><span className="size-2 rounded-full bg-pass" />accepted</span><span className="flex items-center gap-1"><span className="size-2 rounded-full bg-fail" />rejected</span></span>
        </div>
        <ol id="timeline" className="grid gap-0.5">
          {c.proposals.map((p) => <li key={p.id} className="min-w-0"><ProposalRow store={store} p={p} on={selected === p.id} /></li>)}
        </ol>
      </div>
      <details className="group rounded-lg border border-line bg-surface" open={selected === "custom" || undefined}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-display text-sm font-semibold">Try your own term<ChevronDown className="size-4 text-ink-2 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
        <form id="custom-form" onSubmit={submit} className="grid gap-2 px-4 pb-4">
          <label htmlFor="custom-text" className="sr-only">Term</label>
          <textarea id="custom-text" rows="2" maxLength={160} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. 10% haircut, 7% coupon, no VRI" className="resize-none rounded-md border border-line-2 bg-surface px-3 py-2 text-sm focus:border-accent focus:outline-none" />
          <div className="flex items-center gap-2">
            <label htmlFor="custom-date" className="text-xs text-ink-2">as of</label>
            <input id="custom-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-w-0 flex-1 rounded-md border border-line-2 bg-surface px-2 py-1.5 font-mono text-xs" />
            <button type="submit" className="rounded-md bg-graphite px-3 py-1.5 font-display text-sm font-semibold text-white hover:bg-ink">Review</button>
          </div>
          <p className="flex justify-between text-[11px] text-ink-2"><span role="alert" className="text-fail">{error}</span><span className="font-mono">{text.length}/160</span></p>
        </form>
      </details>
      <a href="about.html" className="inline-flex items-center gap-1 px-1 text-xs font-semibold text-accent-2 hover:underline">How it works, results and the spec <ExternalLink className="size-3" aria-hidden="true" /></a>
    </div>
  );
}

export function App({ store }) {
  useStore(store);
  const [tab, setTab] = useState("table");
  const keyStatus = useKeyStatus();
  const target = store.target();

  const ask = () => {
    const t = store.target();
    const input = document.querySelector("#ns-input");
    const send = document.querySelector("#ns-send");
    if (!t) return;
    if (keyStatus !== "connected" || !input || !send) {
      location.href = settingsLink();
      return;
    }
    input.value = t.id === "custom" ? `Put my term on the table to every desk: ${t.short}, as of ${t.date}.` : `Put "${t.title}" (${t.id}) to every desk.`;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    store.setAsking(true);
    send.click();
    setTab("assistant");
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
  };

  // Phones show one panel at a time; large screens show all three.
  const zone = (name) => (tab === name ? "flex" : "hidden lg:flex");
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader current="workbench" />
      <nav aria-label="Panels" className="sticky top-14 z-10 flex border-b border-line bg-surface lg:hidden">
        {[["proposals", "Proposals"], ["table", "Table & Arbiter"], ["assistant", "Assistant"]].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex-1 border-b-2 py-2 font-display text-[13px] font-semibold ${tab === k ? "border-graphite text-ink" : "border-transparent text-ink-2"}`}>{l}</button>
        ))}
      </nav>
      <div className="mx-auto grid w-full max-w-[1680px] items-start gap-5 px-4 py-5 lg:grid-cols-[272px_minmax(0,1fr)_400px] lg:px-6">
        <aside aria-label="Case file" className={`${zone("proposals")} flex-col lg:sticky lg:top-[76px] lg:max-h-[calc(100dvh-96px)] lg:overflow-y-auto lg:[scrollbar-width:none]`}>
          <LeftRail store={store} />
        </aside>
        <main id="board" className={`${zone("table")} min-w-0 flex-col`}>
          <Workbench store={store} onAsk={ask} />
        </main>
        <aside aria-label="Assistant" className={`${zone("assistant")} h-[calc(100dvh-130px)] flex-col overflow-hidden rounded-lg border border-line bg-surface lg:sticky lg:top-[76px] lg:h-[calc(100dvh-96px)]`}>
          <AssistantDock
            title="CommonTable assistant"
            intro={target && store.recordedFor(target.id) ? "Watch a recorded run of this proposal, or connect your own AI key to ask the four desks live." : "Connect your own AI key to ask the four desks live. Your key stays in this browser."}
            canReplay={!!(target && store.recordedFor(target.id))}
            onReplay={() => store.replay()}
          />
        </aside>
      </div>
    </div>
  );
}
