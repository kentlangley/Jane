// Jane on another topic map, at any path.
// 1. The engine plays a map that has none of Marble's subjects (no pizza starter, placement budgets for any subject).
// 2. The browser app uses relative URLs only, so Jane can be served under a sub-path such as /jane/.
import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import * as E from '../src/engine.js';
const ROOT=path.resolve(import.meta.dirname,'..');
const topic=(id,subject,domain,age,extra={})=>({id,type:'CONCEPTUAL',subject,domain,name:'Topic '+id,description:'d',ageRangeStart:age,ageRangeEnd:age+1,
  evidence:['e'],assessmentPrompt:'a',sn:'Topic '+id,ic:'⭐',tier:'bronze',kq:`Question ${id}?`,ka:'Right',kw:['Wrong one','Wrong two'],self:'Could you explain it?',...extra});
const tax={topics:[topic('x_a','Operating with AI','Basics',10),topic('x_b','Operating with AI','Basics',11),topic('x_c','Selling','Offers',12)],
  deps:[['x_b','x_a',1]],aliases:{},hidden:{regions:[],topics:[]},islands:{'Operating with AI':{x:800,y:500,r:200,e:'🧭',c:'#c2410c'}}};

test('a map with none of Marble\'s subjects plays from the first question',()=>{
  E.configure({LEARNER_NAME:'Pat',LEARNER_AGE:'12'});const g=E.graph(tax),now=Date.now();
  const S=E.migrate(null,g);const it=E.next(S,g,null,now);
  assert.ok(it&&g.byId[it.topicId],'first item comes from this map');
  assert.notEqual(it.q?.includes('pizza'),true,'no pizza starter without the pizza topic');
  const seen=new Set();let x=it;
  for(let n=0;n<8&&x;n++){seen.add(x.topicId);assert.ok(g.byId[x.topicId],'every item is on the map');S.current=null;x=E.next(S,g,null,now+n*1000);}
  assert.ok(seen.size>=1);});

test('the browser app uses no root paths, so Jane runs under a sub-path',()=>{
  const files=['public/index.html','public/about.html','public/app.js','public/parent.js','public/picker.js','src/parent.js'];
  const root=/(?:href|src)="\/(?!\/)|['"`]\/(?:api\/|parent\b|tax\.json|glossary\.json|about\.html|app\.(?:js|css)|vendor\/|fx\.js|picker\.js|trophies\.js)/;
  for(const f of files){const s=fs.readFileSync(path.join(ROOT,f),'utf8');const m=s.match(root);assert.equal(m,null,`${f} has a root path: ${m?.[0]}`);}});

test('tax.json can name its own islands, and then the Map draws only those',()=>{
  // a map that names its islands draws only those (plus spare islets for any subject it left out), never Marble's
  const s=fs.readFileSync(path.join(ROOT,'public/app.js'),'utf8');
  assert.match(s,/if\(TAX\.islands\)\{for\(const k of Object\.keys\(ISL\)\)delete ISL\[k\];Object\.assign\(ISL,TAX\.islands\);\}/);});
