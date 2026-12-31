// v0.9.6: the review pile. A topic below the age floor is set aside (not due, not served as a review, not counted)
// unless it was missed directly in the last 14 days. Authored pack items stay exempt. Nothing stored is rewritten.
import {test,after} from 'node:test';import assert from 'node:assert/strict';
import {loadEngine} from './helpers.mjs';
import {parentData} from '../src/parent.js';
const {E,g}=await loadEngine();
const DAY=864e5,now=Date.parse('2026-11-30T20:00:00Z'),D='2026-11-30';
after(()=>E.configure({}));

const kq=t=>t.kq&&!g.boss.has(t.id);
const young=g.topics.filter(t=>kq(t)&&(t.ageRangeStart??0)<=7);
const nine=g.topics.filter(t=>kq(t)&&t.ageRangeStart===9);
const older=g.topics.filter(t=>kq(t)&&t.ageRangeStart>=12);
assert.ok(young.length>=4&&nine.length>=3&&older.length>=3);

const mc=(i,extra={})=>({type:'mc',prompt:`Stop question ${i}?`,choices:['yes','no','maybe'],answer:'yes',hint:'h',explanation:'e',...extra});
function packOf(ids,first=[mc(1),mc(2)]){return{date:D,quest:{title:'Test Quest',hook:'Go!',medal:{name:'Test Medal',emoji:'🏅'}},
  topics:ids.map((id,i)=>({topicId:id,stage:{name:'Stop '+i,emoji:'⭐'},format:i===ids.length-1?'boss':'quest',questions:i===0?first:[mc(1),mc(2),mc(3)]}))};}
// due records: young direct + young inferred + age-9 direct + older inferred
function fixture(){const S=E.blank();S.firstDone=true;S.placement.done=true;S.itemsServed=10;S.points=1234;S.medals=[{id:young[0].id,tier:'gold',at:now-30*DAY}];
  const rec=(t,how,d)=>S.ts[t.id]={st:'mastered',how,conf:.8,box:1,due:now-d*DAY,at:now-40*DAY,c:3,ft:3};
  rec(young[0],'direct',20);rec(young[1],'inferred',30);rec(young[2],'inferred',0.5);rec(nine[0],'direct',5);rec(nine[1],'inferred',2);rec(older[0],'inferred',0.2);
  return S;}
const frozen=S=>JSON.stringify({points:S.points,stars:S.stars,medals:S.medals,questMedals:S.questMedals,ts:Object.fromEntries(Object.entries(S.ts).map(([id,r])=>[id,{st:r.st,how:r.how,box:r.box,due:r.due,conf:r.conf}]))});

test('a ~10.5 year-old (floor 9): below-floor topics leave the due pile and its counts, age 9+ stay',()=>{
  E.configure({LEARNER_AGE:'10.5'});const S=fixture(),before=frozen(S);
  const ids=E.dueReviews(S,g,now).map(t=>t.id);
  assert.deepEqual(new Set(ids),new Set([nine[0].id]),'only in-band direct topics enter the review pile');
  const c=E.reviewCounts(S,g,now);
  assert.equal(c.due,1);assert.equal(c.overdue,1);assert.equal(c.oldestOverdueDays,5);assert.equal(c.dueDirect,1);
  assert.equal(c.setAside,5);assert.equal(c.setAsideInferred,4);assert.equal(c.floor,9);
  assert.equal(E.isDueReview(S,g,young[0].id,now),false);assert.equal(E.stateOf(S,g,young[0].id,now),'review','stored state is unchanged');
  assert.equal(E.shownState(S,g,young[0].id,now),'mastered');
  assert.equal(frozen(S),before,'reading the pile changes nothing');
});

test('an 8th-grade learner (age 13.5, floor 10): age-9 direct topics are set aside too',()=>{
  E.configure({LEARNER_AGE:'13.5'});const S=fixture();S.ts[older[0].id].how='direct';
  assert.deepEqual(E.dueReviews(S,g,now).map(t=>t.id),[older[0].id]);
  assert.equal(E.reviewCounts(S,g,now).setAside,5);
});

test('no age configured: every due topic still counts (default installs unchanged)',()=>{
  E.configure({});const S=fixture();
  assert.equal(E.reviewCounts(S,g,now).due,2,'direct topics stay due; inferred stay out');assert.equal(E.reviewCounts(S,g,now).setAside,4);
});

