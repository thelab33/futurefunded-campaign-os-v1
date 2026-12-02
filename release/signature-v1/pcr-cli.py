#!/usr/bin/env python3
"""Read-only PCR-V1 status and evidence integrity inspection; never authorizes deployment."""
import argparse
import hashlib
import json
from pathlib import Path

EXPECTED = {f'FL{i:02}' for i in range(1,10)} | {f'WL{i:02}' for i in range(1,10)} | {f'QA{i:02}' for i in range(1,5)}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reviews', type=Path, default=Path.home() / 'futurefunded-reviews')
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    root = args.reviews.resolve()
    register = Path(__file__).with_name('production-capability-register.json')
    data = json.loads(register.read_text(encoding='utf-8'))
    gates = data['gates']
    if data['schema'] != 'PCR-V1' or len(gates) != len(EXPECTED) or {g['id'] for g in gates} != EXPECTED:
        raise SystemExit('Invalid PCR-V1 gate inventory')
    rows = []
    for g in gates:
        refs = []
        for ref in g.get('historical_refs', []):
            p = (root / ref['path']).resolve()
            state = 'OUTSIDE_REVIEW_ROOT'
            if p.is_relative_to(root):
                if not p.is_file(): state = 'MISSING'
                else:
                    with p.open('rb') as stream:
                        state = 'HASH_MATCH' if hashlib.file_digest(stream, 'sha256').hexdigest() == ref['sha256'] else 'HASH_CHANGED'
            refs.append({'path': ref['path'], 'integrity': state})
        rows.append({'id':g['id'], 'title':g['title'], 'scope':g['scope'], 'action':g['action'], 'recorded_status':g['status'], 'historical_refs':refs})
    result = {'schema':'PCR-V1','gates':rows,'release_authorized':False,'note':'Hash matches establish integrity only, not acceptance or freshness.'}
    if args.json: print(json.dumps(result,indent=2))
    else:
        print('FutureFunded PCR-V1 — production planning status')
        for row in rows:
            print(f"{row['id']} | {row['recorded_status']} | {row['action']} | {row['title']}")
            for ref in row['historical_refs']: print(f"  {ref['integrity']}: {ref['path']}")
        print(result['note'])
        print('Release authorization: NOT ESTABLISHED BY THIS COMMAND')
if __name__ == '__main__': main()
