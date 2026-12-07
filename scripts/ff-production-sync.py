#!/usr/bin/env python3
"""Publish checked canonical source to preview only; never route production domains."""
# FF_PREVIEW_ONLY_V1
VERCEL_CLI='/home/cuco/.local/share/futurefunded/tools/vercel/bin/vercel'
import argparse, fcntl, hashlib, json, os, re, shutil, subprocess, tempfile, time, urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
MARKER='src/server/release/identity.json'
EXT={'.ts','.tsx','.js','.jsx','.mjs','.cjs','.css','.scss','.json','.py','.sql','.md','.yaml','.yml','.sh','.woff','.woff2','.svg','.png','.jpg','.jpeg','.webp','.avif','.ico','.gif'}
ROOTFILES={'package.json','package-lock.json','tsconfig.json','next.config.ts','next.config.js','next.config.mjs','eslint.config.mjs','eslint.config.js','vercel.json','playwright.config.ts','.vercelignore','.gitignore'}
def selected(repo):
 files=set()
 for folder in ['src','public','tests','scripts','db/migrations','release/signature-v1','.github/workflows']:
  base=repo/folder
  if not base.is_dir():continue
  for p in base.rglob('*'):
   if p.is_symlink():raise RuntimeError('Source symlink rejected: '+str(p.relative_to(repo)))
   if p.is_file() and p.suffix in EXT and '.private' not in p.name and not any(x.startswith('.env') or x in ('node_modules','__pycache__') for x in p.relative_to(repo).parts):files.add(str(p.relative_to(repo)))
 files.update(n for n in ROOTFILES if (repo/n).is_file())
 return sorted(n for n in files if n not in ['release/signature-v1/CURRENT-HANDOFF.md', 'release/signature-v1/archive-index.json', 'release/signature-v1/candidate-evidence.json', 'release/signature-v1/evidence-register.json', 'release/signature-v1/release-status.json'] and not n.startswith('release/signature-v1/archive/'))
def fingerprint(repo):
 return hashlib.sha256(json.dumps({n:hashlib.sha256((repo/n).read_bytes()).hexdigest() for n in selected(repo) if n!=MARKER},sort_keys=True,separators=(',',':')).encode()).hexdigest()
def origin_identity(origin):
 request=urllib.request.Request(origin+'/api/release?sync='+str(time.time_ns()),headers={'Cache-Control':'no-cache'})
 with urllib.request.urlopen(request,timeout=25) as response:return json.load(response)
