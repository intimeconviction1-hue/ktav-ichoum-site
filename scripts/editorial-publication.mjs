import {createHash} from 'node:crypto';
const required=['sources','facts','privacy','presumption','originality','rights','approval'];
export function preparePublication(draft){
 if(!draft||draft.status!=='ready_for_publication'||!Number.isSafeInteger(draft.revision)||!required.every(x=>draft.checks?.includes(x)))throw Error('Unapproved draft');
 for(const k of ['headline','body','evidence','rights'])if(typeof draft[k]!=='string'||!draft[k].trim())throw Error('Incomplete draft');
 const source=new URL(draft.candidate.url);if(source.protocol!=='https:'||source.username||source.password)throw Error('Invalid source');
 const hash=createHash('sha256').update(JSON.stringify(draft)).digest('hex');
 return {schema:1,id:draft.id,revision:draft.revision,hash,headline:draft.headline,body:draft.body,source:source.href,stage:draft.stage,image:draft.image,rights:draft.rights,status:'awaiting_github_review',publicationAllowed:false};
}
