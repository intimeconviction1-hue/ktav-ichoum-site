import {readFile,readdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const now=Date.now(),cutoff=now-48*3600000;
const pages=await readdir(root);const entries=[];
for(const file of pages.filter(f=>/^(recit-|synthese-|dossier-).*\.html$/.test(f))){
 const html=await readFile(new URL(file,root),'utf8');
 if(/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html))continue;
 for(const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
 const j=JSON.parse(m[1]);for(const a of j['@graph']||[j]){
 if(a['@type']!=='NewsArticle'||!a.headline||!a.url)continue;
 const date=Date.parse(a.datePublished);if(!Number.isFinite(date)||date<cutoff||date>now)continue;
 const canonical='https://ktavichoum.vercel.app/'+file.replace(/\.html$/,'');if(a.url!==canonical)continue;
 entries.push({url:canonical,title:a.headline,date:a.datePublished});
 }}
}
console.log('<?xml version="1.0" encoding="UTF-8"?>');
console.log('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">');
for(const a of entries.slice(0,1000))console.log('<url><loc>'+escape(a.url)+'</loc><news:news><news:publication><news:name>KTAV ICHOUM</news:name><news:language>fr</news:language></news:publication><news:publication_date>'+escape(a.date)+'</news:publication_date><news:title>'+escape(a.title)+'</news:title></news:news></url>');
console.log('</urlset>');
