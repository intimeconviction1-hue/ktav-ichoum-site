import {createHash} from 'node:crypto';
import {authorized} from './editorial-private.js';
const stages=['Enquête','Poursuites','Audience','Décision','Appel'];
const checks=['sources','facts','privacy','presumption','originality','rights','approval'];
const hash=s=>createHash('sha256').update(s).digest('hex');
const validId=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export function candidateId(url){return hash(url);}
export function transition(previous,input,candidate){
 if(!candidate||!validId(input.id)||candidateId(candidate.url)!==input.id)throw Error('candidate');
 if(input.action==='save'){
  const fields={};for(const [k,max] of Object.entries({headline:200,body:60000,evidence:20000,rights:5000})){if(typeof input[k]!=='string'||input[k].length>max)throw Error('field');fields[k]=input[k].trim();}
  if(!stages.includes(input.stage)||!['original','licensed'].includes(input.image))throw Error('field');
  return {id:input.id,candidate,...fields,stage:input.stage,image:input.image,status:'draft',checks:[],publicationAllowed:false,updatedAt:new Date().toISOString()};
 }
 if(!previous||previous.id!==input.id)throw Error('missing');
 const actions={legal:{from:'draft',to:'legal_reviewed',required:checks.slice(0,5)},photo:{from:'legal_reviewed',to:'photo_reviewed',required:['rights']},approve:{from:'photo_reviewed',to:'ready_for_publication',required:['approval']}};
 const a=actions[input.action];if(!a||previous.status!==a.from||!Array.isArray(input.checks)||!a.required.every(k=>input.checks.includes(k)))throw Error('transition');
 if(!previous.headline||!previous.body||!previous.evidence||!previous.rights)throw Error('incomplete');
 return {...previous,status:a.to,checks:[...new Set([...previous.checks,...a.required])],publicationAllowed:false,updatedAt:new Date().toISOString()};
}
export function makeDraftHandler({storage,secret=()=>process.env.EDITORIAL_ACCESS_TOKEN}){
 return async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Vary','Authorization');
 if(!authorized(req.headers?.authorization,secret()))return res.status(401).json({error:'Unauthorized'});
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Method not allowed'});
 try{
 const input=req.method==='GET'?req.query:req.body;
 if(!input||!validId(input.id))return res.status(400).json({error:'Invalid dossier'});
 const edition=await storage.read('editorial/current.json');
 const candidate=edition?.candidates?.find(x=>candidateId(x.url)===input.id);
 if(!candidate)return res.status(404).json({error:'Unknown dossier'});
 const path='editorial/drafts/'+input.id+'.json';
 const prev=await storage.read(path);
 if(req.method==='GET')return res.status(200).json({draft:prev||null});
 const revision=prev?.revision??0;if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision!==revision)return res.status(409).json({error:'Revision conflict',revision});
 let next;try{next={...transition(prev,input,candidate),revision:revision+1}}catch{return res.status(409).json({error:'Invalid editorial transition or incomplete evidence'});}
 if(!await storage.compareAndWrite(path,next,prev))return res.status(409).json({error:'Concurrent revision conflict'});const back=await storage.read(path);
 if(JSON.stringify(back)!==JSON.stringify(next))throw Error('readback');
 return res.status(200).json({draft:back});
 }catch{return res.status(503).json({error:'Editorial storage unavailable'});}
 };
}
const storage={async read(path){const {get}=await import('@vercel/blob');const r=await get(path,{access:'private',useCache:false});if(r?.statusCode!==200)return null;const data=await new Response(r.stream).json();if(path.startsWith('editorial/drafts/'))Object.defineProperty(data,'_etag',{value:r.blob?.etag,enumerable:false});return data;},async compareAndWrite(path,data,previous){const {put,BlobPreconditionFailedError,BlobAlreadyExistsError}=await import('@vercel/blob');if(previous&&!previous._etag)throw Error('Missing storage ETag');try{await put(path,JSON.stringify(data),{access:'private',allowOverwrite:!!previous,addRandomSuffix:false,contentType:'application/json',...(previous?{ifMatch:previous._etag}:{})});return true;}catch(e){if((BlobPreconditionFailedError&&e instanceof BlobPreconditionFailedError)||(BlobAlreadyExistsError&&e instanceof BlobAlreadyExistsError)||e?.name==='BlobPreconditionFailedError'||e?.name==='BlobAlreadyExistsError')return false;throw e;}}};
export default makeDraftHandler({storage});
