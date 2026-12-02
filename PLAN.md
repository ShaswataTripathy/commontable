# CommonTable build plan

Deadline 11 Jan 2027, 9:30 PM IST. Video under 2 min. Built with the official agentify-website skill and its runtime.

## Idea in one line
In a sovereign debt restructuring every party has conditions. Each party's public conditions live on its own agentic site. CommonTable asks every party's site about a proposed term, and a fixed-rule Arbiter puts the answers in one table with exact quotes, including "can't decide: this party has not published the rule".

## Sites (separate origins)
1. CommonTable (caller). The case file: a timeline of real proposals, a box for a new term, the table. Front agent asks each party site, then calls the Arbiter action.
2. Four party desks, one per party, each an agentic site with its own network:
   - Official creditor committee desk (public letters and statements)
   - Bondholder committee desk (public statements, proposals)
   - Debtor finance ministry desk (public announcements, term sheets)
   - IMF programme desk (public programme statements)
   Each desk answers one question: does this term meet our published conditions? Answer: conflict, no conflict, or can't decide (rule not published), with exact quotes and source links. Reads are shared with any caller (public data).
All desks are labelled "Unofficial. Built from public documents. Not affiliated with, or speaking for, the named party." No advice.

## Fixed-rule parts (code, not model)
- Quote check: every quote must be found verbatim in the cited source text, else it is struck out.
- Arbiter: combines desk answers by a written rule (any conflict -> conflict; any can't decide and no conflict -> open; all no conflict -> clear). Shows which party blocks and why.
- "Can't decide" is the default when no published rule covers the term.

## First case
Ethiopia 2024 Notes (2025-2026): initial proposals, January 2026 AIP (official creditors said not comparable), revised proposal (official creditors fine, bondholders rejected), June 2026 AIP with New Money Warrant (accepted). All from public documents already saved in commontable/fresh/src.

## Shared with the community
- Rule-pack format (JSON) for publishing a party's conditions with verbatim quotes and sources.
- The verdict-labelled test set (fresh 12 + gate 20) and its scorer, so others can test models on it.

## Judge fit (G8)
MAKER-style voting (several runs per desk answer, first to lead by k wins) as an option; measure on the test set.

## Order of work
1. Read skill references; scaffold the caller site and one desk; get a local two-site run working.
2. Rule packs for the four parties from public text; quote checker; Arbiter.
3. Remaining desks; tests; local multi-origin check.
4. Hosting (user does credentialed deploys), live check in browser.
5. Voting measurement, README, shared tools, video, Devpost text.
