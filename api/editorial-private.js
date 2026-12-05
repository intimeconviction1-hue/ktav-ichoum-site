import { timingSafeEqual, createHash } from 'node:crypto';
const SITE='https://ktavichoum.vercel.app';
const PATH='editorial/current.json';
const digest=s=>createHash('sha256').update(s).digest();
export function authorized(header,secret){
 return typeof secret==='string'&&secret.length>=32&&typeof header==='string'&&header.startsWith('Bearer ')&&timingSafeEqual(digest(header.slice(7)),digest(secret));
}
export function caseKey(x){
 const t=String(x.title||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const date=String(x.pubDate||'').slice(0,10);
 // A conservative cluster for the documented Nazareth/Aksal incident.
 if(date&&/fusillade|assassinat|tirs|coups de feu|shooting|gunfire|ירי/.test(t)&&/nazareth|aksal|iksal|afoula|afula|נצרת|אכסאל|עפולה/.test(t)&&/vehicule|tunnel|cinq blesses|vehicle|car|five injured|רכב|מנהרה|חמישה פצועים/.test(t))return 'review:nazareth-region:'+date;
 return null;
}
export function selectCandidates(items,known=[]){
 const seen=new Set(known);const cases=new Set();const out=[];
 for(const x of items||[]){
  if(out.length>=5)break;
  if(x.qualifie!==true||typeof x.title!=='string'||!x.title.trim()||typeof x.link!=='string')continue;
  let u;try{u=new URL(x.link);}catch{continue;}
  if(u.protocol!=='https:'||u.username||u.password||/\/(forreal|reality|entertainment|celebs|television)(\/|$)/i.test(u.pathname))continue;
  u.hash='';for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid$|gclid$)/i.test(k))u.searchParams.delete(k);
  if(seen.has(u.href))continue;seen.add(u.href);const key=caseKey(x);if(key&&cases.has(key))continue;if(key)cases.add(key);
  out.push({title:x.title,source:x.source,url:u.href,published:x.pubDate,theme:x.theme,stage:'source_to_verify',publicationAllowed:false});
 }
 return out;
}
export function makeHandler({secret=()=>process.env.EDITORIAL_ACCESS_TOKEN,storage,collect,smoke=async()=>{const {testBlob}=await import('../scripts/blob-smoke.mjs');return testBlob();}}){
 return async function(req,res){
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Vary','Authorization');
  if(!authorized(req.headers?.authorization,secret()))return res.status(401).json({error:'Unauthorized'});
  if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'Method not allowed'});}
  try{
   if(req.method==='GET'){const data=await storage.read();return res.status(data?200:404).json(data||{error:'No edition'});}
   if(req.query?.action==='smoke')return res.status(200).json(await smoke());
   const data={createdAt:new Date().toISOString(),candidates:await collect(),publicationAllowed:false};
   await storage.write(data);const readback=await storage.read();if(JSON.stringify(readback)!==JSON.stringify(data))throw Error('roundtrip mismatch');return res.status(200).json({stored:data.candidates.length,readback:readback.candidates.length,publicationAllowed:false});
  }catch{return res.status(503).json({error:'Editorial service unavailable'});}
 };
}
const storage={
 async write(data){const {put}=await import('@vercel/blob');await put(PATH,JSON.stringify(data),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json'});},
 async read(){const {get}=await import('@vercel/blob');const r=await get(PATH,{access:'private',useCache:false});if(!r||r.statusCode!==200)return null;return new Response(r.stream).json();}
};
async function collect(){const r=await fetch(SITE+'/api/feed',{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error('feed');const j=await r.json();if(!j.ok)throw Error('feed');return selectCandidates(j.fr);}
export default makeHandler({storage,collect});
