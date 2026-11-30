const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const load=require('../../scripts/ff-payment-loader.cjs')(path.resolve(__dirname,'../..'));
const {recognitionFields:f,validateRecognitionMutation:v,validRecognitionId:id}=load('src/domain/organizer/sponsor-recognition.ts');
test('public fields normalize and allow optional website',()=>{
 assert.deepEqual(f({name:' Business ',url:'https://example.invalid'}),{name:'Business',url:'https://example.invalid/'});
 assert.deepEqual(f({name:'Business',url:null}),{name:'Business',url:null});
});
test('private and unsafe fields are rejected',()=>{
 for(const value of [null,[],{name:'Business',url:null,email:'private@example.invalid'},{name:'private@example.invalid',url:null},{name:'x\nx',url:null},{name:'x'.repeat(121),url:null}])assert.equal(f(value),null);
 for(const url of ['http://example.invalid','javascript:alert(1)','https://a:b@example.invalid','https://example.invalid/?x=1','https://example.invalid/#x','https://127.0.0.1','https://localhost','https://a.local','https://example.invalid:444'])assert.equal(f({name:'Business',url}),null);
});
test('approval requires explicit permission and saved revision',()=>{
 assert.deepEqual(v({action:'approve',revision:1,permission:true}),{action:'approve',revision:1,permission:true});
 for(const value of [{action:'approve',revision:1},{action:'approve',revision:1,permission:false},{action:'approve',revision:1,permission:true,paid:true},{action:'withdraw',revision:-1},{action:'save',revision:0,draft:{name:'Business',url:null},status:'confirmed'}])assert.equal(v(value),null);
});
test('withdrawal and record identifiers are narrowly validated',()=>{
 assert.deepEqual(v({action:'withdraw',revision:2}),{action:'withdraw',revision:2});
 assert.equal(id('a0b12345-1234-1234-1234-123456789abc'),true);assert.equal(id('other'),false);
});
