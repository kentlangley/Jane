// Points Market (plans/archive/points-market.md, #74; idea credit: Christopher). Points buy fun, choice and peeks:
// never mastery or medals. balance = earned − spent; purchases are server-side and idempotent.
import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import {spawn,execFileSync,spawnSync} from 'node:child_process';
import fs from 'node:fs';import path from 'node:path';import net from 'node:net';import {ROOT,tmpDir,loadEngine,validate,example} from './helpers.mjs';
const {E,g}=await loadEngine();const DAY=864e5,NOW=Date.parse('2026-10-23T19:00:00Z');
const rich=(pts=1000)=>{const S=E.blank();S.points=pts;S.firstDone=true;return S;};
const pid=(n=0)=>'test-pid-'+n;
const m0=S=>JSON.stringify([S.medals,S.questMedals||[],S.ts]);

// ---------- slice 1: wallet + ledger ----------
test('balance = earned − spent; S.points (earned) never decreases',()=>{
  const S=rich(100);assert.equal(E.walletState(S,g,NOW).balance,100);
  const x=E.buy(S,g,{pid:pid(1),item:'test-sticker'},NOW);assert.ok(x.ok,x.error);
  const w=E.walletState(S,g,NOW);assert.equal(S.points,100,'earned untouched');assert.equal(w.earned,100);assert.equal(w.spent,25);assert.equal(w.balance,75);
  assert.equal(S.wallet.ledger.length,1);assert.deepEqual(S.wallet.ledger[0],{id:pid(1),item:'test-sticker',kind:'sticker',price:25,at:NOW});});
test('insufficient balance is refused and charges nothing',()=>{
  const S=rich(10);const x=E.buy(S,g,{pid:pid(2),item:'test-sticker'},NOW);assert.match(x.error,/Not enough points/);assert.equal(x.need,15);
  assert.equal(S.wallet?.spent||0,0);assert.equal((S.wallet?.ledger||[]).length,0);});
test('same pid twice charges once; a one-time item twice → already',()=>{
  const S=rich(100);const a=E.buy(S,g,{pid:pid(3),item:'test-sticker'},NOW),b=E.buy(S,g,{pid:pid(3),item:'test-sticker'},NOW+1);
  assert.ok(a.ok&&!a.already);assert.ok(b.ok&&b.already);assert.equal(b.row.at,NOW,'original row returned');assert.equal(S.wallet.spent,25);
  const c=E.buy(S,g,{pid:pid(4),item:'test-sticker'},NOW+2);assert.ok(c.ok&&c.already&&c.owned);assert.equal(S.wallet.spent,25);assert.equal(S.wallet.ledger.length,1);});
test('bad pid, unknown item and client-sent prices are ignored or refused',()=>{
  const S=rich(100);assert.match(E.buy(S,g,{pid:'x',item:'test-sticker'},NOW).error,/purchase id/);
  assert.match(E.buy(S,g,{pid:pid(5),item:'medal-gold'},NOW).error,/unknown/);
  const x=E.buy(S,g,{pid:pid(6),item:'test-sticker',price:0},NOW);assert.equal(x.row.price,25);});
test('medals and mastery are unchanged after any buy',()=>{
  const S=rich(5000);const t=g.topics[0];S.ts[t.id]={st:'mastered',how:'direct',conf:.9,box:1,due:NOW+DAY,c:3,ft:3};S.medals=[{id:t.id,tier:'bronze',at:1}];
  const before=m0(S);for(const [i,d] of E.MARKET.entries()){if(d.chest)continue;const meta={};try{E.buy(S,g,{pid:pid(100+i),item:d.id,meta},NOW);}catch(e){assert.fail(e.message);}}
  assert.equal(m0(S),before);assert.equal(S.points,5000);});
test('day snapshots: one per PT day, capped; export has a market block with earned7d/spent7d',()=>{
  const S=rich(0);for(let i=0;i<70;i++){S.points=i*10;E.snapDay(S,new Date(Date.UTC(2026,0,1)+i*DAY).toISOString().slice(0,10));}
  assert.equal(Object.keys(S.wallet.days).length,E.WALLET_DAYS);
  const S2=rich(500);S2.wallet={spent:0,ledger:[],owned:{},equipped:{},active:{},choices:{},days:{'2026-10-15':200,'2026-10-16':300,'2026-10-23':500}};
  E.buy(S2,g,{pid:pid(7),item:'test-sticker'},NOW);const X=E.marketExport(S2,g,NOW);
  assert.equal(X.balance,475);assert.equal(X.earned,500);assert.equal(X.spent,25);assert.equal(X.spent7d,25);assert.equal(X.earned7d,200);assert.equal(X.earnedSince,'2026-10-16');
  assert.equal(X.ledger.length,1);assert.ok(X.prices['test-sticker']);});

// ---------- slice 2: skins ----------
test('permanent skins: 4 slots priced 300 to 1,500, bought once, equip owned-only and free, unequip; looks go out with the wallet',()=>{
  const skins=E.MARKET.filter(d=>d.kind==='skin'&&!d.chest&&!d.until);assert.deepEqual([...new Set(skins.map(d=>d.slot))].sort(),['avatar','boss','ship','theme']);
  assert.ok(skins.every(d=>d.once&&d.price>=300&&d.price<=1500&&d.look),'skin prices 300–1,500');
  const S=rich(2000);assert.match(E.equip(S,g,'ship','ship-pirate').error,/Buy it first/);
  assert.ok(E.buy(S,g,{pid:pid(20),item:'ship-pirate'},NOW).ok);const spent=S.wallet.spent;
  assert.match(E.equip(S,g,'avatar','ship-pirate').error,/does not go there/);assert.match(E.equip(S,g,'hat','ship-pirate').error,/unknown slot/);
  const before=m0(S);assert.ok(E.equip(S,g,'ship','ship-pirate').ok);assert.equal(S.wallet.spent,spent,'equip is free');assert.equal(m0(S),before);
  let w=E.walletState(S,g,NOW);assert.equal(w.equipped.ship,'ship-pirate');assert.equal(w.looks.ship.sail,'#263238');
  assert.ok(E.marketItems(S,g,NOW).find(i=>i.id==='ship-pirate').equipped);
  assert.ok(E.equip(S,g,'ship',null).ok);w=E.walletState(S,g,NOW);assert.equal(w.equipped.ship,undefined);assert.ok(w.owned['ship-pirate'],'still owned after taking it off');
  assert.ok(E.buy(S,g,{pid:pid(21),item:'ship-pirate'},NOW).already,'owned skins are not sold twice');});

// ---------- scout flare / fog finds: fully deleted ----------
test('scout flare and fog finds are gone from MARKET and engine exports',()=>{
  assert.ok(!E.MARKET.some(i=>i.kind==='flare'||i.id==='scout-flare'||i.when));
  assert.equal(typeof E.fogState,'undefined');assert.equal(typeof E.claimFind,'undefined');
  assert.match(E.buy(rich(1000),g,{pid:pid(30),item:'scout-flare',meta:{region:'Science'}},NOW).error,/unknown/);
});

