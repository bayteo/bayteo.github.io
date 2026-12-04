// Generates static, indexable listing pages (/p/<id>/), sitemap.xml and robots.txt
// from the PUBLIC approved listings (anon key only). Demo or thin listings (no photo / short description) get noindex and are not in the sitemap.
import fs from 'fs';
const SB='https://mcodbcxqdpyryeepbknw.supabase.co';
const KEY=process.env.SB_PUBLISHABLE_KEY||'sb_publishable_eGHtld2jG9FkJmvuL9_H2g_PLFuGKsq';
const ORIGIN='https://bayteo.github.io';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=o=>JSON.stringify(o).replace(/</g,'\\u003c');
const r=await fetch(SB+'/rest/v1/listings?select=id,title_ar,title_en,type,rooms,baths,area,base_sar,city,district,description,photos,created_at,is_demo,lat,lng&status=eq.approved&order=created_at.desc',{headers:{apikey:KEY}});
if(!r.ok){console.error('fetch failed',r.status);process.exit(1)}
const rows=await r.json();
fs.rmSync('p',{recursive:true,force:true});
const urls=[];
for(const x of rows){
  if(!/^[0-9a-f-]{36}$/.test(x.id))continue;
  const demo=x.is_demo===true||String(x.description||'').length<40||!(x.photos||[]).length; // demo or thin content: noindex, not in sitemap
  const t=x.title_ar||x.title_en||'عقار';
  const price=Number(x.base_sar)||0;
  const ph=(x.photos||[])[0];
  const img=ph?`${SB}/storage/v1/object/public/photos/${encodeURI(ph)}`:`${ORIGIN}/app/icon.svg`;
  const desc=`${t} - ${x.city||''} ${x.district||''} - ${x.rooms||'-'} غرف - ${x.area||'-'} م² - ${price.toLocaleString('en-US')} ريال`.replace(/\s+/g,' ');
  const url=`${ORIGIN}/p/${x.id}/`;
  const ld={'@context':'https://schema.org','@type':'RealEstateListing',name:t,url,description:x.description||desc,datePosted:x.created_at,image:img,
    offers:{'@type':'Offer',price:price,priceCurrency:'SAR'},
    about:{'@type':'Residence',numberOfRooms:x.rooms,floorSize:{'@type':'QuantitativeValue',value:x.area,unitCode:'MTK'},address:{'@type':'PostalAddress',addressLocality:x.city||'',addressCountry:'SA'}}};
  const html=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${E(t)} | BAYTEO</title><meta name="description" content="${E(desc)}">
${demo?'<meta name="robots" content="noindex,nofollow">':'<meta name="robots" content="index,follow">'}
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="BAYTEO"><meta property="og:title" content="${E(t)}"><meta property="og:description" content="${E(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${E(img)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${J(ld)}</script>
<style>body{font-family:system-ui,Tahoma,sans-serif;background:#faf8f4;color:#0f1f1e;margin:0}main{max-width:720px;margin:0 auto;padding:20px}h1{color:#0B3D3A}.p{font-size:26px;font-weight:700;color:#14635e}.m span{display:inline-block;margin:0 0 8px 14px}a.b{display:inline-block;background:#0B3D3A;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;margin-top:14px}.d{background:#fff3cd;padding:8px 12px;border-radius:8px;margin:10px 0}</style></head><body><main>
<a href="${ORIGIN}/">BAYTEO</a>${x.is_demo===true?'<div class="d">بيانات تجريبية</div>':''}
<h1>${E(t)}</h1><div class="p">${price.toLocaleString('en-US')} SAR</div>
<div class="m"><span>${E(x.city||'')} ${E(x.district||'')}</span><span>🛏 ${E(x.rooms)}</span><span>🚿 ${E(x.baths??'-')}</span><span>📐 ${E(x.area)} م²</span></div>
<p>${E(x.description||'')}</p>
<a class="b" href="${ORIGIN}/app/#s=8&amp;p=${x.id}">عرض التفاصيل والتواصل في التطبيق</a>
</main></body></html>`;
  fs.mkdirSync(`p/${x.id}`,{recursive:true});fs.writeFileSync(`p/${x.id}/index.html`,html);
  if(!demo)urls.push({url,lastmod:x.created_at.slice(0,10)});
}
const base=[`${ORIGIN}/`,`${ORIGIN}/app/`,`${ORIGIN}/business/`].map(u=>({url:u}));
const sm=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`+[...base,...urls].map(u=>`<url><loc>${u.url}</loc>${u.lastmod?`<lastmod>${u.lastmod}</lastmod>`:''}</url>`).join('\n')+`\n</urlset>\n`;
fs.writeFileSync('sitemap.xml',sm);
fs.writeFileSync('robots.txt',`User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log('listings',rows.length,'in sitemap',urls.length,'(demo excluded)');
