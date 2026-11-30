#!/usr/bin/env python3
"""Local, non-destructive release register installer and evidence indexer."""
import argparse, collections, datetime, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
os.umask(0o077)
DATA = '''DS|Brand identity & premium design system|7|0000001122
Distinctive FutureFunded brand identity and professional logo system
Consistent typography, colors, spacing and visual hierarchy
Premium reusable components and interaction states
Responsive mobile, tablet and desktop design
Organization-specific branding and accessible color tokens
Consistent design across homepage, campaign, Studio and checkout
Premium motion, transitions and microinteractions
Documented design system and component library
Additional configurable campaign themes
Advanced organization-controlled visual customization
MK|Flagship SaaS marketing experience|6|0000001122
Compelling homepage value proposition and premium hero
High-fidelity product showcase with accurate capabilities
Interactive Campaign Studio demonstration
Distinct examples for teams, schools, nonprofits and community groups
Featured Connect ATX Elite campaign and credibility story
Clear pricing approach, walkthrough inquiry and onboarding path
Dedicated product capability and industry landing pages
Verified customer testimonials and measurable case studies
Interactive product tours and guided sales demonstrations
Partner, agency and reseller marketing experience
CP|Public flagship campaign experience|10|0000001022
Premium organization-led campaign header, identity and hero
Verified goal, raised amount, progress and supporter totals
Compelling mission, photography and organization storytelling
Transparent funding priorities, allocation and funding policies
Clear suggested amounts, custom gifts and primary contribution actions
Verified organizer, recipient, contact and sponsorship pathways
Dated campaign updates and consent-aware supporter recognition
Published campaign URL, sharing, QR and social previews
Multiple campaign presentation formats
Configurable campaign milestones and goal celebrations
DN|Donor experience & conversion|10|0000000112
Frictionless contribution entry on mobile and desktop
Accurate gift review with amount, recipient and fund
Secure checkout with supported payment methods
Transparent fees, optional charges and applicable tax disclosures
Successful payment confirmation and accessible receipt
Failed, canceled and expired checkout recovery
Donor support, privacy preferences and receipt retrieval
Recurring giving with cancellation and management controls
Self-service donor portal and contribution history
Advanced conversion experiments and repeat-giving optimization
FN|Financial infrastructure & payment lifecycle|15|0000000012
Independent connected financial accounts and recipient verification
Correct organization-specific payment routing
Application-originated hosted payment completion
Authentic signed webhooks, retries and duplicate-event protection
Accurate financial ledger and campaign progress reconciliation
Full and partial refunds with correct ledger adjustments
Payout visibility, balances, fees and reconciliation reporting
Disputes, chargebacks, financial exceptions and resolution procedures
Automated financial exception monitoring and advanced reporting
Multi-currency and international financial expansion
OS|Organizer Studio & campaign operations|10|0000000112
Secure organizer sign-in, session handling and account recovery
Dashboard showing accurate campaign performance
Create and edit campaigns without modifying source code
Manage branding, images, stories, goals and funding priorities
Draft, preview, approve, publish, unpublish and close campaigns
Review donations, supporters, financial records and export reports
Manage sponsor inquiries, contacts and campaign updates
Team invitations, delegated roles and organizer activity history
Multiple campaign management and reusable campaign templates
Advanced workflow automation and collaborative editing
WL|White-label architecture & multi-tenancy|12|0000001112
Independent organization provisioning and ownership
Strict organization-level data and resource isolation
Organization-specific logos, colors, content and identity
Independent financial accounts and payment configuration
Unique campaign URLs and organization-specific routing
Independent organization contacts, policies and communications
Custom domains with domain ownership verification
Configurable platform attribution and branded receipts
Agency management of multiple client organizations
Reseller and advanced white-label licensing
GE|Fundraising growth & engagement|4|0000111122
Social sharing, downloadable QR codes and campaign links
Configurable sponsorship tiers and working inquiry pathways
Campaign updates, supporter communications and thank-you workflows
Supporter records, consent preferences and recognition controls
Campaign traffic, engagement and conversion measurement
Automated donor communications and campaign notifications
Text-to-give and trackable ambassador links
Peer-to-peer and individual fundraising with privacy safeguards
Matching gifts, challenges and advanced campaign incentives
Events, ticketing, auctions and membership fundraising
SG|Security, privacy & governance|10|0000000112
Secure authentication and protected session management
Server-enforced roles, permissions and organization boundaries
Secure credential storage, encryption and environment separation
Input validation, request protections and abuse prevention
Privacy controls, data retention and deletion procedures
Payment security responsibilities and applicable PCI requirements
Approved fundraising, privacy, refund and platform policies
Audit history, privileged access review and security monitoring
Formal security assessment against applicable OWASP ASVS controls
Enterprise SSO, advanced identity governance and compliance readiness
IR|Production infrastructure & reliability|8|0000001112
Stable production application and database deployment
Isolated development, staging and production environments
Repeatable deployment process and controlled database migrations
Verified backups, restoration and disaster recovery procedures
Production domain, TLS, routing and secure configuration
Application health monitoring, logging and error reporting
Automated integration, regression and deployment checks
Performance budgets, load testing and capacity planning
Documented service objectives, incident response and rollback automation
Advanced availability and regional infrastructure expansion
CO|Commercial business operations|4|0000001112
Defined product offering, target customers and commercial positioning
Approved pricing, processing fees and revenue model
Customer agreement, service terms and organizational responsibilities
Repeatable customer onboarding and launch procedures
Organizer and donor support channels
Customer billing, account status and cancellation processes
Sales materials, onboarding guides and knowledge base
Customer success reporting and retention procedures
Enterprise contracts, service commitments and procurement materials
Partner programs, agency distribution and reseller operations
QA|Quality assurance & commercial release acceptance|4|0000000111
Premium visual acceptance across all primary product surfaces
Responsive, keyboard and WCAG 2.2 AA accessibility acceptance
Complete public donor journey acceptance
Complete nontechnical organizer journey acceptance
Hosted financial lifecycle and reconciliation acceptance
Independent second-organization and cross-tenant acceptance
Connect ATX Elite authorized live launch acceptance
Cross-browser, performance and expanded regression qualification
Independent customer usability testing and enterprise demonstration
Continuous quality measurement and automated release governance'''
CREDIT={'Unassessed':0,'Planned':0,'Implemented':25,'Locally verified':50,'Hosted verified':75,'Accepted':100,'Regression':0,'Blocked':0}
RULES={'DS':'Inspect all applicable surfaces; capture responsive and interaction evidence.','MK':'Verify actual public presentation and working conversion paths; claims must match supported capabilities.','CP':'Verify published campaign behavior and approved real content; preview alone is insufficient for live claims.','DN':'Exercise the relevant donor journey, including mobile and failure states; verify provider evidence for payments.','FN':'Require environment-specific provider and application records with matching identifiers and ledger outcomes; mocks alone cannot establish financial acceptance.','OS':'Exercise the relevant workflow using a nontechnical organizer account with correct permissions.','WL':'Exercise independent organizations and negative cross-tenant tests where applicable.','GE':'Exercise the relevant engagement workflow with consent and actual delivery evidence where applicable.','SG':'Record applicable control tests or approved policy evidence; include negative cases where applicable.','IR':'Record deployment-specific operational evidence, including recovery or failure tests where applicable.','CO':'Record approved commercial documents or completed customer workflow evidence.','QA':'Record integrated acceptance evidence across the required surfaces, environment and actors.'}
HINTS={'DS':'design|visual|gallery|responsive|brand|focus','MK':'homepage|marketing|wave04|studio-demo','CP':'campaign|gallery|kvue|sponsor|funding','DN':'donation|checkout|gift|receipt|donor','FN':'stripe|financial|webhook|refund|payout|ledger|reconcil','OS':'studio|organizer|publish|authority|c071','WL':'tenant|provision|isolation|organization|ff09','GE':'sharing|sponsor|update|supporter|qr','SG':'security|role|permission|auth|acl','IR':'deploy|hosting|neon|vercel|backup|runtime','CO':'commercial|pricing|policy|onboarding','QA':'acceptance|qualification|approval|browser|regression'}
def requirements():
    lines=DATA.splitlines(); out=[]
    for i in range(0,len(lines),11):
        code,name,w,p=lines[i].split('|')
        for j,t in enumerate(lines[i+1:i+11]):
            out.append(dict(id=f'{code}-{j+1:02}',division=name,priority='P'+p[j],weight=int(w)/10,requirement=t,acceptance=RULES[code]+' Demonstrate the entire stated requirement.'))
    assert len(out)==120 and len({r['id'] for r in out})==120 and abs(sum(r['weight'] for r in out)-100)<1e-8
    return out

