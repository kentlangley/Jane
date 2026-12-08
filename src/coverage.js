// Coverage by area (LESSONS.md "Coverage"): an area is a Marble domain. It is "seen" when it has at least 1 graded
// answer in the given logs (not a self-check) or a topic with a direct record and at least 1 correct answer.
// Inferred-only topics don't count. Shared by the export, the validator, Play and the parent report.
import {stateOf,seenAreas} from './engine.js';
export {seenAreas}; // the seen-area rule lives in the engine so Play can use it too
export const AREA_ORDER=['Mathematics','Science']; // untouched areas: math and science first, then the rest
// Same formula as engine.reviewAgeFloor, from the coverage `age` so callers need not configure() first.
export function coverageFloor(age){return age>=4&&age<=18?Math.max(9,Math.floor(age)-3):null;}
const card=t=>({id:t.id,name:t.sn||t.name,age:t.ageRangeStart});
const byAge=age=>(a,b)=>Math.abs(a.ageRangeStart-age)-Math.abs(b.ageRangeStart-age)||a.ageRangeStart-b.ageRangeStart;
// Ready in-band starters first (ageRangeStart >= age − 2). If none (typical when the only ready topics sit below
// the band), fall back to unused topics at or above the review floor, even if a below-floor hard prerequisite is
// unmet, so a quest can open the area at grade level without a below-age detour.
export function pickStarters(topics,S,g,{age,now,starters=3,floor=coverageFloor(age)}={}){
  const ready=topics.filter(t=>t.ageRangeStart>=age-2&&stateOf(S,g,t.id,now)==='ready').sort(byAge(age)).slice(0,starters);
  if(ready.length)return ready.map(card);
  const min=floor==null?age-2:floor,unused=t=>{const s=stateOf(S,g,t.id,now);return s==='ready'||s==='locked';};
  const waived=t=>(g.pre[t.id]||[]).every(e=>!e.h||S.ts?.[e.id]?.st==='mastered'||(g.byId[e.id]?.ageRangeStart??min)<min);
  const cand=topics.filter(t=>unused(t)&&t.ageRangeStart>=min);
  const open=cand.filter(waived),rest=cand.filter(t=>!waived(t));
  return[...open.sort(byAge(age)),...rest.sort(byAge(age))].slice(0,starters).map(card);}
export function coverage(S,g,logs=[],{age=10,now=Date.now(),starters=3,floor=coverageFloor(age)}={}){const seen=seenAreas(S,g,logs);const subj=new Map();
  for(const t of g.topics){const s=subj.get(t.subject)||subj.set(t.subject,{name:t.subject,domains:new Map()}).get(t.subject);
    const d=s.domains.get(t.domain)||s.domains.set(t.domain,{name:t.domain,topics:[]}).get(t.domain);d.topics.push(t);}
  const subjects=[...subj.values()].map(s=>{const domains=[...s.domains.values()].map(d=>{const key=s.name+'|'+d.name,x=seen.get(key);
      const mastered=d.topics.filter(t=>{const r=S.ts?.[t.id];return r&&r.st==='mastered'&&r.how==='direct';}).length;
      const st=x?[]:pickStarters(d.topics,S,g,{age,now,starters,floor});
      return{name:d.name,seen:!!x,answered:x?.answered||0,mastered,topics:d.topics.length,starters:st};});
    return{name:s.name,total:domains.length,seen:domains.filter(d=>d.seen).length,domains};});
  const rank=n=>{const i=AREA_ORDER.indexOf(n);return i<0?AREA_ORDER.length:i;};
  const untouched=subjects.slice().sort((a,b)=>rank(a.name)-rank(b.name)).flatMap(s=>s.domains.filter(d=>!d.seen).map(d=>({subject:s.name,domain:d.name,starters:d.starters})));
  return{subjects,untouched,seen:subjects.reduce((a,s)=>a+s.seen,0),total:subjects.reduce((a,s)=>a+s.total,0)};}
