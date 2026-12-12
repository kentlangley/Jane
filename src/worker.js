import * as E from './engine.js';import * as PR from './parent.js';import {VERSION} from './version.js';import * as PF from './profiles.js';import * as FBK from './feedback.js';import * as Sync from './sync.js';
let G=null;
async function graph(env){if(!G){const r=await env.ASSETS.fetch(new Request('https://assets.local/tax.json'));G=E.graph(await r.json());}return G;}
export const ptDate=(ms=Date.now())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));
// Every JSON response goes through J, which fills in the learner's name ({name} placeholder, see engine.configure).
const J0=(o,s=200,name=E.learner().name,h={})=>new Response(E.withName(JSON.stringify(o),JSON.stringify(name).slice(1,-1)),{status:s,headers:{'content-type':'application/json','cache-control':'no-store',...h}});
// Sandbox (for testing/screenshots without touching the learner's real progress): open /api/sandbox?on=1 (cookie sbx=1, 24 h),
// POST /api/sandbox/reset {offsetDays} copies the real progress into sandbox:* keys. /api/sandbox?on=0 leaves it.
// Learner profiles (plans/archive/learner-profiles.md): every per-learner key goes through LK (learner prefix) or K (sandbox + prefix).
// The primary learner's prefix is "" (the original keys). Engine settings are module-global, so cfg() re-applies this
// request's learner after every await, and responses fill {name} from the per-request NM.
export default{async fetch(req,env){E.configure(env);const u=new URL(req.url),P=u.pathname,KV=env.JANE_KV;
 const sbxQ=u.searchParams.get('sandbox'),sbx=sbxQ!=null?sbxQ==='1':/(?:^|;\s*)sbx=1/.test(req.headers.get('cookie')||'');
 const needsLearner=P.startsWith('/api/')||P==='/parent';
 const REG=needsLearner?PF.registry(await KV.get('profiles','json'),env):null;
 const SEL=REG?PF.select(REG,{query:u.searchParams.get('learner'),cookie:PF.cookieOf(req,'jl')}):null,LR=SEL?.l,pfx=LR?.prefix||'';
 const LENV=REG?PF.settings(REG,LR,env):env;const cfg=()=>E.configure(LENV);cfg();const NM=E.learner().name;const J=(o,s=200,h)=>J0(o,s,NM,h);
 const LK=k=>pfx+k,K=k=>(sbx?'sandbox:':'')+pfx+k;
 if(P==='/healthz')return new Response(JSON.stringify({ok:true,version:VERSION}),{headers:{'content-type':'application/json','cache-control':'no-store'}});
 if(!P.startsWith('/api/')&&P!=='/parent'){const r=await env.ASSETS.fetch(req);if(sbxQ==null)return r;const h=new Headers(r.headers);h.append('set-cookie',`sbx=${sbxQ==='1'?1:0}; Path=/; SameSite=Lax${sbxQ==='1'?'':'; Max-Age=0'}`);return new Response(r.body,{status:r.status,headers:h});}
 // ---- profiles (plans/archive/learner-profiles.md Slice 2): picker, PIN, remembered device ----
 const ck=(n,v,age)=>`${n}=${encodeURIComponent(v)}; Path=/; SameSite=Lax; HttpOnly; Max-Age=${age}`;
 const JC=(o,s,cookies)=>{const h=new Headers({'content-type':'application/json','cache-control':'no-store'});for(const c of cookies||[])h.append('set-cookie',c);return new Response(JSON.stringify(o),{status:s,headers:h});};
 if(P==='/api/profiles'){const rem=PF.byId(REG,PF.cookieOf(req,'jl')||''),cur=rem&&await PF.unlocked(req,rem)?rem.id:null;
   return JC({learners:REG.learners.map(PF.publicProfile),primary:REG.primary,current:cur,picker:!cur&&(REG.learners.length>1||REG.learners.some(l=>l.pin))},200);}
 if(P==='/api/profiles/select'&&req.method==='POST'){const b=await req.json().catch(()=>({}));const l=PF.byId(REG,String(b.id||''));if(!l)return JC({error:'unknown player'},404);
   if(l.pin&&!await PF.checkPin(l,String(b.pin??''))){await new Promise(r=>setTimeout(r,1000));return JC({error:"That PIN doesn't match. Try again!",needPin:true},403);}
   const c=[ck('jl',l.id,31536000)];if(l.pin)c.push(ck('jlp_'+l.id,await PF.pinToken(l),31536000));return JC({ok:true,profile:PF.publicProfile(l)},200,c);}
 if(P==='/api/profiles/forget'&&req.method==='POST')return JC({ok:true},200,[ck('jl','',0)]);
 // parent: add a learner, change avatar/PIN/interests (Slice 3). Optional PARENT_PIN secret guards these writes.
 if(P.startsWith('/api/parent/profiles')&&req.method==='POST'){const b=await req.json().catch(()=>({}));
   if(env.PARENT_PIN&&String(b.parentPin||'')!==String(env.PARENT_PIN))return JC({error:'Parent PIN needed',needParentPin:true},403);
   const R={v:1,primary:REG.primary,learners:REG.learners.map(l=>({...l}))};const txt=(v,n)=>String(v??'').replace(/[<>]/g,'').trim().slice(0,n);
   const ints=v=>(Array.isArray(v)?v:String(v??'').split(',')).map(x=>txt(x,30)).filter(Boolean).slice(0,8);
   if(P==='/api/parent/profiles'){const name=txt(b.name,30),grade=txt(b.grade,20);if(!name||!grade)return JC({error:'name and grade are required'},400);
     if(R.learners.length>=8)return JC({error:'8 learners at most'},400);let id=PF.slug(name)||'learner';for(let i=2;PF.byId(R,id);i++)id=`${(PF.slug(name)||'learner').slice(0,20)}-${i}`;
     const l={id,name,grade,interests:ints(b.interests),avatar:PF.AVATARS.includes(b.avatar)?b.avatar:PF.DEFAULT_AVATAR,pin:null,prefix:PF.prefixFor(id),created:Date.now()};
     if(b.age!=null&&b.age!==''){const a=parseFloat(b.age);if(!(a>=4&&a<=18))return JC({error:'age 4-18'},400);l.age=a;}
     if(b.pin!=null&&b.pin!==''){if(!PF.PIN_RE.test(String(b.pin)))return JC({error:'PIN = 4 digits'},400);l.pin=await PF.makePin(String(b.pin));}
     R.learners.push(l);await KV.put('profiles',JSON.stringify(R));return JC({ok:true,profile:PF.publicProfile(l)},200);}
   if(P==='/api/parent/profiles/update'){const l=PF.byId(R,String(b.id||''));if(!l)return JC({error:'unknown learner'},404);
     if(b.avatar!=null){if(!PF.AVATARS.includes(b.avatar))return JC({error:'pick one of the avatars'},400);l.avatar=b.avatar;}
     if('pin' in b){if(b.pin===null||b.pin==='')l.pin=null;else if(PF.PIN_RE.test(String(b.pin)))l.pin=await PF.makePin(String(b.pin));else return JC({error:'PIN = 4 digits'},400);}
     if(b.interests!=null)l.interests=ints(b.interests);
     if(l.id!==R.primary){if(b.name!=null&&txt(b.name,30))l.name=txt(b.name,30);if(b.grade!=null&&txt(b.grade,20))l.grade=txt(b.grade,20);
     if('age' in b){if(b.age===null||b.age==='')delete l.age;else{const a=parseFloat(b.age);if(!(a>=4&&a<=18))return JC({error:'age 4-18'},400);l.age=a;}}}
     await KV.put('profiles',JSON.stringify(R));return JC({ok:true,profile:PF.publicProfile(l)},200);}
   return JC({error:'not found'},404);}
 // a PIN-protected learner needs the PIN cookie for the kid APIs (the parent view is separate)
 if(P.startsWith('/api/')&&LR.pin&&!await PF.unlocked(req,LR))return JC({error:'Enter your PIN to play',needPin:true,learner:LR.id},401);
 cfg();
 const g=await graph(env);
 if(P==='/api/sandbox'){const on=u.searchParams.get('on')!=='0';return new Response(null,{status:302,headers:{location:'/','set-cookie':`sbx=${on?1:0}; Path=/; SameSite=Lax${on?'; Max-Age=86400':'; Max-Age=0'}`}});}
 if(sbx&&P==='/api/sandbox/reset'&&req.method==='POST'){const b=await req.json().catch(()=>({}));await KV.put(K('progress'),(await KV.get(LK('progress')))||'null');await KV.put(K('debug:clockOffsetDays'),String(+b.offsetDays||0));return J({ok:true,sandbox:true,offsetDays:+b.offsetDays||0});}
 const off=+(await KV.get(K('debug:clockOffsetDays')))||0;const now=Date.now()+off*864e5,today=ptDate(now);
 // published Market drops (publish-market.mjs, shared by every learner); a bad or missing record leaves the built-in catalog
 {let d=null;try{d=await KV.get('market:drops','json');}catch{}E.setDrops(d,now);cfg();}
 const raw=await KV.get(K('progress'),'json');const FB=await KV.get(K('feedback'),'json');cfg();let S=E.migrate(raw,g);const migrated=raw&&raw.v!==2;
 const S0=JSON.stringify(S);
 // ---- quests (v0.5): ONE current quest (E.questLineup). A newer quest pack waits hidden until the current one is finished.
 const todayPack=await KV.get(LK('lessons:')+today,'json');const PC={[today]:todayPack};
 const ld=[];{let cur;do{const l=await KV.list({prefix:LK('lessons:'),cursor:cur});ld.push(...l.keys.map(k=>k.name.slice(LK('lessons:').length)));cur=l.list_complete?null:l.cursor;}while(cur);}
 const recent=ld.filter(d=>d<=today).sort().slice(-30);await Promise.all(recent.filter(d=>!(d in PC)).map(async d=>PC[d]=await KV.get(LK('lessons:')+d,'json')));
 const qrec=d=>S.quests?.[d]||{};const LU=()=>E.questLineup(S,Object.fromEntries(recent.map(d=>[d,PC[d]])),today);
 const withBoost=async p=>{if(!p?.quest)return p;const b=await KV.get(LK('boost:')+p.date,'json');return b?E.applyBoost(p,b):p;};
 const choosePack=async()=>{const d=LU().current;return d?withBoost(PC[d]):todayPack;};
 let pack=await choosePack();cfg();
 if(P!=='/parent'&&P!=='/api/feedback')E.clearStalePlay(S,now);
 E.refresh(S,g,pack,now);
 // Points Market picks: a newer quest pack that declares "honors" marks the learner's pick used (LESSONS.md "Market choices")
 const honored=E.honorChoices(S,Object.fromEntries(recent.map(d=>[d,PC[d]])),now);
 const body=req.method==='POST'?await req.json().catch(()=>({})):{};cfg();let out,ev=[];for(const h of honored)ev.push({event:'choiceHonored',...h});
 let finaleJust=false;
 const pub=()=>{const fin=E.syncFinale(S,g,now);if(fin.justUnlocked){finaleJust=true;ev.push({event:'finaleUnlocked',at:fin.revealedAt});}
   const sm=E.summary(S,g,now);delete sm.codes;return{name:E.learner().name,learner:E.learner(),points:S.points,stars:S.stars,streak:S.streak,bestStreak:S.bestStreak,solved:S.solved,medals:(S.medals||[]).slice(-4).reverse().map(m=>E.medalInfo(m,g)).filter(Boolean),medalCount:E.trophies(S,g).medals.filter(m=>m.tier!=='quest').length,
   placement:{done:S.placement.done,asked:S.placement.asked},progress:sm,pack:pack?{date:pack.date,title:pack.title}:null,item:E.publicItem(S.current,g,S,now),clockOffsetDays:off||undefined,sandbox:sbx||undefined,
   quest:pack?.quest?E.questInfo(S,g,pack):null,newQuest:(()=>{const L=LU();return L.newQuest&&pack?.date===L.current;})(),
   quests:(()=>{const L=LU();return{current:L.current,nextUp:L.queued.length>0,boost:pack?.boost||null};})(),
   terms:pack?.terms||null,mini:S.mini?{topicId:S.mini.topicId,subject:S.mini.ret}:null,
   campaign:E.campaignState(S,g,E.finaleState(S,Object.fromEntries(recent.map(d=>[d,PC[d]])))),wallet:E.walletState(S,g,now),days:E.dayStreak(S,now),finaleReveal:finaleJust||undefined,feedback:(f=>({pending:f.pending,questions:f.questions}))(FBK.feedbackState(FB,S,today)),profile:{id:LR.id,avatar:LR.avatar||PF.DEFAULT_AVATAR,count:REG.learners.length},rev:S.rev||0};};
 const questCheck=r=>{const m=E.completeQuest(S,g,pack,now);if(m){r.questDone=m;ev.push({event:'questDone',date:pack.date,quest:m.title});}};
 // Stale KV snapshot or itemId mismatch: never grade, never persist this in-memory copy (#135).
 const rejectWrite=(bindItem)=>{const g=Sync.writeGuard(S,{rev:body.rev,itemId:bindItem?body.itemId:undefined});if(!g)return null;
  const o={...g,error:g.stale?'stale':'mismatch'};if(!g.stale)o.state=pub();return J(o);};
 if(P==='/parent'){ // read-only: returns before any KV write
   const ds=[...Array(14)].map((_,i)=>ptDate(now-(13-i)*864e5));const logs={};await Promise.all(ds.map(async d=>logs[d]=(await KV.get(K('log:'+d),'json'))||[]));
   const qp={};for(const d of recent)if(PC[d]?.quest)qp[d]=PC[d];const boosts={};await Promise.all(Object.keys(qp).map(async d=>boosts[d]=await KV.get(LK('boost:')+d,'json')));
   const tomorrowPack=await KV.get(LK('lessons:')+ptDate(now+864e5),'json');cfg();
   const kids=await Promise.all(REG.learners.map(async l=>[l,l.id===LR.id?S:await KV.get(l.prefix+'progress','json')]));cfg();
   const prim=LR.id===REG.primary,actual=prim?{grade:env.LEARNER_GRADE||LR.grade||'',age:env.LEARNER_AGE??LR.age}:{grade:LR.grade||'',age:LR.age};
   const data=PR.parentData({S,g,now,today,logs,packs:qp,tomorrowPack,boosts,actual});data.sandbox=sbx||undefined;
   data.feedback={...FBK.feedbackState(FB,S,today),every:FBK.EVERY,entries:FBK.feedbackList(FB)};
   data.profiles={current:LR.id,primary:REG.primary,avatars:PF.AVATARS,parentPin:!!env.PARENT_PIN,learners:kids.map(([l,x])=>({...PF.publicProfile(l),grade:l.id===REG.primary?(env.LEARNER_GRADE||l.grade||''):l.grade,age:l.id===REG.primary?(env.LEARNER_AGE??l.age):l.age,interests:l.interests||[],primary:l.id===REG.primary,...PR.kidStats(x&&E.migrate(JSON.parse(JSON.stringify(x)),g),g,now)}))};
   return new Response(PR.parentShell(data),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}});}
 // "Help shape Jane" check-in (src/feedback.js): writes ONLY the feedback key, returns before the progress write below
 if(P==='/api/feedback'&&req.method==='POST'){const x=FBK.feedbackApply(FB,S,body,{now,today,questTitle:d=>PC[d]?.quest?.title||PC[d]?.title||null});if(x.error)return J({error:x.error},400);
   await KV.put(K('feedback'),JSON.stringify(x.F));return J({ok:true,skipped:!!x.skipped,saved:!!x.entry,feedback:(f=>({pending:f.pending,questions:f.questions}))(FBK.feedbackState(x.F,S,today))});}
 if(P==='/api/state'){if(!S.current)E.next(S,g,pack,now);out=pub();}
 else if(P==='/api/trophies'){out=E.trophies(S,g);}
 else if(P==='/api/map'){const sm=E.summary(S,g,now);out={codes:sm.codes,focus:S.focus,current:S.current?.topicId,progress:{...sm,codes:undefined}};}
 else if(P==='/api/answer'&&req.method==='POST'){if(!S.current)return J({error:'no item',jane:'Pick what to do next after your quest — then answer! 🙌'},409);const blocked=rejectWrite(true);if(blocked)return blocked;
   const x=E.submit(S,g,body.answer??'',now);ev=x.ev;if(x.r.medal)x.r.medal=E.medalInfo(x.r.medal,g);
   if(x.r.done){const md=E.miniAfter(S,g,pack,now,x.r);if(md){x.r.miniDone=md;x.r.map=E.mapPayload(S,g,now);x.r.askChoice=false;}questCheck(x.r);// Hold next item until post-quest celebrate (#106): a late/double answer must not grade against free-play/review.
   if(!S.current&&!x.r.askChoice&&!x.r.questDone)E.next(S,g,pack,now);}out={...x.r,state:pub()};}
 else if(P==='/api/stuck'&&req.method==='POST'){if(!S.current)return J({error:'no item'},409);const blocked=rejectWrite(true);if(blocked)return blocked;const x=E.stuck(S,g,now);if(x.error)return J(x,400);ev=x.ev;out={...x.r,state:pub()};}
 else if(P==='/api/skip'&&req.method==='POST'){if(!S.current)return J({error:'no item'},409);const blocked=rejectWrite(true);if(blocked)return blocked;const x=E.skip(S,g,pack,now);if(x.error)return J(x,400);ev=x.ev;
   const md=E.miniAfter(S,g,pack,now,x.r);if(md){x.r.miniDone=md;x.r.map=E.mapPayload(S,g,now);}questCheck(x.r);if(!S.current&&!x.r.questDone)E.next(S,g,pack,now);out={...x.r,state:pub()};}
 else if(P==='/api/explore'&&req.method==='POST'){const blocked=rejectWrite(false);if(blocked)return blocked;if(!g.byId[body.topicId])return J({error:'unknown topic'},400);const it=E.startMini(S,g,body.topicId,pack,now,{continue:!!body.continue});if(it.error)return J(it,400);out=pub();}
 else if(P==='/api/mini/quit'&&req.method==='POST'){const blocked=rejectWrite(false);if(blocked)return blocked;if(S.mini){S.mini=null;S.current=S.miniHold||null;S.miniHold=null;}E.clearGrind(S);if(!S.current)E.next(S,g,pack,now);out=pub();}
 else if(P==='/api/reinforce'&&req.method==='POST'){const blocked=rejectWrite(false);if(blocked)return blocked;const x=E.startReinforce(S,g,body.topicIds||[],now);if(x.error)return J(x,400);if(!S.current)E.next(S,g,pack,now);out=pub();}
 else if(P==='/api/quest/start'&&req.method==='POST'){const blocked=rejectWrite(false);if(blocked)return blocked;const d=body.date||LU().current||today;const qp=PC[d];
   if(qp?.quest&&!qrec(d).done){if(d!==LU().current)return J({error:'Finish your quest to unlock the next one! 🗝️',queued:true},409);
     S.quests??={};const q=S.quests[d]??={};q.started??=now;S.questFocus=d;pack=await withBoost(qp);cfg();if(!S.mini&&S.current&&!String(S.current.packKey||'').startsWith(d+':'))S.current=null;}
   if(!S.current)E.next(S,g,pack,now);out=pub();}
 else if(P==='/api/term'&&req.method==='POST'){const t=String(body.term||'').slice(0,60);if(t)ev.push({event:'term',term:t,topicId:S.current?.topicId,topic:g.byId[S.current?.topicId]?.name});out={ok:true};}
 else if(P==='/api/quests'){
   const L=LU(),fin=await Promise.all(L.finished.map(d=>withBoost(PC[d])));cfg();
   // the queued quests stay a secret ("Next up: ???"): only whether one is waiting goes out
   out={today,current:pack?{...E.questInfo(S,g,pack),today:pack.date===today,boost:pack.boost||null}:null,nextUp:L.queued.length>0,finished:fin.filter(Boolean).map(p=>E.questInfo(S,g,p))};}
 else if(P==='/api/next'&&req.method==='POST'){const blocked=rejectWrite(false);if(blocked)return blocked;if(!S.current)E.next(S,g,pack,now);out=pub();}
 else if(P==='/api/skipbonus'&&req.method==='POST'){const blocked=rejectWrite(true);if(blocked)return blocked;S.current=null;E.next(S,g,pack,now);out=pub();}
 else if(P==='/api/choice'&&req.method==='POST'){const blocked=rejectWrite(false);if(blocked)return blocked;const r=E.choose(S,g,body.choice,pack,now);E.next(S,g,pack,now);out={...r,state:pub()};}
 // Points Market (plans/archive/points-market.md): balance = earned − spent, server-side; idempotent by purchase id
 else if(P==='/api/market'){out={wallet:E.walletState(S,g,now),items:E.marketItems(S,g,now),prove:E.proveOffers(S,g,now),path:{offers:E.pathOffers(S,g,now),themes:E.QUEST_THEMES},hidden:E.hiddenCount(S,g)};}
 else if((P==='/api/market/buy'||P==='/api/market/prove')&&req.method==='POST'){const blocked=rejectWrite(false);if(blocked)return blocked;const x=P==='/api/market/prove'?E.buy(S,g,{pid:body.pid,item:'prove-it',meta:{topicId:body.topicId}},now):E.buy(S,g,{pid:body.pid,item:String(body.item||''),meta:body.meta},now);if(x.error)return J(x,400);
   if(!x.already)ev.push({event:'purchase',pid:x.row.id,item:x.row.item,kind:x.row.kind,price:x.row.price,meta:x.row.meta});out={...x,wallet:E.walletState(S,g,now),items:E.marketItems(S,g,now),prove:E.proveOffers(S,g,now),path:{offers:E.pathOffers(S,g,now),themes:E.QUEST_THEMES},state:pub()};}
 else if(P==='/api/whisper'&&req.method==='POST'){const blocked=rejectWrite(true);if(blocked)return blocked;const x=E.whisper(S,g,now);if(x.error)return J(x,400);if(x.ev)ev.push(...x.ev);out={ok:true,already:x.already,whisper:x.whisper,tokens:x.tokens,state:pub()};}
 else if(P==='/api/market/equip'&&req.method==='POST'){const blocked=rejectWrite(false);if(blocked)return blocked;const x=E.equip(S,g,String(body.slot||''),body.item?String(body.item):null);if(x.error)return J(x,400);out={...x,wallet:E.walletState(S,g,now),items:E.marketItems(S,g,now),prove:E.proveOffers(S,g,now),path:{offers:E.pathOffers(S,g,now),themes:E.QUEST_THEMES},state:pub()};}
 else return J({error:'not found'},404);
 E.snapDay(S,today);
 if(migrated&&raw?.topics&&!sbx){/* keep a copy of the pre-v2 record */await KV.put(LK('progress:v1-backup'),JSON.stringify(raw));}
 if(JSON.stringify(S)!==S0){S.rev=(S.rev||0)+1;if(out){if(out.state)out.state.rev=S.rev;if('rev' in out)out.rev=S.rev;}await KV.put(K('progress'),JSON.stringify(S));}
 if(ev.length){const k=K('log:'+today);const log=(await KV.get(k,'json'))||[];const ts=new Date(now).toISOString();log.push(...ev.map(e=>({ts,...e})));await KV.put(k,JSON.stringify(log));}
 return J(out);}};
