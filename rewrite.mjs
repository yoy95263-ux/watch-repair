import fs from "node:fs";
import crypto from "node:crypto";
const RAW="data/raw", RW="data/rw";
fs.mkdirSync(RW,{recursive:true});
const sleep = ms => new Promise(r=>setTimeout(r,ms));

const SYS = "你是台灣財經與消費編輯，專門寫信用卡與貸款比較文。";
const mk = (t) => `用繁體中文（台灣用語）重寫下面文章。
規則：保留所有數字、金額、利率、條件、銀行名、專有名詞；句式與段落結構全部換掉，不要照抄原句；不要加結尾廢話。
輸出嚴格 JSON，不要程式碼區塊：{"title":"標題","tags":["tag1","tag2"],"body":"markdown 正文，400-900字，含 3 個以上 ## 小標"}
原文：
${t.slice(0,6000)}`;

async function call(txt){
  const body = JSON.stringify({ model:"openai", messages:[{role:"system",content:SYS},{role:"user",content:mk(txt)}], temperature:0.8 });
  const r = await fetch("https://text.pollinations.ai/openai",{ method:"POST", headers:{"content-type":"application/json"}, body });
  if(!r.ok) throw new Error("HTTP "+r.status);
  const j = await r.json();
  return (j.choices?.[0]?.message?.content || "").trim();
}
const parse = s => {
  const m = s.match(/\{[\s\S]*\}/);
  if(!m) return null;
  try{ const o = JSON.parse(m[0]); return (o.title && o.body) ? o : null }catch{ return null }
};

const files = fs.readdirSync(RAW).filter(f=>f.endsWith(".json"));
console.log("todo", files.length);
let ok=0, bad=0;
for(const f of files){
  const out = RW+"/"+f;
  if(fs.existsSync(out)){ ok++; continue }
  const d = JSON.parse(fs.readFileSync(RAW+"/"+f,"utf8"));
  if(/Money101 - /.test(d.title||`) || (d.paras?.[0]||`).length < 60){ bad++; continue }
  const src = (d.title||"") + "\n" + (d.h2||[]).join("\n") + "\n" + (d.paras||[]).join("\n");
  let o = null;
  for(let a=0;a<2 && !o;a++){
    try{ o = parse(await call(src)) }catch(e){ if(String(e.message).includes("429")) await sleep(15000) }
    if(!o) await sleep(1800);
  }
  if(!o){ bad++; console.log("bad", f); await sleep(900); continue }
  fs.writeFileSync(out, JSON.stringify({ ...o, srcUrl: d.url, id: f.replace(".json",""), at:new Date().toISOString() }));
  ok++;
  if(ok % 5 === 0) console.log("rw", ok);
  await sleep(4000);
}
console.log("done ok="+ok+" bad="+bad);



