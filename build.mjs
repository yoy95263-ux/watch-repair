import fs from "node:fs";
const RW="data/rw", SITE="docs";
fs.rmSync(SITE,{recursive:true,force:true});
fs.mkdirSync(SITE+"/p",{recursive:true});
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const md = t => t.split(/\n{2,}/).map(b=>{
  const h = b.match(/^##\s+(.+)$/m);
  if(h) return "<h2>"+esc(h[1])+"</h2>";
  if(/^[-*]\s/m.test(b)) return "<ul>"+b.split(/\n/).filter(l=>/^[-*]\s/.test(l)).map(l=>"<li>"+esc(l.replace(/^[-*]\s+/,""))+"</li>").join("")+"</ul>";
  return "<p>"+esc(b).replace(/\n/g,"<br>")+"</p>";
}).join("\n");
const posts = fs.readdirSync(RW).filter(f=>f.endsWith(".json")).map(f=>{
  const d = JSON.parse(fs.readFileSync(RW+"/"+f,"utf8"));
  return { ...d, slug: d.id };
}).filter(p=>p.title && p.body);
const HEAD = (t,desc) => `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="google-site-verification" content="X5I6eUBotiTbstB0jmrZ_wcVHfk144DX12z3VJjqg8w">
<title>${esc(t)}</title><meta name="description" content="${esc(desc).slice(0,150)}">
<style>body{max-width:760px;margin:0 auto;padding:24px;font:16px/1.8 system-ui,"Noto Sans TC",sans-serif;color:#1a1a1a}
h1{font-size:1.6em;line-height:1.35}h2{font-size:1.15em;margin-top:1.8em;border-left:4px solid #0a58ca;padding-left:.6em}
a{color:#0a58ca}ul{padding-left:1.3em}footer{margin-top:3em;font-size:.85em;color:#666;border-top:1px solid #ddd;padding-top:1em}
.ad{border:1px dashed #bbb;padding:12px;margin:1.5em 0;font-size:.9em}</style></head><body>`;
const AD = `<div class="ad"><strong>推薦比較</strong><br><a href="#" rel="sponsored">比較本期最高回饋信用卡 →</a></div>`;
for(const p of posts){
  const rel = posts.filter(x=>x.slug!==p.slug && x.tags?.some(t=>p.tags?.includes(t))).slice(0,5);
  const html = HEAD(p.title, p.body.replace(/\n/g," ")) +
    `<p><a href="../">← 全部文章</a></p><h1>${esc(p.title)}</h1>` + AD + md(p.body) +
    (rel.length? `<h2>相關文章</h2><ul>`+rel.map(r=>`<li><a href="../${r.slug}/">${esc(r.title)}</a></li>`).join("")+`</ul>`:"") +
    `<footer>本文整理自公開資訊，實際條件以各機構公告為準。<br>原文參考：<a href="${esc(p.srcUrl)}" rel="nofollow noopener">來源</a></footer>` +
    `<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@type":"Article",headline:p.title,datePublished:p.at})}</script></body></html>`;
  fs.mkdirSync(SITE+"/p/"+p.slug,{recursive:true});
  fs.writeFileSync(SITE+"/p/"+p.slug+"/index.html", html);
}
const idx = HEAD("信用卡與貸款比較整理","台灣信用卡、貸款、回饋整理") + "<h1>最新整理</h1><ul>" +
  posts.map(p=>`<li><a href="p/${p.slug}/">${esc(p.title)}</a></li>`).join("") + "</ul></body></html>";
fs.writeFileSync(SITE+"/index.html", idx);
console.log("pages", posts.length);

const BASE = "https://yoy95263-ux.github.io/finance-notes";
const sm = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
  `<url><loc>${BASE}/</loc></url>` +
  posts.map(p=>`<url><loc>${BASE}/p/${p.slug}/</loc></url>`).join("") + `</urlset>`;
fs.writeFileSync(SITE+"/sitemap.xml", sm);
fs.writeFileSync(SITE+"/robots.txt", "User-agent: *\nAllow: /\nSitemap: " + BASE + "/sitemap.xml\n");
console.log("sitemap+robots ok", posts.length);

