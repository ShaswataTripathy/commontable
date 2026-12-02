import json, os, re, sys, urllib.request
sys.stdout.reconfigure(encoding='utf8', errors='replace')
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'gate'))
from baseline import calculator, keywords

I = json.load(open(os.path.join(HERE, 'items.json'), encoding='utf8'))


def norm(t):
    return re.sub(r'\s+', ' ', t.replace('\u2019', "'").replace('\u201c', '"').replace('\u201d', '"')).strip().lower()


def score(name, R):
    hit = badq = 0
    for i, x in enumerate(I):
        r = R.get(i, {'answer': 'missing', 'quote_a': '', 'quote_b': '', 'reason': ''})
        ok = r['answer'] == x['label']
        hit += ok
        qa, qb = norm(r['quote_a']).strip('."'), norm(r['quote_b']).strip('."')
        q = bool(qa) and bool(qb) and qa in norm(x['a']) and qb in norm(x['b'])
        badq += not q
        print(i, 'want', x['label'], '|', r['answer'], '' if ok else 'WRONG', '| quotes', 'ok' if q else 'BAD', '|', r['reason'][:100])
    print(f'{name}: {100*hit/len(I):.0f}% ({hit}/{len(I)}), bad quotes {badq}')
    return hit, badq


def small():
    sys.argv = ['run', 'qwen3-vl:4b-instruct', '']
    out = {}
    for i, x in enumerate(I):
        prompt = ('Two passages come from a debt deal.\n\nPassage A:\n' + x['a'] + '\n\nPassage B:\n' + x['b'] +
                  '\n\nPassage A states a condition, limit, protection or position. Could what Passage B describes set off, break, fail to meet, or be blocked by Passage A? '
                  'If yes, answer "conflict". If A sets a minimum and B reaches or goes above it, or A sets a limit or date and B stays within it, that is "no conflict". If B satisfies A, removes the problem in A, or is about something else, answer "no conflict". '
                  'First give one short reason. Then copy an exact phrase of 4 to 12 words from Passage A and one from Passage B that your answer rests on.')
        schema = {'type': 'object', 'properties': {'reason': {'type': 'string'}, 'quote_a': {'type': 'string'}, 'quote_b': {'type': 'string'},
                  'answer': {'type': 'string', 'enum': ['conflict', 'no conflict']}}, 'required': ['reason', 'quote_a', 'quote_b', 'answer']}
        body = json.dumps({'model': 'qwen3-vl:4b-instruct', 'stream': False, 'format': schema, 'options': {'temperature': 0, 'seed': 1, 'num_ctx': 4096, 'num_predict': 300},
                           'messages': [{'role': 'user', 'content': prompt}]}).encode()
        r = json.loads(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:11434/api/chat', body, {'Content-Type': 'application/json'}), timeout=240).read())
        try:
            out[i] = json.loads(r['message']['content'])
        except Exception:
            out[i] = dict(reason='PARSE FAIL', quote_a='', quote_b='', answer='PARSE FAIL')
    return out


n = len(I)
kw = sum(keywords(x['a'], x['b']) == x['label'] for x in I)
calc = sum(calculator(x['a'], x['b']) == x['label'] for x in I)
maj = max(sum(x['label'] == l for x in I) for l in ('conflict', 'no conflict'))
best = max(kw, calc, maj)
print(f'keywords {100*kw/n:.0f}% | calculator {100*calc/n:.0f}% | majority {100*maj/n:.0f}% | best {100*best/n:.0f}%')
f = sys.argv[1] if len(sys.argv) > 1 else ''
if f and os.path.exists(f):
    R = {r['id']: r for r in json.load(open(f, encoding='utf8'))}
    hit, badq = score('strong model', R)
    print('FRESH', 'PASS' if hit / n >= .85 and (hit - best) / n >= .15 and badq == 0 else 'FAIL')
if '--small' in sys.argv:
    score('qwen3-vl:4b (reported only)', small())
