import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const site='https://ktavichoum.vercel.app';
const registry=JSON.parse(await readFile('editorial/registre-affaires.json','utf8'));
const get=async path=>{const r=await fetch(site+path,{signal:AbortSignal.timeout(20000),redirect:'error'});assert.equal(r.status,200,path);return r;};
const sitemap=await get('/news-sitemap.xml');
assert.match(sitemap.headers.get('content-type')||'',/xml/i);
const xml=await sitemap.text();
assert.match(xml,/<urlset\b/);assert.match(xml,/<\/urlset>/);
const entries=[...xml.matchAll(/<news:publication_date>([^<]+)<\/news:publication_date>/g)];
for(const [,date] of entries){const t=Date.parse(date);assert.ok(Number.isFinite(t)&&t<=Date.now()&&t>=Date.now()-48*3600000);}
const robots=await(await get('/robots.txt')).text();assert.ok(robots.includes(site+'/news-sitemap.xml'));
const publications=registry.cases.filter(c=>c.publication);
for(const c of publications){const html=await(await get(c.publication)).text();assert.ok(html.includes('NewsArticle'));assert.ok(html.includes(site+c.publication));}
console.log(JSON.stringify({newsSitemapHttp:200,newsEntries:entries.length,robots:true,publicationsHttp:publications.length}));
