// Points Market catalog (plans/archive/market-economy.md). Cosmetic rows (skins, stickers, titles) live in data/market/catalog.json
// so new items ship as data. build.mjs runs checkCatalog on it, and the engine skips any row that fails checkRow.
// Windows: a row may carry "drop" (first moment on sale) and "until" (last day on sale). Each is a Pacific date
// (YYYY-MM-DD: drop starts at 00:00 PT that day, until runs through the end of that PT day) or an ISO timestamp with an
// offset. No "until" = permanent. After "until" an item is gone for good for anyone who does not own it; owners keep it.
import CATALOG from '../data/market/catalog.json' with {type:'json'};
export const CATALOG_KINDS=['skin','sticker','title'];
export const CATALOG_SLOTS=['ship','avatar','boss','theme'];
export const PRICE_RANGE={skin:[300,5000],sticker:[25,400],title:[400,800]};
export const NEW_DAYS=7;
const HOUR=36e5,DAY=864e5;
const DATE=/^\d{4}-\d{2}-\d{2}$/,ISO=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/,ID=/^[a-z0-9][a-z0-9-]{2,47}$/;
// 00:00 Pacific on a YYYY-MM-DD date, as epoch ms (DST-safe: read the Pacific hour at noon UTC that day)
export function ptStart(d){const noon=Date.parse(d+'T12:00:00Z');if(isNaN(noon))return NaN;
  const h=+new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',hour12:false}).format(new Date(noon));return Date.parse(d+'T00:00:00Z')+(12-h)*HOUR;}
const nextDay=d=>new Date(Date.parse(d+'T12:00:00Z')+DAY).toISOString().slice(0,10);
// "drop" / "until" to epoch ms (until is exclusive: the first moment the item is gone)
export function whenMs(v,end){if(v==null)return null;v=String(v);
  if(DATE.test(v)){const t=Date.parse(v+'T12:00:00Z');if(isNaN(t)||new Date(t).toISOString().slice(0,10)!==v)return NaN;return ptStart(end?nextDay(v):v);}
  return ISO.test(v)?Date.parse(v):NaN;}
export function windowOf(row){return{from:whenMs(row?.drop,false),to:whenMs(row?.until,true)};}
export const isGone=(row,now)=>{const {to}=windowOf(row);return to!=null&&now>=to;};
export const notYet=(row,now)=>{const {from}=windowOf(row);return from!=null&&now<from;};
// one row: an error string, or null when it is fine
export function checkRow(r,{reserved=[]}={}){if(!r||typeof r!=='object'||Array.isArray(r))return 'row must be an object';
  if(!ID.test(String(r.id||'')))return 'id must be 3 to 48 lowercase letters, digits or hyphens';const P=r.id+':';
  if(reserved.includes(r.id))return P+' id is taken by a built-in Market item';
  if(!CATALOG_KINDS.includes(r.kind))return P+' kind must be one of '+CATALOG_KINDS.join(', ');
  if(typeof r.title!=='string'||!r.title.trim())return P+' needs a title';
  if(r.kind!=='title'&&(typeof r.emoji!=='string'||!r.emoji.trim()))return P+' needs an emoji';
  if(r.note!=null&&typeof r.note!=='string')return P+' note must be a string';
  if(r.kind==='skin'){if(!CATALOG_SLOTS.includes(r.slot))return P+' skin slot must be one of '+CATALOG_SLOTS.join(', ');if(!r.look||typeof r.look!=='object'||Array.isArray(r.look))return P+' skin needs a look';}
  else if(r.slot!=null)return P+' only skins have a slot';
  if(r.chest!=null&&(r.chest!==true||r.kind!=='skin'||r.price!==0))return P+' chest rows are skins with price 0';
  if(!r.chest){const [lo,hi]=PRICE_RANGE[r.kind];if(!Number.isInteger(r.price)||r.price<lo||r.price>hi)return P+' '+r.kind+' price must be a whole number from '+lo+' to '+hi;}
  const {from,to}=windowOf(r);if(Number.isNaN(from))return P+' drop must be YYYY-MM-DD (Pacific) or an ISO time with an offset';
  if(Number.isNaN(to))return P+' until must be YYYY-MM-DD (Pacific) or an ISO time with an offset';
  if(from!=null&&to!=null&&to<=from)return P+' until must be after drop';
  if(r.chest&&(r.drop!=null||r.until!=null))return P+' chest rows have no window';
  return null;}
// a whole list: every row error plus duplicate ids
export function checkCatalog(rows,opt){if(!Array.isArray(rows))return['items must be a list'];const errs=[],seen=new Set();
  for(const r of rows){const e=checkRow(r,opt);if(e)errs.push(e);if(r?.id){if(seen.has(r.id))errs.push(r.id+': duplicate id');seen.add(r.id);}}return errs;}
// the shipped rows that pass (a bad row is skipped, never crashes the Market)
export const catalogRows=()=>(CATALOG.items||[]).filter(r=>!checkRow(r));
export const rawCatalog=()=>CATALOG;
// countdown text for a card: "Ends in 4d 6h", or "Last day" inside the final 24 hours
export function endsLabel(ms){if(!(ms>0))return 'Gone';if(ms<DAY)return 'Last day';return 'Ends in '+Math.floor(ms/DAY)+'d '+Math.floor(ms%DAY/HOUR)+'h';}
