# CommonTable kill test. Fixed 1 Dec 2026 before reading any contract text.

Item: two passages from public documents about the same or different restructurings. Question: can the term in B set off, or be blocked by, the protection or condition in A? Labels: conflict, no conflict.
- 20 pairs, about half conflict. Every passage is a verbatim extract from a public document (source and page noted). Pairs whose two passages concern the same country are kept even if the documents differ. Non-conflict pairs may join passages from different countries or unrelated subjects, but at least 5 of them must share vocabulary with a conflict pair (so keywords alone cannot separate them).
- Labels and a one-line reason written before any model run, then fingerprinted.
- Baselines: keyword rules (baseline.py, written before reading), three-slider calculator (haircut, coupon, maturity only), and the majority class. The best of the three is "the baseline".
- Model: qwen3-vl:4b-instruct, temperature 0, one scored run, one prompt written using 4 practice pairs outside the 20. It must also return one exact quote from each passage.
- PASS: accuracy at least 80%, at least 15 points above the baseline, and every quote verbatim (0 invented).
- Reported, not counted: llama3.1:8b.
- Sample is small: 20 pairs. One pair is 5 points. A pass is a reason to go on, not proof.
If fewer than 20 honest pairs can be built from public text, the test is "not possible", which counts as a fail.
If CommonTable fails, run Parity6: 8 real projects, written rules must change the answer at least 4 times against a table of at most 5 columns.