def write(p,obj):
    s=json.dumps(obj,indent=2,ensure_ascii=False)+'\n' if not isinstance(obj,str) else obj
    if p.is_symlink(): raise SystemExit('Refusing symlink: '+str(p))
    with tempfile.NamedTemporaryFile(mode='w',dir=p.parent,delete=False,encoding='utf8') as f:
        f.write(s); tmp=f.name
    os.replace(tmp,p)
def load(p): return json.loads(p.read_text())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def git(repo,*args): return subprocess.check_output(['git','-C',str(repo),*args],text=True).strip()
def main():
    a=argparse.ArgumentParser(); a.add_argument('action',choices=['install','scan','status','handoff','record']); a.add_argument('--repo',default='~/futurefunded-v75-creative'); a.add_argument('--reviews',default='~/futurefunded-reviews'); a.add_argument('--id'); a.add_argument('--status',choices=list(CREDIT)); a.add_argument('--evidence',action='append',default=[]); a.add_argument('--reason'); a.add_argument('--environment'); a.add_argument('--legacy',action='append',default=[]); x=a.parse_args()
    repo=Path(x.repo).expanduser().resolve(); reviews=Path(x.reviews).expanduser().resolve(); assert Path(git(repo,'rev-parse','--show-toplevel')).resolve()==repo
    root=repo/'release'/'signature-v1'; req=requirements(); ids={r['id'] for r in req}; now=datetime.datetime.now(datetime.timezone.utc).isoformat()
    for p in [repo/'release',root,root/'archive']:
        if p.is_symlink(): raise SystemExit('Refusing symlink: '+str(p))
    if x.action=='install':
        root.mkdir(parents=True,exist_ok=True); (root/'archive').mkdir(exist_ok=True)
        if (root/'requirements.json').exists() and load(root/'requirements.json')!=req: raise SystemExit('Existing register differs; no overwrite.')
        write(root/'requirements.json',req)
        if not (root/'evidence-register.json').exists(): write(root/'evidence-register.json',{})
        if not (root/'release-cli.py').exists(): write(root/'release-cli.py',Path(__file__).read_text())
        write(root/'MASTER-BLUEPRINT.md','# FutureFunded — Signature Commercial Release V1.0\n\nMore than a fundraiser. A platform for funding communities.\n\nSupersedes legacy 144-item checklist for future release decisions; historical evidence is retained.\n\n'+ '\n'.join(f"- {r['id']} ({r['priority']}) — {r['requirement']}" for r in req)+'\n')
    else:
        if not (root/'requirements.json').is_file(): raise SystemExit('Install first.')
        if load(root/'requirements.json')!=req: raise SystemExit('Register mismatch; refusing to proceed.')
    evidence=load(root/'evidence-register.json')
    if x.action in ('install','scan'):
        inventory=[]; legacy=[]; skipped=0
        for base in (repo,reviews):
            if not base.is_dir(): continue
            for folder,dirs,files in os.walk(base,followlinks=False):
                dirs[:]=[d for d in dirs if d not in {'.git','node_modules','.next','.venv','vendor','signature-v1','coverage'} and not d.startswith('.') and not (Path(folder)/d).is_symlink()]
                for name in files:
                    p=Path(folder)/name; low=name.lower()
                    if p.is_symlink() or p.suffix.lower() not in {'.json','.md','.txt','.log','.zip','.csv'} or not re.search('checklist|register|ledger|acceptance|report|result|approval|handoff|evidence|manifest|qualification',low): continue
                    if re.search(r'private|secret|credential|token|\.env',low): skipped+=1; continue
                    try:
                        if not p.is_file() or p.stat().st_size>30_000_000: skipped+=1; continue
                        item={'path':str(p),'sha256':sha(p),'candidate_divisions':[k for k,v in HINTS.items() if re.search(v,str(p.relative_to(base)),re.I)]}
                        inventory.append(item)
                        if '144' in low and re.search('checklist|register|ledger',low): legacy.append(p)
                    except OSError: skipped+=1
        legacy.extend(Path(s).expanduser().resolve() for s in x.legacy)
        archive={}
        for p in set(legacy):
            if not p.is_file() or p.is_symlink() or p.stat().st_size>30_000_000: continue
            digest=sha(p); dest=root/'archive'/(digest[:16]+'-'+p.name)
            if not dest.exists():
                with dest.open('xb') as f: f.write(p.read_bytes())
            archive[str(p)]=str(dest)
        old_archive=root/'archive-index.json'
        if old_archive.exists(): archive={**load(old_archive),**archive}
        write(old_archive,archive)
        write(root/'candidate-evidence.json',{'generated':now,'skipped':skipped,'files':inventory,'note':'Filename/path-based leads only. No acceptance inferred. Private files excluded by name; do not upload raw evidence without review.'})
    if x.action=='record':
        if x.id not in ids or not x.status or not x.reason or not x.environment or not x.evidence: raise SystemExit('record requires valid --id, --status, --reason, --environment and --evidence')
        refs=[]
        for name in x.evidence:
            p=Path(name).expanduser().resolve(strict=True)
            if not p.is_file(): raise SystemExit('Evidence must be a file')
            refs.append({'path':str(p),'sha256':sha(p)})
        prior=evidence.get(x.id,{})
        credit=prior.get('credit',0) if x.status=='Blocked' else CREDIT[x.status]
        evidence[x.id]={'status':x.status,'credit':credit,'reason':x.reason,'environment':x.environment,'evidence':refs,'reviewed_at':now,'head':git(repo,'rev-parse','HEAD'),'previous':prior}
        write(root/'evidence-register.json',evidence)
    rows=[]
    for r in req:
        e=evidence.get(r['id'],{}); status=e.get('status','Unassessed'); credit=e.get('credit',0)
        for ref in e.get('evidence',[]):
            p=Path(ref['path'])
            if not p.is_file() or sha(p)!=ref['sha256']: status='Evidence changed or missing'; credit=0; break
        rows.append({**r,'status':status,'credit':credit})
    counts=collections.Counter(r['priority'] for r in rows); accepted=sum(r['status']=='Accepted' for r in rows); pending=[r for r in rows if r['priority']=='P0' and r['status']!='Accepted']; maturity=round(sum(r['weight']*r['credit']/100 for r in rows),2)
    summary={'generated':now,'head':git(repo,'rev-parse','HEAD'),'priority_counts':dict(counts),'accepted':accepted,'weighted_evidenced_maturity':maturity,'unassessed':sum(r['status']=='Unassessed' for r in rows),'p0_remaining':len(pending),'release_certified':False,'requirements':rows}
    write(root/'release-status.json',summary)
    handoff=f'# FutureFunded — CURRENT HANDOFF\n\nSignature V1.0 supersedes the 144-item legacy register. Preserve dirty worktree and accepted implementations.\n\nHEAD: {summary["head"]}\nAccepted: {accepted}/120. Evidence maturity: {maturity}%. Unassessed: {summary["unassessed"]}. P0 not accepted: {len(pending)}.\n\nUnassessed is not unfinished. Review candidate evidence before rerunning tests. No live financial or publication authorization implied.\n\n## Outstanding P0 requirements\n'+ '\n'.join(f'- {r["id"]}: {r["requirement"]} [{r["status"]}]' for r in pending)+'\n\n## Next action\nReconcile candidate evidence and explicit reviewed records; prioritize independent tenant and hosted financial lifecycle closure. Do not rebuild accepted features.\n'
    write(root/'CURRENT-HANDOFF.md',handoff)
    print(f'Priority counts: {dict(counts)}\nAccepted: {accepted}/120 | unassessed: {summary["unassessed"]} | P0 remaining: {len(pending)} | evidenced maturity: {maturity}%\nRegister: {root}\nNo application code, package.json, git index, database or provider configuration changed.')
    if (root/'candidate-evidence.json').exists(): print('Candidate evidence files:',len(load(root/'candidate-evidence.json')['files']))
    if (root/'archive-index.json').exists(): print('Legacy copies archived:',len(load(root/'archive-index.json')))
if __name__=='__main__': main()
