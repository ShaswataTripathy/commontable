// One header for every page on all five sites.
// tableBase is the CommonTable site's address ("./" on CommonTable itself).
import { Settings2 } from "lucide-react";
import { Logo, PARTY } from "./ui.jsx";
import { useKeyStatus, settingsLink } from "./Assistant.jsx";

export function SiteHeader({ current, tableBase = "./", desk = null, showKey = true }) {
  const status = useKeyStatus();
  const on = status === "connected";
  const tab = (id, href, label, extra = "") => (
    <a href={href} aria-current={current === id ? "page" : undefined} className={`whitespace-nowrap rounded-sm px-3 py-1 font-display text-[13px] font-semibold ${current === id ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink"} ${extra}`}>{label}</a>
  );
  return (
    <header className={`sticky top-0 z-20 flex h-14 flex-none items-center gap-2 border-b border-line bg-surface/95 px-4 backdrop-blur sm:gap-4 ${desk ? `border-t-[3px] ${PARTY[desk.party]?.top || ""}` : ""}`}>
      <a href={tableBase} className="flex items-center gap-2.5">
        <Logo />
        <span className="hidden leading-tight sm:block">
          <span className="block font-display text-[15px] font-bold text-ink">CommonTable</span>
          <span className="block font-display text-[11px] text-ink-2">The model reads. Code decides.</span>
        </span>
      </a>
      <nav aria-label="Main" className="ml-auto flex rounded-md border border-line bg-surface-2 p-0.5 sm:ml-2">
        {tab("home", tableBase, "Home", "hidden sm:block")}
        {tab("workbench", `${tableBase}workbench.html`, "Workbench")}
        {tab("updates", `${tableBase}updates.html`, "Updates", "hidden md:block")}
        {tab("about", `${tableBase}about.html`, "How it works")}
      </nav>
      {desk && (
        <span className={`hidden items-center gap-1.5 rounded-sm px-2 py-1 font-display text-xs font-semibold md:inline-flex ${PARTY[desk.party]?.soft} ${PARTY[desk.party]?.ink}`}>
          <span className={`size-2 rounded-full ${PARTY[desk.party]?.dot}`} aria-hidden="true" />{desk.short} desk · a party site
        </span>
      )}
      <span className="ml-auto hidden rounded-sm border border-line bg-surface-2 px-2 py-1 font-display text-xs text-ink-2 lg:inline">Unofficial · learning tool · not advice</span>
      {showKey && (
        <a href={settingsLink()} aria-current={current === "settings" ? "page" : undefined} className="inline-flex items-center gap-2 rounded-md border border-line-2 bg-surface px-3 py-1.5 font-display text-[13px] font-semibold text-ink hover:bg-surface-2 max-lg:ml-auto">
          <span className={`size-2 rounded-full ${on ? "bg-pass" : "bg-open"}`} aria-hidden="true" />
          <span className="whitespace-nowrap"><span className="hidden sm:inline">AI settings · </span>{on ? "connected" : "no key"}</span>
          <Settings2 className="size-4 text-ink-2" aria-hidden="true" />
        </a>
      )}
    </header>
  );
}
