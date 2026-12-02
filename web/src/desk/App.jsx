import { useMemo, useState } from "react";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { fmtDate } from "../shared/core.js";
import { PARTY, Quote, SourceLink, Kicker } from "../shared/ui.jsx";
import { AssistantDock, KeyPill } from "../shared/Assistant.jsx";

function Condition({ item, missing }) {
  return (
    <li className={`rounded-lg border p-4 ${missing ? "border-open/40 bg-open-soft/50" : "border-line bg-surface"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-sm px-2 py-0.5 font-display text-xs font-semibold ${missing ? "bg-open-soft text-open-ink" : "bg-surface-2 text-ink"}`}>{item.topic}</span>
        <span className="font-mono text-[11px] text-ink-2">{item.id}</span>
        <span className="ml-auto font-mono text-xs text-ink-2 tnum">published {item.published}</span>
      </div>
      {item.note && <p className="mt-2 font-display text-sm font-semibold text-open-ink">{item.note}</p>}
      <Quote className="mt-2">{item.text}</Quote>
      <div className="mt-2 pl-3"><SourceLink source={item.source} label={`${item.source.publisher} · ${item.source.title}`} /></div>
    </li>
  );
}

export function App({ core }) {
  const data = core.DATA;
  const party = data.party_key;
  const [asOf, setAsOf] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tab, setTab] = useState("conditions");
  const view = useMemo(() => core.conditionsAsOf(asOf, ""), [asOf, core]);
  const all = useMemo(() => core.conditionsAsOf("", ""), [core]);
  const p = PARTY[party] || PARTY.occ;
  const zone = (name) => (tab === name ? "flex" : "hidden lg:flex");
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className={`z-20 flex h-14 flex-none items-center gap-3 border-t-[3px] border-b border-line bg-surface px-4 ${p.top}`}>
        <span className={`size-3 rounded-full ${p.dot}`} aria-hidden="true" />
        <div className="min-w-0 leading-tight">
          <p className="truncate font-display text-[15px] font-bold">{data.short} desk <span className={`ml-1 hidden rounded-sm px-1.5 py-0.5 text-[11px] font-semibold sm:inline ${p.soft} ${p.ink}`}>a CommonTable party site</span></p>
          <p className="hidden font-display text-[11px] text-ink-2 sm:block">{data.party}</p>
        </div>
        <span className="ml-auto hidden rounded-sm border border-line bg-surface-2 px-2 py-1 font-display text-xs text-ink-2 lg:inline">Unofficial · not speaking for the {data.party}</span>
        <a href={data.table_url} className="inline-flex items-center gap-1 rounded-md border border-line-2 px-2.5 py-1.5 font-display text-[13px] font-semibold hover:bg-surface-2 max-lg:ml-auto"><ArrowLeft className="size-4" aria-hidden="true" /><span className="hidden sm:inline">Back to CommonTable</span></a>
        <KeyPill onClick={() => setDrawerOpen(!drawerOpen)} expanded={drawerOpen} />
      </header>
      <nav aria-label="Panels" className="flex flex-none border-b border-line bg-surface lg:hidden">
        {[["conditions", "Conditions"], ["assistant", "Ask this desk"]].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex-1 border-b-2 py-2 font-display text-[13px] font-semibold ${tab === k ? "border-graphite text-ink" : "border-transparent text-ink-2"}`}>{l}</button>
        ))}
      </nav>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_380px]">
        <main className={`${zone("conditions")} min-h-0 flex-col overflow-y-auto bg-canvas`}>
          <div className="mx-auto grid w-full max-w-3xl gap-4 p-4 lg:p-6">
            <section className="rounded-lg border border-line bg-surface p-5">
              <Kicker>{data.case_title}</Kicker>
              <h1 className="mt-1 font-display text-[28px] leading-[34px] font-bold tracking-[-0.25px] lg:text-4xl lg:leading-[42px]">{data.party}</h1>
              <p className="mt-2 max-w-[65ch] text-ink-2">{data.about}</p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[[all.conditions.length, "Published conditions", true], [all.not_published.length, "Known, not published"], [Object.keys(data.sources).length, "Public sources"]].map(([n, l, hi]) => (
                  <div key={l} className={`rounded-md border p-3 ${hi ? `${p.soft} border-transparent` : "border-line bg-surface-2"}`}>
                    <p id={l.startsWith("Pub") ? "stat-published" : l.startsWith("Known") ? "stat-missing" : "stat-sources"} className={`font-display text-2xl font-bold tnum ${hi ? p.ink : ""}`}>{n}</p>
                    <p className="text-xs text-ink-2">{l}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-lg border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-display text-sm font-semibold"><CalendarDays className="size-4" aria-hidden="true" />Filter by date: <span id="asof-label" className={`rounded-sm px-1.5 py-0.5 font-mono text-xs ${p.soft} ${p.ink}`}>{asOf ? `as public on ${asOf}` : "all dates"}</span></p>
                {view.published_later > 0 && <p id="later" className="text-xs text-ink-2">{view.published_later} more published after {fmtDate(asOf)}.</p>}
              </div>
              <div id="quick-dates" className="mt-3 flex flex-wrap gap-1.5">
                {(data.key_dates || []).map((k) => (
                  <button key={k.date} type="button" title={k.title} aria-pressed={asOf === k.date} onClick={() => setAsOf(k.date)} className={`rounded-sm border px-2 py-1 font-mono text-xs tnum ${asOf === k.date ? "border-graphite bg-graphite text-white" : "border-line-2 bg-surface hover:bg-surface-2"}`}>{k.date}</button>
                ))}
                <label htmlFor="asof" className="sr-only">Another date</label>
                <input id="asof" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="rounded-sm border border-line-2 px-2 py-0.5 font-mono text-xs" />
                <button id="asof-clear" type="button" onClick={() => setAsOf("")} className="rounded-sm border border-line-2 px-2 py-1 font-display text-xs font-semibold hover:bg-surface-2">All dates</button>
              </div>
            </section>

            <section aria-labelledby="published-heading">
              <h2 id="published-heading" className="mb-2 font-display text-lg font-semibold">Published conditions</h2>
              <ol id="conditions" className="grid gap-3">
                {view.conditions.map((c) => <Condition key={c.id} item={c} />)}
                {!view.conditions.length && <li className="rounded-lg border border-dashed border-line-2 p-4 text-sm text-ink-2 italic">Nothing published by this date. A desk asked about this date can only answer &ldquo;can't decide&rdquo;.</li>}
              </ol>
            </section>

            <section aria-labelledby="unpublished-heading">
              <h2 id="unpublished-heading" className="font-display text-lg font-semibold">Known, not published</h2>
              <p className="mb-2 text-[13px] text-ink-2">Rules we know exist but could not find in any public document. The desk will not guess them, so it answers &ldquo;can't decide&rdquo;.</p>
              <ol id="unpublished" className="grid gap-3">
                {view.not_published.map((u) => <Condition key={u.id} item={u} missing />)}
                {!view.not_published.length && <li className="text-sm text-ink-2 italic">None recorded.</li>}
              </ol>
            </section>

            <footer className="border-t border-line pt-3 text-xs text-ink-2">
              <p>For other agent sites: <code className="rounded-sm bg-surface-2 px-1 font-mono">{data.network_url}</code> · conditions as data: <a className="font-semibold text-accent-2 hover:underline" href="conditions.json">conditions.json</a></p>
              <p className="mt-1">Every condition is copied word for word from the linked document and checked by script against a saved copy. If one is wrong, it is our mistake, not the party's. Unofficial, built from public documents. Not advice.</p>
            </footer>
          </div>
        </main>
        <aside className={`${zone("assistant")} min-h-0 flex-col border-l border-line`} aria-label="Ask this desk">
          <AssistantDock
            title={`Ask the ${data.short} desk`}
            intro="Connect your own AI key to ask this desk. Give a term and a date; it checks what this party had published by then and quotes the rule, or says it is not public."
            drawerOpen={drawerOpen}
            setDrawerOpen={setDrawerOpen}
          />
        </aside>
      </div>
    </div>
  );
}