// ---------- slice 4: prove-it ticket ----------
const whyT=g.topics.find(t=>t.ck?.y),genT=g.topics.find(t=>t.subject==='Mathematics'&&t.domain==='Multiplication & Division'&&!t.ck);
const dueRec=(lvl=3)=>({st:'mastered',how:'direct',conf:.9,box:1,due:NOW-DAY,at:NOW-9*DAY,c:3,w:0,ft:3,lvl});
const proveSetup=()=>{const S=rich(1000);S.ts[whyT.id]=dueRec();S.ts[genT.id]=dueRec(3);S.medals=[{id:whyT.id,tier:'bronze',at:1},{id:genT.id,tier:'bronze',at:1}];S.current={id:'hold',topicId:genT.id,q:'held',type:'input',kind:'math',answer:'1',mode:'learn',tries:0,stage:'main',issued:NOW};return S;};
test('prove-it: a not-due or unknown topic is refused',()=>{const S=proveSetup();S.ts[whyT.id].due=NOW+DAY;
  assert.match(E.buy(S,g,{pid:pid(40),item:'prove-it',meta:{topicId:whyT.id}},NOW).error,/due right now/);
  assert.match(E.buy(S,g,{pid:pid(41),item:'prove-it',meta:{topicId:'nope'}},NOW).error,/Pick a review/);assert.equal(S.wallet?.spent||0,0);});
test('prove-it: right first try → box +1, new due, normal points + bonus; the held item comes back',()=>{
  const S=proveSetup(),medals=JSON.stringify(S.medals),p0=S.points;const x=E.buy(S,g,{pid:pid(42),item:'prove-it',meta:{topicId:whyT.id}},NOW);assert.ok(x.ok,x.error);
  assert.equal(S.current.format,'prove');assert.equal(S.current.mode,'review');assert.match(S.current.q,/WHY/);assert.equal(S.current.answer,whyT.ck.y.a);assert.equal(S.proveHold.id,'hold');
  const y=E.submit(S,g,S.current.answer,NOW+5000);assert.equal(y.r.correct,true);assert.equal(y.r.proveIt.passed,true);
  const r=S.ts[whyT.id];assert.equal(r.box,2);assert.equal(r.due,NOW+5000+7*DAY);assert.equal(r.st,'mastered');assert.equal(r.how,'direct');
  assert.ok(S.points>=p0+E.PROVE_BONUS+10,'normal review points + bonus (earned)');assert.equal(S.wallet.spent,250,'spent stays spent');
  assert.equal(S.current.id,'hold');assert.equal(S.proveHold,undefined);assert.equal(JSON.stringify(S.medals),medals);
  assert.ok(y.ev.some(e=>e.event==='proveIt'&&e.passed));});
test('prove-it: wrong → review stays due (≤ now + 1 day), not demoted, no refund',()=>{
  const S=proveSetup();E.buy(S,g,{pid:pid(43),item:'prove-it',meta:{topicId:whyT.id}},NOW);const wrong=S.current.choices.find(c=>c!==S.current.answer);
  const y=E.submit(S,g,wrong,NOW+5000);assert.equal(y.r.done,true);assert.equal(y.r.correct,false);assert.equal(y.r.reveal,whyT.ck.y.a);
  const r=S.ts[whyT.id];assert.ok(r.due<=NOW+5000+DAY);assert.equal(r.st,'mastered');assert.equal(r.box,1);assert.equal(S.wallet.spent,250);assert.equal(S.current.id,'hold');});
test('prove-it: a generator topic gets a question one level up; skip forfeits the ticket',()=>{
  const S=proveSetup();E.buy(S,g,{pid:pid(44),item:'prove-it',meta:{topicId:genT.id}},NOW);assert.equal(S.current.lvl,4);assert.equal(S.current.type,'input');assert.equal(S.current.bonus,null);
  const k=E.skip(S,g,null,NOW+1);assert.equal(k.r.skipped,true);assert.equal(S.current.id,'hold');assert.equal(S.ts[genT.id].box,1);assert.equal(S.wallet.spent,250);});
test('prove-it: max 2 per Pacific day, offers list only due provable topics',()=>{
  const S=proveSetup();assert.equal(E.proveOffers(S,g,NOW).due.length,2);
  for(const i of [0,1]){assert.ok(E.buy(S,g,{pid:pid(50+i),item:'prove-it',meta:{topicId:whyT.id}},NOW+i).ok);E.skip(S,g,null,NOW+i);}
  assert.match(E.buy(S,g,{pid:pid(52),item:'prove-it',meta:{topicId:whyT.id}},NOW+2).error,/tomorrow/);assert.equal(E.proveOffers(S,g,NOW+2).left,0);
  assert.ok(E.buy(S,g,{pid:pid(53),item:'prove-it',meta:{topicId:whyT.id}},NOW+DAY).ok,'a new day, a new ticket');});

// ---------- slice 5: pick your path ----------
test('pick your path: 2–3 READY topics, one per subject, stable all day; only an offered topic can be picked; one open pick per kind',()=>{
  const S=rich(1000);const o=E.pathOffers(S,g,NOW);assert.ok(o.length>=2&&o.length<=3,'2–3 offers');
  assert.ok(o.every(x=>E.stateOf(S,g,x.topicId,NOW)==='ready'),'prereqs met');assert.equal(new Set(o.map(x=>x.subject)).size,o.length);
  assert.deepEqual(E.pathOffers(S,g,NOW+3600e3),o,'same offers later the same day');
  const notOffered=g.topics.find(t=>E.stateOf(S,g,t.id,NOW)==='locked');
  assert.match(E.buy(S,g,{pid:pid(60),item:'pick-path',meta:{topicId:notOffered.id}},NOW).error,/on offer/);
  const x=E.buy(S,g,{pid:pid(61),item:'pick-path',meta:{topicId:o[0].topicId}},NOW);assert.ok(x.ok,x.error);assert.equal(S.wallet.choices.path.topicId,o[0].topicId);
  assert.match(E.buy(S,g,{pid:pid(62),item:'pick-path',meta:{topicId:o[1].topicId}},NOW).error,/already picked/);
  assert.ok(E.buy(S,g,{pid:pid(63),item:'pick-theme',meta:{theme:'pirates'}},NOW).ok);assert.match(E.buy(S,g,{pid:pid(64),item:'pick-theme',meta:{theme:'space'}},NOW).error,/already picked/);
  assert.match(E.buy(rich(500),g,{pid:pid(65),item:'pick-theme',meta:{theme:'nope'}},NOW).error,/Pick a theme/);
  assert.equal(S.wallet.spent,400);});
