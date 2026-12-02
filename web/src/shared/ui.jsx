// Small shared pieces: party identity, verdict status, logo, source links.
import { Check, X, HelpCircle, Minus, Loader2, FileText } from "lucide-react";
import { fmtDate } from "./core.js";

export const PARTY = {
  occ: { dot: "bg-occ", soft: "bg-occ-soft", ink: "text-occ-ink", border: "border-occ", bar: "bg-occ", top: "border-t-occ" },
  bondholders: { dot: "bg-bondholders", soft: "bg-bondholders-soft", ink: "text-bondholders-ink", border: "border-bondholders", bar: "bg-bondholders", top: "border-t-bondholders" },
  ministry: { dot: "bg-ministry", soft: "bg-ministry-soft", ink: "text-ministry-ink", border: "border-ministry", bar: "bg-ministry", top: "border-t-ministry" },
  imf: { dot: "bg-imf", soft: "bg-imf-soft", ink: "text-imf-ink", border: "border-imf", bar: "bg-imf", top: "border-t-imf" },
};

export function PartyDot({ party, className = "" }) {
  return <span aria-hidden="true" className={`inline-block size-2 shrink-0 rounded-full ${PARTY[party]?.dot || "bg-outline"} ${className}`} />;
}

export function PartyChip({ party, label, href, small }) {
  const cls = `inline-flex items-center gap-1.5 rounded-full border border-line bg-surface ${small ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-[13px]"} font-display font-semibold text-ink hover:border-line-2 hover:bg-surface-2`;
  const body = <><PartyDot party={party} />{label}</>;
  return href ? <a className={cls} href={href} target="_blank" rel="noopener">{body}</a> : <span className={cls}>{body}</span>;
}

// Verdict status: colour always paired with an icon and a word.
export const STATUS = {
  pass: { label: "No conflict", word: "Pass", Icon: Check, cls: "bg-pass-soft text-pass-ink border-pass/30", dot: "bg-pass" },
  fail: { label: "Conflict", word: "Fail", Icon: X, cls: "bg-fail-soft text-fail-ink border-fail/30", dot: "bg-fail" },
  open: { label: "Can't decide", word: "Open", Icon: HelpCircle, cls: "bg-open-soft text-open-ink border-open/30", dot: "bg-open" },
  waiting: { label: "Waiting", word: "Waiting", Icon: Minus, cls: "bg-wait-soft text-wait border-line", dot: "bg-outline" },
  asking: { label: "Asking…", word: "Asking…", Icon: Loader2, cls: "bg-accent-soft text-accent-2 border-accent/30", dot: "bg-accent" },
};

export function StatusBadge({ state, word, className = "" }) {
  const s = STATUS[state] || STATUS.waiting;
  const Icon = s.Icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-display text-xs font-semibold ${s.cls} ${className}`}>
      <Icon className={`size-3.5 ${state === "asking" ? "animate-spin" : ""}`} aria-hidden="true" />
      {word ? s.word : s.label}
    </span>
  );
}

export function SourceLink({ source, label }) {
  if (!source) return null;
  return (
    <a className="inline-flex items-center gap-1 text-xs font-semibold text-accent-2 hover:underline" href={source.url} target="_blank" rel="noopener">
      <FileText className="size-3.5" aria-hidden="true" />
      {label || `${source.publisher} · ${fmtDate(source.date)}`}
    </a>
  );
}

export function Quote({ children, className = "" }) {
  return <blockquote className={`border-l-2 border-line-2 pl-3 font-body text-[15px] leading-[22px] text-ink before:content-['“'] after:content-['”'] ${className}`}>{children}</blockquote>;
}

export function Logo({ className = "size-7" }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="27" fill="#fff" stroke="#27272a" strokeWidth="6" />
      <circle cx="50" cy="50" r="8" fill="#0d9488" />
      <circle cx="50" cy="9" r="8" fill="#b7791f" />
      <circle cx="91" cy="50" r="8" fill="#0d9488" />
      <circle cx="50" cy="91" r="8" fill="#9d174d" />
      <circle cx="9" cy="50" r="8" fill="#6b21a8" />
    </svg>
  );
}

export function Kicker({ children, className = "" }) {
  return <p className={`font-display text-xs font-semibold uppercase tracking-[0.08em] text-ink-2 ${className}`}>{children}</p>;
}
