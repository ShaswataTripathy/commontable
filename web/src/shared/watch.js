// The watcher's latest status. The GitHub copy is fresher (the watch commits it every few
// hours without a redeploy); the copy served with the site is the fallback.
import { useEffect, useState } from "react";

export const REPO = "https://github.com/ShaswataTripathy/commontable";
const LIVE = "https://raw.githubusercontent.com/ShaswataTripathy/commontable/main/data/ethiopia/status.json";

let pending = null;
export function loadStatus() {
  pending ||= fetch(LIVE, { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((s) => ({ ...s, from: "github" }))
    .catch(() => fetch("./status.json").then((r) => (r.ok ? r.json() : null)).then((s) => s && { ...s, from: "site" }))
    .catch(() => null);
  return pending;
}

export function useWatchStatus() {
  const [status, setStatus] = useState(null);
  useEffect(() => { loadStatus().then(setStatus); }, []);
  return status;
}

export function ago(iso) {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 2) return "just now";
  if (mins < 90) return `${mins} minutes ago`;
  const h = Math.round(mins / 60);
  if (h < 36) return `${h} hours ago`;
  return `${Math.round(h / 24)} days ago`;
}