test('pick your path: a later quest pack with "honors" marks it used; "declined" refunds with a new ledger row',()=>{
  const S=rich(1000);const o=E.pathOffers(S,g,NOW);E.buy(S,g,{pid:pid(66),item:'pick-path',meta:{topicId:o[0].topicId}},NOW);E.buy(S,g,{pid:pid(67),item:'pick-theme',meta:{theme:'space'}},NOW);
  const day=E.walletState(S,g,NOW).choices.path.at,d0=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date(day));
  assert.deepEqual(E.honorChoices(S,{[d0]:{date:d0,quest:{},honors:{path:o[0].topicId}}},NOW),[],'a pack from the same day does not count');
  const d1='2099-01-01';const done=E.honorChoices(S,{[d1]:{date:d1,quest:{title:'x'},honors:{path:o[0].topicId,theme:'declined',note:'no space quest fits'}}},NOW+DAY);
  assert.equal(done.length,2);assert.equal(S.wallet.choices.path.used.date,d1);assert.equal(S.wallet.choices.theme.used.declined,true);
  assert.equal(S.wallet.spent,200,'theme refunded');assert.equal(S.wallet.ledger.length,3);assert.equal(S.wallet.ledger[2].price,-200);assert.equal(S.wallet.ledger[1].price,200,'earlier rows untouched');
  assert.equal(E.honorChoices(S,{[d1]:{date:d1,quest:{},honors:{theme:'declined'}}},NOW+DAY).length,0,'idempotent');assert.equal(S.wallet.spent,200);
  assert.ok(E.buy(S,g,{pid:pid(68),item:'pick-path',meta:{topicId:E.pathOffers(S,g,NOW+DAY)[0].topicId}},NOW+DAY).ok,'a new pick after the old one was used');});
test('publish: "honors" is validated (topic must be a stage, theme from the table); publish:dry still passes',()=>{
  const p=example();p.honors={path:p.topics[0].topicId,theme:'pirates',note:'You picked it!'};assert.equal(validate(p).status,0,validate(p).stderr);
  const bad=example();bad.honors={path:'mt_nope',theme:'unicorns',x:1};const r=validate(bad);assert.notEqual(r.status,0);assert.match(r.stdout+r.stderr,/honors\.path/);assert.match(r.stdout+r.stderr,/honors\.theme/);
  assert.equal(execFileSync(process.execPath,['publish-lessons.mjs','packs/examples/example-quest.json','--dry-run','--offline'],{cwd:ROOT,encoding:'utf8'}).length>0,true);});

// ---------- cheap extras (fog finds / fog-gated chests deleted) ----------
test('fog-gated mystery chests are gone; chest-only skins stay unlisted until owned',()=>{
  const S=rich(2000);assert.ok(!E.MARKET.some(i=>i.id==='chest-world-20'||i.when));
  assert.match(E.buy(S,g,{pid:pid(70),item:'chest-world-20'},NOW).error,/unknown/);
  assert.equal(E.hiddenCount(S,g),0);
  assert.match(E.buy(S,g,{pid:pid(71),item:'ship-ghost'},NOW).error,/mystery chest/);assert.ok(!E.marketItems(S,g,NOW).some(i=>i.id==='ship-ghost'));
  S.wallet={spent:0,ledger:[],owned:{'ship-ghost':NOW},equipped:{},active:{},choices:{},days:{}};
  assert.ok(E.marketItems(S,g,NOW).some(i=>i.id==='ship-ghost'&&i.owned));
  assert.ok(E.equip(S,g,'ship','ship-ghost').ok);});
