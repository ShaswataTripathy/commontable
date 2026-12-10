// Fetches a public page or PDF and returns its plain text. Used by verify, watch and draft.
import { htmlToText } from "../lib/watch-core.js";

const UA = "CommonTable-watch/1.0 (+https://github.com/ShaswataTripathy/commontable)";

export async function fetchPage(url, { timeout = 30000 } = {}) {
  let res;
  try {
    res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,application/pdf,*/*" }, redirect: "follow", signal: AbortSignal.timeout(timeout) });
  } catch (e) {
    return { ok: false, status: 0, error: e.cause?.code || e.name || "fetch failed" };
  }
  if (!res.ok) return { ok: false, status: res.status, error: `HTTP ${res.status}` };
  const type = res.headers.get("content-type") || "";
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (type.includes("pdf") || /\.pdf($|\?)/i.test(url)) {
    const { extractText } = await import("unpdf");
    const { text } = await extractText(bytes, { mergePages: true });
    return { ok: true, status: res.status, kind: "pdf", text, html: "" };
  }
  const html = new TextDecoder("utf-8").decode(bytes);
  return { ok: true, status: res.status, kind: "html", text: htmlToText(html), html, finalUrl: res.url };
}

// Hosts that refuse scripts (bot protection). Their pages are checked by hand, not bypassed.
export const blocked = (r) => r.status === 403 || r.status === 429;
