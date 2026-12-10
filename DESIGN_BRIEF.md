# Design brief: CommonTable (5 linked websites)

You are designing the user interface for a working product. The logic already exists; I need the visual and interaction design. Please decide the information architecture, page structure, navigation, layout and visual style yourself. The only fixed things are listed under "Must include" and "Technical constraints".

## 1. What the product is

CommonTable is a learning and analysis tool about sovereign debt restructurings. In a restructuring, four parties each set conditions that a deal must meet: the debtor government, its official creditors, its bondholders and the IMF programme. These conditions are published in different documents at different times, and some are never published at all.

CommonTable has two kinds of website:

1. **CommonTable** (one site). A user picks a proposed deal term (a real historical proposal, or one they type), and an AI assistant asks every party's desk about it. A fixed-rule, non-AI "Arbiter" checks each desk's answer and combines the four answers into one result.
2. **Party desks** (four separate sites, one per party, each on its own web address). Each desk shows only that party's published conditions, copied word for word from public documents, with dates and source links. Each desk also has its own AI assistant that answers "does this term meet this party's published conditions, as of this date?"

The key ideas the design must make obvious:
- Each party is a separate site; CommonTable asks them, with the user's permission.
- Every answer must quote an exact published rule. The Arbiter (plain code) throws out answers whose quote is not found in the cited rule.
- When the deciding rule was never published, the honest answer is "can't decide" (shown as "Open"), not a guess.
- Everything is "as of" a date: a party is judged only on what it had published by the proposal's date.
- Tagline: "The model reads. Code decides."

Primary users: analysts at think tanks, financial journalists, debt campaigners, researchers and students who follow debt deals from the outside. Future users: the parties themselves publishing their own desks. Judges of the Open Agentic Web Challenge will also use it, often without an AI key.

The first case is real: Ethiopia's US$1 billion 6.625% Notes due 2024, negotiated in 2025-2026.

## 2. Owner's stated preferences

- Professional, credible look. The owner rejected: plain document pages, beige editorial styling, a blue theme, a red/orange gradient theme, and a design where the user had to scroll a long page to reach the AI assistant.
- No blue and no red/orange as theme colours (status colours are separate, see section 6).
- It should not feel like one long page of everything.

## 3. Must include: CommonTable site

### Global
- Brand name "CommonTable" and a logo idea (current mark: a round table with four coloured seats).
- A visible disclaimer: "Unofficial · learning tool · not advice". Long form: "A learning tool built from public documents. Not affiliated with, or speaking for, any government, creditor or the IMF. Not investment or legal advice."
- Links to the four party desks (each opens its own site), with party name and colour.
- Access to AI settings (see "Assistant"), with a visible indicator of whether a key is connected.
- Links: Code (GitHub), Data & test sets, the spec it follows ("Worldwide Agentic Web MVP spec").

### Case file
- Case title: "Ethiopia's US$1 billion 6.625% Notes due 2024" (short: "Ethiopia · US$1bn 2024 Notes").
- Summary: "Ethiopia defaulted on this bond in December 2023. Between 2025 and 2026 it negotiated new terms with a committee of bondholders, while its official creditors and the IMF set conditions of their own. Every quote below is copied from a public document."
- Rule: "Each party is judged only on what it had published by the date of the proposal."
- Six proposals, each with date, title, who proposed it, short terms and real outcomes:
  1. 25 Sep 2025 · Ethiopia's initial proposal · by Ethiopia · "16% haircut, 4.75% coupon, no VRI" · Bondholders: rejected
  2. 13 Oct 2025 · Bondholders' final proposal · by Bondholders · "15% haircut, 6.125% coupon, VRI paying 4.75% of extra exports" · Ethiopia: no agreement
  3. 2 Jan 2026 · January 2026 agreement in principle · by Ethiopia and bondholders · "15% haircut, 6.125% coupon, VRI paying 2.5% of extra exports (cap US$35m a year)" · Official creditors: rejected
  4. 27 May 2026 · Revised proposal without a VRI · by Ethiopia · "12% haircut, 6.15% coupon, no VRI" · Official creditors: accepted; Bondholders: rejected
  5. 29 Jun 2026 · June 2026 agreement with a New Money Warrant · by Ethiopia and bondholders · "12% haircut, 6.15% coupon, plus a warrant to buy a future bond" · IMF: accepted; Official creditors: accepted
  6. 25 Nov 2026 · Exchange offer to all holders · by Ethiopia · "the June terms, offered to all holders; needs 75% of holders" · outcome pending
