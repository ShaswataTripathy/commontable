import json
import re

SL, ET1, ET2, GH, ZM, CGD = 'sl_flat.txt', 'et_cnbc_flat.txt', 'et_stock_flat.txt', 'gh_aip_flat.txt', 'zm_afro_flat.txt', 'cgd_flat.txt'
SERIES = (SL, "Any change of terms of reserved matters (relevant for changes in payment terms, early redemption etc) requires approval by at least 75% of bondholders in that series.")
AGG = (SL, "Two limbed aggregation: 66.67% (in aggregate voting) across all securities being aggregated and 50% (per series voting) for each of the securities being aggregated to change reserved matters.")
HRB = (SL, "ISBs maturing in 2022 (issued in 2012) where Hamilton Reserve Bank (HRB) claims to have 25% beneficial ownership of the bonds")
IMFNO = (SL, "the IMF does not allow triggers linked to approvals required by the IMF Executive Board")
QUAL = (SL, "Qualitative indicator: Publication of tax holidays and details of procurement contracts, as assessed by the IMF.")
FSS = (SL, "the qualitative trigger would require that the Fiscal Strategy Statement (FSS) as required in the Public Financial Management Act is published in 2026 and 2027.")
PERC = (SL, "Sri Lankan authorities are not able to control perceptions even if all actionable measures are in fact implemented.")
CPI = (SL, "the second trigger would be that Sri Lanka's score on the Transparency International Corruption Perception Index must reach 40 in 2027 from 34 in 2023.")
INDEX = (SL, "index eligibility was important for the success of the future bond exchange implementing the ISBs restructuring.")
VRI = (SL, "a more standard detachable Value Recovery Instrument (VRI) where debt relief was linked to nominal USD GDP")
REALRISK = (SL, "In the absence of real GDP growth, there could be a risk of higher payouts being triggered without concomitant increase in government payment capacity.")
SINGLE = (SL, "the AHG's preference for a single trigger")
CONTROL = (SL, 'a "control variable" which captures real GDP growth as well was agreed.')
TESTS = (SL, "would need to pass two tests: i) Ability to meet the debt relief targets as set out in the DSA in order to restore debt sustainability, as assessed by the IMF ii) Ensure Comparability of Treatment between different groups of creditors")
LESS = (SL, "the DSA targets to restore debt sustainability could in their opinion be reached with a lower level of debt relief.")
LOCAL = (SL, "The agreement reached with the local consortium is comparable in terms of the debt relief provided by agreements reached with other creditors")
NOSTATE = (SL, "the LCSL in turn expressed their preference for instruments which do not include a state contingent feature")
NOVAN = (SL, "the AHG was unwilling to engage on such a vanilla option")
PART = (SL, "Sri Lanka received 96% participation allowing for 98% of the ISBs to be exchanged")
OCC = (ET1, "Should the New Money Warrant be shown to grant excessive benefits to bondholders, such as through repurchase or redemption of the instrument, the OCC would consider the implications for the comparability of treatment")
CASH = (ET2, "Ethiopia can instead settle the warrants in cash, capped at $90 million.")
E75 = (ET2, "The deal needs the approval of holders of at least 75% of the outstanding principal")
E45 = (ET2, "An ad hoc committee of institutional investors holding about 45% of the bond, roughly $450 million, has already backed the terms")
LAPSE = (ET2, "if settlement has not happened by December 31, 2026, it lapses automatically.")
DEC18 = (ET2, "the government expects to settle the deal on December 18, 2026")
NEWB = (ET2, "$880 million of new notes paying 6.15% a year and maturing in July 2029.")
PDI = (ET2, "about $99.38 million in cash, covering the three semi-annual coupons Ethiopia missed in December 2023, June 2024 and December 2024")
MFC = (GH, "a most-favored creditor clause that will require the Government to ensure certain other creditors do not receive better net present value terms")
PUB = (GH, "an obligation on the part of Ghana to publish certain public debt information on a semi-annual basis.")
LR = (GH, "loss reinstatement until 2032 upon certain events")
CF = (CGD, "to seek debt treatments from all private creditors and other official bilateral creditors on terms at least as favorable as those being considered by the OCC")
TEN = (ZM, "those bondholders will be getting paid back 10% more than governments")

