const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const load=require('../../scripts/ff-payment-loader.cjs')(path.resolve(__dirname,'../..'));
const {logoRevision,sponsorLogoUrl,sponsorLogoLimit,validateRecognitionMutation}=load('src/domain/organizer/sponsor-recognition.ts');
test('logo revisions reject invalid and overflow values',()=>{
 assert.equal(logoRevision('0'),0);assert.equal(logoRevision('7'),7);
 for(const v of [null,'','-1','01','1.2','2147483647','1e2',' 2'])assert.equal(logoRevision(v),null);
});
test('logo URLs scope public keys to campaign without private data',()=>{
 assert.equal(sponsorLogoUrl('a/b','c/d','e/f'),'/api/campaigns/a%2Fb/sponsor-logo/c%2Fd/e%2Ff');assert.equal(sponsorLogoLimit,1048576);
});
test('JSON recognition approval cannot inject media bytes or asset IDs',()=>{
 assert.equal(validateRecognitionMutation({action:'approve',revision:2,permission:true,logo:'abc'}),null);
 assert.equal(validateRecognitionMutation({action:'save',revision:1,draft:{name:'Business',url:null,logo:'abc'}}),null);
});
