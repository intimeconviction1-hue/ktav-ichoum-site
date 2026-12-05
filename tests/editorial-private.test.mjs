import test from 'node:test';
import assert from 'node:assert/strict';
import {authorized,selectCandidates,makeHandler} from '../api/editorial-private.js';
const secret='test-only-not-a-real-secret-123456789';
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(x){this.body=x;return this}});
const sample=Array.from({length:6},(_,i)=>({qualifie:true,title:'Titre '+i,link:'https://example.org/'+i,source:'Test'}));
test('auth fails closed without configured secret',()=>assert.equal(authorized('Bearer '+secret,undefined),false));
test('wrong bearer rejected',()=>assert.equal(authorized('Bearer wrong',secret),false));
test('valid bearer accepted',()=>assert.equal(authorized('Bearer '+secret,secret),true));
test('select at most five, exclude unsafe and duplicate links',()=>{const a=selectCandidates([{...sample[0],qualifie:false},{...sample[0],link:'http://example.org'},{...sample[0],link:'https://example.org/0?utm_source=x'},...sample]);assert.equal(a.length,5);assert.equal(new Set(a.map(x=>x.url)).size,5);assert.ok(a.every(x=>!x.publicationAllowed));});
test('anonymous request cannot read or write storage',async()=>{const h=makeHandler({secret:()=>secret,storage:{read(){throw Error('must not read')},write(){throw Error('must not write')}},collect(){throw Error('must not collect')}});for(const method of ['GET','POST']){const r=response();await h({method,headers:{}},r);assert.equal(r.code,401);assert.equal(r.headers['Cache-Control'],'private, no-store');}});
test('authenticated mock storage roundtrip',async()=>{let data;const h=makeHandler({secret:()=>secret,storage:{write(x){data=x},read(){return data}},collect:()=>selectCandidates(sample)});const headers={authorization:'Bearer '+secret};let r=response();await h({method:'POST',headers},r);assert.equal(r.body.stored,5);r=response();await h({method:'GET',headers},r);assert.equal(r.body.candidates.length,5);assert.equal(r.body.publicationAllowed,false);});
test('storage failure does not leak secret or internal error',async()=>{const h=makeHandler({secret:()=>secret,storage:{read(){throw Error(secret)}},collect:()=>[]});const r=response();await h({method:'GET',headers:{authorization:'Bearer '+secret}},r);assert.equal(r.code,503);assert.ok(!JSON.stringify(r.body).includes(secret));});

test('entertainment candidates excluded',()=>assert.equal(selectCandidates([{...sample[0],link:'https://example.org/forreal/localy/123'}]).length,0));
test('same-day Nazareth shooting reports grouped conservatively',()=>{const pubDate='2026-12-05T15:00:00Z';const items=[{...sample[0],pubDate,title:'Fusillade contre un véhicule près de Nazareth'},{...sample[1],pubDate,title:'Cinq blessés dans une fusillade à Afula'},{...sample[2],pubDate,title:'Procès pour fraude'}];assert.equal(selectCandidates(items).length,2);});
test('failed readback prevents success response',async()=>{const h=makeHandler({secret:()=>secret,storage:{write(){},read(){return null}},collect:()=>selectCandidates(sample)});const r=response();await h({method:'POST',headers:{authorization:'Bearer '+secret}},r);assert.equal(r.code,503);});

test('Hebrew and English incident reports share one cluster',()=>{const pubDate='2026-12-05T15:00:00Z';assert.equal(selectCandidates([{...sample[0],pubDate,title:'ירי על רכב ליד נצרת'},{...sample[1],pubDate,title:'Shooting at a vehicle near Nazareth'}]).length,1);});
test('smoke route requires authentication and invokes isolated recipe',async()=>{let calls=0;const h=makeHandler({secret:()=>secret,storage:{},collect:()=>[],smoke:async()=>{calls++;return {stored:5,readback:5,synthetic:true}}});let r=response();await h({method:'POST',query:{action:'smoke'},headers:{}},r);assert.equal(r.code,401);assert.equal(calls,0);r=response();await h({method:'POST',query:{action:'smoke'},headers:{authorization:'Bearer '+secret}},r);assert.equal(r.code,200);assert.equal(calls,1);assert.equal(r.body.readback,5);});
