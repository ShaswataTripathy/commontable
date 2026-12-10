import { useMemo, useState } from "react";
import { ArrowRight, CalendarClock, Check, CircleAlert, Download, ExternalLink, FileSearch, GitPullRequest, Info, Loader2, Radar, Sparkles, X } from "lucide-react";
import { fmtDate, loadModule } from "../shared/core.js";
import { Kicker } from "../shared/ui.jsx";
import { SiteHeader } from "../shared/SiteHeader.jsx";
import { useKeyStatus, settingsLink } from "../shared/Assistant.jsx";
import { useWatchStatus, ago, REPO } from "../shared/watch.js";
import { proposalStatus, draftPrompt, parseDraft, checkDraft, applyDraft, today } from "../../../lib/watch-core.js";

const STATE = {
  ok: ["All quotes found", "bg-pass-soft text-pass-ink border-pass/30", Check],
  changed: ["Quote missing", "bg-fail-soft text-fail-ink border-fail/30", X],
  blocked: ["Refuses scripts", "bg-open-soft text-open-ink border-open/30", CircleAlert],
  unreachable: ["Unreachable", "bg-fail-soft text-fail-ink border-fail/30", X],
  known: ["Known difference", "bg-wait-soft text-wait border-line", Info],
  linked: ["Page reachable", "bg-wait-soft text-wait border-line", Check],
};

