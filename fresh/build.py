import json, re


def norm(t):
    return re.sub(r'\s+', ' ', t.replace('’', "'").replace('“', '"').replace('”', '"')).strip()


def src(f):
    return norm(open('src/' + f, encoding='utf8', errors='replace').read())


OCC_ET = ("comparability of treatment is a fundamental principle underlying the debt treatments provided by the Common Framework's OCCs. "
          "It ensures that the efforts undertaken by the OCC in support of the launch and implementation of the IMF program do not in effect "
          "subsidize other creditors seeking to reap the benefits from the financial assistance provided by the international community.")
MOU_ZM = "the comparability of treatment provisions set out in the memorandum of understanding"
IMF_LK = ("staff at the International Monetary Fund (the \"IMF\") provided their preliminary and informal assessment of both Parties' proposals' "
          "consistency with Sri Lanka's IMF-supported program (the \"IMF-Supported Program\") parameters and debt sustainability objectives.")

I = [
    dict(label='conflict', a=OCC_ET, a_src='et_occ_yes.txt',
         b="Percentage Payment: is 2.5% of the Additional Exports in each fiscal year, payable in US Dollars • Annual Cap : Total payments in each fiscal year shall be capped at US$35million",
         b_src='et_aip_jan26.txt',
         verdict="the OCC, through its Co-chairs, has informed Ethiopia of its assessment that the AIP does not fully meet the requirements of the Comparability of Treatment principle",
         v_src='et_occ_no.txt'),
    dict(label='conflict', a="Issue Amount: • US$900 million (10% haircut to original US$1,000 million principal outstanding of 2024 Notes, excluding past due interest)",
         a_src='et_cleanse.txt',
         b="Nominal Haircut 16% of the nominal value of the bond (excluding PDIs) Issued Amount USD 840m bond and USD 132.5m PDIs (not interest bearing)",
         b_src='et_cleanse.txt',
         verdict="The Ad Hoc Committee did not accept Ethiopia's Initial Proposal", v_src='et_cleanse.txt'),
    dict(label='conflict', a="Percentage Payment: is 4.75% of the Additional Exports in each year from Fiscal Year 2024/25 to Fiscal Year 2027/28 (inclusive), and 2.0% in each year thereafter",
         a_src='et_cleanse.txt',
         b="Percentage Payment: is 1.5% of the Additional Exports in each year • Total payment in each Fiscal Year is capped at US$30million",
         b_src='et_cleanse.txt',
         verdict="The Parties have jointly decided to terminate the restricted discussions without reaching final agreement", v_src='et_cleanse.txt'),
    dict(label='conflict', a="The AIP included as part of the proposed restructuring consideration a value recovery instrument", a_src='et_update.txt',
         b="Ethiopia prepared an alternative restructuring proposal for the 2024 Notes (the \" Revised Proposal \") which does not include a VRI.",
         b_src='et_update.txt',
         verdict="The Ad Hoc Committee rejected the Revised Proposal", v_src='et_update.txt'),
    dict(label='conflict', a=IMF_LK, a_src='lk_apr24.txt',
         b="The baseline parameters of the instruments proposed by the Group were calibrated by reference to the Group's \"alternative baseline\", rather than Sri Lanka's IMF-Supported Program baseline.",
         b_src='lk_apr24.txt',
         verdict="the scenario included in the Group's March Proposal was not", v_src='lk_apr24.txt'),
    dict(label='conflict', a=MOU_ZM, a_src='zm_aip_mar24.txt',
         b="TheCommittee'sRevisedAIPprovidesfor more debtrelief onanNPVbasisthanthat of theOCC(inadditionto providing significant upfront debt forgiveness, while no principal debt reduction is forthcoming from the OCC)",
         b_src='zm_bsc_nov23.txt',
         verdict="the OCC concluded that the Revised Proposal still does not meet its interpretation of the Comparability of Treatment criteria",
         v_src='zm_bsc_nov23.txt'),
    dict(label='no conflict', a=OCC_ET, a_src='et_occ_yes.txt',
         b="USD 880m (12% haircut) Amortization schedule Principal payments of US$180m payable on 15 July 2026 US$100m payable on 15 July 2027 US$300m payable on 15 July 2028 US$300m payable on 15 July 2029 Maturity date 15 July 2029 Interest rate 6.15%, payable on 15 January and 15 July of each year until maturity",
         b_src='et_update.txt',
         verdict="who confirmed that in their view it satisfied the CoT principle", v_src='et_update.txt'),
    dict(label='no conflict', a=OCC_ET, a_src='et_occ_yes.txt',
         b="This warrant is a separate, tradable security that grants holders the exclusive right to subscribe to a new international bond—the \"Future Eurobond\"—to be issued by Ethiopia down the line based on pre-agreed commercial terms.",
         b_src='et_cap_jun26.txt',
         verdict="the OCC, through its Co-Chairs, has informed Ethiopia that it considers the AIP at this stage to be compliant with the Comparability of Treatment principle",
         v_src='et_occ_yes.txt'),
    dict(label='no conflict', a=IMF_LK, a_src='lk_apr24.txt',
         b="Overall haircut of 28.8% on the outstanding claim (30% on the face value, 20% on PDIs).", b_src='lk_apr24.txt',
         verdict="the IMF staff concluded that the debt treatment scenario included in Sri Lanka's Proposal was consistent with the IMF-Supported Program debt sustainability targets",
         v_src='lk_apr24.txt'),
    dict(label='no conflict', a="we are operating under a complex set of constraints as part of the IMF's Debt Sustainability Thresholds", a_src='gh_node1854.txt',
         b="Under the AIP, Bondholders would forego approximately $4.7 billion of their claims and provide cash flow relief of approximately $4.4 billion during the IMF program period.",
         b_src='gh_cleanse.txt',
         verdict="The IMF Staff has confirmed that the AIP is compatible with program parameters", v_src='gh_cleanse.txt'),
    dict(label='no conflict', a=MOU_ZM, a_src='zm_aip_mar24.txt',
         b="While the 2024 Agreement requires both additional debt reduction and net present value relief compared to the restructuring terms agreed pursuant to the November 2023 AIP, it also includes enhanced repayment terms and higher coupons on Bond B",
         b_src='zm_aip_mar24.txt',
         verdict="The Official Creditor Committee has confirmed that the agreement meets comparability of treatment requirements.", v_src='zm_wb_mar24.txt'),
    dict(label='no conflict', a="remain subject to further receiving non-objection from the IMF and OCC as it relates to compliance with Ethiopia's IMF program targets",
         a_src='et_aip_jan26.txt',
         b="The issue price will be at par, with a 7-year tenor and a 6-year average life payable in 3 equal amortizing payments between years 5 and 7.",
         b_src='et_cap_jun26.txt',
         verdict="the International Monetary Fund (IMF) has reviewed the terms of this \"New Money Warrant\" and confirmed that it is consistent with Ethiopia's debt sustainability targets",
         v_src='et_cap_jun26.txt'),
]

old = [norm(x['a']) + ' || ' + norm(x['b']) for x in json.load(open('../gate/pairs.json', encoding='utf8'))]
bad = 0
for i, x in enumerate(I):
    for k in ('a', 'b', 'verdict'):
        sk = 'v_src' if k == 'verdict' else k + '_src'
        if norm(x[k]) not in src(x[sk]):
            print(i, k, 'NOT FOUND in', x[sk])
            bad += 1
    for k in ('a', 'b'):
        if any(norm(x[k]) in o for o in old):
            print(i, k, 'ALREADY IN OLD PAIRS')
            bad += 1
    if norm(x['verdict']).lower() in (norm(x['a']) + ' ' + norm(x['b'])).lower():
        print(i, 'verdict inside passage')
        bad += 1
    x['a'], x['b'] = norm(x['a']), norm(x['b'])
print('items', len(I), 'conflict', sum(x['label'] == 'conflict' for x in I), 'problems', bad)
if not bad:
    json.dump(I, open('items.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
