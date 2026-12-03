/* Pure contracts: no server, credentials, or provider. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const load = require('../../scripts/ff-payment-loader.cjs')(path.resolve(__dirname,'../..'));
const {giftEntryLabel,giftReviewLabel,displayedGiftAmount,validGivingPresets,initialGiftAmount} = load('src/components/campaign/campaign-gift-label.ts');
const {campaignShareUrl,relayLinkPresentation} = load('src/components/campaign/relay/relay-link-presentation.ts');
const {publicFundingSnapshot,givingState} = load('src/domain/campaigns/payment-presentation.ts');
test('public CTA is stable; test mode and review labels are explicit',()=>{
  assert.equal(giftEntryLabel('preview'),'Donate now');
  assert.equal(giftEntryLabel('test'),'Make a test gift');
  assert.equal(giftEntryLabel('live'),'Donate now');
  assert.equal(giftReviewLabel(75,'75.50',false,true),'Review $75.50 gift');
  assert.equal(giftReviewLabel(75,'75.50',true),'Review $75.50 test gift');
  assert.equal(giftReviewLabel(75,'invalid'),'Review gift');
  assert.equal(givingState('live',false),'preview');
});
test('amount validation and unique presets preserve existing limits',()=>{
  for(const amount of ['0','0.99','10000.01','1.001','1e2','-10','Infinity']) assert.equal(displayedGiftAmount(75,amount),null);
  for(const [text,amount] of [['1',1],['75.50',75.5],['10000',10000]]) assert.equal(displayedGiftAmount(75,text),amount);
  assert.deepEqual(validGivingPresets([{amount:75},{amount:75},{amount:0},{amount:10000.01},{amount:25.5}]),[{amount:75},{amount:25.5}]);
  assert.equal(initialGiftAmount([]),0);
});
test('verified zero, positive, unavailable, inconsistent and test ledger states',()=>{
  const fund=(source,raised,supporters)=>publicFundingSnapshot({source,raised,goal:20000,supporters});
  assert.equal(fund('live_payment_ledger',0,0).raised,0);
  assert.equal(fund('live_payment_ledger',75.5,1).raised,75.5);
  assert.equal(fund('live_payment_ledger',75.5,0),null);
  assert.equal(fund('test_payment_ledger',75,1),null);
  assert.equal(fund('campaign_record_unreconciled',11850,143),null);
});
test('only exact approved public campaign address is distributable',()=>{
  const approved='https://getfuturefunded.com/c/connect-atx-elite';
  const kind=(current,canonical=approved)=>relayLinkPresentation(campaignShareUrl(current,canonical),canonical).kind;
  assert.equal(kind(approved),'published');
  assert.equal(kind(approved+'?sourceRef=abc#impact'),'published');
  assert.equal(kind(approved+'?studio=1'),'loading');
  assert.equal(kind('http://127.0.0.1:3386/c/connect-atx-elite'),'local');
  assert.equal(kind('https://unapproved.example.com/c/connect-atx-elite'),'current');
  assert.equal(kind(approved,null),'current');
  assert.equal(kind('https://getfuturefunded.com/c/other-team'),'current');
  assert.equal(kind('https://user:pass@getfuturefunded.com/c/connect-atx-elite'),'loading');
});
