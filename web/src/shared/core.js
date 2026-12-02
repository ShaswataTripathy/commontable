// Loads the plain-JS core by URL at run time, so the interface and the agent runtime share
// one module instance. Vite leaves these imports alone.
import { useEffect, useState } from "react";

export function loadModule(path) {
  return import(/* @vite-ignore */ new URL(path, document.baseURI).href);
}

// The assistant boots when site.js is imported. Call it once the mount markup exists.
let booted = false;
export function bootAssistant() {
  if (booted) return;
  booted = true;
  loadModule("./site.js").catch((error) => console.error("Assistant failed to load", error));
}

// Re-render whenever a store calls notify().
export function useStore(store) {
  const [, setTick] = useState(0);
  useEffect(() => (store ? store.subscribe(() => setTick((n) => n + 1)) : undefined), [store]);
  return store;
}

export function fmtDate(date) {
  const d = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export const PARTIES = ["occ", "bondholders", "ministry", "imf"];
