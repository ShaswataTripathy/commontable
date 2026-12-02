# CommonTable

Every party's conditions in a sovereign debt restructuring, checked on one table.

The debtor, its official creditors, its bondholders and the IMF each publish their own conditions, in different documents at different times. CommonTable gives each party its own agentic site (a "desk") that quotes only what that party has published, and asks all four about a proposed term at once. A fixed-rule Arbiter, plain code rather than a model, keeps an answer only if its quote is found word for word in a rule published by the proposal's date.

First case: Ethiopia's US$1 billion 6.625% Notes due 2024 (2025-2026).

Unofficial learning tool built from public documents. Not affiliated with, or speaking for, any government, creditor or the IMF. Not investment or legal advice.

## Five sites

| Site | Network | What it does |
| --- | --- | --- |
| CommonTable | `commontable` | Home, workbench and "How it works". Asks the four desks, runs the Arbiter. |
| Official creditors desk | `occ_desk` | The Official Creditor Committee's published conditions |
| Bondholders desk | `bondholders_desk` | The Ad Hoc Committee's published positions |
| Ethiopia desk | `ministry_desk` | Ethiopia Ministry of Finance's proposals and commitments |
| IMF desk | `imf_desk` | The IMF programme's published statements |

Each site follows the Worldwide Agentic Web MVP spec (profile 0.3) and uses the browser runtime from the agentic-web repository's `agentify-website` skill. Visitors bring their own AI key; it stays in their browser.

## Layout

```
data/ethiopia/case.json   sources, desk conditions, proposals and outcomes (short verbatim quotes)
data/verify_case.mjs      checks every quote against saved copies of the sources
lib/quote-check.js        the exact-quote rule
sites/table/              CommonTable network template, site actions, store and Arbiter (plain JS)
sites/_desk/              desk network template, site actions, bridge and desk logic (plain JS)
web/                      the interface: React + Vite + Tailwind, built to static files
tools/make_sites.mjs      builds all five sites into build/<mode>/
tools/serve_all.mjs       serves them locally on separate origins
tests/                    logic tests
gate/, fresh/             the accuracy tests behind the results
```

Full copies of the source documents are not in the repository; `case.json` keeps short quotes with links.

## Build and run

Needs Node.js 22 or newer, and the agentic-web repository checked out at `../reference/agentic-web-repo` (for the runtime and the skill's build checks).

```
cd web && npm install && npx vite build && cd ..
node tools/make_sites.mjs local
node tools/serve_all.mjs local
```

Then open http://127.0.0.1:8080/. The desks run on http://localhost:8081 to 8084.

## Tests

```
node data/verify_case.mjs data/ethiopia
node --test "tests/*.test.mjs"
```
