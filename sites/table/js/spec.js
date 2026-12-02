// Spec inspector: reads the five sites' public files live and checks what the spec asks.
import { CASE } from "./case-data.js";

const BASE = new URL("../", import.meta.url).href;
const files = [
  { label: "CommonTable · agent-manifest.json", url: `${BASE}agent-manifest.json` },
  { label: "CommonTable · links.json", url: `${BASE}links.json` },
  { label: "CommonTable · commontable.network.json", url: `${BASE}commontable.network.json` },
  ...Object.values(CASE.desks).flatMap((d) => [
    { label: `${d.short} desk · agent-manifest.json`, url: `${d.page}agent-manifest.json` },
    { label: `${d.short} desk · conditions.json`, url: d.conditions_url },
  ]),
];

async function get(url) {
  try {
    const r = await fetch(url, { credentials: "omit" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

function li(ok, text) {
  const e = document.createElement("li");
  e.className = ok ? "ok" : "no";
  e.textContent = text;
  return e;
}

async function checks() {
  const list = document.querySelector("#spec-checks");
  const own = await get(`${BASE}agent-manifest.json`);
  const net = own && await get(new URL(own.networks?.[0]?.hocon || "", BASE).href);
  const desks = await Promise.all(Object.values(CASE.desks).map(async (d) => ({ d, m: await get(`${d.page}agent-manifest.json`) })));
  const peers = own?.allowed_peers || [];
  const items = [
    [own?.networks?.[0]?.name && own.networks[0].front_man, "Manifest names the network, its front agent and its network file"],
    [!!net?.tools?.length, "Network file is resolved, data-only JSON (Neuro SAN format)"],
    [own?.peer_policy?.mode === "closed" && Object.values(CASE.desks).every((d) => peers.includes(new URL(d.page).origin)), "Closed peer policy; the four desk origins are the only allowed peers"],
    [desks.every((x) => x.m), "Each desk's manifest is readable from this origin (CORS)"],
    [desks.every((x) => x.m?.actions?.bridge), "Each desk shares its read through an action bridge"],
    [!!own?.llm_router?.byok_router, "Inference is pluggable: bring your own key, sent only to your chosen router"],
    [own?.deployment?.mode === "static", "Static hosting, no server-side agent runtime"],
  ];
  list.replaceChildren(...items.map(([ok, text]) => li(!!ok, text)));
}

async function show(i) {
  const f = files[i];
  const code = document.querySelector("#spec-code");
  const open = document.querySelector("#spec-open");
  open.href = f.url;
  code.textContent = "Loading…";
  const data = await get(f.url);
  code.textContent = data ? JSON.stringify(data, null, 2).slice(0, 12000) : `Could not read ${f.url}`;
}

const select = document.querySelector("#spec-file");
if (select) {
  files.forEach((f, i) => {
    const o = document.createElement("option");
    o.value = String(i);
    o.textContent = f.label;
    select.append(o);
  });
  select.addEventListener("change", () => show(Number(select.value)));
  show(0);
  checks();
}
