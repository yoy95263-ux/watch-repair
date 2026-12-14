import fs from "node:fs";
const RW="data/rw", SITE="docs";
const BIZ = JSON.parse(fs.readFileSync("biz.json","utf8").replace(/^\uFEFF/,""));
fs.rmSync(SITE,{recursive:true,force:true});
fs.mkdirSync(SITE+"/p",{recursive:true});
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const md = t => t.split(/\n{2,}/).map(b=>{
  const h=b.match(/^##\s+(.+)$/m);
  if(h) return "<h2>"+esc(h[1])+"</h2>";
  if(/^[-*]\s/m.test(b)) return "<ul>"+b.split(/\n/).filter(l=>/^[-*]\s/.test(l)).map(l=>"<li>"+esc(l.replace(/^[-*]\s+/,""))+"</li>").join("")+"</ul>";
  return "<p>"+esc(b).replace(/\n/g,"<br>")+"</p>";
}).join("\n");
const posts = fs.readdirSync(RW).filter(f=>f.endsWith(".json")).map(f=>{
  const d=JSON.parse(fs.readFileSync(RW+"/"+f,"utf8")); return {...d,slug:d.id};
}).filter(p=>p.title&&p.body);
const CTA = `<div class="cta"><strong>錶有狀況？</strong><br>黑儀時計 · 板橋 · 預約檢修
<br><a href="tel:${BIZ.phone}">${BIZ.phone}</a>　全台可寄件，海外批量另洽</div>`;
const HEAD=(t,d)=>`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="google-site-verification" content="X5I6eUBotiTbstB0jmrZ_wcVHfk144DX12z3VJjqg8w">
<title>${esc(t)}</title><meta name="description" content="${esc(d).slice(0,150)}">
<style>body{max-width:760px;margin:0 auto;padding:24px;font:16px/1.8 system-ui,"Noto Sans TC",sans-serif;color:#1a1a1a}
h1{font-size:1.55em;line-height:1.35}h2{font-size:1.12em;margin-top:1.8em;border-left:4px solid #8a6d3b;padding-left:.6em}
a{color:#8a6d3b}ul{padding-left:1.3em}
.cta{border:1px solid #8a6d3b;background:#faf7f2;padding:14px;margin:1.6em 0;border-radius:6px}
footer{margin-top:3em;font-size:.85em;color:#666;border-top:1px solid #ddd;padding-top:1em}</style></head><body>`;
for(const p of posts){
  const rel = posts.filter(x=>x.slug!==p.slug&&x.tags?.some(t=>p.tags?.includes(t))).slice(0,5);
  let body = md(p.body);
  body = body.includes("</h2>") ? body.replace("</h2>","</h2>"+CTA) : CTA+body;
  const html = HEAD(p.title,p.body.replace(/\n/g," "))+
    `<p><a href="../">← 全部文章</a></p><h1>${esc(p.title)}</h1>`+body+
    (rel.length?`<h2>相關文章</h2><ul>`+rel.map(r=>`<li><a href="../${r.slug}/">${esc(r.title)}</a></li>`).join("")+`</ul>`:"")+
    `<footer>${esc(BIZ.name)} · ${esc(BIZ.city)}${BIZ.addr?" "+esc(BIZ.addr):""} · <a href="tel:${BIZ.phone}">${BIZ.phone}</a><br>保固：${esc(BIZ.warranty)}｜本文整理自公開資訊，實際狀況以現場檢修為準。</footer></body></html>`;
  fs.mkdirSync(SITE+"/p/"+p.slug,{recursive:true});
  fs.writeFileSync(SITE+"/p/"+p.slug+"/index.html",html);
}
fs.writeFileSync(SITE+"/index.html", HEAD("鐘錶維修知識｜黑儀時計 板橋","洗油、防水、走時校正、錶冠修復。板橋黑儀時計，全台可寄件。")+
  `<h1>鐘錶維修知識</h1>`+CTA+"<ul>"+posts.map(p=>`<li><a href="p/${p.slug}/">${esc(p.title)}</a></li>`).join("")+"</ul>"+
  `<footer>${esc(BIZ.name)} · ${esc(BIZ.city)} · <a href="tel:${BIZ.phone}">${BIZ.phone}</a></footer></body></html>`);
const BASE="https://yoy95263-ux.github.io/watch-repair";
fs.writeFileSync(SITE+"/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${BASE}/</loc></url>`+posts.map(p=>`<url><loc>${BASE}/p/${p.slug}/</loc></url>`).join("")+`</urlset>`);
fs.writeFileSync(SITE+"/robots.txt","User-agent: *\nAllow: /\nSitemap: "+BASE+"/sitemap.xml\n");
console.log("pages",posts.length);


