# Replay test for the drafter

Can the drafter rebuild the case file from its own sources?

For each of the 11 sources with saved text, `replay_prep.mjs` removes every outcome, date and desk condition that cites it (27 items; negotiating offers and proposal terms are left out), and the drafter reads the source and proposes what to add back. `replay_run.js` runs in the browser on the local site with the visitor's AI setup, so no key leaves the browser.

Model: deepseek/deepseek-v4-flash through Otari, 10 Dec 2026. Each run costs about US$0.02.

## What happened

The first run, with the first prompt, put back 5 of 27 items. Reading its output showed three kinds of error, each now handled:

1. **Wrong party.** Ethiopia's own commitments filed under the official creditors. The prompt now says a condition belongs to whoever sets it.
2. **A real quote with the wrong label.** The IMF's confirmation filed as the official creditors accepting; the OCC co-chairs' "non-objection, subject to approval" filed as acceptance; a line welcoming a signed memorandum filed as accepting a deal the creditors had rejected. Two code checks now apply to every outcome: its quote must name the party it is filed under, and the quote must itself state the result ("accepted" needs words of agreement and no refusal or "subject to approval"; "rejected" needs a refusal; and so on).
3. **Time.** A May statement filed as deciding a proposal made in June. Code now refuses an outcome on a proposal made after the statement.

## Final two runs (same prompt and checks)

| | Run A | Run B |
| --- | --- | --- |
| Items put back (of 27) | 8 | 11 |
| Outcomes put back (of 7) | 3 | 7 |
| Outcomes that passed the checks | 5 | 12 |
| ...of which wrong, read by hand | 0 | 0 |
| Outcomes the checks dropped | 5 (all wrong) | 4 (3 wrong, 1 arguable) |

Correct outcomes it found that the hand-built case file did not record: the bondholders' and the IMF's acceptance of the June 2026 agreement, from the 29 June statements.

## The first real statement (14 December 2026)

The ministry published the exchange offer's result on 14 December. The watch found it on its next completed run, at 01:39 UTC on 15 December, and opened pull request 3 with gemini-3.8-flash. The draft was not good enough to merge:

- It added three dates the case file already had, worded differently.
- The model filed the one item that mattered, "the Requisite Consents have been obtained and the Written Resolution has been passed", under Ethiopia instead of the bondholders. The party check dropped it, correctly, so the draft held no result.

Nothing wrong reached the site. A person recorded the result from the same statement (98.4582% in favour, 75% needed). Three things changed afterwards: a date already recorded for the same proposal and step is a repeat; "requisite consents" counts as naming the bondholders, since only holders can give them (without this, the right label would have been dropped too); and the prompt says a vote's result belongs to whoever voted. The quotes are now a test of the checks. The new prompt has not been re-run on a model, and the fix was written after seeing the miss, so the next new statement is the next fair test.

## Limits

- The outcome checks were written after reading these errors, on the same 11 sources. The first new statement since then is described above.
- Recall of desk conditions is low (about a third). The drafter is a first reader, not a replacement for one.
- Two runs of a non-deterministic model; numbers move by a few items between runs.
- "Correct" was judged by one person reading each quote against its source.

That is why drafts arrive as pull requests: code removes what it can prove wrong, and a person decides the rest.