- "Try your own term": a text field (max 160 characters) and an "as of" date, with a submit action.

### The term under review (after the user picks one)
- Title, "judged as of" date, and the short terms as chips or tags.
- "Terms as published": the verbatim quotes the terms come from, each with a source link (publisher, date). Can be collapsed.
- Actions: **Ask every desk** (main action), **Replay a recorded run** (only shown when a recording exists for this term; plays a saved real run, clearly labelled "Replay of a recorded run: <model>, <date>"), **Clear**.
- **Three published tests** (Ethiopia's own words, from its 29 Jan 2026 announcement: "Ethiopia said any deal must be:"):
  - "Fair to every creditor": "consistent with the Comparability of Treatment principle, ensuring fair burden sharing among Ethiopia's creditors" (judged by the Official creditors desk)
  - "Inside the IMF programme": "compatible with Ethiopia's commitments under its IMF programme" (IMF desk)
  - "Backed by bondholders": "capable of commanding the support of the Ad Hoc Committee and the broader market" (Bondholders desk)
  - Each has a state: Waiting, Asking…, Pass, Fail, Open. Plus a source link.
- **Live map** (decorative but informative): the Arbiter in the centre, the four parties around it, each showing its state. While desks are being asked it should feel "in progress".
- **Arbiter result**: one of Waiting ("Waiting for the desks"), Blocked ("Bondholders published a rule this term breaks."), Open ("IMF cannot decide from what they have published; Ethiopia gave no answer."), Clear ("every party's published conditions are met").
- **Four party results**, one per party (Official creditors, Bondholders, Ethiopia, IMF). Each shows:
  - party name, full name (e.g. "Official Creditor Committee"), link to its desk;
  - verdict: Waiting / Conflict / No conflict / Can't decide;
  - if the Arbiter overruled the desk: "The desk said 'conflict', but the Arbiter could not verify it.";
  - the quoted rule (verbatim, can be 10 to 60 words), its source link (publisher · date) and the desk's one-sentence reason;
  - the Arbiter's check: "✓ Quote verified" or a failure reason ("quote not found in the cited rule", "no condition 'x' on this desk", "cited rule was published 2026-05-27, after the proposal", "cited rule is marked not published");
  - "What actually happened": the real outcome (e.g. "rejected", linked to its source and date) or "nothing public".
- **Arbiter receipt** (after answers): "sha256 <64 hex characters>", the line "A fingerprint of the term, every desk's verdict, quote, check and source, and the Arbiter's result. Anyone can recompute it from the downloaded file.", and a "Download receipt (.json)" button.

### Assistant (AI chat)
The chat is rendered by an existing runtime (you style it, you don't rebuild it). It has four parts the runtime fills:
- **header**: assistant name, an "API key required" badge, a "Developer" toggle;
- **chat**: message list (assistant and user bubbles; replies can contain Markdown tables, forms and choice lists), a text input "Type a request…", Send, New chat;
- **agents**: a list of "Agents working for you" (CommonTable plus the four desks), each with a status dot;
- **settings**: "⚙ AI model settings" with: "In use: no key yet", a Saved setup selector, a help box ("Don't have an API key?" with provider buttons: Google AI Studio, Groq, OpenAI, Anthropic), API key field, "Save and start", "Connect with Otari", "Connect with OpenRouter", and "Advanced settings (optional)": Model, Provider URL, Delete setup.
Also:
- a status line: "Connecting the assistant…", "Assistant needs your AI provider key.", "Assistant connected to this page.", "The assistant could not load. You can still use the page directly.";
- a privacy note: "Your messages and this page's data go to the AI provider you choose. Your key stays in this browser and is sent only to that provider, never to the desks. Use a key with a low spending limit.";
- **consent cards** that appear inside the chat before each desk is contacted: desk name, its web address (host), the first 140 characters of the request, a token estimate, and buttons Allow, Always allow, Decline. There will be four in a row (one per desk);
- a **confirmation dialog** the runtime may open as a modal.
Many visitors will have no key: the design must make "connect a key" and "watch a recorded replay" easy to find.

### Explanation / research content
- Title: "CommonTable: every party's conditions in a sovereign debt restructuring, on one table". Author: "Shaswata Tripathy · Independent researcher". Venue badge: "Open Agentic Web Challenge · 2026".
- Figure 1 (a diagram you may redesign): a proposed term goes to four desks (each "own site · <address>"), their answers go to the Arbiter ("fixed rules · quote check"), which fills one table (with a result like OPEN). Caption must say the answers shown are illustrative.
- Abstract (use as is): "Sovereign debt restructurings stall on one question: does a proposed term treat every creditor fairly? The debtor, its official creditors, its bondholders and the IMF each answer with their own conditions, published in different documents at different times, and some are never published at all. Researchers point to these inter-creditor disputes as a main contributor to multi-year delays. CommonTable gives each party its own desk, an open agentic site that quotes only what that party has published, and asks all of them about a term at once. A fixed-rule Arbiter checks every quote and combines the answers: any conflict blocks the term, and a rule that is not public leaves it open instead of being guessed. On Ethiopia's 2024 Notes (2025 to 2026), replayed with only what each party had published by each date, the January 2026 deal comes out open rather than clear: the official creditors rejected it, but their objection to its value recovery instrument was only published four months later. In our tests, a strong model reached 90% and 83% accuracy on conflict detection against 55% and 50% for the best simple baselines; both misses on the fresh set were decided by rules that were never published."
- Method, three steps: (1) One site per party: each desk publishes an agent network, a manifest and its conditions as conditions.json, every rule a verbatim quote with date and source, checked by script; unpublished rules listed too. (2) Asked as of a date: CommonTable loads each desk's network in the visitor's browser after a consent card, on the visitor's own model; a desk judges only with what was published by that date and must cite a rule id and an exact quote. (3) A fixed-rule Arbiter: plain code, no model; bad quotes, wrong desk or rules published after the date become "can't decide"; any conflict blocks, any open desk leaves it open, only four clear answers make it clear.
- "What each site publishes": seven live checks, each pass or fail: Manifest names the network, its front agent and its network file; Network file is resolved, data-only JSON; Closed peer policy with the four desk origins as the only allowed peers; Each desk's manifest is readable from this origin (CORS); Each desk shares its read through an action bridge; Inference is pluggable (bring your own key); Static hosting, no server-side agent runtime. Plus a file viewer: a selector of 11 public files (CommonTable's agent-manifest.json, links.json, commontable.network.json; each desk's agent-manifest.json and conditions.json), an "open raw" link, and a JSON code view.
- Results chart: "Accuracy at spotting conflicts between a term and a party's rule". Two groups, three series each: Gate set (20 real clause pairs, labels by us): strong model 90%, small model 55%, best simple baseline 55%. Fresh set (12 pairs labelled by the parties' own verdicts): 83%, 67%, 50%. Needs a legend, hover values and a "show as table" option. Plus the explanatory note (strong model = Claude Sonnet blind run; small model = Qwen3-VL 4B; baseline = best of keyword rules, a haircut/coupon/maturity calculator and always guessing the most common answer; both misses were rejections based on unpublished rules).
- Limitations (four): Small samples (20 and 12 pairs); Built from public text (desks don't speak for parties); A learning tool (Ethiopia's exchange offer is live as of December 2026, not advice); Model-dependent (a small 4B model scored 55% and 67%).
- Citation block (BibTeX):
  `@misc{tripathy2026commontable, title = {CommonTable: every party's conditions in a sovereign debt restructuring, on one table}, author = {Tripathy, Shaswata}, year = {2026}, note = {Open Agentic Web Challenge}, url = {https://github.com/ShaswataTripathy/commontable}}`
- Network URL for other agent sites, shown somewhere technical: `<site address>/commontable`.

## 4. Must include: each party desk site (same template, four parties)

Parties, short names, data counts:
- Official Creditor Committee ("Official creditors"): 4 published conditions, 1 not published, 3 sources.
- Ad Hoc Committee of bondholders ("Bondholders"): 7 published, 1 not published, 4 sources.
- Ethiopia Ministry of Finance ("Ethiopia"): 5 published, 0 not published, 3 sources.
- IMF programme ("IMF"): 3 published, 1 not published, 3 sources.

Each desk site needs:
- Party name, "<Short> desk", "a CommonTable party site", a link back to CommonTable, and a visible "Unofficial · not speaking for the <party>" note.
- A one-paragraph "about" (e.g. Official creditors: "Ethiopia's official bilateral creditors under the G20 Common Framework, co-chaired by China and France. They publish little: most of what is public is in letters the Ministry of Finance attached to its announcements.").
- Three counts: published conditions, known but not published, public sources.
- An "as of" filter: quick buttons for the six proposal dates, a date input, "All dates". Shows the label "as public on <date>" or "all dates", and a line like "3 more published after 2 Jan 2026."
- Published conditions list. Each item: topic (e.g. "value recovery instrument"), "published 27 May 2026", an id (e.g. occ-vri), the verbatim quote (10 to 70 words), source link ("Ethiopia Ministry of Finance · Update on the restructuring (revised proposal)"). Empty state: "Nothing published by this date. A desk asked about this date can only answer 'can't decide'."
- "Not published" list (why a desk says "can't decide"): each item has a note (e.g. "The Memorandum of Understanding that sets the official creditors' terms has been signed but not published."), the evidence quote and source.
- The same assistant (chat, agents, settings, status line, consent, privacy note). Desk prompt: "Give a proposed term and its date. The desk checks it against what this party had published by then, and quotes the rule or says it is not public."
- Technical footer: network URL for other agent sites (e.g. `<address>/occ_desk`), link to conditions.json, the honesty line "Every condition is copied word for word from the linked document and checked by script against a saved copy. If one is wrong, it is our mistake, not the party's."
- Party colour as the desk's identity.

## 5. States to design

- No proposal selected (empty state).
- Proposal selected, desks not asked yet.
- Desks being asked (in progress; consent cards waiting in the chat).
- All answered: Blocked / Open / Clear variants. Include a row overruled by the Arbiter and a row with "no answer".
- Replay running, with its label.
- Receipt shown.
- No AI key / key connected / assistant failed to load.
- A desk failed or the user declined it (the chat says so; that party shows "no answer").
- Desk page filtered to a date with nothing published.
- Small screens (phone) and large screens.

## 6. Colour and accessibility rules

- Four party colours, used consistently across all five sites. Current set (passes a colour-blindness check): Official creditors brass #b7791f, Bondholders teal #0d9488, Ethiopia wine #9d174d, IMF deep purple #6b21a8. You may propose a new set, but any set must stay distinguishable for colour-blind users (I will validate it).
- Status colours are reserved for verdicts and never reused for parties: Pass / No conflict = green, Conflict / Fail = red, Open / Can't decide = amber, Waiting = grey. Always pair with an icon or word (✓, ✕, ?, –); never colour alone.
- WCAG AA contrast for text. Keyboard focus visible. Respect reduced motion.
- White text on the light party colours (brass) fails contrast; plan for that.

## 7. Technical constraints

- Static sites: HTML, CSS and plain JavaScript modules. No frameworks, no build step.
- No third-party scripts, CDNs or hosted web fonts (the visitor's AI key lives in the browser). System fonts, or font files we host ourselves.
- The chat is mounted by an existing runtime into an element with id `agent-app` that must contain four child slots: `data-ns-slot="header"`, `"chat"`, `"agents"`, `"settings"`. The runtime injects its own markup; style it through these CSS variables: `--ns-font, --ns-bg, --ns-fg, --ns-primary, --ns-accent, --ns-border, --ns-panelbg, --ns-msgbg, --ns-muted`, and classes such as `.ns-header, .ns-chat, .ns-msg (.bot / .user), .ns-input, #ns-send, .ns-agents, .ns-node, .ns-consent, .ns-consent-actions, .ns-settings-body`. White text sits on `--ns-primary` and `--ns-accent`.
- The pages must still work (read-only) if the assistant fails to load.
- If you produce HTML, please keep these ids so the existing code keeps working (or give me a mapping):
  - CommonTable: `timeline, custom-form, custom-text, custom-date, board, board-empty, board-full, target-date, target-title, target-chips, target-terms, ask-all, replay, clear, replay-note, tests-intro, tests, topo, arbiter, seats, receipt, fingerprint, download-receipt, assistant, assistant-status, agent-app, connect-card, key-dot, settings-drawer, spec-checks, spec-file, spec-open, spec-code`, and the attributes `data-open-settings` / `data-close-settings`.
  - Desk: `stat-published, stat-missing, stat-sources, asof-label, asof-form, quick-dates, asof, asof-clear, conditions, later, unpublished, assistant, assistant-status, agent-app`.

## 8. Do not

- Do not invent data, thresholds, percentages, votes or "sign-offs". Use only the content above.
- Do not make any desk look official or like it speaks for a government, creditor or the IMF.
- Do not add features that need a server, login or database.

## 9. What I want back

Static HTML + CSS mockups (or a clear design spec with screenshots) for:
1. CommonTable, in the states from section 5, including the assistant and the AI settings.
2. The explanation / research content.
3. One party desk (I will apply it to all four with their colours).
Plus your colour tokens, type scale and spacing, so I can apply them across all five sites.