function Chip({ state }) {
  const [label, cls, Icon] = STATE[state] || STATE.known;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-2 py-0.5 font-display text-xs font-semibold ${cls}`}><Icon className="size-3.5" aria-hidden="true" />{label}</span>;
}

function Panel({ kicker, title, children, aside }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div><Kicker>{kicker}</Kicker><h2 className="mt-1 font-display text-lg leading-6 font-bold">{title}</h2></div>
        {aside}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Stat({ value, label }) {
  return <p><span className="block font-display text-2xl font-bold tnum">{value}</span><span className="text-xs text-ink-2">{label}</span></p>;
}

function WatchPanel({ status }) {
  if (!status) return <Panel kicker="Step 1 · Watch" title="Every quote, re-checked against the live page"><p className="text-sm text-ink-2">Loading the latest check…</p></Panel>;
  const s = status.summary;
  return (
    <Panel kicker="Step 1 · Watch" title="Every quote, re-checked against the live page" aside={<span className="font-mono text-xs text-ink-2">checked {ago(status.checked_at)} · {status.from === "github" ? "live from GitHub" : "copy served with this site"}</span>}>
      <div className="flex flex-wrap gap-8">
        <Stat value={`${s.quotes_live}/${s.quotes}`} label="quotes found on the live pages" />
        <Stat value={`${s.ok}/${s.sources}`} label="sources match in full" />
        <Stat value={s.known} label="known, explained differences" />
        <Stat value={s.attention} label="need a look" />
      </div>
      <ul className="mt-5 divide-y divide-line border-y border-line">
        {status.sources.map((x) => (
          <li key={x.id} className="grid gap-1 py-2.5 md:grid-cols-[150px_minmax(0,1fr)_90px] md:items-center md:gap-3">
            <Chip state={x.known ? "known" : x.state === "ok" && !x.quotes ? "linked" : x.state} />
            <span className="min-w-0">
              <a href={x.url} target="_blank" rel="noopener" className="block truncate font-display text-[14px] font-semibold hover:underline">{x.title}</a>
              <span className="block text-xs text-ink-2">{x.publisher} · {fmtDate(x.date)}{x.note ? ` · ${x.note}` : ""}</span>
            </span>
            <span className="font-mono text-xs text-ink-2 md:text-right tnum">{x.quotes ? `${x.found ?? "–"}/${x.quotes} quotes` : "no quotes"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-2">A GitHub Action runs this check every six hours, saves the result and keeps one issue open while anything needs a look. <a className="font-semibold text-accent-2 hover:underline" href={`${REPO}/issues?q=label%3Awatch`} target="_blank" rel="noopener">Watch issues</a> · <a className="font-semibold text-accent-2 hover:underline" href={`${REPO}/actions/workflows/watch.yml`} target="_blank" rel="noopener">Runs</a></p>
    </Panel>
  );
}

function DatesPanel({ kase, status }) {
  const open = kase.proposals.filter((p) => p.milestones?.length);
  const items = status?.new_items || [];
  return (
    <Panel kicker="Step 2 · Find" title="Dates to watch, and statements not yet in the case">
      {open.map((p) => {
        const st = proposalStatus(p);
        return (
          <div key={p.id} className="rounded-md border border-line p-3">
            <p className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-[15px] font-semibold">{p.title}</span>
              <span className={`rounded-sm px-1.5 py-0.5 text-[11px] font-semibold ${st.state === "open" ? "bg-accent-soft text-accent-2" : st.state === "overdue" ? "bg-fail-soft text-fail-ink" : st.state === "decided" ? "bg-pass-soft text-pass-ink" : "bg-open-soft text-open-ink"}`}>{st.label || "decided"}</span>
            </p>
            <ol className="mt-3 grid gap-2">
              {p.milestones.map((m) => (
                <li key={m.date + m.kind} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 text-[13px]">
                  <span className={`font-mono text-xs tnum ${m.date < today() ? "text-ink-2 line-through decoration-outline/50" : "font-semibold text-ink"}`}>{fmtDate(m.date)}</span>
                  <span><span className="font-semibold">{m.label}</span><span className="block text-xs text-ink-2">&ldquo;{m.text}&rdquo;</span></span>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
      <h3 className="mt-5 font-display text-sm font-semibold">New statements on watched pages</h3>
      {items.length ? (
        <ul className="mt-2 grid gap-2">
          {items.map((n) => (
            <li key={n.url} className="rounded-md border border-line p-3 text-[13px]">
              <a href={n.url} target="_blank" rel="noopener" className="font-semibold hover:underline">{n.title}</a>
              <span className="block text-xs text-ink-2">{n.publisher} · first seen {fmtDate(n.first_seen.slice(0, 10))} · {n.draft ? `drafted: ${n.draft.added} item(s) passed the checks` : "waiting for a draft"}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-[13px] text-ink-2">None right now. The watch reads {status?.feeds?.length || 0} news page{status?.feeds?.length === 1 ? "" : "s"} for posts that match the case and aren't cited yet.</p>}
      <p className="mt-3 text-xs text-ink-2">When a new statement appears, a model drafts the update and every quote is checked against the statement. What passes arrives as a <a className="font-semibold text-accent-2 hover:underline" href={`${REPO}/pulls?q=label%3Awatch`} target="_blank" rel="noopener">pull request</a>; nothing reaches the site until a person merges it.</p>
    </Panel>
  );
}

async function askModel(messages) {
  const byok = await loadModule("./runtime/byok.js");
  const { LlmClient } = await loadModule("./runtime/llm.js");
  const s = byok.loadTabByokSetup();
  const manifest = await fetch("./agent-manifest.json").then((r) => r.json()).catch(() => ({}));
  const router = s.router || manifest.llm_router?.byok_router || "";
  const model = s.model || (router.includes("otari") ? "deepseek/deepseek-v4-flash" : "");
  if (!model) throw new Error("Choose a model in AI settings first.");
  const client = new LlmClient({ baseUrl: router, apiKey: s.key });
  const r = await client.chat({ model, messages });
  return { text: r.content, model };
}

function DraftPanel({ kase }) {
  const key = useKeyStatus();
  const [src, setSrc] = useState({ url: "", publisher: "Ethiopia Ministry of Finance", date: today(), title: "" });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const set = (k) => (e) => setSrc({ ...src, [k]: e.target.value });

  const run = async (e) => {
    e.preventDefault();
    setError(""); setResult(null);
    if (text.trim().length < 80) return setError("Paste the statement's text (at least a paragraph).");
    setBusy(true);
    try {
      const { text: reply, model } = await askModel(draftPrompt(kase, { ...src, date: src.date || null }, text));
      const r = checkDraft(parseDraft(reply), kase, text, src.date || null);
      const s2 = { ...src, date: src.date || r.date || today(), title: src.title || r.title || "New statement" };
      setResult({ ...r, model, src: s2, next: r.accepted.length ? applyDraft(kase, s2, r.accepted) : null });
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(result.next.kase, null, 2) + "\n"], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "case.json" });
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const issueUrl = useMemo(() => {
    if (!result?.accepted.length) return null;
    const body = [`Statement: ${result.src.url || "(pasted text)"} · ${result.src.publisher} · ${result.src.date}`, "", result.summary, "", "Items that passed the quote check:", ...result.accepted.map((a) => `- ${a.type} ${[a.item.proposal, a.item.party, a.item.result, a.item.kind, a.item.date, a.item.topic].filter(Boolean).join(" · ")}: "${a.item.text}"`), "", `Drafted on the Updates page with ${result.model}.`].join("\n");
    return `${REPO}/issues/new?${new URLSearchParams({ title: `Case update: ${result.src.title}`.slice(0, 120), body: body.slice(0, 6000) })}`;
  }, [result]);

  const field = "rounded-md border border-line-2 bg-surface px-3 py-2 text-sm";
  return (
    <Panel kicker="Step 3 · Draft, then a person decides" title="Draft an update yourself">
      <p className="max-w-[70ch] text-[13px] leading-[19px] text-ink-2">Paste a new statement from any party. Your AI model proposes what changed; the same quote check the watch uses keeps only items copied word for word from the statement. Nothing changes on this site: you get a file to review, or a GitHub issue to propose it.</p>
      <form onSubmit={run} className="mt-4 grid gap-3">
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_150px]">
          <label className="grid gap-1 text-xs font-semibold text-ink-2">Link to the statement<input className={field} value={src.url} onChange={set("url")} placeholder="https://…" /></label>
          <label className="grid gap-1 text-xs font-semibold text-ink-2">Publisher<input className={field} value={src.publisher} onChange={set("publisher")} /></label>
          <label className="grid gap-1 text-xs font-semibold text-ink-2">Date<input type="date" className={field} value={src.date} onChange={set("date")} /></label>
        </div>
        <label className="grid gap-1 text-xs font-semibold text-ink-2">Statement text<textarea className={`${field} h-40 font-body leading-5`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the full text of the statement here." /></label>
        <div className="flex flex-wrap items-center gap-3">
          {key === "connected"
            ? <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-md bg-graphite px-4 py-2 font-display text-sm font-semibold text-white hover:bg-ink disabled:opacity-60">{busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}{busy ? "Drafting…" : "Draft with my AI"}</button>
            : <a href={settingsLink()} className="inline-flex items-center gap-2 rounded-md bg-graphite px-4 py-2 font-display text-sm font-semibold text-white hover:bg-ink">Add an AI key to draft<ArrowRight className="size-4" aria-hidden="true" /></a>}
          <span className="text-xs text-ink-2">The text and the case file go to your AI provider. Answers come from an AI model and can be wrong.</span>
        </div>
        {error && <p role="alert" className="rounded-md border border-fail/30 bg-fail-soft p-3 text-sm text-fail-ink">{error}</p>}
      </form>
      {result && (
        <div className="mt-5 grid gap-3" aria-live="polite">
          <p className="text-sm"><span className="font-semibold">{result.relevant ? "Relevant." : "Not about this case."}</span> {result.summary} <span className="text-ink-2">({result.model})</span></p>
          <ul className="grid gap-2">
            {result.accepted.map((a, i) => (
              <li key={`a${i}`} className="rounded-md border border-pass/30 bg-pass-soft/50 p-3 text-[13px]">
                <p className="flex items-center gap-1.5 font-display font-semibold text-pass-ink"><Check className="size-4" aria-hidden="true" />{a.type} · {[a.item.proposal, a.item.party, a.item.result, a.item.kind, a.item.date && fmtDate(a.item.date), a.item.topic].filter(Boolean).join(" · ")}</p>
                <p className="mt-1">&ldquo;{a.item.text}&rdquo;</p>
              </li>
            ))}
            {result.rejected.map((x, i) => (
              <li key={`r${i}`} className="rounded-md border border-line p-3 text-[13px] text-ink-2">
                <p className="flex items-center gap-1.5 font-display font-semibold text-fail-ink"><X className="size-4" aria-hidden="true" />Rejected: {x.why}</p>
                <p className="mt-1 line-clamp-2">&ldquo;{String(x.item.text)}&rdquo;</p>
              </li>
            ))}
          </ul>
          {!result.accepted.length && <p className="text-sm text-ink-2">Nothing passed the checks, so nothing would be added.</p>}
          {result.next && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={download} className="inline-flex items-center gap-2 rounded-md border border-line-2 bg-surface px-3 py-1.5 font-display text-sm font-semibold hover:bg-surface-2"><Download className="size-4" aria-hidden="true" />Download updated case.json</button>
              <a href={issueUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-md border border-line-2 bg-surface px-3 py-1.5 font-display text-sm font-semibold hover:bg-surface-2"><GitPullRequest className="size-4" aria-hidden="true" />Propose it on GitHub</a>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

export function App({ kase }) {
  const status = useWatchStatus();
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader current="updates" />
      <main className="mx-auto max-w-5xl px-4 py-10 lg:px-6">
        <Kicker>Updates</Kicker>
        <h1 className="mt-1 max-w-[24ch] font-display text-[32px] leading-[38px] font-bold tracking-[-0.5px]">The case file checks itself. A person decides what changes.</h1>
        <p className="mt-3 max-w-[68ch] text-ink-2">A restructuring keeps moving after a tool is built. CommonTable re-checks every quote against its live source, looks for new statements and passed deadlines, and drafts updates with a model. The quote check that guards the desks also guards the drafts.</p>
        <ol className="mt-6 grid gap-2 text-[13px] md:grid-cols-3">
          {[[Radar, "Watch", "Every six hours: is each quote still on its page? Any new statement? Any deadline passed?"], [FileSearch, "Draft", "A model reads a new statement and proposes outcomes, dates and conditions. Code drops any quote not found word for word."], [GitPullRequest, "Decide", "What passes arrives as a pull request. A person merges it, or doesn't."]].map(([Icon, t, d]) => (
            <li key={t} className="rounded-lg border border-line bg-surface p-3"><p className="flex items-center gap-2 font-display font-semibold"><Icon className="size-4 text-accent-2" aria-hidden="true" />{t}</p><p className="mt-1 text-ink-2">{d}</p></li>
          ))}
        </ol>
        <div className="mt-6 grid gap-4">
          <WatchPanel status={status} />
          <DatesPanel kase={kase} status={status} />
          <DraftPanel kase={kase} />
          <section className="rounded-lg border border-line bg-surface p-5 text-[13px] text-ink-2">
            <p className="flex items-center gap-2 font-display text-sm font-semibold text-ink"><CalendarClock className="size-4 text-accent-2" aria-hidden="true" />Watch another case</p>
            <p className="mt-1 max-w-[75ch]">Nothing here is specific to Ethiopia. A case is a folder with a <span className="font-mono">case.json</span> (parties, proposals, quotes and dates) and a <span className="font-mono">watch.json</span> (news pages to read, words to match, sources with known differences). The same workflow checks every folder. <a className="font-semibold text-accent-2 hover:underline" href={`${REPO}#keeping-the-case-current`} target="_blank" rel="noopener">How to add one <ExternalLink className="inline size-3" aria-hidden="true" /></a></p>
          </section>
        </div>
      </main>
    </div>
  );
}
