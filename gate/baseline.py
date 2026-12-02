"""Baselines, written before reading any contract text."""
import re

PROTECT = r"most.?favou?red|comparab\w+ of treatment|comparable treatment|loss reinstatement|reinstate|snap.?back|claw.?back|no more favou?rable|more favou?rable|equal treatment|pari passu|reassess|terminate|threshold|at least \d+|not less than|cross.?default|event of default|negative pledge"
TERM = r"warrant|value recovery|gdp.?linked|macro.?linked|governance.?linked|state.?contingent|upside|consent fee|additional payment|step.?(?:up|down)|higher coupon|increase in (?:the )?(?:principal|coupon|interest)|collateral|new money|buy.?back|prepay|better terms|payment adjustment"


def keywords(a, b):
    a, b = a.lower(), b.lower()
    hit = (re.search(PROTECT, a) and re.search(TERM, b)) or (re.search(PROTECT, b) and re.search(TERM, a))
    return 'conflict' if hit else 'no conflict'


def calculator(a, b):
    """Knows only haircut, coupon and maturity numbers. Conflict if both give the same kind of number and B is better for its lenders by more than a tenth."""
    def nums(t):
        t = t.lower()
        out = {}
        m = re.search(r'(\d+(?:\.\d+)?)\s*(?:%|per ?cent)[^.]{0,40}(?:haircut|reduction|nominal)|haircut[^.]{0,40}?(\d+(?:\.\d+)?)\s*(?:%|per ?cent)', t)
        if m:
            out['haircut'] = float(next(x for x in m.groups() if x))
        m = re.search(r'(?:coupon|interest)[^.]{0,40}?(\d+(?:\.\d+)?)\s*(?:%|per ?cent)|(\d+(?:\.\d+)?)\s*(?:%|per ?cent)[^.]{0,20}(?:coupon|interest)', t)
        if m:
            out['coupon'] = float(next(x for x in m.groups() if x))
        m = re.search(r'matur\w*[^.]{0,30}?(20\d\d)', t)
        if m:
            out['maturity'] = float(m.group(1))
        return out
    x, y = nums(a), nums(b)
    for k in set(x) & set(y):
        if k == 'haircut' and y[k] < x[k] * 0.9:
            return 'conflict'
        if k == 'coupon' and y[k] > x[k] * 1.1:
            return 'conflict'
        if k == 'maturity' and y[k] < x[k] - 1:
            return 'conflict'
    return 'no conflict'
