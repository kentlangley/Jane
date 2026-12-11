// Space Frontier (Jane's own Science path, issue #146): current space advances (new telescopes, reusable rockets,
// internet from satellites, data centers in orbit, how space tech changes Earth) on top of Marble's space and physics
// topics. Three tiers (upper elementary 9-11, middle school 12-14, high school 15-18), each with entry topics that have
// no hard prerequisite, so a learner at any of those levels gets a ready, in-band starter from coverage.
import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {ROOT,loadEngine} from './helpers.mjs';import {coverage} from '../src/coverage.js';
const {E,g}=await loadEngine();const J=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));
const src=J('data/jane/topics.json').topics.filter(t=>t.domain==='Space Frontier'),deps=J('data/jane/dependencies.json').dependencies;
const now=Date.parse('2026-12-10T18:00:00Z'),DAY=864e5;
const TIER={elem:['jane_sf_new_telescopes','jane_sf_rockets_that_land','jane_sf_internet_from_space','jane_sf_space_helps_earth'],
  mid:['jane_sf_telescope_discoveries','jane_sf_reuse_and_launch_cost','jane_sf_satellite_constellations','jane_sf_orbital_data_centers','jane_sf_space_and_earth_change'],
  high:['jane_sf_rocket_equation','jane_sf_survey_science_data','jane_sf_orbital_compute_tradeoffs']};
const hard=id=>(g.pre[id]||[]).filter(e=>e.h).map(e=>e.id).sort();
const master=(S,id)=>{S.ts[id]={st:'mastered',how:'direct',c:3,w:0,ft:3,lvl:3,box:0,due:now+7*DAY,at:now};};

test('Space Frontier: 12 topics on the Science island, in three age tiers, each with a kid prompt and the path icon',()=>{
  assert.deepEqual(src.map(t=>t.id),[...TIER.elem,...TIER.mid,...TIER.high]);
  for(const t of src){assert.equal(t.subject,'Science');assert.deepEqual(t.standards,[],t.id+': no unverified codes');
    const x=g.byId[t.id];assert.ok(x,t.id+' in graph');assert.equal(x.ic,'🔭');assert.ok(x.kq&&x.ka&&x.kw?.length===2,t.id+' kid prompt');}
  const ages=ids=>ids.map(id=>g.byId[id].ageRangeStart);
  assert.ok(ages(TIER.elem).every(a=>a>=9&&a<=10));assert.ok(ages(TIER.mid).every(a=>a===12));assert.ok(ages(TIER.high).every(a=>a===15));
  assert.ok(src.every(t=>t.ageRangeEnd<=18));});

test('prerequisites are conservative: entry topics have no hard prerequisite, Marble topics are soft only, capstones need one in-path topic',()=>{
  for(const d of deps.filter(d=>d.topicId.startsWith('jane_sf_')))if(d.prerequisiteId.startsWith('mt_'))assert.equal(d.strength,'soft',`${d.topicId} → ${d.prerequisiteId}`);
  for(const id of['jane_sf_new_telescopes','jane_sf_rockets_that_land','jane_sf_internet_from_space','jane_sf_telescope_discoveries','jane_sf_reuse_and_launch_cost','jane_sf_satellite_constellations','jane_sf_rocket_equation','jane_sf_survey_science_data'])assert.deepEqual(hard(id),[],id);
  assert.deepEqual(hard('jane_sf_space_helps_earth'),['jane_sf_internet_from_space']);
  assert.deepEqual(hard('jane_sf_orbital_data_centers'),['jane_sf_satellite_constellations']);
  assert.deepEqual(hard('jane_sf_space_and_earth_change'),['jane_sf_reuse_and_launch_cost']);
  assert.deepEqual(hard('jane_sf_orbital_compute_tradeoffs'),['jane_sf_rocket_equation']);
  // no hard edge crosses tiers, so a learner is never sent down (or up) a tier to unlock their own
  const tierOf=id=>Object.keys(TIER).find(k=>TIER[k].includes(id));
  for(const id of src.map(t=>t.id))for(const p of hard(id))assert.equal(tierOf(p),tierOf(id),`${id} → ${p}`);
  const S=E.blank();master(S,'jane_sf_internet_from_space');assert.equal(E.stateOf(S,g,'jane_sf_space_helps_earth',now),'ready');
  for(const t of g.topics)if(t.id.startsWith('mt_'))assert.ok(!g.pre[t.id].some(e=>e.id.startsWith('jane_sf_')),t.id);});

for(const [age,tier,label] of [[10.5,'elem','upper elementary (review floor 9)'],[13.5,'mid','middle school (floor 10)'],[16.5,'high','high school (floor 13)']])
  test(`a blank ${label} learner, age ${age}: coverage lists ready, in-band Space Frontier starters from their own tier first`,()=>{
    const S=E.blank(),c=coverage(S,g,[],{age,now});const u=c.untouched.find(x=>x.subject==='Science'&&x.domain==='Space Frontier');
    assert.ok(u&&u.starters.length>=2,'starters listed');
    for(const s of u.starters){assert.equal(E.stateOf(S,g,s.id,now),'ready',s.id);assert.ok(s.age>=age-2,`${s.id} in band`);}
    assert.ok(TIER[tier].includes(u.starters[0].id),`first starter ${u.starters[0].id} is from the ${tier} tier`);
    if(tier!=='elem')assert.ok(u.starters.every(s=>TIER[tier].includes(s.id)),'all starters from the learner tier');});

test('kid prompts: distinct choices, sane lengths, answer not much longer than the wrong ones; no em dashes in the path',()=>{
  const L=fs.readFileSync(path.join(ROOT,'data/kid-prompts/b12.txt'),'utf8').split('\n').filter(l=>l.startsWith('jane_sf_')).map(l=>l.split('|'));
  assert.equal(L.length,12);
  for(const [id,q,r,w1,w2] of L){assert.ok(r!==w1&&r!==w2&&w1!==w2,id);assert.ok(q.length<=90,id);assert.ok(Math.max(r.length,w1.length,w2.length)<=47,id);
    const lw=Math.max(w1.length,w2.length);assert.ok(!(r.length>lw*1.8&&r.length-lw>12),id);}
  const text=JSON.stringify(src)+L.flat().join(' ')+JSON.stringify(deps.filter(d=>d.topicId.startsWith('jane_sf_')));assert.ok(!text.includes('\u2014'),'no em dash');});
