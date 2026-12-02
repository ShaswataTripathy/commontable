import json
import re
import sys
import urllib.request

from baseline import calculator, keywords

sys.stdout.reconfigure(encoding='utf8', errors='replace')
MODEL, PATH = sys.argv[1], sys.argv[2]
P = json.load(open(PATH, encoding='utf8'))


def norm(t):
    return re.sub(r'\s+', ' ', t.replace('\u2019', "'").replace('\u201c', '"').replace('\u201d', '"')).strip().lower()


def ask(a, b):
    prompt = ('Two passages come from a debt deal.\n\nPassage A:\n' + a + '\n\nPassage B:\n' + b +
              '\n\nPassage A states a condition, limit, protection or position. Could what Passage B describes set off, break, fail to meet, or be blocked by Passage A? '
              'If yes, answer "conflict". If A sets a minimum and B reaches or goes above it, or A sets a limit or date and B stays within it, that is "no conflict". If B satisfies A, removes the problem in A, or is about something else, answer "no conflict". '
              'First give one short reason. Then copy an exact phrase of 4 to 12 words from Passage A and one from Passage B that your answer rests on.')
    schema = {'type': 'object', 'properties': {'reason': {'type': 'string'}, 'quote_a': {'type': 'string'}, 'quote_b': {'type': 'string'},
              'answer': {'type': 'string', 'enum': ['conflict', 'no conflict']}}, 'required': ['reason', 'quote_a', 'quote_b', 'answer']}
    body = json.dumps({'model': MODEL, 'stream': False, 'format': schema, 'options': {'temperature': 0, 'seed': 1, 'num_ctx': 4096, 'num_predict': 300},
                       'messages': [{'role': 'user', 'content': prompt}]}).encode()
    r = json.loads(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:11434/api/chat', body, {'Content-Type': 'application/json'}), timeout=240).read())
    try:
        return json.loads(r['message']['content'])
    except Exception:
        return dict(reason='PARSE FAIL', quote_a='', quote_b='', answer='PARSE FAIL')


n = len(P)
hit = dict(model=0, keywords=0, calculator=0)
badq = 0
for i, x in enumerate(P):
    r = ask(x['a'], x['b'])
    k, c = keywords(x['a'], x['b']), calculator(x['a'], x['b'])
    hit['model'] += r['answer'] == x['label']
    hit['keywords'] += k == x['label']
    hit['calculator'] += c == x['label']
    qa, qb = norm(r['quote_a']).strip('."'), norm(r['quote_b']).strip('."')
    q_ok = bool(qa) and bool(qb) and qa in norm(x['a']) and qb in norm(x['b'])
    badq += not q_ok
    print(i, 'want', x['label'], '| model', r['answer'], '' if r['answer'] == x['label'] else 'WRONG', '| kw', k, '| calc', c, '| quotes', 'ok' if q_ok else 'BAD', '|', r['reason'][:110])
maj = max(sum(x['label'] == l for x in P) for l in ('conflict', 'no conflict'))
for k, v in hit.items():
    print(f'{k:11s} {100 * v / n:.0f}%')
best = max(hit['keywords'], hit['calculator'], maj)
print('majority', f'{100 * maj / n:.0f}%', '| best baseline', f'{100 * best / n:.0f}%', '| quotes not verbatim', badq)
print('PASS' if hit['model'] / n >= .8 and (hit['model'] - best) / n >= .15 and badq == 0 else 'FAIL')
