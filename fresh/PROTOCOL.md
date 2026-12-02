# CommonTable fresh set. Fixed 2 Dec 2026 before collecting.

Goal: test the strong model on pairs whose answers are not my judgement.

Item: Passage A = a published condition (rule, threshold, parameter, protection) by one party. Passage B = a published term, offer or fact by another party or document. Both verbatim.
Label: taken from a third public statement by a party or official body that says, in words, whether B met A (e.g. "not consistent with programme parameters", "meets comparability of treatment", "the threshold was reached"). The verdict text is NOT shown to the model. Each item records the verdict quote and its source.
Not allowed: any passage already in commontable/gate/pairs.json; items where A or B already contains the verdict.
Target: 12 to 16 items, at least 5 of each label. Fewer than 10 honest items = "not possible", reported as such.
Run: one blind Sonnet subagent, same prompt as run.py, one pass. Then the 3 baselines (keywords, calculator, majority) on the same items.
PASS: at least 85%, at least 15 points above the best baseline, every quote verbatim.
Small-model numbers (qwen3-vl:4b) reported, not counted.
