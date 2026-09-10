// Public manufacturer/store label collection. No patient data is transmitted.
// Output stays in ignored work/ for review; it is not published automatically.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const decode = s => s.replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(nbsp|amp|lt|gt|quot|apos|micro|reg|trade|ndash|mdash);/g,(_,n)=>({nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",micro:'µ',reg:'®',trade:'™',ndash:'–',mdash:'—'}[n]));
const plain = s => decode(s.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<\/(p|li|tr|h[1-6]|div)>|<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,' ')).split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
async function get(url) { const r=await fetch(url,{signal:AbortSignal.timeout(30000)}); if(!r.ok)throw new Error(`${r.status} ${url}`); return r.text(); }
if(process.argv.includes('--enrich')) {
  const source=JSON.parse(await readFile('work/supplement-labels/sources.json','utf8'));
  for(let start=0;start<source.products.length;start+=3) {
    await Promise.all(source.products.slice(start,start+3).map(async p=>{
      if(p.brand==='Natural Doctor') {
        const url=p.url.replace('/el/','/en/');const html=await get(url);
        p.englishUrl=url;p.englishLabel=plain(html.match(/<h2[^>]*>Ingredients<\/h2>\s*<div[^>]*>([\s\S]*?)<\/div>/i)?.[1]||'');
      } else {
        const html=await get(p.url); const begin=html.indexOf('<div class="product-description">');const end=html.indexOf('id="product-details"',begin);
        const section=html.slice(begin,end); p.description=plain(section);
        p.ingredientsText=plain(section.match(/<p[^>]*>\s*<(?:strong|b)[^>]*>\s*Ingredients:?\s*<\/(?:strong|b)>([\s\S]*?)<\/p>/i)?.[1]||'');
      }
    }));
    console.log(`Enriched ${Math.min(start+3,source.products.length)}/${source.products.length}`);
  }
  await writeFile('work/supplement-labels/sources.json',JSON.stringify(source,null,2));
  process.exit(0);
}
const ndListing='https://naturaldoctor.gr/el/catalogue/category/all-products-56/';
const mtListing='https://meetabstore.ch/en/2-home';
const ndHtml=await get(ndListing), mtHtml=await get(mtListing);
const links = (html,base,re) => [...new Set([...html.matchAll(/href=["']([^"']+)["']/g)].map(m=>new URL(decode(m[1]),base).href).filter(u=>re.test(u)))];
const urls=[...links(ndHtml,ndListing,/naturaldoctor\.gr\/el\/catalogue\/[^/]+-\d+\/$/),...links(mtHtml,mtListing,/meetabstore\.ch\/en\/[^/]+\/\d+-[^/]+\.html$/)];
const pagination=[...links(ndHtml,ndListing,/[?&]page=/),...links(mtHtml,mtListing,/[?&]page=/)];
if(pagination.length)throw new Error('Review pagination before collecting: '+pagination.join(','));
await mkdir('work/supplement-labels',{recursive:true});
const results=[];
for(let start=0;start<urls.length;start+=3){
  await Promise.all(urls.slice(start,start+3).map(async url=>{
    const html=await get(url); const brand=url.includes('naturaldoctor.gr')?'Natural Doctor':'Meetab';
    const name=plain(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||'');
    const label=brand==='Natural Doctor'?html.match(/<h2[^>]*>Συστατικά<\/h2>\s*<div[^>]*>([\s\S]*?)<\/div>/i)?.[1]||'':html.match(/<div[^>]+class="product-description"[^>]*>([\s\S]*?)<\/div>/i)?.[1]||'';
    const tables=[...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].map(m=>[...m[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>plain(c[1]))));
    const usage=brand==='Natural Doctor'?plain(html.match(/<h2[^>]*>Τρόπος χρήσης<\/h2>\s*<div[^>]*>([\s\S]*?)<\/div>/i)?.[1]||''):'';
    results.push({url,brand,name,labelHtml:label,label:plain(label),tables,usage});
  }));
  console.log(`Collected ${Math.min(start+3,urls.length)}/${urls.length}`);
}
results.sort((a,b)=>a.url.localeCompare(b.url));
await writeFile('work/supplement-labels/sources.json',JSON.stringify({retrievedAt:new Date().toISOString(),listings:[ndListing,mtListing],products:results},null,2));
console.log(JSON.stringify(results.map(x=>({name:x.name,brand:x.brand,tableRows:x.tables.map(t=>t.length),labelLength:x.label.length})),null,2));
