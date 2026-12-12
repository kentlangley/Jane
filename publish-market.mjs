#!/usr/bin/env node
// Publish a limited-time Points Market drop to storage (KV key market:drops), so new cosmetic items reach the Market
// without a code release. Plan: plans/archive/market-economy.md (Slice 4). Rules: data/market/README.md.
// Usage: node publish-market.mjs <drop.json> [--dry-run] [--local]
//   drop.json: {"items":[ ...rows like data/market/catalog.json, each with "drop" and "until" ]} (or a bare list)
// Exit codes: 0 ok (or nothing new), 1 invalid drop (nothing written), 2 usage.
// No re-runs: an id that has ever expired is kept in record.retired and can never be listed, extended or reused.
// Ids never change: a published id can only be republished byte-identical (a no-op). Shared by every learner.
import fs from 'fs';import {kvGet,kvPut,LOCAL} from './lib-cli.mjs';import * as E from './src/engine.js';import {checkRow,windowOf} from './src/market-catalog.js';
const args=process.argv.slice(2),file=args.find(a=>!a.startsWith('--')),dry=args.includes('--dry-run');
if(!file){console.error('Usage: node publish-market.mjs <drop.json> [--dry-run] [--local]');process.exit(2);}
let raw;try{raw=JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){console.error('❌ cannot read '+file+': '+e.message);process.exit(1);}
const rows=Array.isArray(raw)?raw:raw?.items;if(!Array.isArray(rows)||!rows.length){console.error('❌ a drop needs a non-empty "items" list');process.exit(1);}
const now=+(process.env.MARKET_NOW||Date.now());
const rec=E.dropsRecord(kvGet('market:drops'),E.MARKET,now);
const builtIn=E.MARKET.map(d=>d.id),errs=[],add=[],seen=new Set();
for(const r of rows){const id=r?.id,P=(id||'?')+': ';
  const e=checkRow(r,{reserved:builtIn});if(e){errs.push(e);continue;}
  if(seen.has(id)){errs.push(P+'duplicate id in this drop');continue;}seen.add(id);
  if(rec.retired[id]!=null){errs.push(P+'this id expired on '+new Date(rec.retired[id]).toISOString()+'. Once gone, it stays gone: use a new id.');continue;}
  const w=windowOf(r);if(w.from==null||w.to==null){errs.push(P+'a published drop needs both "drop" and "until"');continue;}
  if(w.to<=now){errs.push(P+'"until" is already past');continue;}
  const prev=rec.items.find(x=>x.id===id);
  if(prev){if(JSON.stringify(prev)!==JSON.stringify(r))errs.push(P+'already published with different fields. Ids never change: use a new id.');continue;}
  add.push(r);}
if(errs.length){console.error('❌ drop rejected, nothing written:\n  '+errs.join('\n  '));process.exit(1);}
const next={v:1,items:[...rec.items,...add],retired:rec.retired,updated:new Date(now).toISOString()};
console.log((dry?'✅ dry run: ':'✅ ')+add.length+' new item(s)'+(add.length?': '+add.map(r=>r.id+' ('+r.kind+', '+r.price+', '+r.drop+' to '+r.until+')').join(', '):' (already published)')+'; '+Object.keys(rec.retired).length+' retired id(s); storage: '+(LOCAL?'local':'remote KV')+'.');
if(dry||!add.length&&JSON.stringify(rec.retired)===JSON.stringify(kvGet('market:drops')?.retired||{}))process.exit(0);
kvPut('market:drops',next);console.log('published market:drops');