def matches(observed,expected):return all(observed.get(k)==expected.get(k) for k in ('release','revision','sourceSha256'))
def publish(state):
 if subprocess.check_output(['git','branch','--show-current'],cwd=ROOT,text=True).strip()!='release/signature-v1':raise RuntimeError('Wrong branch; deployment stopped.')
 project=json.loads((ROOT/'.vercel/project.json').read_text())
 if project.get('projectName')!='futurefunded':raise RuntimeError('Wrong linked project; deployment stopped.')
 before=fingerprint(ROOT)
 out=Path(tempfile.mkdtemp(prefix='publish-',dir=state));report={'status':'CHECKING','sourceSha256':before,'releaseAccepted':False,'checks':[]}
 def save():(out/'results.json').write_text(json.dumps(report,indent=2)+'\n')
 def run(label,cmd,cwd=ROOT):
  print('Running:',label,'Evidence:',out,flush=True)
  with (out/(label+'.log')).open('w') as log:r=subprocess.run(cmd,cwd=cwd,stdout=log,stderr=subprocess.STDOUT)
  if r.returncode:raise RuntimeError(label+' failed; see '+str(out/(label+'.log')))
  report['checks'].append(label);save()
 save()
 try:
  run('white-label-regressions',['node','--test','tests/organizer/white-label-projection.test.mjs'])
  run('guardian',['python3','release/signature-v1/release-guardian.py','--all','--output',str(out/'guardian')])
  run('whitespace',['git','diff','--check'])
  if fingerprint(ROOT)!=before:raise RuntimeError('Source changed during checks. Waiting for a stable version before deployment.')
  with tempfile.TemporaryDirectory(prefix='ff-publish-snapshot-') as temp:
   snapshot=Path(temp)
   for name in selected(ROOT):
    target=snapshot/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/name,target)
   if fingerprint(snapshot)!=before:raise RuntimeError('Snapshot differs from tested source.')
   identity=json.loads((ROOT/MARKER).read_text());identity['sourceSha256']=before;identity['revision']=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
   (snapshot/MARKER).write_text(json.dumps(identity,indent=2)+'\n')
   # FF_ISOLATED_BUILD_V1: never overwrite the running canonical development build.
   dependencies=snapshot/'node_modules'
   dependencies.symlink_to(ROOT/'node_modules',target_is_directory=True)
   local_env=[]
   try:
    for name in ('.env','.env.local','.env.production','.env.production.local'):
     config=ROOT/name
     if config.exists():
      meta=config.lstat()
      if config.is_symlink() or not config.is_file() or meta.st_uid!=os.getuid() or meta.st_size>1048576:raise RuntimeError('Unexpected local build configuration file; no deployment.')
      copied=snapshot/name;local_env.append(copied);copied.write_bytes(config.read_bytes());copied.chmod(0o600)
    run('build',['npm','run','build','--','--webpack'],snapshot)
   finally:
    for copied in local_env:copied.unlink(missing_ok=True)
    dependencies.unlink(missing_ok=True)
   shutil.rmtree(snapshot/'.next',ignore_errors=True)
   if fingerprint(snapshot)!=before:raise RuntimeError('Build changed snapshot source; no deployment.')
   (snapshot/'.vercel').mkdir(exist_ok=True);(snapshot/'.vercel/project.json').write_text(json.dumps(project))
   run('snapshot-types',['node','-e','JSON.parse(require("fs").readFileSync("package.json","utf8"))'],snapshot)
   print('Running: preview-deploy',flush=True)
   with (out/'deployment-url.txt').open('w') as stdout,(out/'deployment.log').open('w') as stderr:r=subprocess.run([VERCEL_CLI,'deploy','--target=preview','--yes','--scope','thelab33s-projects'],cwd=snapshot,stdout=stdout,stderr=stderr)
   if r.returncode:raise RuntimeError('Deployment failed; see '+str(out/'deployment.log'))
   urls=set(re.findall(r'https://futurefunded-[a-z0-9]+-thelab33s-projects\.vercel\.app',(out/'deployment-url.txt').read_text()))
   if len(urls)!=1:raise RuntimeError('Ambiguous deployment URL.')
   deployment=urls.pop();report['deployment']=deployment;save()
   r=subprocess.run([VERCEL_CLI,'curl','/api/release','--deployment',deployment,'--scope','thelab33s-projects','--','-sS','--fail','--max-time','30'],cwd=ROOT,capture_output=True,text=True)
   if r.returncode or not matches(json.loads(r.stdout),identity):raise RuntimeError('Preview identity verification failed (request or identity). Production domains unchanged.')
   if fingerprint(ROOT)!=before:raise RuntimeError('New edits arrived during deployment. Checked deployment retained; domains unchanged.')
  report['status']='PREVIEW_IDENTITY_VERIFIED'
  report['productionRoutingChanged']=False
  save()
  print('PASS: checked preview:',deployment,flush=True)
  print('Production domains unchanged.',flush=True)
 except Exception as error:report['status']='STOPPED';report['error']=str(error);save();raise

def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--watch',action='store_true');parser.add_argument('--quiet-seconds',type=int,default=45);args=parser.parse_args()
 state=Path.home()/'futurefunded-reviews/production-sync';state.mkdir(parents=True,exist_ok=True);state.chmod(0o700)
 with (state/'sync.lock').open('w') as lock:
  try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
  except BlockingIOError:raise SystemExit('Another production sync is already running.')
  if not args.watch:publish(state);return
  candidate=None;since=time.monotonic();attempted=None
  print('Watching canonical source. Stable changes trigger checked PREVIEW deployment. Production domains are unchanged. Ctrl+C stops watching.',flush=True)
  while True:
   try:
    current=fingerprint(ROOT)
    if current!=candidate:candidate=current;since=time.monotonic()
    if current!=attempted and time.monotonic()-since>=max(10,args.quiet_seconds):
     attempted=current
     try:publish(state)
     except Exception as error:print('STOP:',error,'Correct the issue and save a source change to retry.',flush=True)
   except OSError as error:print('Waiting for readable source:',error,flush=True)
   time.sleep(5)
if __name__=='__main__':
 try:main()
 except KeyboardInterrupt:print('Stopped production sync.')
 except Exception as error:raise SystemExit('STOP: '+str(error))
