// The centre of the CommonTable workbench: the term under review and every desk's result.
import { Download, Fingerprint, PlayCircle, Send, Trash2, Scale } from "lucide-react";
import { fmtDate, PARTIES } from "../shared/core.js";
import { PARTY, PartyDot, StatusBadge, SourceLink, Quote, Kicker, STATUS } from "../shared/ui.jsx";

const VERDICT_STATE = { conflict: "fail", "no conflict": "pass", "cannot decide": "open", "no answer": "waiting" };

function Card({ children, className = "" }) {
  return <section className={`rounded-lg border border-line bg-surface p-4 ${className}`}>{children}</section>;
}

export function EmptyBoard() {
  return (
    <div className="mx-auto mt-[10vh] max-w-md text-center">
      <svg viewBox="0 0 100 100" className="mx-auto size-28" aria-hidden="true">
        <circle cx="50" cy="50" r="27" fill="#fff" stroke="#27272a" strokeWidth="4" />
        <circle cx="50" cy="50" r="8" fill="#0d9488" />
        <circle cx="50" cy="10" r="7" fill="#b7791f" /><circle cx="90" cy="50" r="7" fill="#0d9488" />
        <circle cx="50" cy="90" r="7" fill="#9d174d" /><circle cx="10" cy="50" r="7" fill="#6b21a8" />
      </svg>
      <h2 className="mt-4 font-display text-2xl font-bold">Put a term on the table</h2>
      <p className="mt-2 text-ink-2">Pick a real proposal from the case file, or write your own. Then ask every party's desk at once. Each desk is a separate agentic site that answers only from what its party had published by that date.</p>
      <p className="mt-3 font-display text-sm font-semibold text-accent-2">The model reads. Code decides.</p>
    </div>
  );
}

