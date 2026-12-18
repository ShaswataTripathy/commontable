import { useEffect, useState } from "react";
import { BookOpen, Code2, Database, FileJson, Github, LayoutDashboard, CheckCircle2, XCircle } from "lucide-react";
import { PARTIES } from "../shared/core.js";
import { PartyDot, Kicker } from "../shared/ui.jsx";
import { SiteHeader } from "../shared/SiteHeader.jsx";

const REPO = "https://github.com/ShaswataTripathy/commontable";
const SPEC = "https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md";
const RESULTS = [
  { test: "Gate set: 20 real clause pairs (labels by us)", strong: 90, small: 55, baseline: 55 },
  { test: "Fresh set: 12 pairs labelled by the parties' own verdicts", strong: 83, small: 67, baseline: 50 },
];
const SERIES = [["strong", "Strong model (Claude Sonnet, blind run)", "#27272a"], ["small", "Small model (Qwen3-VL 4B)", "#0d9488"], ["baseline", "Best simple baseline", "#a1a1aa"]];

function Section({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-line py-10">
      <h2 className="mb-4 font-display text-2xl font-bold tracking-[-0.25px]">{title}</h2>
      {children}
    </section>
  );
}

function Figure({ c }) {
  const ys = [28, 96, 164, 232];
  const fill = { occ: "#b7791f", bondholders: "#0d9488", ministry: "#9d174d", imf: "#6b21a8" };
  return (
    <figure className="rounded-lg border border-line bg-surface p-4">
      <svg viewBox="0 0 900 300" className="w-full" role="img" aria-label="A proposed term goes to four party desks on separate sites; their quoted answers go to a fixed-rule Arbiter, which fills one table.">
        <rect x="10" y="108" width="190" height="96" rx="8" fill="#f4f4f5" stroke="#d4d4d8" />
        <text x="26" y="136" fontFamily="Albert Sans" fontWeight="700" fontSize="14" fill="#18181b">Proposed term</text>
        <text x="26" y="156" fontFamily="Source Code Pro" fontSize="11" fill="#52525b">as of 2026-01-02</text>
        <text x="26" y="180" fontFamily="PT Sans" fontSize="12" fill="#18181b">15% haircut · 6.125% coupon</text>
        <text x="26" y="196" fontFamily="PT Sans" fontSize="12" fill="#18181b">VRI on exports</text>
        {PARTIES.map((k, i) => (
          <g key={k}>
            <path d={`M200 156 C 250 156, 260 ${ys[i] + 22}, 300 ${ys[i] + 22}`} fill="none" stroke={fill[k]} strokeWidth="2" strokeDasharray="5 4" />
            <rect x="300" y={ys[i]} width="230" height="44" rx="8" fill="#fff" stroke="#e4e4e7" />
            <rect x="300" y={ys[i]} width="4" height="44" fill={fill[k]} />
            <text x="316" y={ys[i] + 19} fontFamily="Albert Sans" fontWeight="600" fontSize="13" fill="#18181b">{c.desks[k].short} desk</text>
            <text x="316" y={ys[i] + 35} fontFamily="Source Code Pro" fontSize="10" fill="#52525b">own site · {new URL(c.desks[k].page).host}</text>
            <path d={`M530 ${ys[i] + 22} C 570 ${ys[i] + 22}, 575 156, 610 156`} fill="none" stroke={fill[k]} strokeWidth="2" />
          </g>
        ))}
        <rect x="610" y="122" width="120" height="68" rx="8" fill="#27272a" />
        <text x="670" y="152" textAnchor="middle" fontFamily="Albert Sans" fontWeight="700" fontSize="14" fill="#fff">Arbiter</text>
        <text x="670" y="172" textAnchor="middle" fontFamily="Source Code Pro" fontSize="10" fill="#a1a1aa">fixed rules · quote check</text>
        <path d="M730 156 L 752 156" stroke="#27272a" strokeWidth="2" />
        <rect x="752" y="80" width="138" height="152" rx="8" fill="#fff" stroke="#d4d4d8" />
        <rect x="752" y="80" width="138" height="28" rx="8" fill="#fef3c7" />
        <text x="821" y="99" textAnchor="middle" fontFamily="Albert Sans" fontWeight="700" fontSize="12" fill="#78350f">OPEN</text>
        {PARTIES.map((k, i) => <g key={k}><circle cx="768" cy={128 + i * 26} r="5" fill={fill[k]} /><text x="780" y={132 + i * 26} fontFamily="PT Sans" fontSize="12" fill="#18181b">{c.desks[k].short}</text></g>)}
      </svg>
      <figcaption className="mt-3 text-[13px] leading-[19px] text-ink-2"><b className="text-ink">Figure 1.</b> How it works (answers shown are illustrative). A proposed term goes to four desks. Each desk is a separate agentic site that publishes one party's conditions as quotes from public documents, and runs in the visitor's browser after consent. A fixed-rule Arbiter, not a model, keeps an answer only if its quote is found word for word in a rule published by the proposal's date, then fills one table.</figcaption>
    </figure>
  );
}

