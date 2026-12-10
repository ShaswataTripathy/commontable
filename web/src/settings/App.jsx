import { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SiteHeader } from "../shared/SiteHeader.jsx";
import { SettingsForm } from "../shared/Settings.jsx";
import { MountPoint, StatusLine, useKeyStatus } from "../shared/Assistant.jsx";

const NAMES = { "": "the home page", "./": "the home page", "index.html": "the home page", "workbench.html": "the workbench", "about.html": "How it works", "updates.html": "Updates" };

export function App({ desk, tableBase }) {
  const status = useKeyStatus();
  const backRaw = new URLSearchParams(location.search).get("back") || "./";
  // Only same-site pages are allowed as a return address.
  const back = /^[\w.-]*\.html(\?[\w=&%-]*)?$|^\.\/$/.test(backRaw) ? backRaw : "./";
  const backName = desk && /^(\.\/|index\.html)?$/.test(back.split("?")[0]) ? `the ${desk.short} desk` : NAMES[back.split("?")[0]] || "the previous page";
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (status === "connected") setSaved(true); }, [status]);
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader current="settings" tableBase={tableBase} desk={desk} />
      <main className="mx-auto max-w-xl px-4 py-10">
        <a href={back} className="inline-flex items-center gap-1 font-display text-sm font-semibold text-accent-2 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />Back to {backName}</a>
        <h1 className="mt-4 font-display text-[28px] leading-[34px] font-bold tracking-[-0.25px]">AI settings{desk ? ` · ${desk.short} desk` : ""}</h1>
        <p className="mt-2 text-ink-2">Choose the AI provider that runs the assistant{desk ? " on this desk" : " and the four desks it asks"}, and paste your own key. You pay the provider directly.</p>
        <p className="mt-3 flex items-start gap-2 rounded-md border border-line bg-surface p-3 text-[13px] leading-[19px] text-ink-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />Your key stays in this browser, for this site only, and is sent only to the provider you choose{desk ? "" : " (never to the desks)"}. Your messages and the page's data go to that provider too.</p>
        {saved && status === "connected" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-pass/30 bg-pass-soft p-3">
            <p className="font-display text-sm font-semibold text-pass-ink">The assistant is connected.</p>
            <a href={back} className="rounded-md bg-graphite px-3 py-1.5 font-display text-sm font-semibold text-white hover:bg-ink">Continue to {backName}</a>
          </div>
        )}
        <section className="mt-6 rounded-lg border border-line bg-surface p-5">
          <SettingsForm />
        </section>
        <div className="sr-only"><StatusLine /></div>
        <MountPoint hidden />
      </main>
    </div>
  );
}
