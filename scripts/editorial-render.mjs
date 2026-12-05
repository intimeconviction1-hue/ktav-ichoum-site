import {preparePublication} from './editorial-publication.mjs';
const origin='https://ktavichoum.vercel.app';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=s=>JSON.stringify(s).replace(/</g,'\\u003c');
export function generatePublication({draft,date,homepage,sitemap}){
 const p=preparePublication(draft);
 if(!/^[a-f0-9]{64}$/.test(p.id)||!Number.isSafeInteger(p.revision)||p.revision<1)throw Error('Invalid identity');
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(date)||new Date(date).toISOString()!==date||Date.parse(date)>Date.now())throw Error('Invalid publication date');
 if(p.image!=='original')throw Error('Licensed photo requires a separately verified asset');
 const slug='dossier-'+p.id.slice(0,20),url=origin+'/'+slug;
 if(typeof homepage!=='string'||typeof sitemap!=='string'||homepage.includes('href="/'+slug+'"')||sitemap.includes('<loc>'+url+'</loc>'))throw Error('Duplicate or invalid input');
 const marker='<section class="wow-dossiers wrap"';
 if(!homepage.includes(marker)||!sitemap.includes('</urlset>'))throw Error('Missing insertion point');
 const description=p.body.replace(/\s+/g,' ').slice(0,155);
 const structured={'@context':'https://schema.org','@type':'NewsArticle',headline:p.headline,description,datePublished:date,dateModified:date,mainEntityOfPage:{'@type':'WebPage','@id':url},url,author:{'@type':'Organization',name:'KTAV ICHOUM'},publisher:{'@type':'Organization',name:'KTAV ICHOUM',url:origin+'/'},citation:[p.source],inLanguage:'fr'};
 const article='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(p.headline)+' | KTAV ICHOUM</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+url+'"><script type="application/ld+json">'+json(structured)+'</script></head><body><main><p><a href="/">KTAV ICHOUM</a> · Justice</p><article><h1>'+esc(p.headline)+'</h1><p><time datetime="'+date+'">'+date.slice(0,10)+'</time> · '+esc(p.stage)+'</p><figure><svg viewBox="0 0 640 240" role="img" aria-label="Illustration abstraite originale"><rect width="640" height="240" fill="#172333"/><path d="M80 190H560M150 140H490M220 90H420" stroke="#bfa16d" stroke-width="8"/></svg><figcaption>Illustration abstraite originale, sans représentation de l’affaire.</figcaption></figure>'+p.body.split(/\n\s*\n/).map(x=>'<p>'+esc(x)+'</p>').join('')+'<p>Source : <a href="'+esc(p.source)+'" rel="noopener noreferrer">publication originale</a>.</p></article></main></body></html>';
 const card='<section class="wow-dossiers wrap"><div class="section-head"><h2>Dernière publication</h2></div><div class="wow-grid"><a class="wow-card" href="/'+slug+'"><h3>'+esc(p.headline)+'</h3></a></div></section>';
 return {slug,url,files:{[slug+'.html']:article,'index.html':homepage.replace(marker,card+'\n'+marker),'sitemap.xml':sitemap.replace('</urlset>','  <url><loc>'+url+'</loc><lastmod>'+date.slice(0,10)+'</lastmod></url>\n</urlset>')},status:'awaiting_github_review',publicationAllowed:false,revision:p.revision,hash:p.hash};
}