function SpecChecks({ c }) {
  const files = [
    ["CommonTable · agent-manifest.json", "./agent-manifest.json"],
    ["CommonTable · links.json", "./links.json"],
    ["CommonTable · commontable.network.json", "./commontable.network.json"],
    ...PARTIES.flatMap((k) => [[`${c.desks[k].short} desk · agent-manifest.json`, `${c.desks[k].page}agent-manifest.json`], [`${c.desks[k].short} desk · conditions.json`, c.desks[k].conditions_url]]),
  ];
  const [checks, setChecks] = useState(null);
  const [file, setFile] = useState(0);
  const [json, setJson] = useState("Loading…");
  const get = (u) => fetch(new URL(u, document.baseURI), { credentials: "omit" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  useEffect(() => {
    (async () => {
      const own = await get("./agent-manifest.json");
      const net = own && await get(own.networks?.[0]?.hocon || "");
      const desks = await Promise.all(PARTIES.map((k) => get(`${c.desks[k].page}agent-manifest.json`)));
      const peers = own?.allowed_peers || [];
      setChecks([
        [own?.networks?.[0]?.name && own.networks[0].front_man, "Manifest names the network, its front agent and its network file"],
        [!!net?.tools?.length, "Network file is resolved, data-only JSON (Neuro SAN format)"],
        [own?.peer_policy?.mode === "closed" && PARTIES.every((k) => peers.includes(new URL(c.desks[k].page).origin)), "Closed peer policy; the four desk origins are the only allowed peers"],
        [desks.every(Boolean), "Each desk's manifest is readable from this origin (CORS)"],
        [desks.every((m) => m?.actions?.bridge), "Each desk shares its read through an action bridge"],
        [!!own?.llm_router?.byok_router, "Inference is pluggable: bring your own key, sent only to your chosen router"],
        [own?.deployment?.mode === "static", "Static hosting, no server-side agent runtime"],
      ]);
    })();
  }, [c]);
  useEffect(() => { setJson("Loading…"); get(files[file][1]).then((d) => setJson(d ? JSON.stringify(d, null, 2).slice(0, 12000) : `Could not read ${files[file][1]}`)); }, [file]);
  return (
    <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <ul id="spec-checks" className="grid content-start gap-2">
        {(checks || []).map(([ok, t]) => <li key={t} className="flex items-start gap-2 rounded-md border border-line bg-surface p-3 text-sm">{ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pass" aria-label="pass" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-fail" aria-label="fail" />}{t}</li>)}
        {!checks && <li className="text-sm text-ink-2">Reading the five sites…</li>}
      </ul>
      <div className="overflow-hidden rounded-lg border border-line bg-graphite">
        <div className="flex items-center gap-2 border-b border-zinc-700 p-2">
          <FileJson className="size-4 text-zinc-400" aria-hidden="true" />
          <label htmlFor="spec-file" className="sr-only">File</label>
          <select id="spec-file" value={file} onChange={(e) => setFile(Number(e.target.value))} className="min-w-0 flex-1 rounded-sm border border-zinc-600 bg-zinc-800 px-2 py-1 font-mono text-xs text-white">
            {files.map(([l], i) => <option key={l} value={i}>{l}</option>)}
          </select>
          <a id="spec-open" href={new URL(files[file][1], document.baseURI).href} target="_blank" rel="noopener" className="font-display text-xs font-semibold text-accent-soft hover:underline">open raw</a>
        </div>
        <pre className="max-h-[420px] overflow-auto p-4 font-mono text-xs leading-5 text-zinc-100"><code id="spec-code">{json}</code></pre>
      </div>
    </div>
  );
}

function Chart() {
  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <p className="font-display text-[15px] font-semibold">Accuracy at spotting conflicts between a term and a party's rule</p>
      <div className="mt-2 flex flex-wrap gap-4 text-[13px] text-ink-2">{SERIES.map(([, n, c]) => <span key={n} className="inline-flex items-center gap-1.5"><i className="size-3 rounded-sm" style={{ background: c }} />{n}</span>)}</div>
      <div className="mt-4 grid gap-5">
        {RESULTS.map((r) => (
          <div key={r.test} className="grid gap-2 md:grid-cols-[220px_minmax(0,1fr)] md:items-center">
            <p className="text-sm font-semibold">{r.test}</p>
            <div className="grid gap-1.5">
              {SERIES.map(([k, n, c]) => (
                <div key={k} className="group relative flex items-center gap-2" tabIndex={0}>
                  <div className="h-5 rounded-r-sm" style={{ width: `${r[k] * 0.85}%`, background: c }} />
                  <span className="font-mono text-xs font-semibold tnum">{r[k]}%</span>
                  <span className="pointer-events-none absolute -top-7 left-0 rounded-sm bg-graphite px-2 py-0.5 text-xs whitespace-nowrap text-white opacity-0 group-hover:opacity-100 group-focus:opacity-100">{n}: {r[k]}%</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-display font-semibold text-ink-2">Show as a table</summary>
        <table className="mt-2 w-full border-collapse text-left text-[13px]">
          <thead><tr>{["Test", ...SERIES.map(([, n]) => n)].map((h) => <th key={h} className="border border-line bg-surface-2 p-2">{h}</th>)}</tr></thead>
          <tbody>{RESULTS.map((r) => <tr key={r.test}><td className="border border-line p-2">{r.test}</td>{SERIES.map(([k]) => <td key={k} className="border border-line p-2 font-mono tnum">{r[k]}%</td>)}</tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}

export function App({ c }) {
  const toc = [["abstract", "Abstract"], ["figure", "Figure"], ["method", "Method"], ["spec", "What each site publishes"], ["results", "Results"], ["current", "Keeping it current"], ["limits", "Limitations"], ["cite", "Cite"]];
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader current="about" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[200px_minmax(0,1fr)] lg:px-6">
        <nav aria-label="Sections" className="sticky top-14 hidden self-start py-10 lg:block">
          <Kicker className="mb-2">On this page</Kicker>
          <ul className="grid gap-1 text-sm">{toc.map(([id, l]) => <li key={id}><a href={`#${id}`} className="text-ink-2 hover:text-ink">{l}</a></li>)}</ul>
        </nav>
        <main className="min-w-0">
          <section className="py-10">
            <span className="rounded-sm border border-line bg-surface px-2 py-1 font-mono text-xs text-ink-2">Open Agentic Web Challenge · 2026</span>
            <h1 className="mt-4 max-w-[26ch] font-display text-[28px] leading-[34px] font-bold tracking-[-0.5px] lg:text-4xl lg:leading-[42px]">CommonTable: every party's conditions in a sovereign debt restructuring, on one table</h1>
            <p className="mt-3 font-display font-semibold">Shaswata Tripathy <span className="font-normal text-ink-2">· Independent researcher</span></p>
            <p className="mt-1 font-display text-sm font-semibold text-accent-2">The model reads. Code decides.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={REPO} className="inline-flex items-center gap-1.5 rounded-md border border-line-2 bg-surface px-3 py-2 font-display text-sm font-semibold hover:bg-surface-2"><Github className="size-4" aria-hidden="true" />Code</a>
              <a href={`${REPO}/tree/main/data`} className="inline-flex items-center gap-1.5 rounded-md border border-line-2 bg-surface px-3 py-2 font-display text-sm font-semibold hover:bg-surface-2"><Database className="size-4" aria-hidden="true" />Data &amp; test sets</a>
              <a href={SPEC} className="inline-flex items-center gap-1.5 rounded-md border border-line-2 bg-surface px-3 py-2 font-display text-sm font-semibold hover:bg-surface-2"><BookOpen className="size-4" aria-hidden="true" />Spec it follows</a>
            </div>
          </section>

          <Section id="abstract" title="Abstract">
            <p className="max-w-[75ch] text-[16px] leading-7 text-ink-2">Sovereign debt restructurings stall on one question: does a proposed term treat every creditor fairly? The debtor, its official creditors, its bondholders and the IMF each answer with their own conditions, published in different documents at different times, and some are never published at all. Researchers point to these inter-creditor disputes as a main contributor to multi-year delays. <b className="text-ink">CommonTable</b> gives each party its own <em>desk</em>, an open agentic site that quotes only what that party has published, and asks all of them about a term at once. A fixed-rule <b className="text-ink">Arbiter</b> checks every quote and combines the answers: any conflict blocks the term, and a rule that is not public leaves it <em>open</em> instead of being guessed. On Ethiopia's 2024 Notes (2025 to 2026), replayed with only what each party had published by each date, the January 2026 deal comes out open rather than clear: the official creditors rejected it, but their objection to its value recovery instrument was only published four months later. In our tests, a strong model reached 90% and 83% accuracy on conflict detection against 55% and 50% for the best simple baselines; both misses on the fresh set were decided by rules that were never published.</p>
          </Section>

          <Section id="figure" title="How it works"><Figure c={c} /></Section>

          <Section id="method" title="Method">
            <div className="grid gap-3 md:grid-cols-3">
              {[
                ["occ", "One site per party", "Each desk publishes an agent network, a manifest and its party's conditions as conditions.json: every rule is a verbatim quote with a date and a source link, checked by script against a saved copy. Rules known to exist but never published are listed too."],
                ["bondholders", "Asked as of a date", "CommonTable loads each desk's network in the visitor's browser, after a consent card, on the visitor's own model. A desk judges a term only with what its party had published by the proposal's date, and must cite a rule id and an exact quote."],
                ["ministry", "A fixed-rule Arbiter", "Plain code, no model: a quote not found in the cited rule, a rule from the wrong desk or published after the date, all become “can't decide”. Then any conflict blocks the term, any open desk leaves it open, and only four clear answers make it clear."],
              ].map(([k, t, d], i) => (
                <article key={t} className="rounded-lg border border-line bg-surface p-4">
                  <p className="flex items-center gap-2 font-mono text-xs text-ink-2"><PartyDot party={k} />Step {i + 1}</p>
                  <h3 className="mt-1 font-display text-[15px] font-semibold">{t}</h3>
                  <p className="mt-1 text-[13px] leading-[19px] text-ink-2">{d}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section id="spec" title="What each site publishes">
            <p className="mb-4 max-w-[70ch] text-ink-2">Read live from the five sites, the way any other agent site would read them, following the Worldwide Agentic Web MVP spec (profile 0.3).</p>
            <SpecChecks c={c} />
          </Section>

          <Section id="results" title="Results">
            <Chart />
            <p className="mt-3 max-w-[80ch] text-[13px] leading-[19px] text-ink-2">The gate set is 20 verbatim clause pairs from Sri Lanka, Ethiopia, Ghana and Zambia that we labelled before any run. The fresh set is 12 new pairs whose answers come from the parties' own public verdicts, which the model never saw. Each figure is one blind run. The baseline is the best of keyword rules, a haircut/coupon/maturity calculator and always guessing the most common answer. Both strong-model misses on the fresh set were rejections based on rules that were never published (Ethiopia's official creditors' method; Zambia's non-public memorandum), which is why the Arbiter answers &ldquo;open&rdquo; rather than &ldquo;clear&rdquo; when no published rule decides.</p>
          </Section>

          <Section id="current" title="Keeping it current">
            <p className="max-w-[78ch] text-ink-2">A case file is out of date the day after it is written. Every six hours a GitHub Action re-checks each quote against its live source, reads the publishers' news pages for statements not yet in the case, and lists dates that passed with no outcome. For each new statement a model drafts what changed, and code keeps only items whose quote is found word for word, names the party it is filed under, states the result it claims, and comes after the proposal it decides. What passes is a pull request; a person merges it or not. The same drafter runs on the <a className="font-semibold text-accent-2 hover:underline" href="updates.html">Updates</a> page with the visitor's key.</p>
            <p className="mt-3 max-w-[78ch] text-[13px] leading-[19px] text-ink-2"><b className="text-ink">Replay test.</b> With each source's items removed (27 in all), the drafter put back 8 and 11 in two runs. The first version filed real quotes under the wrong party or result; the code checks added after reading those errors dropped all of them, and none of the 17 outcomes they let through was wrong. The checks were written on the same 11 sources, so the next new statement was the real test. <b className="text-ink">That came on 14 December 2026,</b> when the exchange offer passed. The watch found the statement within a day and opened a pull request, but the draft was not good enough: it repeated three known dates, and the model filed the result under Ethiopia instead of the bondholders, so the party check dropped it. A person recorded the result, and the checks and prompt were improved afterwards. <a className="font-semibold text-accent-2 hover:underline" href={`${REPO}/blob/main/eval/REPLAY.md`}>Full replay notes</a></p>
          </Section>

          <Section id="limits" title="Limitations">
            <ul className="grid gap-3 md:grid-cols-2">
              {[
                ["Small samples", "20 and 12 pairs; one pair moves the score by 5 to 8 points. Treat the numbers as a direction, not a benchmark."],
                ["Built from public text", "Desks quote what parties published; they do not speak for them, and much that matters is private."],
                ["A learning tool", "Ethiopia's exchange offer had an 11 December 2026 deadline; the case is updated as results are published. Nothing here is investment or legal advice."],
                ["Model-dependent", "A small 4B model scored 55% and 67%. The Arbiter limits the damage of a bad answer, but cannot make a weak model right."],
              ].map(([t, d]) => <li key={t} className="rounded-lg border border-open/30 bg-open-soft/50 p-4 text-sm"><b className="block font-display text-open-ink">{t}</b><span className="text-ink-2">{d}</span></li>)}
            </ul>
          </Section>

          <Section id="cite" title="Cite">
            <pre className="overflow-x-auto rounded-lg bg-graphite p-4 font-mono text-xs leading-5 text-zinc-100"><code>{`@misc{tripathy2026commontable,
  title  = {CommonTable: every party's conditions in a sovereign
            debt restructuring, on one table},
  author = {Tripathy, Shaswata},
  year   = {2026},
  note   = {Open Agentic Web Challenge},
  url    = {${REPO}}
}`}</code></pre>
          </Section>
          <footer className="border-t border-line py-8 text-xs text-ink-2">A learning tool built from public documents. Not affiliated with, or speaking for, any government, creditor or the IMF. Not investment or legal advice. <a className="inline-flex items-center gap-1 font-semibold text-accent-2" href={REPO}><Code2 className="size-3" aria-hidden="true" />Source</a></footer>
        </main>
      </div>
    </div>
  );
}
