#!/usr/bin/env python3
"""Repeatable source acceptance and disposable database rehearsal; never deploys."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
SOURCE_TESTS = [
    'tests/organizer/white-label-projection.test.mjs',
    'tests/organizer/production-test-qualification.test.mjs',
    'tests/organizer/production-test-service.test.mjs',
    'tests/organizer/production-v2-contracts.test.mjs',
    'tests/organizer/live-readiness-reasons.test.mjs',
    'tests/organizer/production-launch-status.test.mjs',
    'tests/organizer/live-webhook-readiness.test.mjs',
    'tests/organizer/live-connected-lifecycle.test.cjs',
    'tests/organizer/live-connected-ownership.test.cjs',
    'tests/organizer/live-financial-report-cleanup.test.cjs',
    'tests/organizer/live-charge-accounting.test.cjs',
    'tests/organizer/live-settlement.test.cjs',
    'tests/organizer/production-recognition.test.mjs',
    'tests/organizer/production-publication-v1.test.mjs',
    'tests/organizer/configuration-c071.test.mjs',
    'tests/organizer/configuration-route-c071.test.mjs',
    'tests/organizer/campaign-trust-local-v1.cjs',
    'tests/organizer/sponsor-recognition-local-v1.cjs',
]
DATABASE_TEST = 'tests/organizer/live-launch-migrations.test.cjs'
GATES = {f'FL{i:02}' for i in range(1,10)} | {f'WL{i:02}' for i in range(1,10)} | {f'QA{i:02}' for i in range(1,5)}


def clean_environment():
    # Never load production, preview or provider credentials into regression tests.
    allowed = ('PATH', 'HOME', 'LANG', 'LC_ALL', 'TZ', 'FF_TEST_PG_BIN', 'LD_LIBRARY_PATH', 'SYSTEMROOT', 'TEMP', 'TMP', 'TMPDIR')
    return {k: os.environ[k] for k in allowed if k in os.environ}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, env=clean_environment())


def fingerprint():
    raw = git('ls-files', '-z', '--cached', '--others', '--exclude-standard')
    selected = {}
    prefixes = ('src/', 'public/', 'db/migrations/', 'tests/', 'scripts/', 'release/signature-v1/', '.github/workflows/')
    root_files = {'package.json', 'package-lock.json', 'tsconfig.json', 'next.config.ts', 'next.config.mjs', 'eslint.config.mjs', 'eslint.config.js', 'vercel.json', 'playwright.config.ts', 'playwright.public.config.ts', '.gitignore', '.vercelignore'}
    extensions = {'.ts', '.tsx', '.js', '.cjs', '.mjs', '.sql', '.json', '.py', '.css', '.md', '.yaml', '.yml', '.sh', '.webp', '.png', '.jpg', '.jpeg', '.svg', '.woff', '.woff2', '.ico', '.avif', '.gif'}
    for name in sorted({os.fsdecode(x) for x in raw.split(b'\0') if x}):
        relative = Path(name)
        if not (name in root_files or (name.startswith(prefixes) and relative.suffix in extensions)):
            continue
        if any(part.startswith('.env') or part in ('node_modules', '__pycache__') for part in relative.parts):
            continue
        dest = ROOT / relative
        if dest.is_symlink() or not dest.resolve().is_relative_to(ROOT):
            raise RuntimeError(f'Unsafe source path: {name}')
        if not dest.is_file():
            # Deleted tracked files are distinct from unchanged source.
            selected[name] = None
        else:
            with dest.open('rb') as stream:
                selected[name] = hashlib.file_digest(stream, 'sha256').hexdigest()
    if not selected or 'package.json' not in selected:
        raise RuntimeError('Source fingerprint unavailable')
    aggregate = hashlib.sha256(json.dumps(selected, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
    return {'tree_sha256': aggregate, 'files': selected}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--database', action='store_true', help='Run only the new disposable database rehearsal')
    mode.add_argument('--all', action='store_true', help='Run source and disposable database acceptance')
    parser.add_argument('--output', type=Path, default=Path.home() / 'futurefunded-reviews')
    args = parser.parse_args()
    os.umask(0o077)
    if Path(os.fsdecode(git('rev-parse', '--show-toplevel')).strip()).resolve() != ROOT:
        raise SystemExit('STOP: Invalid repository root')
    args.output.mkdir(parents=True, exist_ok=True)
    output = Path(tempfile.mkdtemp(prefix='release-guardian-v1-', dir=args.output))
    env = clean_environment()
    report = {'schema':'PCR-V1-GUARDIAN-V1','timestamp':datetime.now(timezone.utc).isoformat(), 'head':os.fsdecode(git('rev-parse','HEAD')).strip(), 'scope':'disposable database' if args.database else 'source and disposable database' if args.all else 'source', 'checks':[], 'status':'FAIL', 'release_authorized':False, 'deployment_performed':False, 'production_modified':False, 'financial_operations':False, 'production_migration_applied':False}
    def run(label, command, *, test=False, minimum=1):
        print('\n=== '+label.upper()+' ===',flush=True)
        result = subprocess.run(command, cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=300)
        print(result.stdout, end='', flush=True)
        entry = {'check':label,'exit_code':result.returncode,'status':'PASS' if result.returncode==0 else 'FAIL'}
        if test:
            # TAP summaries let us reject skipped/empty test runs rather than treating them as successful.
            counts = {}
            for key in ('tests','pass','fail','cancelled','skipped','todo'):
                matches = re.findall(r'^# '+key+r'\s+(\d+)\s*$',result.stdout,re.M)
                if matches:
                    counts[key]=int(matches[-1])
            entry['counts']=counts
            if len(counts)!=6 or counts['tests']<minimum or counts['pass']!=counts['tests'] or any(counts[k] for k in ('fail','cancelled','skipped','todo')):
                entry['status']='FAIL'
        report['checks'].append(entry)
        if entry['status']!='PASS':
            raise RuntimeError(f'Acceptance failed: {label}')
    try:
        register = json.loads((ROOT/'release/signature-v1/production-capability-register.json').read_text())
        if register.get('schema')!='PCR-V1' or len(register['gates'])!=len(GATES) or {row['id'] for row in register['gates']}!=GATES:
            raise RuntimeError('PCR-V1 inventory mismatch')
        report['open_gates']=[row['id'] for row in register['gates'] if row['status']!='ACCEPTED']
        report['before']=fingerprint()
        report['checks'].append({'check':'PCR-V1 inventory','status':'PASS','exit_code':0})
        if not args.database:
            run('Application lint', ['./node_modules/.bin/eslint','src'])
            run('Full TypeScript', ['./node_modules/.bin/tsc','--noEmit','--incremental','false'])
            run('Permanent local regression suite', ['node','--test','--test-reporter=tap',*SOURCE_TESTS],test=True,minimum=113)
            run('Unstaged whitespace',['git','diff','--check'])
            run('Staged whitespace',['git','diff','--cached','--check'])
        if args.database or args.all:
            run('Disposable live migration rehearsal',['node','--test','--test-reporter=tap',DATABASE_TEST],test=True)
        report['after']=fingerprint()
        if report['before']!=report['after']:
            raise RuntimeError('Source changed during acceptance; evidence cannot bind to a stable snapshot')
        report['status']='PASS'
    except (Exception,KeyboardInterrupt) as error:
        report['error']=str(error)
        print('STOP:',error,file=sys.stderr)
    finally:
        (output/'results.json').write_text(json.dumps(report,indent=2)+'\n')
        print('\nEvidence:',output/'results.json')
        print('Guardian:',report['status'])
        print('Release authorization: NOT ESTABLISHED. No production operations performed.')
    return 0 if report['status']=='PASS' else 1

if __name__=='__main__':
    raise SystemExit(main())
