import { randomUUID } from 'node:crypto';
import { put,get,del } from '@vercel/blob';
export async function testBlob(){
 const path='editorial/recette/'+randomUUID()+'.json';
 const payload={candidates:Array.from({length:5},(_,i)=>({slot:i+1,synthetic:true,publicationAllowed:false}))};
 let blob;
 try{
 blob=await put(path,JSON.stringify(payload),{access:'private',addRandomSuffix:false,contentType:'application/json'});
 const result=await get(path,{access:'private',useCache:false});
 if(!result||result.statusCode!==200)throw Error('readback unavailable');
 const actual=await new Response(result.stream).json();
 if(JSON.stringify(actual)!==JSON.stringify(payload))throw Error('readback mismatch');
 return {stored:5,readback:5,synthetic:true};
 }finally{if(blob)await del(blob.url);}
}
