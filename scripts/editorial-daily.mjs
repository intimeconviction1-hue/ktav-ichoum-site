import {writeFile,readFile} from 'node:fs/promises';
const site='https://ktavichoum.vercel.app';
const registry=JSON.parse(await readFile('editorial/registre-affaires.json','utf8'));
const known=new Set(registry.cases.flatMap(x=>x.sources||[]));
const norm=s=>{const u=new URL(s);u.hash='';for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid$|gclid$)/i.test(k))u.searchParams.delete(k);return u.href;};
const seen=new Set([...known].map(norm));
const response=await fetch(site+'/api/feed?debug=1',{signal:AbortSignal.timeout(60000)});
if(!response.ok)throw Error('Radar HTTP '+response.status);
const feed=await response.json();
if(!feed.ok||!Array.isArray(feed.fr))throw Error('Radar invalid');
const slots=[];
for(const x of feed.fr){
 if(slots.length===5)break;
 if(x.qualifie!==true||typeof x.link!=='string'||!/^https?:\/\//i.test(x.link))continue;
 const url=norm(x.link);if(seen.has(url))continue;seen.add(url);
 // Do not store titles, identities or URLs in a public CI artifact.
 slots.push({slot:slots.length+1,source:x.source,theme:x.theme,date:x.pubDate,status:'source_to_verify',checks:{primarySource:false,proceduralStage:false,privacy:false,translation:false,originalDraft:false,imageRights:false,editorialApproval:false}});
}
const report={generatedAt:new Date().toISOString(),target:5,candidates:slots.length,missing:5-slots.length,slots,sourceHealth:(feed.debug?.sources||[]).map(x=>({id:x.id,ok:x.ok,received:x.brut,retained:x.retenus})),publicationAllowed:false};
await writeFile('editorial-readiness.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({candidates:report.candidates,missing:report.missing,sourceHealth:report.sourceHealth}));
if(!report.sourceHealth.some(x=>x.ok))process.exitCode=1;