test('hint token: Market tokens live on wallet.active; a whisper uses one per question and never changes grading',()=>{
  const S=rich(1000);assert.ok(E.buy(S,g,{pid:pid(72),item:'hint-token'},NOW).ok);assert.equal(S.wallet.active.hintToken,1);
  assert.ok(E.buy(S,g,{pid:pid('72b'),item:'hint-token'},NOW).ok);assert.equal(S.wallet.active.hintToken,2);
  const t=g.topics.find(t=>t.ck?.w);S.current={id:'q1',topicId:t.id,type:'mc',kind:'quiz',q:t.ck.q,choices:[t.ck.a,...t.ck.w],answer:t.ck.a,misconception:t.ck.w[0],mode:'review',tries:0,stage:'main',issued:NOW};
  const before=JSON.stringify(S.current),pts=S.points,streak=S.streak;const w=E.whisper(S,g,NOW);assert.ok(w.ok);assert.match(w.whisper,new RegExp(t.ck.w[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  assert.equal(S.wallet.active.hintToken,1);const w2=E.whisper(S,g,NOW);assert.ok(w2.already);assert.equal(S.wallet.active.hintToken,1,'once per question');
  assert.equal(S.current.tries,0);assert.equal(S.points,pts);assert.equal(S.streak,streak);assert.deepEqual({...S.current,whisper:undefined},{...JSON.parse(before),whisper:undefined});
  assert.equal(E.submit(S,g,t.ck.a,NOW+1).r.correct,true,'graded exactly as without the whisper');
  S.wallet.active.hintToken=0;S.current={...S.current,id:'q2',whisper:undefined,tries:0};assert.match(E.whisper(S,g,NOW).error,/No whispers/);});
test('whisper without trap data does not charge a token',()=>{
  const S=rich(1000);S.wallet={spent:0,ledger:[],owned:{},equipped:{},active:{hintToken:2},choices:{},days:{}};
  S.current={id:'q3',topicId:g.topics[0].id,type:'mc',kind:'quiz',q:'Which is a noun?',choices:['run','cat','quickly'],answer:'cat',mode:'learn',tries:0,stage:'main',issued:NOW};
  const none=g.topics.find(t=>!t.ck);S.current.topicId=none.id;delete S.current.misconception;
  const eng=g.topics.find(t=>t.subject==='English'&&!t.ck);if(eng)S.current.topicId=eng.id;
  const n0=S.wallet.active.hintToken;const w=E.whisper(S,g,NOW);
  if(w.error&&/trap on file|keep your whisper/i.test(w.error)){assert.equal(S.wallet.active.hintToken,n0);assert.ok(!S.current.whisper);}
  else{assert.ok(w.ok);assert.ok(S.current.whisper);}});
test('theme looks include app bg colors; sticker buy lands on the shelf list',()=>{
  const night=E.MARKET.find(d=>d.id==='theme-night');assert.ok(night.look.bg?.length>=2);
  assert.match(night.note,/whole app|My World/i);
  const gold=E.MARKET.find(d=>d.id==='ship-gold');assert.match(gold.note,/My World|galleon/i);
  const S=rich(100);const x=E.buy(S,g,{pid:pid(90),item:'test-sticker'},NOW);assert.ok(x.ok);
  assert.ok((S.wallet.stickers||[]).some(s=>s.id==='test-sticker'));
  assert.ok(E.walletState(S,g,NOW).stickers.some(s=>s.id==='test-sticker'));});
test('streak shield: keeps 🔥 on one miss; hearts, boss HP, mastery and the star run identical to an unshielded miss',()=>{
  const mk=()=>{const S=rich(1000);const t=g.topics.find(t=>t.subject==='Mathematics'&&g.boss.has(t.id));S.streak=5;S.starRun=5;S.ts[t.id]={st:'learning',how:'direct',c:3,w:0,lvl:3,streak:2,bossRun:2,bossDay:new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date(NOW))};
    S.current={id:'b1',topicId:t.id,type:'input',kind:'math',q:'7 × 8 = ?',answer:'56',hint:'h',explain:'e',format:'boss',boss:{max:3,hp:1},mode:'learn',tries:0,stage:'main',issued:NOW,lvl:3};return S;};
  const A=mk(),B=mk();assert.ok(E.buy(A,g,{pid:pid(73),item:'streak-shield'},NOW).ok);
  const ra=E.submit(A,g,'1',NOW+1).r,rb=E.submit(B,g,'1',NOW+1).r;assert.equal(A.streak,5,'shielded');assert.equal(B.streak,0);assert.equal(ra.shielded,5);assert.equal(A.wallet.active.shield,0);
  const strip=S=>JSON.stringify([S.ts,S.support,S.current?.boss,S.current?.tries,S.stars,S.starRun,S.points]);assert.equal(strip(A),strip(B),'hearts/boss HP/mastery identical');assert.deepEqual(ra.boss,rb.boss);
  E.submit(A,g,'2',NOW+2);assert.equal(A.streak,5,'the same question stays covered');
  A.current={...mk().current,id:'b2',tries:0};E.submit(A,g,'1',NOW+3);assert.equal(A.streak,0,'no shield left → reset');
  const C=mk();C.wallet={spent:0,ledger:[],owned:{},equipped:{},active:{shield:1},choices:{},days:{}};E.submit(C,g,'1',NOW);C.current={...mk().current,id:'b3',tries:0,format:'quest',boss:null};
  const s0=C.stars;E.submit(C,g,'56',NOW+5);assert.equal(C.streak,6);assert.equal(C.stars,s0,'6 in the 🔥 chip, but no star: the star run restarted at the miss');});
test('days played: +1 per PT day, a freeze covers exactly one missed day, two missed days reset it',()=>{
  const D=d=>Date.parse(d+'T19:00:00Z');const S=rich(1000);S.wallet={spent:0,ledger:[],owned:{},equipped:{},active:{},choices:{},days:{}};
  E.playDay(S,D('2026-10-01'));E.playDay(S,D('2026-10-01'));E.playDay(S,D('2026-10-02'));assert.equal(S.days.n,2);
  E.playDay(S,D('2026-10-04'));assert.equal(S.days.n,1,'one missed day, no freeze → reset');
  assert.ok(E.buy(S,g,{pid:pid(74),item:'streak-freeze'},D('2026-10-04')).ok);assert.equal(E.dayStreak(S,D('2026-10-06')).atRisk,true);
  E.playDay(S,D('2026-10-06'));assert.equal(S.days.n,2,'freeze covered 10-05');assert.deepEqual(S.days.frozen,['2026-10-05']);assert.equal(S.wallet.active.freeze,0);
  E.buy(S,g,{pid:pid(75),item:'streak-freeze'},D('2026-10-06'));E.playDay(S,D('2026-10-09'));assert.equal(S.days.n,1,'two missed days, one freeze → reset');assert.equal(S.wallet.active.freeze,1,'freeze kept');
  assert.equal(S.days.best,2);assert.equal(E.dayStreak(S,D('2026-10-12')).n,0);});
test('extras have stock caps and the repriced costs',()=>{const ex=E.MARKET.filter(d=>d.kind==='extra');assert.equal(ex.length,3);
  assert.deepEqual(Object.fromEntries(ex.map(d=>[d.id,d.price])),{'hint-token':80,'streak-shield':150,'streak-freeze':500});
  assert.deepEqual([E.HINT_MAX,E.SHIELD_MAX,E.FREEZE_MAX],[5,3,2],'stock caps unchanged');
  const S=rich(5000);for(let i=0;i<E.SHIELD_MAX;i++)assert.ok(E.buy(S,g,{pid:pid(80+i),item:'streak-shield'},NOW).ok);assert.match(E.buy(S,g,{pid:pid(89),item:'streak-shield'},NOW).error,/already have/);});

// ---------- market economy Slice 1 (#149): prices match a day of play ----------
test('repriced Market: freeze 500, shield 150, whisper 80, picks 200, prove-it 250; sticker and skins unchanged',()=>{
  const P=Object.fromEntries(E.MARKET.map(d=>[d.id,d.price]));
  assert.equal(P['streak-freeze'],500);assert.equal(P['streak-shield'],150);assert.equal(P['hint-token'],80);
  assert.equal(P['pick-path'],200);assert.equal(P['pick-theme'],200);assert.equal(P['prove-it'],250);
  assert.equal(P['test-sticker'],25);
  const skins=E.MARKET.filter(d=>d.kind==='skin'&&!d.chest&&!d.until);assert.equal(skins.length,13);assert.ok(skins.every(d=>d.price>=300&&d.price<=1500));});
test('M4: retuning never rewrites history; an older freeze bought at 80 still reads 80',()=>{
  const S=rich(3000);const before=m0(S);
  // a ledger row written before the reprice, when a freeze cost 80
  S.wallet={spent:80,ledger:[{id:pid(90),item:'streak-freeze',kind:'extra',price:80,at:NOW-30*DAY}],owned:{},equipped:{},active:{freeze:1},choices:{},days:{}};
  const pts=S.points,spent=S.wallet.spent,old=JSON.stringify(S.wallet.ledger[0]);
  assert.equal(E.marketExport(S,g,NOW).prices['streak-freeze'],500,'current price is the new knob');
  assert.equal(JSON.stringify(S.wallet.ledger[0]),old,'loading and exporting leave the old row alone');
  const x=E.buy(S,g,{pid:pid(91),item:'streak-freeze'},NOW);assert.ok(x.ok);assert.equal(x.row.price,500,'new purchase pays the new price');
  assert.equal(S.wallet.ledger[0].price,80,'older row still reads 80');assert.equal(JSON.stringify(S.wallet.ledger[0]),old);
  assert.equal(S.wallet.spent,spent+500);assert.equal(S.points,pts,'earned untouched');assert.equal(E.balanceOf(S),pts-spent-500);
  assert.equal(m0(S),before,'medals and mastery unchanged');
  // a retry of the old purchase id returns the original row at 80
  const r=E.buy(S,g,{pid:pid(90),item:'streak-freeze'},NOW);assert.ok(r.already);assert.equal(r.row.price,80);assert.equal(S.wallet.spent,spent+500);});


// ---------- market economy Slice 2 (#150): catalog in data, drop windows, limited-time items ----------
const MC=await import('../src/market-catalog.js');
const withRows=(rows,fn)=>{E.MARKET.push(...rows);try{return fn();}finally{for(const r of rows)E.MARKET.splice(E.MARKET.indexOf(r),1);}};
const fixture=(o)=>({id:'fx-ship',kind:'skin',slot:'ship',once:true,price:400,emoji:'🚀',title:'Fixture Ship',note:'',look:{sail:'#000',hull:'#111',flag:'#222'},...o});
test('catalog: shipped rows load from data/market/catalog.json with the same ids and prices, none timed',()=>{
  const want={'test-sticker':25,'ship-candy':300,'ship-pirate':400,'ship-gold':900,'avatar-fox':300,'avatar-ninja':500,'avatar-astronaut':500,'avatar-dragon':800,'boss-robots':600,'boss-spooky':700,'boss-sea':1000,'theme-sunset':800,'theme-night':1200,'theme-lava':1500};
  const items=E.marketItems(rich(0),g,NOW);for(const [id,p] of Object.entries(want)){const it=items.find(i=>i.id===id);assert.ok(it,id);assert.equal(it.price,p,id);assert.ok(!it.limited&&!it.isNew,id+' has no timer');}
  assert.deepEqual(MC.checkCatalog(MC.rawCatalog().items),[]);assert.ok(['ship-ghost','avatar-unicorn','theme-candy'].every(id=>E.defOf(id)?.chest));});
test('catalog: build check rejects bad rows (until not after drop, bad date, price, duplicate)',()=>{
  const base={id:'fx-a',kind:'sticker',price:100,emoji:'⭐',title:'A'};
  assert.equal(MC.checkRow(base),null);
  assert.equal(MC.checkRow({...base,drop:'2026-12-12',until:'2026-12-12'}),null,'a one-day window');
  assert.match(MC.checkRow({...base,drop:'2026-12-12T10:00:00Z',until:'2026-12-12T10:00:00Z'}),/until must be after drop/);
  assert.equal(MC.checkRow({...base,drop:'2026-12-12',until:'2026-12-13'}),null);
  assert.match(MC.checkRow({...base,drop:'2026-12-14',until:'2026-12-13'}),/until must be after drop/);
  assert.match(MC.checkRow({...base,until:'2026-02-30'}),/until must be/);assert.match(MC.checkRow({...base,until:'2026-12-12T10:00'}),/until must be/);
  assert.equal(MC.checkRow({...base,until:'2026-12-12T10:00:00-08:00'}),null);
  assert.match(MC.checkRow({...base,price:9999}),/price/);assert.match(MC.checkRow({...base,kind:'skin',slot:'ship'}),/look/);
  assert.match(MC.checkCatalog([base,base]).join(),/duplicate/);});
test('catalog: Pacific dates; until runs through the end of that PT day',()=>{
  assert.equal(new Date(MC.whenMs('2026-12-12',false)).toISOString(),'2026-12-12T08:00:00.000Z');
  assert.equal(new Date(MC.whenMs('2026-12-25',true)).toISOString(),'2026-12-26T08:00:00.000Z');
  assert.equal(new Date(MC.whenMs('2026-07-04',false)).toISOString(),'2026-07-04T07:00:00.000Z');
  assert.equal(MC.endsLabel(4*DAY+6*36e5+60e3),'Ends in 4d 6h');assert.equal(MC.endsLabel(23*36e5),'Last day');});
test('drop window: hidden and unbuyable before drop, "New this week" for 7 days, then a plain listing',()=>{
  const row=fixture({drop:'2026-11-01'}),T0=MC.whenMs('2026-11-01',false);
  withRows([row],()=>{const S=rich(2000);
    assert.ok(!E.marketItems(S,g,T0-1).some(i=>i.id==='fx-ship'));
    const x=E.buy(S,g,{pid:pid(200),item:'fx-ship'},T0-1);assert.match(x.error,/not in the Market yet/);assert.equal(S.wallet?.spent||0,0);
    assert.equal(E.marketItems(S,g,T0).find(i=>i.id==='fx-ship').isNew,true);
    const later=E.marketItems(S,g,T0+8*DAY).find(i=>i.id==='fx-ship');assert.ok(later);assert.ok(!later.isNew);});});
test('limited-time: countdown while on sale; after until it is gone for non-owners and buy is refused with no charge',()=>{
  const row=fixture({drop:'2026-11-01',until:'2026-11-14'}),END=MC.whenMs('2026-11-14',true);
  withRows([row],()=>{const S=rich(2000);
    const it=E.marketItems(S,g,END-(4*DAY+6*36e5+60e3)).find(i=>i.id==='fx-ship');assert.equal(it.limited,true);assert.equal(it.until,END);assert.equal(MC.endsLabel(it.endsInMs),'Ends in 4d 6h');
    assert.equal(MC.endsLabel(E.marketItems(S,g,END-36e5).find(i=>i.id==='fx-ship').endsInMs),'Last day');
    assert.ok(!E.marketItems(S,g,END).some(i=>i.id==='fx-ship'),'gone after until');
    const x=E.buy(S,g,{pid:pid(201),item:'fx-ship'},END);assert.equal(x.error,'That one has left the Market.');assert.equal(x.gone,true);
    assert.equal(S.wallet?.spent||0,0);assert.equal((S.wallet?.ledger||[]).length,0);});});
test('limited-time: owners keep it forever; a retry of a finished purchase after until returns the original row, no second charge',()=>{
  const row=fixture({drop:'2026-11-01',until:'2026-11-14'}),END=MC.whenMs('2026-11-14',true);
  withRows([row],()=>{const S=rich(2000);const a=E.buy(S,g,{pid:pid(202),item:'fx-ship'},END-DAY);assert.ok(a.ok&&!a.already);const spent=S.wallet.spent;
    const r=E.buy(S,g,{pid:pid(202),item:'fx-ship'},END+DAY);assert.ok(r.already);assert.deepEqual(r.row,a.row);assert.equal(S.wallet.spent,spent);
    const it=E.marketItems(S,g,END+30*DAY).find(i=>i.id==='fx-ship');assert.ok(it&&it.owned,'owned item still listed');
    const before=m0(S);assert.ok(E.equip(S,g,'ship','fx-ship').ok);assert.equal(E.walletState(S,g,END+30*DAY).looks.ship.id,'fx-ship');
    assert.ok(E.equip(S,g,'ship',null).ok);assert.ok(E.equip(S,g,'ship','fx-ship').ok);assert.equal(m0(S),before);assert.equal(S.wallet.spent,spent,'wearing is free');});});


// ---------- market economy Slice 3 (#151): prestige skins, stickers and wearable titles (limited time) ----------
const DROP_END=MC.whenMs('2026-12-25',true),DROP_T=MC.whenMs('2026-12-12',false)+3600e3;
const dropRows=()=>E.marketDefs().filter(d=>d.until);
test('first drop: prestige skins 2,000 to 5,000, stickers 150 to 400, titles 400 to 800, all timed 12-12 to 12-25 PT',()=>{
  const D=dropRows();const sk=D.filter(d=>d.kind==='skin'),st=D.filter(d=>d.kind==='sticker'),ti=D.filter(d=>d.kind==='title');
  assert.ok(sk.length>=3&&st.length>=3&&ti.length>=3);assert.ok(sk.every(d=>d.price>=2000&&d.price<=5000));assert.ok(st.every(d=>d.price>=150&&d.price<=400));assert.ok(ti.every(d=>d.price>=400&&d.price<=800&&d.slot==='title'));
  assert.ok(D.every(d=>d.drop==='2026-12-12'&&d.until==='2026-12-25'));
  const skins=E.MARKET.filter(d=>d.kind==='skin'&&!d.chest);assert.ok(skins.every(d=>d.price>=300&&d.price<=5000),'skin price limit raised to 5,000');
  const items=E.marketItems(rich(0),g,DROP_T);for(const d of D){const it=items.find(i=>i.id===d.id);assert.ok(it&&it.limited&&it.isNew,d.id);assert.equal(MC.endsLabel(it.endsInMs),'Ends in 13d 23h');}});
test('stickers and titles: bought once, land on the shelf; a second buy is "already"',()=>{
  const S=rich(5000);assert.ok(E.buy(S,g,{pid:pid(300),item:'st-rocket'},DROP_T).ok);assert.ok(E.buy(S,g,{pid:pid(301),item:'st-rocket'},DROP_T).already);
  assert.equal(S.wallet.stickers.filter(x=>x.id==='st-rocket').length,1);assert.equal(S.wallet.stickers[0].emoji,'🚀');
  assert.ok(E.buy(S,g,{pid:pid(302),item:'title-stargazer'},DROP_T).ok);assert.ok(E.buy(S,g,{pid:pid(303),item:'title-stargazer'},DROP_T).already);
  assert.deepEqual(S.wallet.titles.map(t=>t.id),['title-stargazer']);assert.equal(S.wallet.spent,150+400);});
test('titles: only an owned title can be worn; wearing is free and changes no points, medals or mastery',()=>{
  const S=rich(5000);assert.match(E.equip(S,g,'title','title-stargazer').error,/Buy it first/);
  E.buy(S,g,{pid:pid(310),item:'title-stargazer'},DROP_T);const spent=S.wallet.spent,pts=S.points,before=m0(S);
  assert.ok(E.equip(S,g,'title','title-stargazer').ok);assert.equal(E.walletState(S,g,DROP_T).looks.title.title,'Stargazer');
  assert.match(E.equip(S,g,'avatar','title-stargazer').error,/does not go there/);
  assert.ok(E.equip(S,g,'title',null).ok);assert.equal(E.walletState(S,g,DROP_T).looks.title,undefined);
  assert.equal(S.wallet.spent,spent);assert.equal(S.points,pts);assert.equal(m0(S),before);
  S.wallet.titles.push({id:'t-captain',title:'Captain of the Map',at:1});assert.ok(E.equip(S,g,'title','t-captain').ok,'a chest title can be worn');assert.equal(E.walletState(S,g,DROP_T).looks.title.title,'Captain of the Map');});
test('after 12-25 PT: new skins, stickers and titles are gone for non-owners and refused with no charge',()=>{
  const S=rich(20000);const ids=['theme-deep-space','st-telescope','title-star-navigator'];
  for(const [n,id] of ids.entries()){assert.ok(!E.marketItems(S,g,DROP_END).some(i=>i.id===id),id);const x=E.buy(S,g,{pid:pid(320+n),item:id},DROP_END);assert.equal(x.error,'That one has left the Market.');}
  assert.equal(S.wallet?.spent||0,0);
  assert.ok(E.marketItems(S,g,DROP_END-60e3).some(i=>i.id==='theme-deep-space'),'still on sale late on 12-25 PT');});
test('owned limited stickers and titles stay after the drop ends; the title can still be worn and taken off',()=>{
  const S=rich(5000);E.buy(S,g,{pid:pid(330),item:'st-satellite'},DROP_T);E.buy(S,g,{pid:pid(331),item:'title-time-traveler'},DROP_T);const after=DROP_END+40*DAY;
  const items=E.marketItems(S,g,after);assert.ok(items.find(i=>i.id==='st-satellite').owned);assert.ok(items.find(i=>i.id==='title-time-traveler').owned);
  assert.ok(E.walletState(S,g,after).stickers.some(x=>x.id==='st-satellite'));
  assert.ok(E.equip(S,g,'title','title-time-traveler').ok);assert.equal(E.walletState(S,g,after).looks.title.title,'Time Traveler');assert.ok(E.equip(S,g,'title',null).ok);});


// ---------- market economy Slice 4 (#152): published drops, no re-runs ----------
const pubRow=(o)=>({id:'pub-comet',kind:'sticker',price:200,emoji:'☄️',title:'Comet drop sticker',note:'Limited time.',drop:'2026-11-01',until:'2026-11-14',...o});
const PEND=MC.whenMs('2026-11-14',true);
test('published drops merge into the Market with the same window rules; bad records fall back to the built-in catalog',()=>{
  try{const base=JSON.stringify(E.marketItems(rich(5000),g,PEND-DAY));
    for(const bad of [null,'nope',[1,2],{items:'x'},{items:[{id:'BAD ID'}]},{items:[pubRow({id:'ship-candy'})]},{items:[pubRow({price:99999})]}]){E.setDrops(bad,PEND-DAY);assert.equal(JSON.stringify(E.marketItems(rich(5000),g,PEND-DAY)),base,JSON.stringify(bad));}
    E.setDrops({v:1,items:[pubRow()],retired:{}},PEND-DAY);const S=rich(5000);
    const it=E.marketItems(S,g,PEND-DAY).find(i=>i.id==='pub-comet');assert.ok(it&&it.limited);assert.equal(MC.endsLabel(it.endsInMs),'Ends in 1d 0h');assert.equal(MC.endsLabel(it.endsInMs-1),'Last day');
    assert.ok(E.buy(S,g,{pid:pid(400),item:'pub-comet'},PEND-DAY).ok);assert.ok(S.wallet.stickers.some(x=>x.id==='pub-comet'));
    E.setDrops({v:1,items:[pubRow()]},PEND+DAY);assert.ok(E.marketItems(S,g,PEND+DAY).find(i=>i.id==='pub-comet').owned,'owner keeps it');
    assert.equal(E.buy(rich(5000),g,{pid:pid(401),item:'pub-comet'},PEND+DAY).error,'That one has left the Market.');}
  finally{E.setDrops(null);}});
test('no re-runs: a record that tries to revive or extend an expired id cannot sell it; owners still keep it',()=>{
  try{const rec={v:1,items:[pubRow({until:'2027-01-31'})],retired:{'pub-comet':PEND}};E.setDrops(rec,PEND+DAY);
    const S=rich(5000);assert.ok(!E.marketItems(S,g,PEND+DAY).some(i=>i.id==='pub-comet'));
    assert.equal(E.buy(S,g,{pid:pid(410),item:'pub-comet'},PEND+DAY).error,'That one has left the Market.');assert.equal(S.wallet?.spent||0,0);
    const O=rich(5000);O.wallet={spent:0,ledger:[],owned:{'pub-comet':1},equipped:{},active:{},choices:{},days:{}};assert.ok(E.marketItems(O,g,PEND+DAY).find(i=>i.id==='pub-comet').owned);
    const r2=E.dropsRecord({items:[pubRow()]},E.MARKET,PEND+DAY);assert.equal(r2.retired['pub-comet'],PEND,'an expired published row is retired');}
  finally{E.setDrops(null);}});
const pubRun=(dir,rows,{dry=false,now}={})=>{const f=path.join(dir,'drop-'+Math.random().toString(36).slice(2)+'.json');fs.writeFileSync(f,JSON.stringify({items:rows}));
  try{return spawnSync(process.execPath,['publish-market.mjs',f,'--local',...(dry?['--dry-run']:[])],{cwd:ROOT,encoding:'utf8',env:{...process.env,DATA_DIR:path.join(dir,'kv'),...(now?{MARKET_NOW:String(now)}:{})}});}finally{fs.rmSync(f);}};
test('publish-market: dry run validates; rejects a built-in id, a behaviour row, until not after drop, a missing until',()=>{
  const dir=tmpDir('jane-pub-');try{const T=PEND-5*DAY;
    let r=pubRun(dir,[pubRow()],{dry:true,now:T});assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/dry run: 1 new item/);assert.ok(!fs.existsSync(path.join(dir,'kv','market%3Adrops.json')),'dry run writes nothing');
    for(const [row,re] of [[pubRow({id:'ship-candy'}),/taken by a built-in/],[pubRow({id:'streak-freeze'}),/taken by a built-in/],[pubRow({until:'2026-10-30'}),/until must be after drop/],[pubRow({until:undefined}),/needs both/]]){
      r=pubRun(dir,[row],{now:T});assert.equal(r.status,1,JSON.stringify(row));assert.match(r.stderr,re);}
    assert.ok(!fs.existsSync(path.join(dir,'kv','market%3Adrops.json')),'rejected drops write nothing');}finally{fs.rmSync(dir,{recursive:true,force:true});}});
test('publish-market: publishes, republishing the same row is a no-op, and an expired id can never come back',()=>{
  const dir=tmpDir('jane-pub-');try{const K=path.join(dir,'kv','market%3Adrops.json');
    let r=pubRun(dir,[pubRow()],{now:PEND-5*DAY});assert.equal(r.status,0,r.stderr);const rec=JSON.parse(fs.readFileSync(K,'utf8'));assert.deepEqual(rec.items.map(x=>x.id),['pub-comet']);
    assert.deepEqual(fs.readdirSync(path.join(dir,'kv')).filter(f=>f.endsWith('.json')),['market%3Adrops.json'],'no progress key written');
    r=pubRun(dir,[pubRow()],{now:PEND-4*DAY});assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/already published/);
    r=pubRun(dir,[pubRow({price:250})],{now:PEND-4*DAY});assert.equal(r.status,1);assert.match(r.stderr,/Ids never change/);
    const before=fs.readFileSync(K,'utf8');
    for(const row of [pubRow(),pubRow({until:'2027-01-31'}),pubRow({drop:'2026-12-01',until:'2027-01-31'})]){r=pubRun(dir,[row],{now:PEND+DAY});assert.equal(r.status,1,JSON.stringify(row));assert.match(r.stderr,/Once gone, it stays gone/);}
    assert.equal(fs.readFileSync(K,'utf8'),before,'nothing written on a rejected re-run');
    r=pubRun(dir,[pubRow({id:'pub-comet-2',drop:'2026-11-15',until:'2026-11-30'})],{now:PEND+DAY});assert.equal(r.status,0,r.stderr);
    const rec2=JSON.parse(fs.readFileSync(K,'utf8'));assert.equal(rec2.retired['pub-comet'],PEND);assert.deepEqual(rec2.items.map(x=>x.id),['pub-comet','pub-comet-2']);}
  finally{fs.rmSync(dir,{recursive:true,force:true});}});

