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

// ---- rare 90-day checks of retired topics ----
const LATER=now+100*DAY;
function checkSetup({due=2,retired=3,age=100,stages=7}={}){
  const S=E.blank();S.firstDone=true;S.placement.done=true;S.itemsServed=10;S.quests={[D]:{started:now-1e5}};S.questFocus=D;
  pool.slice(0,due).forEach((id,i)=>S.ts[id]={st:'mastered',how:'direct',conf:.9,box:1,due:now-(10-i)*DAY,at:now-20*DAY,last:now-20*DAY,c:3,w:0,ft:3});
  const ret=pool.slice(40,40+retired);
  ret.forEach((id,i)=>S.ts[id]={st:'mastered',how:'direct',conf:.9,box:4,due:now-10*DAY,at:now-200*DAY,last:LATER-(age+i)*DAY,c:6,w:0,ft:6});
  const ids=pool.slice(10,10+stages);
  const pack={date:D,quest:{title:'Test Quest',hook:'Go!',medal:{name:'Test Medal',emoji:'\u{1F3C5}'}},
    topics:ids.map((id,i)=>({topicId:id,stage:{name:'Stop '+i,emoji:'\u2B50'},format:i===stages-1?'boss':'quest',questions:[mc(1),mc(2),mc(3),mc(4)]}))};
  return{S,pack,ret,ids};
}
// play the quest; answer(it) returns the answer to give (default right). returns served gate items
function play(S,pack,t0,answer){const gates=[];
  for(let i=0;i<120&&!S.quests[D].done;i++){const t=t0+i*1000;const it=E.next(S,g,pack,t);if(!it)break;
    if(it.format==='gate')gates.push(it);
    const a=answer?answer(it):it.answer;const x=E.submit(S,g,a??it.answer,t);
    if(!x.r.done&&x.r.retry)E.submit(S,g,a??'zzz',t);
    if(E.completeQuest(S,g,pack,t))break;}
  return gates;}

test('retireCheckDue: a retired topic is eligible 90 days after its last review, not before; never when not retired or inferred',()=>{
  E.configure({LEARNER_AGE:'10.5'});
  const S=E.blank();const id=pool[40],tp=g.byId[id];
  S.ts[id]={st:'mastered',how:'direct',box:4,due:now,at:now-200*DAY,last:now-89*DAY,w:0};
  assert.equal(E.retireCheckDue(S,tp,now),false,'89 days: not yet');
  S.ts[id].last=now-90*DAY;assert.equal(E.retireCheckDue(S,tp,now),true,'90 days: eligible');
  S.ts[id].retired=now-10*DAY;assert.equal(E.retireCheckDue(S,tp,now),false,'a later retirement stamp restarts the clock');
  S.ts[id].retired=now-200*DAY;S.ts[id].checkAt=now-5*DAY;assert.equal(E.retireCheckDue(S,tp,now),false,'a passed check restarts the clock');
  S.ts[id]={st:'mastered',how:'direct',box:1,due:now-DAY,last:now-200*DAY,w:0};assert.equal(E.retireCheckDue(S,tp,now),false,'not retired');
  S.ts[id]={st:'mastered',how:'inferred',box:4,due:now-DAY,last:now-200*DAY};assert.equal(E.retireCheckDue(S,tp,now),false,'inferred never');
  E.configure({});
});

test('an eligible retired topic is served as a gate review inside the budget, and never adds slots',()=>{
  E.configure({LEARNER_AGE:'10.5'});
  const {S,pack,ret}=checkSetup({due:1,retired:3});
  const gates=play(S,pack,LATER);
  const checks=gates.filter(x=>x.retireCheck);
  assert.ok(gates.length<=E.gateBudget(1).dayMax,'never more than the backlog budget: '+gates.length);
  assert.ok(checks.length>=1&&checks.length<=E.RETIRE_CHECK_DAY_MAX,'checks served: '+checks.length);
  assert.ok(checks.every(x=>ret.includes(x.topicId)&&x.mode==='review'));
  assert.ok(gates.filter(x=>!x.retireCheck).length>=1,'ordinary due reviews still come first');
  assert.ok(ret.every(id=>S.ts[id].st==='mastered'),'retired topics stay mastered');
  E.configure({});
});

test('retired topics younger than 90 days are not served, and with no ordinary due backlog no check is served (no added slots)',()=>{
  E.configure({LEARNER_AGE:'10.5'});
  {const {S,pack}=checkSetup({due:2,retired:3,age:30});const gates=play(S,pack,LATER);assert.equal(gates.filter(x=>x.retireCheck).length,0);}
  {const {S,pack}=checkSetup({due:0,retired:3});const gates=play(S,pack,LATER);assert.equal(gates.length,0,'budget is 0 when nothing is due');}
  E.configure({});
});

test('at most 2 retired-topic checks a day even when many retired topics are eligible',()=>{
  E.configure({LEARNER_AGE:'10.5'});
  const {S,pack}=checkSetup({due:6,retired:12});
  const gates=play(S,pack,LATER);
  assert.ok(gates.filter(x=>x.retireCheck).length<=2,'checks: '+gates.filter(x=>x.retireCheck).length);
  assert.ok(gates.length<=E.gateBudget(6).dayMax);
  assert.equal(E.RETIRE_CHECK_DAY_MAX,2);
  E.configure({});
});

test('a right answer on a retired check keeps it retired and resets its 90-day clock; a miss un-retires it',()=>{
  E.configure({LEARNER_AGE:'10.5'});
  {const {S,pack}=checkSetup({due:1,retired:3});
    const gates=play(S,pack,LATER);const c=gates.find(x=>x.retireCheck);assert.ok(c);
    const r=S.ts[c.topicId];assert.equal(E.isRetired(r),true,'still retired');assert.equal(r.st,'mastered');
    assert.equal(E.retireCheckDue(S,g.byId[c.topicId],LATER+2*DAY),false,'clock reset');
    assert.equal(E.retireCheckDue(S,g.byId[c.topicId],LATER+91*DAY),true,'eligible again about 90 days later');}
  {const {S,pack}=checkSetup({due:1,retired:3});
    const gates=play(S,pack,LATER,it=>it.retireCheck?'zzz wrong':it.answer);const c=gates.find(x=>x.retireCheck);assert.ok(c);
    const r=S.ts[c.topicId];assert.equal(E.isRetired(r),false,'miss un-retires');assert.equal(r.retired,undefined);}
  E.configure({});
});
