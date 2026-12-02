// A simple AI settings form: pick a provider, paste a key, save.
// It drives the runtime's own settings fields and "Save and start" button, so the key is
// saved and used exactly as the runtime does it (kept in this browser, sent only to the
// chosen provider). The runtime's full panel stays below under "All options".
import { useEffect, useState } from "react";
import { ExternalLink, KeyRound, LogIn, Trash2 } from "lucide-react";
import { loadModule } from "./core.js";

const OTHER = "Other (OpenAI-compatible)";

const slot = (sel) => document.querySelector(`[data-ns-slot="settings"] ${sel}`);

function setField(sel, value) {
  const el = slot(sel);
  if (!el) return false;
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

export function SettingsForm() {
  const [providers, setProviders] = useState([]);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [model, setModel] = useState("");
  const [router, setRouter] = useState("");
  const [showModel, setShowModel] = useState(false);
  const [message, setMessage] = useState("");
  const [inUse, setInUse] = useState("");

  useEffect(() => {
    loadModule("./js/providers.js").then(() => loadModule("./runtime/ui.js")).then((m) => {
      const list = m.API_KEY_PROVIDERS.filter((p) => p.button !== false);
      setProviders(list);
      setName((n) => n || list[0]?.name || "");
      setModel((v) => v || list[0]?.model || "");
    });
    const t = setInterval(() => setInUse(slot("#ns-in-use")?.textContent?.trim() || ""), 700);
    return () => clearInterval(t);
  }, []);

  // Show the provider already in use, until the visitor picks another one.
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (touched || !inUse || !providers.length) return;
    const match = providers.find((x) => inUse.includes(x.name));
    if (match && match.name !== name) {
      setName(match.name);
      setModel(match.model);
    }
  }, [inUse, providers, touched, name]);

  const isOther = name === OTHER;
  const p = isOther ? { name: OTHER, router: router.trim(), model: model.trim(), keyPrefixes: [] } : providers.find((x) => x.name === name);
  const pick = (n) => {
    setTouched(true);
    setName(n);
    setModel(n === OTHER ? "" : providers.find((x) => x.name === n)?.model || "");
    setMessage("");
  };
  const signIn = { Otari: "#ns-connect-otari", OpenRouter: "#ns-connect-openrouter" };
  const signInSel = p && Object.entries(signIn).find(([k]) => p.name.startsWith(k))?.[1];

  const save = (e) => {
    e.preventDefault();
    if (!p) return;
    if (!key.trim()) {
      setMessage("Paste your API key first.");
      return;
    }
    if (isOther && (!p.router || !p.model)) {
      setMessage("Give the provider's address and a model name.");
      return;
    }
    const ok = setField("#ns-router", p.router) && setField("#ns-model", model.trim() || p.model) && setField("#ns-key", key.trim()) && setField("#ns-profile-name", p.name);
    if (!ok) {
      setMessage("The assistant has not finished loading. Try again in a moment.");
      return;
    }
    setMessage("Checking the key and model…");
    slot("#ns-apply")?.click();
    // On success the runtime reloads the page. If it stays, show the runtime's reason.
    setTimeout(() => {
      const hint = slot("#ns-profile-hint")?.textContent?.trim();
      setMessage(hint || "Could not start with this setup. Check the key and the model.");
    }, 2500);
  };

  // Reset: forget every saved setup and key for this site in this browser, then reload.
  const [confirmReset, setConfirmReset] = useState(false);
  const reset = async () => {
    const byok = await loadModule("./runtime/byok.js");
    byok.saveTabByokSetup(null);
    for (const prof of byok.loadByokStore().profiles) byok.deleteByokProfile(prof.id);
    location.reload();
  };

  return (
    <div className="grid gap-4">
      {inUse && <p className="rounded-md border border-line bg-surface-2 px-3 py-2 text-[13px] text-ink-2">{inUse}</p>}
      <form onSubmit={save} className="grid gap-3">
        <label className="grid gap-1">
          <span className="font-display text-sm font-semibold">Provider</span>
          <select value={name} onChange={(e) => pick(e.target.value)} className="rounded-md border border-line-2 bg-surface px-3 py-2 text-sm">
            {providers.map((x) => <option key={x.name} value={x.name}>{x.name} · {x.accessNote}</option>)}
            <option value={OTHER}>{OTHER} · your own address</option>
          </select>
        </label>
        <label className="grid gap-1">
          <span className="font-display text-sm font-semibold">API key</span>
          <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={p?.keyPrefixes?.[0] ? `Starts with ${p.keyPrefixes[0]}` : "Paste your API key"} className="rounded-md border border-line-2 bg-surface px-3 py-2 font-mono text-sm" />
        </label>
        {isOther ? (
          <div className="grid gap-3">
            <label className="grid gap-1">
              <span className="font-display text-sm font-semibold">Provider address</span>
              <input value={router} onChange={(e) => setRouter(e.target.value)} placeholder="https://… /v1" className="rounded-md border border-line-2 bg-surface px-3 py-2 font-mono text-sm" />
            </label>
            <label className="grid gap-1">
              <span className="font-display text-sm font-semibold">Model</span>
              <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="model name" className="rounded-md border border-line-2 bg-surface px-3 py-2 font-mono text-sm" />
            </label>
            <p className="text-xs text-ink-2">The address must accept calls from a web page (CORS).</p>
          </div>
        ) : (
          <div className="rounded-md bg-surface-2 px-3 py-2 text-xs text-ink-2">
            <p>Model: <span className="font-mono text-ink">{model || p?.model}</span> <button type="button" onClick={() => setShowModel(!showModel)} className="ml-1 font-semibold text-accent-2 hover:underline">{showModel ? "Done" : "Change model"}</button></p>
            {showModel && <input value={model} onChange={(e) => setModel(e.target.value)} className="mt-2 w-full rounded-sm border border-line-2 bg-surface px-2 py-1 font-mono text-xs" aria-label="Model" />}
            <p className="mt-1">Address: <span className="font-mono">{p?.router}</span></p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-md bg-graphite px-4 py-2 font-display text-sm font-semibold text-white hover:bg-ink"><KeyRound className="size-4" aria-hidden="true" />Save and start</button>
          {signInSel && slot(signInSel) && <button type="button" onClick={() => slot(signInSel).click()} className="inline-flex items-center gap-1.5 rounded-md border border-line-2 px-3 py-2 font-display text-sm font-semibold hover:bg-surface-2"><LogIn className="size-4" aria-hidden="true" />Sign in instead</button>}
        </div>
        <div className="rounded-md border border-line px-3 py-2">
          {!confirmReset ? (
            <button type="button" onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-fail hover:underline"><Trash2 className="size-4" aria-hidden="true" />Reset AI settings</button>
          ) : (
            <div className="grid gap-2">
              <p className="text-[13px] text-ink">Forget every saved key and setup for this site in this browser? The page reloads with no key.</p>
              <div className="flex gap-2">
                <button type="button" onClick={reset} className="rounded-md bg-fail px-3 py-1.5 font-display text-sm font-semibold text-white hover:opacity-90">Reset everything</button>
                <button type="button" onClick={() => setConfirmReset(false)} className="rounded-md border border-line-2 px-3 py-1.5 font-display text-sm font-semibold hover:bg-surface-2">Keep my settings</button>
              </div>
            </div>
          )}
        </div>
        {message && <p role="status" className="text-[13px] text-open">{message}</p>}
      </form>

      <div className="border-t border-line pt-3">
        <p className="font-display text-sm font-semibold">Need a key?</p>
        <p className="mt-0.5 text-xs text-ink-2">An API key is a private code from an AI provider. Create one on the provider's site, then paste it above. Use one with a low spending limit.</p>
        <ul className="mt-2 grid gap-1">
          {providers.map((x) => (
            <li key={x.name}><a href={x.keyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-2 hover:underline">{x.name}<ExternalLink className="size-3" aria-hidden="true" /></a> <span className="text-xs text-ink-2">· {x.accessNote}</span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