test('a below-floor topic missed directly in the last 14 days stays in the pile; old misses and inferred ones do not',()=>{
  E.configure({LEARNER_AGE:'10.5'});const S=fixture();
  S.ts[young[0].id].miss=now-3*DAY;S.ts[young[1].id].miss=now-DAY;
  assert.equal(E.isDueReview(S,g,young[0].id,now),true,'recent direct miss is kept');
  assert.equal(E.isDueReview(S,g,young[1].id,now),false,'an inferred record never earns the exception');
  S.ts[young[0].id].miss=now-15*DAY;assert.equal(E.isDueReview(S,g,young[0].id,now),false,'a miss older than 14 days expires');
});

test('missing an authored review of a below-floor skill marks it recently missed, without touching mastery, medals or points',()=>{
  E.configure({LEARNER_AGE:'10.5'});const S=fixture();S.ts[young[0].id].due=now+5*DAY;
  const pack=packOf([older[1].id,older[2].id],[mc(1,{review:true,skill:young[0].id}),mc(2)]);
  const it=E.next(S,g,pack,now);assert.equal(it.reviewOf,young[0].id,'authored review items are served even below the floor');
  const pts=S.points,medals=JSON.stringify(S.medals);
  E.submit(S,g,'no',now);E.submit(S,g,'no',now);
  const r=S.ts[young[0].id];assert.equal(r.miss,now);assert.equal(r.st,'mastered');assert.equal(r.how,'direct');assert.equal(r.box,1);
  assert.equal(JSON.stringify(S.medals),medals);assert.ok(S.points-pts<=2,'only the usual learning-moment points');
  assert.equal(E.isDueReview(S,g,young[0].id,now+DAY),true,'it comes back as a review tomorrow');
});

test('free play, gates, post-quest practice and Prove-It never serve set-aside topics',()=>{
  E.configure({LEARNER_AGE:'10.5'});
  // free play
  {const S=fixture();S.sinceReview=20;const it=E.next(S,g,null,now);if(it.mode==='review')assert.ok(!young.slice(0,3).some(t=>t.id===it.topicId));}
  // post-quest practice
  {const S=fixture();const x=E.startReinforce(S,g,[],now);assert.ok(x.ok);assert.ok(S.reinforce.queue.every(id=>!young.slice(0,3).some(t=>t.id===id)),S.reinforce.queue.join());}
  // Prove-It
  {const S=fixture();const p=E.proveOffers(S,g,now);assert.ok(p.due.every(o=>!young.slice(0,3).some(t=>t.id===o.topicId)));}
  // gate
  {const S=fixture();S.quests={[D]:{started:now-1e5}};S.questFocus=D;const pack=packOf(older.slice(0,3).map(t=>t.id));
    for(let i=0;i<2;i++){const it=E.next(S,g,pack,now);E.submit(S,g,it.answer,now);}
    const gi=E.next(S,g,pack,now);assert.equal(gi.format,'gate');assert.ok(!young.slice(0,3).some(t=>t.id===gi.topicId),gi.topicId);}
});

test('map and progress show set-aside topics as mastered, so progress totals do not move',()=>{
  const S=fixture();E.configure({});const a=E.summary(S,g,now);E.configure({LEARNER_AGE:'10.5'});const b=E.summary(S,g,now);
  assert.equal(a.done,b.done);assert.equal(a.pct,b.pct);assert.equal(b.tot.review,a.tot.review-1);
  const i=g.topics.findIndex(t=>t.id===young[0].id);assert.equal(a.codes[i],'v');assert.equal(b.codes[i],'m');
});

test('the parent report counts only the pile and says how many were set aside',()=>{
  E.configure({LEARNER_AGE:'10.5'});const S=fixture(),before=frozen(S);
  const d=parentData({S,g,now,today:D,logs:{},packs:{},tomorrowPack:null,boosts:{},actual:null});
  assert.equal(d.reviewCounts.due,1);assert.equal(d.reviewCounts.setAside,5);
  assert.ok(!d.reviews.some(r=>r.n===young[0].name),'below-floor direct topic is not listed');
  assert.ok(d.reviews.some(r=>r.n===nine[0].name));
  assert.equal(frozen(S),before);
});
