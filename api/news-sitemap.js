const SITE='https://ktavichoum.vercel.app';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function renderNews(entries,now=Date.now()){
 const seen=new Set();
 const valid=entries.filter(a=>{const t=Date.parse(a.date);if(!Number.isFinite(t)||t<now-48*3600000||t>now||!a.title||!a.url.startsWith(SITE+'/')||seen.has(a.url))return false;seen.add(a.url);return true;});
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">'+valid.slice(0,1000).map(a=>'<url><loc>'+esc(a.url)+'</loc><news:news><news:publication><news:name>KTAV ICHOUM</news:name><news:language>fr</news:language></news:publication><news:publication_date>'+esc(a.date)+'</news:publication_date><news:title>'+esc(a.title)+'</news:title></news:news></url>').join('')+'</urlset>';
}
export default async function handler(req,res){
 if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return res.status(405).end();}
 try{
 const r=await fetch(SITE+'/sitemap.xml',{signal:AbortSignal.timeout(8000),redirect:'error'});if(!r.ok)throw Error('sitemap');
 const xml=await r.text();const urls=[...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)].filter(m=>m[1].startsWith(SITE+'/')&&Date.parse(m[2])>=Date.now()-3*86400000).slice(0,100);
 const entries=(await Promise.all(urls.map(async m=>{try{const p=await fetch(m[1],{signal:AbortSignal.timeout(5000),redirect:'error'});if(!p.ok)return null;const h=await p.text();if(/noindex/i.test(p.headers.get('x-robots-tag')||'')||/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(h))return null;for(const s of h.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){const j=JSON.parse(s[1]);for(const a of j['@graph']||[j])if(a['@type']==='NewsArticle'&&a.url===m[1])return {url:a.url,title:a.headline,date:a.datePublished};}return null;}catch{return null;}}))).filter(Boolean);
 res.setHeader('Content-Type','application/xml; charset=utf-8');res.setHeader('Cache-Control','s-maxage=300');return res.status(200).send(renderNews(entries));
 }catch{return res.status(503).end();}
}