function TermHeader({ store, onAsk }) {
  const t = store.target();
  const p = store.proposal();
  const rec = store.recordedFor(t.id);
  // Split on commas and semicolons, but not inside brackets.
  const chips = t.short.split(/[,;]\s*(?![^(]*\))/).filter(Boolean);
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Kicker>Term under review</Kicker>
            <span className="rounded-sm bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-ink-2 tnum">Judged as of {t.date}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl leading-[30px] font-bold tracking-[-0.25px]">{t.title}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {chips.map((c) => <span key={c} className="rounded-sm border border-line bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink">{c}</span>)}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button id="ask-all" type="button" onClick={onAsk} disabled={store.asking} className="inline-flex items-center gap-1.5 rounded-md bg-graphite px-4 py-2 font-display text-sm font-semibold text-white hover:bg-ink disabled:opacity-60"><Send className="size-4" aria-hidden="true" />{store.asking ? "Asking the desks…" : "Ask every desk"}</button>
          {rec && <button id="replay" type="button" onClick={() => store.replay()} disabled={store.asking} className="inline-flex items-center gap-1.5 rounded-md border border-line-2 bg-surface px-3 py-2 font-display text-sm font-semibold hover:bg-surface-2"><PlayCircle className="size-4" aria-hidden="true" />Replay a recorded run</button>}
          <button id="clear" type="button" onClick={() => store.clear()} className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 font-display text-sm font-semibold text-ink-2 hover:bg-surface-2"><Trash2 className="size-4" aria-hidden="true" />Clear</button>
        </div>
      </div>
      {store.replayMeta && <p id="replay-note" className="mt-3 rounded-md border border-accent/30 bg-accent-soft/60 px-3 py-2 text-[13px] font-semibold text-accent-2">Replay of a recorded run: {store.replayMeta.model}, {fmtDate(store.replayMeta.date)}. The desks' answers go through the same Arbiter as a live run.</p>}
      {p && (
        <details className="mt-3 group">
          <summary className="cursor-pointer font-display text-[13px] font-semibold text-ink-2">Terms as published (verbatim quotes and sources)</summary>
          <ul id="target-terms" className="mt-2 grid gap-2">
            {p.terms.map((term) => (
              <li key={term.text} className="rounded-md bg-surface-2 p-3"><Quote className="text-sm">{term.text}</Quote><div className="mt-1 pl-3"><SourceLink source={store.case.sources[term.source]} /></div></li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

function Tests({ store }) {
  const tests = store.case.tests;
  if (!tests) return null;
  const src = store.case.sources[tests.source];
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[15px] font-semibold">Three published tests</h2>
        <SourceLink source={src} label={`${fmtDate(src.date)} announcement`} />
      </div>
      <p className="mt-0.5 text-[13px] text-ink-2">{tests.intro}</p>
      <div id="tests" className="mt-3 grid gap-2">
        {tests.items.map((t) => {
          const st = store.state(t.desk);
          return (
            <div key={t.id} className="rounded-md border border-line bg-surface p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-sm font-semibold">{t.label}</p>
                <StatusBadge state={st} word />
              </div>
              <p className="mt-1 text-[13px] leading-[19px] text-ink-2">&ldquo;{t.text}&rdquo;</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-2"><PartyDot party={t.desk} />Judged by the {store.case.desks[t.desk].short} desk</p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function LiveMap({ store }) {
  const pos = { occ: [150, 40], bondholders: [262, 125], ministry: [150, 210], imf: [38, 125] };
  const col = { pass: "#15803d", fail: "#b91c1c", open: "#b45309", waiting: "#d4d4d8", asking: "#0d9488" };
  const fill = { occ: "#b7791f", bondholders: "#0d9488", ministry: "#9d174d", imf: "#6b21a8" };
  const mark = { pass: "✓", fail: "✕", open: "?", asking: "…" };
  const res = store.arbiter();
  return (
    <Card className="flex flex-col">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-[15px] font-semibold">Live desk map</h2>
        <span className="font-mono text-xs text-ink-2">4 desks → Arbiter</span>
      </div>
      <svg id="topo" viewBox="0 0 300 250" className="mx-auto mt-2 w-full max-w-[300px]" aria-hidden="true">
        {PARTIES.map((k) => {
          const st = store.state(k);
          const [x, y] = pos[k];
          return <line key={k} x1="150" y1="125" x2={x} y2={y} stroke={col[st]} strokeWidth={st === "waiting" ? 1.5 : 2.5} strokeDasharray={st === "waiting" || st === "asking" ? "4 4" : undefined} className={st === "asking" ? "transition-opacity duration-200 [animation:pulse_1.6s_ease-in-out_infinite]" : ""} />;
        })}
        <rect x="104" y="103" width="92" height="44" rx="8" fill="#27272a" />
        <text x="150" y="122" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700" fontFamily="Albert Sans">Arbiter</text>
        <text x="150" y="137" textAnchor="middle" fill="#a1a1aa" fontSize="8.5" fontFamily="Source Code Pro">{res ? res.result.toUpperCase() : "fixed-rule code"}</text>
        {PARTIES.map((k) => {
          const st = store.state(k);
          const [x, y] = pos[k];
          return (
            <g key={k}>
              <circle cx={x} cy={y} r="20" fill="#fff" stroke={fill[k]} strokeWidth="3" />
              <text x={x} y={y + 5} textAnchor="middle" fill={fill[k]} fontSize="14" fontWeight="700" fontFamily="Albert Sans">{store.case.desks[k].short[0]}</text>
              {mark[st] && <><circle cx={x + 15} cy={y - 15} r="8.5" fill={col[st]} stroke="#fff" strokeWidth="2" /><text x={x + 15} y={y - 11.5} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">{mark[st]}</text></>}
            </g>
          );
        })}
      </svg>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        {PARTIES.map((k) => <li key={k} className="flex items-center gap-1.5"><PartyDot party={k} />{store.case.desks[k].short}<span className="ml-auto"><StatusBadge state={store.state(k)} word className="!px-1.5 !py-0" /></span></li>)}
      </ul>
    </Card>
  );
}

function ArbiterBanner({ store }) {
  const res = store.arbiter();
  const state = !res ? "waiting" : { blocked: "fail", open: "open", clear: "pass" }[res.result];
  const s = STATUS[state];
  const Icon = s.Icon;
  const title = !res ? (store.asking ? "Asking the desks…" : "Waiting for the desks") : { blocked: "Blocked", open: "Open", clear: "Clear" }[res.result];
  const text = !res ? (store.runNote || "Select “Ask every desk”, or ask in the chat.") : res.text.replace(/^\w+: /, "");
  return (
    <div id="arbiter" role="status" className={`flex items-start gap-3 rounded-lg border p-4 ${s.cls}`}>
      <Scale className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-display text-sm font-bold"><Icon className="mr-1 inline size-4 align-[-3px]" aria-hidden="true" />Arbiter: {title}</p>
        <p className="mt-0.5 text-sm">{text}</p>
      </div>
    </div>
  );
}

function PartyCard({ store, row }) {
  const d = store.case.desks[row.party];
  const p = store.proposal();
  const st = row.verdict === "no answer" && store.asking ? "asking" : VERDICT_STATE[row.verdict];
  const outs = p ? p.outcome.filter((o) => o.party === row.party) : [];
  const verified = String(row.check || "").startsWith("quote verified");
  return (
    <article className="relative flex flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-4">
      <span className={`absolute inset-x-0 top-0 h-[3px] ${PARTY[row.party].bar}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 font-display text-[15px] font-semibold"><PartyDot party={row.party} />{d.short}</p>
          <p className="text-xs text-ink-2">{d.party} · <a className="font-semibold text-accent-2 hover:underline" href={d.page} target="_blank" rel="noopener">Open desk ↗</a></p>
        </div>
        <StatusBadge state={st} />
      </div>
      {row.claimed && <p className="rounded-sm bg-open-soft px-2 py-1 text-xs text-open-ink">The answer given was &ldquo;{row.claimed}&rdquo;, but the Arbiter did not accept it.</p>}
      {row.verdict === "no answer" ? (
        <p className="text-[13px] text-ink-2 italic">{store.asking ? "Waiting for this desk's answer…" : "Not asked yet."}</p>
      ) : (
        <div className="grid gap-1.5">
          {row.quote && <Quote className="text-sm">{row.quote}</Quote>}
          <div className="flex flex-wrap items-center gap-2 pl-3">
            {row.source && <SourceLink source={row.source} />}
            {row.condition_id && <span className="font-mono text-[11px] text-ink-2">{row.condition_id}</span>}
          </div>
          {row.reason && <p className="text-[13px] text-ink-2">{row.reason}</p>}
          {row.check && <span className={`self-start rounded-sm border px-2 py-0.5 font-display text-xs font-semibold ${verified ? "border-pass/30 bg-pass-soft text-pass-ink" : row.check === "no rule cited" ? "border-line bg-wait-soft text-wait" : "border-fail/30 bg-fail-soft text-fail-ink"}`}>{verified ? `✓ ${row.check[0].toUpperCase()}${row.check.slice(1)}` : row.check === "no rule cited" ? "— No rule cited" : `✕ ${row.check}`}</span>}
        </div>
      )}
      {p && (
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-2 text-xs text-ink-2">
          <span className="font-display font-semibold uppercase tracking-[0.06em]">What happened</span>
          {outs.length ? outs.map((o) => <span key={o.source + o.result} className="flex items-center gap-1.5"><span className={`rounded-sm px-1.5 py-0.5 font-semibold ${o.result === "accepted" ? "bg-pass-soft text-pass-ink" : o.result === "rejected" ? "bg-fail-soft text-fail-ink" : "bg-wait-soft text-wait"}`}>{o.result}</span><SourceLink source={store.case.sources[o.source]} label={fmtDate(store.case.sources[o.source].date)} /></span>) : <span>nothing public</span>}
        </div>
      )}
    </article>
  );
}

function Receipt({ store }) {
  if (!store.receipt) return null;
  const download = () => {
    const file = { sha256_of_receipt_text: store.receipt.hash, receipt_text: store.receipt.text };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
    a.download = `commontable-receipt-${store.target().id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <section id="receipt" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-graphite p-4 text-white">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-[0.08em] text-zinc-300"><Fingerprint className="size-4" aria-hidden="true" />Arbiter receipt</p>
        <p className="mt-1 font-mono text-xs break-all"><span className="text-zinc-400">sha256 </span><span id="fingerprint">{store.receipt.hash}</span></p>
        <p className="mt-1 max-w-[70ch] text-xs text-zinc-400">A fingerprint of the term, every desk's verdict, quote, check and source, and the Arbiter's result. Anyone can recompute it from the downloaded file.</p>
      </div>
      <button id="download-receipt" type="button" onClick={download} className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-2 font-display text-sm font-semibold text-ink hover:bg-zinc-100"><Download className="size-4" aria-hidden="true" />Download receipt (.json)</button>
    </section>
  );
}

export function Workbench({ store, onAsk }) {
  if (!store.target()) return <EmptyBoard />;
  return (
    <div className="grid gap-4">
      <TermHeader store={store} onAsk={onAsk} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Tests store={store} />
        <LiveMap store={store} />
      </div>
      <ArbiterBanner store={store} />
      <div>
        <div className="mb-2 flex items-baseline justify-between"><Kicker>Four party desk results</Kicker><span className="text-xs text-ink-2">Each quote checked by plain code</span></div>
        <p className="mb-2 text-xs text-ink-2">Each verdict and reason is written by an AI model. The Arbiter checks that the quote is real and was published in time, not that the reading is right.</p>
        <div id="seats" className="grid gap-3 lg:grid-cols-2">{store.rows().map((r) => <PartyCard key={r.party} store={store} row={r} />)}</div>
      </div>
      <Receipt store={store} />
    </div>
  );
}
