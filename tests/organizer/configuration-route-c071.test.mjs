import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';
let principal, input, calls;
const actor = {subject:'actor'};
const respond = (body, status = 200) => ({body,status});
const route = loadSource('src/app/api/organizer/[slug]/configuration/route.ts', {
  '@/server/organizer/dispatch-database': {getOrganizerDispatchDatabase: () => ({})},
  '@/server/organizer/studio-http': {
    authorizeStudio: async () => ({principal, error:respond({error:'denied'},403)}),
    parseMutation: async () => input,
    studioResponse: respond,
    studioError: () => respond({error:'operation failed'},503),
  },
  '@/server/organizer/campaign-configuration': {
    readPrivateConfiguration: async (_db,slug,a) => {calls.push(['read',slug,a]); return {revision:1};},
    saveConfiguration: async (_db,slug,a,revision,fields) => {calls.push(['save',slug,a,revision,fields]);return {revision:2,visibility:'private'};},
    setConfigurationVisibility: async (_db,slug,a,revision,visibility) => {calls.push(['visibility',slug,a,revision,visibility]);return {revision:2,visibility};},
  },
});
const context = {params:Promise.resolve({slug:'campaign-two'})};
test('configuration API dispatches only authenticated and validated requests', async t => {
  await t.test('denied principal does not access service', async () => {principal=null;calls=[];assert.equal((await route.GET({},context)).status,403);assert.equal((await route.PATCH({},context)).status,403);assert.deepEqual(calls,[]);});
  await t.test('GET uses the verified actor', async () => {principal={actor};calls=[];assert.equal((await route.GET({},context)).status,200);assert.deepEqual(calls[0],['read','campaign-two',actor]);});
  await t.test('invalid origin/body and revision are rejected', async () => {principal={actor};calls=[];for(input of [null,{action:'publish',revision:0},{action:'save',revision:1,fields:[]},{action:'other',revision:1}]) assert.equal((await route.PATCH({},context)).status,400);assert.deepEqual(calls,[]);});
  await t.test('save and publication pass actor and revision to transactional service', async () => {principal={actor};calls=[];input={action:'save',revision:1,fields:{headline:'Hello'}};assert.equal((await route.PATCH({},context)).status,200);input={action:'publish',revision:2,copyRevision:0,brandRevision:0};assert.equal((await route.PATCH({},context)).body.visibility,'published');input={action:'withdraw',revision:3};assert.equal((await route.PATCH({},context)).body.visibility,'private');assert.deepEqual(calls.map(c=>c[0]),['save','visibility','visibility']);assert.equal(calls[1][2],actor);});
});
