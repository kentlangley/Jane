// Retire-when-proven, backlog-scaled gate budgets, inferred exclusion, and new-material balance checks.
import {test,after} from 'node:test';import assert from 'node:assert/strict';
import {loadEngine,validate,example} from './helpers.mjs';
const {E,g}=await loadEngine();
const DAY=864e5,now=Date.parse('2026-12-30T18:00:00Z'),D='2026-12-30';
after(()=>E.configure({}));

const pool=g.topics.filter(t=>t.kq&&t.subject!=='Mathematics'&&!g.boss.has(t.id)&&(t.ageRangeStart??0)>=9).map(t=>t.id);
const mc=(i,extra={})=>({type:'mc',prompt:`Q ${i}?`,choices:['yes','no','maybe'],answer:'yes',hint:'h',explanation:'e',...extra});
const quest=(ids,extra={})=>({date:D,quest:{title:'Test Quest',hook:'Go!',medal:{name:'Test Medal',emoji:'🏅'},...extra},
  topics:ids.map((id,i)=>({topicId:id,stage:{name:'Stop '+i,emoji:'⭐'},format:i===ids.length-1?'boss':'quest',questions:[mc(1),mc(2)]}))});

test('isRetired: graduates at box >= 4, or box >= 3 with zero misses; never inferred or lower boxes',()=>{
  assert.equal(E.isRetired(null),false);
  assert.equal(E.isRetired({st:'learning',how:'direct',box:4}),false);
  assert.equal(E.isRetired({st:'mastered',how:'inferred',box:4}),false);
  assert.equal(E.isRetired({st:'mastered',how:'direct',box:2,w:0}),false);
  assert.equal(E.isRetired({st:'mastered',how:'direct',box:3,w:0}),true,'box 3 + zero misses retires');
  assert.equal(E.isRetired({st:'mastered',how:'direct',box:3,w:1}),false,'box 3 with a miss stays in review until box 4');
  assert.equal(E.isRetired({st:'mastered',how:'direct',box:3,w:0,miss:now-5*DAY}),false,'box 3 with recorded miss stays until box 4');
  assert.equal(E.isRetired({st:'mastered',how:'direct',box:4,w:2,miss:now-30*DAY}),true,'passing box 3 -> box 4 retires even after an old miss');
});

test('passing a box 2 review on the first try with zero misses retires the topic without changing mastery, medals or points invariants',()=>{
  const S=E.blank();S.firstDone=true;S.placement.done=true;S.points=500;
  const id=pool[0];S.medals=[{id,tier:'gold',at:now-10*DAY}];
  S.ts[id]={st:'mastered',how:'direct',conf:.9,box:2,due:now-DAY,at:now-14*DAY,c:4,w:0,ft:4};
  S.quests={[D]:{started:now-1e5}};S.questFocus=D;
  const pack=quest(pool.slice(1,4));
  for(let i=0;i<2;i++){const it=E.next(S,g,pack,now);E.submit(S,g,it.answer,now);}
  const gi=E.next(S,g,pack,now);
  assert.equal(gi.format,'gate');assert.equal(gi.topicId,id);
  const res=E.submit(S,g,gi.answer,now);
  assert.equal(res.r.correct,true);
  assert.equal(S.ts[id].st,'mastered','mastery stays mastered');
  assert.equal(S.ts[id].box,3);
  assert.ok(S.ts[id].retired>=now,'retired timestamp recorded');
  assert.equal(E.isRetired(S.ts[id]),true);
  assert.match(res.r.jane,/Graduated from review/);
  assert.equal(S.medals.length,1,'medals untouched');
  assert.equal(E.isDueReview(S,g,id,now+90*DAY),false);
  assert.equal(E.shownState(S,g,id,now+90*DAY),'mastered');
  assert.equal(E.reviewCounts(S,g,now+90*DAY).retired,1);
});

test('a miss on a retired topic in a later quest un-retires it and brings it back to review tomorrow',()=>{
  const S=E.blank();S.firstDone=true;S.placement.done=true;
  const id=pool[0];
  S.ts[id]={st:'mastered',how:'direct',conf:.9,box:4,due:now+60*DAY,retired:now-10*DAY,at:now-40*DAY,c:6,w:0,ft:6};
  assert.equal(E.isRetired(S.ts[id]),true);
  S.quests={[D]:{started:now-1e5}};S.questFocus=D;
  const pack=quest([id,pool[1],pool[2]]);
  const it=E.next(S,g,pack,now);assert.equal(it.topicId,id);
  E.submit(S,g,'zzz wrong',now);
  E.submit(S,g,'zzz wrong',now);
  assert.equal(E.isRetired(S.ts[id]),false,'un-retired after miss');
  assert.equal(S.ts[id].retired,undefined);
  assert.equal(S.ts[id].box,1,'dropped below retirement box');
  assert.equal(S.ts[id].st,'mastered','mastery state stays intact');
  assert.equal(E.isDueReview(S,g,id,now+2*DAY),true,'back in dueReviews');
});

test('gateBudget scales with real due backlog (0->0, 1..15->4/2, 16..35->6/2, >35->9/3)',()=>{
  assert.deepEqual(E.gateBudget(0),{dayMax:0,perGate:0});
  assert.deepEqual(E.gateBudget(10),{dayMax:4,perGate:2});
  assert.deepEqual(E.gateBudget(15),{dayMax:4,perGate:2});
  assert.deepEqual(E.gateBudget(16),{dayMax:6,perGate:2});
  assert.deepEqual(E.gateBudget(35),{dayMax:6,perGate:2});
  assert.deepEqual(E.gateBudget(36),{dayMax:9,perGate:3});
  assert.deepEqual(E.gateBudget(100),{dayMax:9,perGate:3});
});

test('publish-lessons warns when regular quest has <60% new material, but allows review quests',()=>{
  const p=example();const sk=p.topics[0].topicId;
  for(const t of p.topics.slice(1,-1))for(const q of t.questions)if(!['why','fact','learn'].includes(q.type)){q.review=true;q.skill=sk;}
  const r=validate(p);assert.equal(r.status,0,r.stderr);
  assert.match(r.stderr,/balance:.*aim for at least 60% new/);
  p.quest.review=true;
  const r2=validate(p);assert.equal(r2.status,0,r2.stderr);
  assert.doesNotMatch(r2.stderr,/balance:/);
});
