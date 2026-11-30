const {test}=require('node:test');
const assert=require('node:assert/strict');
const load=require('../../scripts/ff-payment-loader.cjs')(require('node:path').resolve(__dirname,'../..'));
const {DEFAULT_ANONYMOUS_GIVING,parseSupporterConsent:parse,projectSupporterRecognition:project}=load('src/domain/campaigns/supporter-privacy.ts');
const scope={tenantId:'tenant-fixture',campaignSlug:'campaign-fixture',attemptId:'attempt-fixture'};
const preferences={version:1,visibility:'public',nameMode:'display_name',displayName:'Example supporter',showAmount:true,message:'Go team'};
const fixture=()=>({campaign:{tenantId:scope.tenantId,campaignSlug:scope.campaignSlug,feedEnabled:true},gift:{...scope,source:'live_payment_ledger',reconciled:true,status:'paid',dispute:'none',capturedCents:7500,refundedCents:0,anonymous:false,donorEmail:'private@example.invalid',donorName:'Private legal name'},consent:{...scope,revision:1,withdrawn:false,preferences:{...preferences},moderation:null}});
test('missing and legacy anonymity preferences do not constitute public consent',()=>{
 assert.equal(DEFAULT_ANONYMOUS_GIVING,true);assert.deepEqual(parse(undefined),{version:1,visibility:'private'});
 assert.equal(parse({anonymous:false}),null);assert.equal(parse(null),null);
 const f=fixture();f.consent=null;assert.equal(project(f),null);
});
test('explicit public consent validates exact version, shape and bounded text',()=>{
 assert.deepEqual(parse({...preferences,displayName:'  Example supporter  '}),preferences);
 for(const bad of [{version:2},{showAmount:'true'},{displayName:''},{displayName:'x'.repeat(101)},{message:'x'.repeat(241)},{message:'a\u0000b'},{donorEmail:'private@example.invalid'},{nameMode:'anonymous'}]) assert.equal(parse({...preferences,...bad}),null);
 assert.equal(parse({version:1,visibility:'private',showAmount:true}),null);
});
test('withdrawn, disabled, private and missing permissions never project',()=>{
 for(const change of [f=>{f.campaign.feedEnabled=false},f=>{f.consent.withdrawn=true},f=>{f.consent.revision=0},f=>{f.consent.preferences={version:1,visibility:'private'}},f=>{delete f.consent.preferences}]){const f=fixture();change(f);assert.equal(project(f),null);}
});
test('consent cannot be transferred across gifts, campaigns or tenants',()=>{
 for(const key of ['tenantId','campaignSlug','attemptId']){const f=fixture();f.consent[key]='different';assert.equal(project(f),null);}
 const f=fixture();f.campaign.tenantId='different';assert.equal(project(f),null);
});
test('unverified, test, pending, failed, refunded and disputed gifts stay private',()=>{
 for(const change of [{source:'test_payment_ledger'},{source:'unverified'},{reconciled:false},{status:'pending'},{status:'failed'},{status:'refunded'},{dispute:'open'},{dispute:'lost'},{refundedCents:7500},{capturedCents:1.1},{refundedCents:-1},{status:'partially_refunded'}]){const f=fixture();Object.assign(f.gift,change);assert.equal(project(f),null);}
});
test('public recognition never serializes private row fields and amount is independently optional',()=>{
 const f=fixture();assert.deepEqual(project(f),{displayName:'Example supporter',amountCents:7500});
 f.consent.preferences.showAmount=false;assert.deepEqual(project(f),{displayName:'Example supporter'});
});
test('anonymous preferences override name display and suppress free-text messages',()=>{
 const f=fixture();f.gift.anonymous=true;f.consent.moderation={revision:1,approvedMessage:'Go team'};
 assert.deepEqual(project(f),{displayName:'Anonymous supporter',amountCents:7500});
 f.gift.anonymous=false;f.consent.preferences={...preferences,nameMode:'anonymous',displayName:null};
 assert.deepEqual(project(f),{displayName:'Anonymous supporter',amountCents:7500});
});
test('moderation must match the current consent revision and exact text',()=>{
 const f=fixture();f.consent.moderation={revision:1,approvedMessage:'Go team'};
 assert.deepEqual(project(f),{displayName:'Example supporter',amountCents:7500,message:'Go team'});
 f.consent.revision=2;assert.equal(project(f).message,undefined);
 f.consent.moderation={revision:2,approvedMessage:'Different message'};assert.equal(project(f).message,undefined);
});
test('partial refunds project current retained cents rather than original gift amount',()=>{
 const f=fixture();f.gift.status='partially_refunded';f.gift.refundedCents=2499;assert.equal(project(f).amountCents,5001);
 f.gift.refundedCents=7500;assert.equal(project(f),null);
});
