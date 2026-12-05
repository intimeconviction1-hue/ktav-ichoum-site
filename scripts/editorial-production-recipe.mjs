import { testBlob } from './blob-smoke.mjs';
import { selectCandidates } from '../api/editorial-private.js';
import { put,get } from '@vercel/blob';
import { readFile } from 'node:fs/promises';
if(process.env.VERCEL_ENV==='production'){
 try{
  if(!process.env.BLOB_READ_WRITE_TOKEN||!process.env.EDITORIAL_ACCESS_TOKEN)throw Error('missing server configuration');
  const smoke=await testBlob();
  const response=await fetch('https://ktavichoum.vercel.app/api/feed',{signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error('radar unavailable');
  const feed=await response.json();if(!feed.ok)throw Error('radar unavailable');
  const registry=JSON.parse(await readFile(new URL('../editorial/registre-affaires.json',import.meta.url),'utf8'));
  const known=registry.cases.flatMap(x=>x.sources||[]);
  const candidates=selectCandidates(feed.fr,known);
  const payload={createdAt:new Date().toISOString(),candidates,publicationAllowed:false};
  const pathname='editorial/current.json';
  await put(pathname,JSON.stringify(payload),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json'});
  const result=await get(pathname,{access:'private',useCache:false});
  if(!result||result.statusCode!==200)throw Error('readback unavailable');
  const actual=await new Response(result.stream).json();
  if(JSON.stringify(payload)!==JSON.stringify(actual))throw Error('readback mismatch');
  console.log('EDITORIAL_RECIPE '+JSON.stringify({smoke,stored:candidates.length,readback:actual.candidates.length,publicationAllowed:false}));
 }catch{console.error('EDITORIAL_RECIPE_FAILED');process.exitCode=1;}
}else console.log('EDITORIAL_RECIPE_SKIPPED_NON_PRODUCTION');