// ---------- server: routes, purchase log, export ----------
const DATA=tmpDir('jane-market-');let srv,B;
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const freePort=()=>new Promise(r=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>r(p));});});
const call=async(p,body)=>{const r=await fetch(B+p,body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return{status:r.status,j:await r.json()};};
before(async()=>{const S=rich(1000);S.placement.done=true;S.ts[whyT.id]={...dueRec(),due:Date.now()-DAY};S.medals=[{id:whyT.id,tier:'bronze',at:1}];fs.writeFileSync(path.join(DATA,'progress.json'),JSON.stringify(S));
  const port=await freePort();B=`http://127.0.0.1:${port}`;
  srv=spawn(process.execPath,['server/index.mjs'],{cwd:ROOT,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',DATA_DIR:DATA,LEARNER_NAME:'Sam'},stdio:['ignore','pipe','inherit']});
  for(let i=0;i<100;i++){try{if((await fetch(B+'/healthz')).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw new Error('server did not start');});
after(()=>{srv?.kill();fs.rmSync(DATA,{recursive:true,force:true});});
test('server: /api/state wallet, GET /api/market, idempotent POST /api/market/buy, purchase log, export market',async()=>{
  const s=(await call('/api/state')).j;assert.deepEqual([s.wallet.balance,s.wallet.earned,s.wallet.spent],[1000,1000,0]);
  const m=(await call('/api/market')).j;assert.ok(m.items.some(i=>i.id==='test-sticker'&&i.affordable&&!i.owned));
  const a=await call('/api/market/buy',{pid:'srv-pid-1',item:'test-sticker'});assert.equal(a.status,200);assert.equal(a.j.state.wallet.balance,975);assert.equal(a.j.state.points,1000);
  const b=await call('/api/market/buy',{pid:'srv-pid-1',item:'test-sticker'});assert.equal(b.j.already,true);assert.equal(b.j.wallet.spent,25);
  assert.equal((await call('/api/market/buy',{pid:'srv-pid-2',item:'nope'})).status,400);
  const log=JSON.parse(fs.readFileSync(path.join(DATA,`log%3A${today}.json`),'utf8')).filter(l=>l.event==='purchase');assert.equal(log.length,1);assert.equal(log[0].price,25);
  const ex=execFileSync(process.execPath,['export-progress.mjs','--local'],{cwd:ROOT,env:{...process.env,DATA_DIR:DATA},encoding:'utf8'});
  const X=JSON.parse(fs.readFileSync(ex.match(/wrote (\S+\.json)/)[1],'utf8'));assert.equal(X.market.spent,25);assert.equal(X.market.balance,975);assert.equal(X.market.ledger.length,1);
  assert.equal(typeof X.market.earned7d,'number');});
test('server: buy a ship skin, equip it, /api/state carries the look; equip without owning is refused',async()=>{
  assert.equal((await call('/api/market/equip',{slot:'avatar',item:'avatar-fox'})).status,400);
  const a=await call('/api/market/buy',{pid:'srv-pid-3',item:'ship-candy'});assert.equal(a.status,200);
  const e=await call('/api/market/equip',{slot:'ship',item:'ship-candy'});assert.equal(e.status,200);assert.equal(e.j.state.wallet.looks.ship.id,'ship-candy');
  const s=(await call('/api/state')).j;assert.equal(s.wallet.equipped.ship,'ship-candy');assert.equal(s.wallet.balance,s.wallet.earned-s.wallet.spent);assert.equal(s.points,1000);
  assert.equal((await call('/api/market/buy',{pid:'srv-pid-4',item:'scout-flare',meta:{region:'Mathematics'}})).status,400);
  const m1=(await call('/api/map')).j;assert.equal(m1.fog,undefined);assert.ok(m1.codes);assert.ok(m1.progress);
  const h=await (await fetch(B+'/parent')).text();assert.match(h,/"wallet":\{"balance":675,"earned":1000,"spent":325/,"parent data carries both earned and spendable");});
test('server: POST /api/market/prove serves the harder question; answering it right clears the review',async()=>{
  const m=(await call('/api/market')).j;assert.ok(m.prove.due.some(d=>d.topicId===whyT.id));
  const a=await call('/api/market/prove',{pid:'srv-pid-5',topicId:whyT.id});assert.equal(a.status,200,JSON.stringify(a.j));assert.equal(a.j.state.item.format,'prove');
  const r=(await call('/api/answer',{answer:whyT.ck.y.a})).j;assert.equal(r.proveIt.passed,true);assert.equal(r.state.wallet.spent,575);
  assert.ok(r.state.points>=1000+20);assert.equal(r.state.wallet.balance,r.state.wallet.earned-r.state.wallet.spent);
  assert.equal((await call('/api/market/prove',{pid:'srv-pid-6',topicId:whyT.id})).status,400,'no longer due');});
test('server: buy a pick; /api/state shows it; export carries market.choices and the MARKET CHOICE step',async()=>{
  const m=(await call('/api/market')).j;assert.ok(m.path.offers.length>=2);assert.ok(m.path.themes.length>=4);
  const a=await call('/api/market/buy',{pid:'srv-pid-7',item:'pick-path',meta:{topicId:m.path.offers[0].topicId}});assert.equal(a.status,200,JSON.stringify(a.j));
  assert.equal(a.j.state.wallet.choices.path.topicId,m.path.offers[0].topicId);
  const ex=execFileSync(process.execPath,['export-progress.mjs','--local'],{cwd:ROOT,env:{...process.env,DATA_DIR:DATA},encoding:'utf8'});
  const X=JSON.parse(fs.readFileSync(ex.match(/wrote (\S+\.json)/)[1],'utf8'));assert.equal(X.market.choices.path.topicId,m.path.offers[0].topicId);
  assert.equal(X.market.openChoices.path.topicId,m.path.offers[0].topicId);assert.match(X.quests.nextStep,/MARKET CHOICE/);assert.match(X.quests.nextStep,/"honors"/);});

test('server: a locally published drop shows with a countdown, sells once, and after until is gone for others but kept by the buyer',async()=>{
  const day=today,end=new Date(Date.parse(day+'T12:00:00Z')+10*DAY).toISOString().slice(0,10);
  const f=path.join(DATA,'drop.json');fs.writeFileSync(f,JSON.stringify({items:[{id:'srv-drop-sticker',kind:'sticker',price:150,emoji:'🌠',title:'Shooting star sticker',drop:day,until:end}]}));
  const p=spawnSync(process.execPath,['publish-market.mjs',f,'--local'],{cwd:ROOT,encoding:'utf8',env:{...process.env,DATA_DIR:DATA}});fs.rmSync(f);assert.equal(p.status,0,p.stderr);
  try{let m=(await call('/api/market')).j;const it=m.items.find(i=>i.id==='srv-drop-sticker');assert.ok(it&&it.limited&&it.isNew);assert.match(MC.endsLabel(it.endsInMs),/^Ends in (9|10)d/);
    const a=await call('/api/market/buy',{pid:'srv-pid-40',item:'srv-drop-sticker'});assert.equal(a.status,200);const spent=a.j.wallet.spent;
    assert.ok((await call('/api/market/buy',{pid:'srv-pid-41',item:'srv-drop-sticker'})).j.already);
    fs.writeFileSync(path.join(DATA,'debug%3AclockOffsetDays.json'),'30');
    m=(await call('/api/market')).j;assert.ok(m.items.find(i=>i.id==='srv-drop-sticker').owned,'buyer keeps it after until');
    assert.ok(m.wallet.stickers.some(x=>x.id==='srv-drop-sticker'));assert.equal(m.wallet.spent,spent);
    fs.writeFileSync(path.join(DATA,'market%3Adrops.json'),'{not json');assert.equal((await call('/api/market')).status,200,'a malformed record never breaks the Market');}
  finally{fs.rmSync(path.join(DATA,'debug%3AclockOffsetDays.json'),{force:true});fs.rmSync(path.join(DATA,'market%3Adrops.json'),{force:true});}});

// ---------- Market drop notice: dot on the Market tab + one-time "New in the Market!" card ----------
test('new drop items carry dropAt (the drop start) so the app can tell one drop from another',()=>{
  try{E.setDrops({v:1,items:[pubRow({id:'notice-drop-sticker',drop:'2026-12-31',until:'2027-01-13'})],retired:{}},Date.parse('2027-01-02T20:00:00Z'));
    const it=E.marketItems(rich(5000),g,Date.parse('2027-01-02T20:00:00Z')).find(i=>i.id==='notice-drop-sticker');
    assert.ok(it&&it.isNew&&it.limited);assert.equal(it.dropAt,Date.parse('2026-12-31T08:00:00Z'),'dropAt is 00:00 PT on the drop day');
    const later=E.marketItems(rich(5000),g,Date.parse('2027-01-10T20:00:00Z')).find(i=>i.id==='notice-drop-sticker');
    assert.ok(later&&!later.isNew&&later.dropAt===undefined,'after 7 days the item is no longer new and carries no dropAt');
  }finally{E.setDrops(null);}});
test('Market tab has a dot, and the notice code only reads the Market and remembers per device',()=>{
  const html=fs.readFileSync(path.join(ROOT,'public/index.html'),'utf8'),js=fs.readFileSync(path.join(ROOT,'public/app.js'),'utf8');
  assert.match(html,/data-v="market">🛒 Market<span class="dot" id="mkdot" hidden><\/span>/);
  assert.match(js,/New in the Market!/);assert.match(js,/See the Market/);
  const block=js.slice(js.indexOf('// ---------- New Market drop notice'),js.indexOf('// limited-time items: the server sends time left;'));
  assert.ok(block.length>500,'notice block present');
  assert.match(block,/api\('\/api\/market'\)/);
  assert.doesNotMatch(block,/method:'POST'|\/api\/market\/buy|\/api\/answer|\/api\/next/,'the notice never posts');
  assert.match(block,/jane-mk-card:/);assert.match(block,/jane-mk-visit:/);
  assert.match(js,/render\(s\);questDot\(s\);mkDropCheck\(\);/,'checked on app open');});
test('theme looks may carry a safe bgFx background, passed through to the wallet looks',()=>{
  const fx='radial-gradient(circle at 10% 0%,rgba(255,249,196,.55),rgba(255,249,196,0) 32%),linear-gradient(160deg,#142c5e,#0b1d45 50%,#050d24)';
  try{E.setDrops({v:1,items:[{id:'theme-test-fx',kind:'skin',slot:'theme',price:5000,emoji:'🎆',title:'Fx theme',look:{sea:['#1b3a6b','#0c2148','#06122b'],grass:['#7cb342','#2e7d32'],bg:['#142c5e','#0b1d45','#050d24'],bgFx:fx,dark:true},drop:'2026-12-31',until:'2027-01-13'}],retired:{}},Date.parse('2027-01-02T20:00:00Z'));
    const S=rich(9000),now=Date.parse('2027-01-02T20:00:00Z');assert.ok(E.buy(S,g,{pid:'fx-pid-1',item:'theme-test-fx'},now).ok);assert.ok(E.equip(S,g,'theme','theme-test-fx').ok);
    assert.equal(E.walletState(S,g,now).looks.theme.bgFx,fx);
  }finally{E.setDrops(null);}
  const js=fs.readFileSync(path.join(ROOT,'public/app.js'),'utf8');assert.match(js,/TL\.bgFx/,'the app paints bgFx');});