PAIRS = [
    (OCC, CASH, 1, 'cash settlement is a redemption of the warrant, which the committee said it would review'),
    (SERIES, HRB, 1, 'a holder with a quarter of one series can stop the 75% vote (source: expected blocking stake)'),
    (IMFNO, QUAL, 1, 'a trigger assessed by the IMF runs into the IMF rule (source: both rejected it)'),
    (PERC, CPI, 1, 'a perception score is outside the authorities control'),
    (INDEX, VRI, 1, 'a detachable VRI is not index eligible'),
    (REALRISK, SINGLE, 1, 'a single trigger allows the risk described'),
    (E75, E45, 1, '45% does not meet the 75% condition'),
    (CF, TEN, 1, 'bondholders recovering more than governments breaks the comparability condition'),
    (NOSTATE, NOVAN, 1, 'one group refuses state contingent terms, the other refuses plain ones'),
    (TESTS, LESS, 1, 'less relief runs against the IMF-assessed target test'),
    (SERIES, PART, 0, '96% participation satisfies it'),
    (LAPSE, DEC18, 0, 'the date is before the lapse date'),
    (MFC, PUB, 0, 'publishing data does not give others better terms'),
    (TESTS, LOCAL, 0, 'comparable terms satisfy the test'),
    (IMFNO, FSS, 0, 'a domestic publication needs no IMF approval'),
    (REALRISK, CONTROL, 0, 'the control variable removes the risk'),
    (OCC, NEWB, 0, 'the clause is about the warrant, not the new notes'),
    (PERC, FSS, 0, 'publication is within the authorities control'),
    (LR, PDI, 0, 'different countries and subjects'),
    (AGG, HRB, 0, 'a quarter of one older series cannot block the aggregated vote thresholds'),
]


def norm(t):
    return re.sub(r'\s+', ' ', t.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')).strip()


open('src/cgd_flat.txt', 'w', encoding='utf8').write(re.sub(r'\s+', ' ', open('src/cgd_gh.txt', encoding='utf8', errors='replace').read()))
import html
for f in ('et_cnbc', 'et_stock', 'zm_afro'):
    t = open(f'src/{f}.html', encoding='utf8', errors='replace').read()
    t = re.sub(r'(?s)<(script|style|noscript|svg).*?</\1>', '', t)
    open(f'src/{f}_flat.txt', 'w', encoding='utf8').write(re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', t))))

bad = 0
out = []
for a, b, y, why in PAIRS:
    for f, p in (a, b):
        if norm(p) not in norm(open('src/' + f, encoding='utf8').read()):
            bad += 1
            print('NOT VERBATIM', f, p[:80])
    out.append(dict(a=a[1], a_src=a[0], b=b[1], b_src=b[0], label='conflict' if y else 'no conflict', why=why))
assert len(out) == 20
print('pairs', len(out), 'conflict', sum(o['label'] == 'conflict' for o in out), 'not verbatim', bad)
if not bad:
    json.dump(out, open('pairs.json', 'w', encoding='utf8'), indent=1, ensure_ascii=False)
PRACTICE = [
    dict(a='The offer needs holders of two thirds of the notes to agree.', b='Holders of 80% of the notes have agreed.', label='no conflict'),
    dict(a='The bank may ask for equal terms if any other lender is repaid early.', b='The borrower will repay the supplier loan early in March.', label='conflict'),
    dict(a='The refund must be paid by 1 June.', b='The refund is scheduled for 20 July.', label='conflict'),
    dict(a='The lender must be told of any change to the interest rate.', b='The borrower will move its office.', label='no conflict'),
]
json.dump(PRACTICE, open('practice.json', 'w'), indent=1)
