import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { fmtDate, useStore, PARTIES } from "../shared/core.js";
import { Logo, PartyChip, Kicker } from "../shared/ui.jsx";
import { AssistantDock, KeyPill, useKeyStatus } from "../shared/Assistant.jsx";
import { Workbench } from "./Workbench.jsx";

function TopBar({ store, drawerOpen, setDrawerOpen }) {
  const c = store.case;
  return (
    <header className="z-20 flex h-14 flex-none items-center gap-4 border-b border-line bg-surface px-4">
      <a href="./" className="flex items-center gap-2.5">
        <Logo />
        <span className="leading-tight">
          <span className="block font-display text-[15px] font-bold text-ink">CommonTable</span>
          <span className="hidden font-display text-[11px] text-ink-2 sm:block">The model reads. Code decides.</span>
        </span>
      </a>
      <nav aria-label="Views" className="ml-2 hidden rounded-md border border-line bg-surface-2 p-0.5 md:flex">
        <a href="./" className="rounded-sm px-3 py-1 font-display text-[13px] font-semibold text-ink-2 hover:text-ink">Home</a>
        <a href="workbench.html" aria-current="page" className="rounded-sm bg-surface px-3 py-1 font-display text-[13px] font-semibold text-ink shadow-sm">Workbench</a>
        <a href="about.html" className="rounded-sm px-3 py-1 font-display text-[13px] font-semibold text-ink-2 hover:text-ink">How it works</a>
      </nav>
      <div className="ml-auto hidden items-center gap-1.5 xl:flex">
        <span className="mr-1 font-display text-xs text-ink-2">Desks:</span>
        {PARTIES.map((k) => <PartyChip key={k} party={k} label={c.desks[k].short} href={c.desks[k].page} small />)}
      </div>
      <span className="ml-auto hidden rounded-sm border border-line bg-surface-2 px-2 py-1 font-display text-xs text-ink-2 lg:inline xl:ml-0" title="A learning tool built from public documents. Not affiliated with, or speaking for, any government, creditor or the IMF.">Unofficial · learning tool · not advice</span>
      <span className="lg:hidden ml-auto" />
      <KeyPill onClick={() => setDrawerOpen(!drawerOpen)} expanded={drawerOpen} />
    </header>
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
    <div className="flex flex-col gap-4 p-4">
      <div>
        <div className="flex items-baseline justify-between"><Kicker>Case file</Kicker><span className="font-mono text-xs text-ink-2">2025–2026</span></div>
        <h2 className="mt-1 font-display text-lg leading-6 font-bold">{c.short_title || c.title}</h2>
        <p className="mt-1 text-[13px] leading-[19px] text-ink-2">{c.summary}</p>
        <p className="mt-2 rounded-md border border-line bg-surface p-2 text-[13px] leading-[19px] font-bold text-ink">{c.as_of_note}</p>
      </div>
      <div>
        <Kicker className="mb-2">Historical proposals ({c.proposals.length})</Kicker>
        <ol id="timeline" className="grid gap-2">
          {c.proposals.map((p) => {
            const on = selected === p.id;
            return (
              <li key={p.id}>
                <button type="button" aria-pressed={on} onClick={() => store.select(p.id)} className={`w-full rounded-md border bg-surface p-3 text-left transition-colors duration-100 hover:border-line-2 ${on ? "border-graphite ring-1 ring-graphite" : "border-line"}`}>
                  <span className="flex items-baseline justify-between gap-2 font-mono text-xs text-ink-2 tnum"><span className="whitespace-nowrap">{fmtDate(p.date)}</span><span className="truncate font-body">by {p.by}</span></span>
                  <span className="mt-1 block font-display text-[15px] leading-5 font-semibold text-ink">{p.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-2">{p.short}</span>
                  <span className="mt-1.5 flex flex-wrap gap-1">
                    {p.outcome.length ? p.outcome.map((o) => <span key={o.party + o.result} className={`rounded-sm px-1.5 py-0.5 text-[11px] font-semibold ${o.result === "accepted" ? "bg-pass-soft text-pass-ink" : o.result === "rejected" ? "bg-fail-soft text-fail-ink" : "bg-wait-soft text-wait"}`}>{c.desks[o.party].short}: {o.result}</span>) : <span className="rounded-sm bg-wait-soft px-1.5 py-0.5 text-[11px] font-semibold text-wait">outcome pending</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <form id="custom-form" onSubmit={submit} className="grid gap-2 border-t border-line pt-4">
        <div className="flex items-baseline justify-between"><label htmlFor="custom-text" className="font-display text-sm font-semibold">Try your own term</label><span className="font-mono text-xs text-ink-2">{text.length} / 160</span></div>
        <textarea id="custom-text" rows="2" maxLength={160} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. 10% haircut, 7% coupon, no VRI" className="resize-none rounded-md border border-line-2 bg-surface px-3 py-2 text-sm focus:border-accent focus:outline-none" />
        <div className="flex gap-2">
          <label htmlFor="custom-date" className="sr-only">Judged as of</label>
          <input id="custom-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-w-0 flex-1 rounded-md border border-line-2 bg-surface px-2 py-1.5 font-mono text-sm" />
          <button type="submit" className="rounded-md bg-graphite px-3 py-1.5 font-display text-sm font-semibold text-white hover:bg-ink">Review</button>
        </div>
        {error && <p className="text-xs text-fail" role="alert">{error}</p>}
      </form>
      <a href="about.html" className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-accent-2 hover:underline">How it works, results and the spec <ExternalLink className="size-3" aria-hidden="true" /></a>
    </div>
  );
}

export function App({ store }) {
  useStore(store);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tab, setTab] = useState("table");
  const keyStatus = useKeyStatus();
  const target = store.target();

  const ask = () => {
    const t = store.target();
    const input = document.querySelector("#ns-input");
    const send = document.querySelector("#ns-send");
    if (!t) return;
    if (keyStatus !== "connected" || !input || !send) {
      setDrawerOpen(true);
      return;
    }
    input.value = t.id === "custom" ? `Put my term on the table to every desk: ${t.short}, as of ${t.date}.` : `Put "${t.title}" (${t.id}) to every desk.`;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    store.setAsking(true);
    send.click();
    setTab("assistant");
  };

  const zone = (name) => (tab === name ? "flex" : "hidden lg:flex");
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <TopBar store={store} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} />
      <nav aria-label="Panels" className="flex flex-none border-b border-line bg-surface lg:hidden">
        {[["proposals", "Proposals"], ["table", "Table & Arbiter"], ["assistant", "Assistant"]].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex-1 border-b-2 py-2 font-display text-[13px] font-semibold ${tab === k ? "border-graphite text-ink" : "border-transparent text-ink-2"}`}>{l}</button>
        ))}
      </nav>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[280px_minmax(0,1fr)_380px]">
        <aside className={`${zone("proposals")} min-h-0 flex-col overflow-y-auto border-r border-line bg-canvas`} aria-label="Case file">
          <LeftRail store={store} />
        </aside>
        <main id="board" className={`${zone("table")} min-h-0 flex-col overflow-y-auto bg-canvas p-4 lg:p-6`}>
          <Workbench store={store} onAsk={ask} />
        </main>
        <aside className={`${zone("assistant")} min-h-0 flex-col border-l border-line`} aria-label="Assistant">
          <AssistantDock
            title="CommonTable assistant"
            intro={target && store.recordedFor(target.id) ? "Watch a recorded run of this proposal, or connect your own AI key to ask the four desks live." : "Connect your own AI key to ask the four desks live. Your key stays in this browser."}
            drawerOpen={drawerOpen}
            setDrawerOpen={setDrawerOpen}
            canReplay={!!(target && store.recordedFor(target.id))}
            onReplay={() => store.replay()}
          />
        </aside>
      </div>
    </div>
  );
}
