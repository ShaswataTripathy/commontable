import { ArrowRight, BookOpen, FileText, Gavel, LayoutDashboard, Scale, Split, CalendarClock, Quote as QuoteIcon } from "lucide-react";
import { fmtDate, PARTIES, useStore } from "../shared/core.js";
import { AssistantDock, useKeyStatus } from "../shared/Assistant.jsx";
import { Workbench } from "../table/Workbench.jsx";
import { askEveryDesk } from "../table/ask.js";
import { PartyDot, PARTY, Kicker } from "../shared/ui.jsx";
import { SiteHeader } from "../shared/SiteHeader.jsx";
import { useWatchStatus, ago } from "../shared/watch.js";
import { proposalStatus } from "../../../lib/watch-core.js";

const CGD = "https://www.cgdev.org/sites/default/files/comparability-treatment-where-do-we-stand.pdf";


function Section({ kicker, title, children, id }) {
  return (
    <section id={id} className="border-t border-line py-14">
      <Kicker>{kicker}</Kicker>
      <h2 className="mt-1 max-w-[30ch] font-display text-2xl leading-[30px] font-bold tracking-[-0.25px]">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

const DESK_LINE = {
  occ: "China, France and the other official bilateral lenders. They publish little; most of what is public is in letters attached to Ethiopia's announcements.",
  bondholders: "The committee holding about 45% of the bond. Its proposals and statements are public; its minimum terms are not.",
  ministry: "The debtor. It publishes its proposals, the result of each round of talks and its commitments to official creditors.",
  imf: "The IMF programme. Its press releases set the frame; the relief each creditor group must give is not published.",
};

function PendingChip({ p }) {
  const st = proposalStatus(p);
  const cls = st.state === "open" ? "bg-accent-soft text-accent-2" : st.state === "overdue" ? "bg-fail-soft text-fail-ink" : st.state === "closed" ? "bg-open-soft text-open-ink" : "bg-wait-soft text-wait";
  return <span className={`rounded-sm px-1.5 py-0.5 text-[11px] font-semibold ${cls}`}>{st.label}</span>;
}

function Freshness() {
  const s = useWatchStatus();
  if (!s) return null;
  const m = s.summary;
  const need = m.attention + m.new_items + m.due;
  return (
    <a href="updates.html" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-line bg-surface px-3 py-2 text-[13px] hover:border-line-2">
      <span className={`size-2 rounded-full ${need ? "bg-open" : "bg-pass"}`} aria-hidden="true" />
      <span className="font-semibold">Sources checked {ago(s.checked_at)}</span>
      <span className="text-ink-2">{m.quotes_live} of {m.quotes} quotes found on the live pages{m.known ? `, ${m.known} known differences explained` : ""} · {need ? `${need} item(s) waiting for review` : "nothing waiting"}</span>
      <span className="ml-auto font-display font-semibold text-accent-2">Updates <ArrowRight className="inline size-3.5" aria-hidden="true" /></span>
    </a>
  );
}

// The assistant and the table it fills, live on the home page.
function TryIt({ store }) {
  useStore(store);
  const keyStatus = useKeyStatus();
  const target = store.target();
  const canReplay = !!(target && store.recordedFor(target.id));
  return (
    <Section id="try" kicker="Try it here" title="Ask the four desks and watch the table fill">
      <p className="-mt-3 mb-5 max-w-[75ch] text-ink-2">This example term includes a value recovery instrument (VRI), which pays bondholders more if exports grow. Has any party already spoken against that in public? Replay the recorded run, or ask the desks yourself.</p>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <aside aria-label="Assistant" className="flex h-[640px] flex-col overflow-hidden rounded-lg border border-line bg-surface lg:sticky lg:top-[76px] lg:order-2 lg:h-[calc(100dvh-96px)] lg:max-h-[760px]">
          <AssistantDock
            title="CommonTable assistant"
            intro={canReplay ? "Watch a recorded run of this term, or connect your own AI key to ask the four desks live." : "Connect your own AI key to ask the four desks live. Your key stays in this browser."}
            canReplay={canReplay}
            onReplay={() => store.replay()}
          />
        </aside>
        <div className="min-w-0 lg:order-1"><Workbench store={store} onAsk={() => askEveryDesk(store, keyStatus)} /></div>
      </div>
    </Section>
  );
}

export function App({ store }) {
  const c = store.case;
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader current="home" />
      <main className="mx-auto max-w-6xl px-4 lg:px-6">
        <section className="grid items-center gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-20">
          <div>
            <span className="rounded-sm border border-line bg-surface px-2 py-1 font-mono text-xs text-ink-2">Sovereign debt · open agentic web</span>
            <h1 className="mt-5 max-w-[20ch] font-display text-[32px] leading-[38px] font-bold tracking-[-0.5px] lg:text-[44px] lg:leading-[50px]">Every party's conditions in a debt restructuring, checked on one table.</h1>
            <p className="mt-5 max-w-[60ch] text-[17px] leading-7 text-ink-2">The debtor, its official creditors, its bondholders and the IMF each publish their own conditions, in different documents at different times. CommonTable gives each party its own agentic site and asks all four about a proposed term at once. Every answer must quote a published rule, and a fixed-rule Arbiter checks each quote.</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <a href="workbench.html" className="inline-flex items-center gap-2 rounded-md bg-graphite px-5 py-2.5 font-display text-[15px] font-semibold text-white hover:bg-ink">Open the workbench<ArrowRight className="size-4" aria-hidden="true" /></a>
              <a href="about.html" className="inline-flex items-center gap-2 rounded-md border border-line-2 bg-surface px-5 py-2.5 font-display text-[15px] font-semibold hover:bg-surface-2"><BookOpen className="size-4" aria-hidden="true" />How it works</a>
            </div>
            <p className="mt-5 font-display text-sm font-semibold text-accent-2">The model reads. Code decides.</p>
          </div>
          <div className="rounded-lg border border-line bg-surface p-5">
            <svg viewBox="0 0 400 300" className="w-full" role="img" aria-label="Four party desks around one table, with the Arbiter in the middle.">
              <circle cx="200" cy="150" r="92" fill="#f4f4f5" stroke="#27272a" strokeWidth="5" />
              <rect x="152" y="128" width="96" height="44" rx="8" fill="#27272a" />
              <text x="200" y="148" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="Albert Sans">Arbiter</text>
              <text x="200" y="163" textAnchor="middle" fill="#a1a1aa" fontSize="9" fontFamily="Source Code Pro">code, not a model</text>
              {[["occ", 200, 34, "#b7791f"], ["bondholders", 344, 150, "#0d9488"], ["ministry", 200, 266, "#9d174d"], ["imf", 56, 150, "#6b21a8"]].map(([k, x, y, col]) => (
                <g key={k}>
                  <circle cx={x} cy={y} r="24" fill="#fff" stroke={col} strokeWidth="4" />
                  <text x={x} y={y + 6} textAnchor="middle" fill={col} fontSize="17" fontWeight="700" fontFamily="Albert Sans">{c.desks[k].short[0]}</text>
                </g>
              ))}
            </svg>
            <ul className="mt-3 grid grid-cols-2 gap-1.5 text-[13px]">
              {PARTIES.map((k) => <li key={k} className="flex items-center gap-1.5"><PartyDot party={k} />{c.desks[k].short}</li>)}
            </ul>
          </div>
        </section>

        <TryIt store={store} />

        <Section kicker="The problem" title="Deals stall on one question: is every creditor treated fairly?">
          <div className="grid gap-3 md:grid-cols-3">
            {[
              [Split, "Conditions are scattered", "Each party states its conditions in its own press releases, letters and programme reviews, published months apart."],
              [CalendarClock, "Timing matters", "A deal can only be judged against what was public on the day it was proposed. Rules published later change the picture."],
              [FileText, "Some rules are never published", "Key terms, like the official creditors' memorandum, stay private. A fair check must say so instead of guessing."],
            ].map(([Icon, t, d]) => (
              <article key={t} className="rounded-lg border border-line bg-surface p-4">
                <Icon className="size-5 text-accent-2" aria-hidden="true" />
                <h3 className="mt-2 font-display text-[15px] font-semibold">{t}</h3>
                <p className="mt-1 text-[13px] leading-[19px] text-ink-2">{d}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 text-[13px] text-ink-2"><QuoteIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>&ldquo;Inter-creditor issues, related to &ldquo;Comparability of Treatment&rdquo; (CoT), appear to be a main contributor to the delays.&rdquo; <a className="font-semibold text-accent-2 hover:underline" href={CGD} target="_blank" rel="noopener">Andrew Powell, Center for Global Development</a></span></p>
        </Section>

        <Section kicker="How it works" title="Four sites, one question, one fixed-rule check">
          <ol className="grid gap-3 md:grid-cols-3">
            {[
              [Gavel, "Each party has a desk", "A separate agentic site per party, quoting only that party's published conditions, word for word, with dates and sources."],
              [CalendarClock, "Desks are asked as of a date", "Each desk judges a term only with what its party had published by the proposal's date, and must cite an exact rule."],
              [Scale, "The Arbiter checks the quotes", "Plain code, not a model: an answer without an exact, dated quote becomes “can't decide”. Any conflict blocks the term."],
            ].map(([Icon, t, d], i) => (
              <li key={t} className="rounded-lg border border-line bg-surface p-4">
                <p className="flex items-center gap-2 font-mono text-xs text-ink-2"><Icon className="size-4" aria-hidden="true" />Step {i + 1}</p>
                <h3 className="mt-1 font-display text-[15px] font-semibold">{t}</h3>
                <p className="mt-1 text-[13px] leading-[19px] text-ink-2">{d}</p>
              </li>
            ))}
          </ol>
          <a href="about.html" className="mt-4 inline-flex items-center gap-1 font-display text-sm font-semibold text-accent-2 hover:underline">Method, spec checks and results <ArrowRight className="size-4" aria-hidden="true" /></a>
        </Section>

        <Section kicker="The four party desks" title="Each party publishes on its own site">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {PARTIES.map((k) => (
              <a key={k} href={c.desks[k].page} target="_blank" rel="noopener" className="group relative overflow-hidden rounded-lg border border-line bg-surface p-4 hover:border-line-2">
                <span className={`absolute inset-x-0 top-0 h-[3px] ${PARTY[k].bar}`} aria-hidden="true" />
                <p className="flex items-center gap-2 font-display text-[15px] font-semibold"><PartyDot party={k} />{c.desks[k].short} desk</p>
                <p className="mt-0.5 text-xs text-ink-2">{c.desks[k].party}</p>
                <p className="mt-2 text-[13px] leading-[19px] text-ink-2">{DESK_LINE[k]}</p>
                <p className="mt-3 font-mono text-[11px] text-ink-2">{new URL(c.desks[k].page).host}</p>
                <p className="mt-1 font-display text-[13px] font-semibold text-accent-2 group-hover:underline">Open desk ↗</p>
              </a>
            ))}
          </div>
        </Section>

        <Section kicker="The case" title={c.title}>
          <p className="max-w-[70ch] text-ink-2">{c.summary} {c.as_of_note}</p>
          <Freshness />
          <ol className="mt-5 grid gap-2">
            {c.proposals.map((p) => (
              <li key={p.id}>
                <a href={`workbench.html?proposal=${p.id}`} className="grid items-center gap-2 rounded-md border border-line bg-surface p-3 hover:border-line-2 md:grid-cols-[120px_minmax(0,1fr)_auto]">
                  <span className="font-mono text-xs text-ink-2 tnum">{fmtDate(p.date)}</span>
                  <span>
                    <span className="block font-display text-[15px] font-semibold">{p.title}</span>
                    <span className="block text-[13px] text-ink-2">{p.short} · by {p.by}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    {p.outcome.length ? p.outcome.map((o) => <span key={o.party + o.result} className={`rounded-sm px-1.5 py-0.5 text-[11px] font-semibold ${o.result === "accepted" ? "bg-pass-soft text-pass-ink" : o.result === "rejected" ? "bg-fail-soft text-fail-ink" : "bg-wait-soft text-wait"}`}>{c.desks[o.party].short}: {o.result}</span>) : <PendingChip p={p} />}
                    <span className="ml-1 font-display text-[13px] font-semibold text-accent-2">Check it <ArrowRight className="inline size-3.5" aria-hidden="true" /></span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </Section>

        <Section kicker="Results" title="A strong model beats simple rules, and misses only what was never published">
          <div className="grid gap-3 md:grid-cols-2">
            {[["Gate set", "20 real clause pairs", 90, 55], ["Fresh set", "12 pairs labelled by the parties' own verdicts", 83, 50]].map(([t, d, m, b]) => (
              <div key={t} className="rounded-lg border border-line bg-surface p-4">
                <p className="font-display text-[15px] font-semibold">{t} <span className="font-body text-[13px] font-normal text-ink-2">· {d}</span></p>
                <div className="mt-3 flex items-end gap-6">
                  <p><span className="block font-display text-3xl font-bold tnum">{m}%</span><span className="text-xs text-ink-2">strong model</span></p>
                  <p><span className="block font-display text-3xl font-bold text-outline tnum">{b}%</span><span className="text-xs text-ink-2">best simple baseline</span></p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 max-w-[75ch] text-[13px] text-ink-2">Small samples, one blind run each. Both misses on the fresh set were rejections based on rules that were never published, which is why CommonTable answers &ldquo;open&rdquo; instead of guessing. <a href="about.html#results" className="font-semibold text-accent-2 hover:underline">Full results and limitations</a></p>
        </Section>

        <section className="my-14 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-graphite p-6 text-white">
          <div>
            <p className="font-display text-xl font-bold">Put a term on the table</p>
            <p className="mt-1 text-sm text-zinc-300">Bring your own AI key, or explore the case file and the desks without one.</p>
          </div>
        </section>

        <footer className="border-t border-line py-8 text-xs text-ink-2">A learning tool built from public documents. Not affiliated with, or speaking for, any government, creditor or the IMF. Not investment or legal advice.</footer>
      </main>
    </div>
  );
}
