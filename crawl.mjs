import fs from "node:fs"; import crypto from "node:crypto";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const get = async u => { try{ const r = await fetch(u,{headers:{"user-agent":UA}}); return r.ok ? await r.text() : null }catch{ return null } };

const root = process.argv[2] || "https://www.money101.com.tw/sitemap.xml";
const host = new URL(root).host;
const idx = await get(root);
if(!idx){ console.log("no sitemap"); process.exit(1) }

const locs = [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].trim());
console.log("locs", locs.length);
console.log("sample", locs.slice(0,5));

const urls = new Set();
const xmls = locs.filter(u=>/\.xml$/i.test(u));
if(xmls.length){
  for(const s of xmls.slice(0,25)){
    const t = await get(s); if(!t) continue;
    for(const m of t.matchAll(/<loc>([^<]+)<\/loc>/g)){ const u = m[1].trim(); if(u.includes(host) && !/\.xml$/i.test(u)) urls.add(u) }
    await sleep(250);
  }
} else {
  for(const u of locs) if(u.includes(host)) urls.add(u);
}
console.log("urls", urls.size);
if(!urls.size){ process.exit(1) }
const tag = host.replace(/[^a-z0-9]/gi,"_");
fs.writeFileSync("data/urls_"+tag+".txt", [...urls].join("\n"));

const dir = "data/raw"; fs.mkdirSync(dir,{recursive:true});
let n = 0;
for(const u of [...urls].slice(0,150)){
  const id = crypto.createHash("sha1").update(u).digest("hex").slice(0,16);
  const f = dir + "/" + id + ".json";
  if(fs.existsSync(f)){ n++; continue }
  const html = await get(u); if(!html) continue;
  const title = (html.match(/<title[^>]*>([^<]+)<\/title>/i)||[])[1] || "";
  const body = html.replace(/<script[\s\S]*?<\/script>/gi,"").replace(/<style[\s\S]*?<\/style>/gi,"");
  const ps = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>m[1].replace(/<[^>]+>/g,"").replace(/&nbsp;/g," ").trim()).filter(x=>x.length>25);
  if(ps.join("").length < 400) continue;
  const h2 = [...body.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map(m=>m[1].replace(/<[^>]+>/g,"").trim()).filter(Boolean);
  fs.writeFileSync(f, JSON.stringify({ url:u, title, h2, paras:ps, at:new Date().toISOString() }));
  n++;
  if(n % 10 === 0) console.log("got", n);
  await sleep(300);
}
console.log("done", n, "files", fs.readdirSync(dir).length);

