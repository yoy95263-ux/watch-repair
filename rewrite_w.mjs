import fs from "node:fs";
const RAW="data/raw", RW="data/rw";
fs.mkdirSync(RW,{recursive:true});
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const SYS = "你是台灣鐘錶維修店的內容編輯，熟悉機械錶結構、洗油、防水與拋光工序。";
const mk = t => `把下面內容用繁體中文（台灣用語）寫成一篇鐘錶保養維修文章。原文是英文就翻譯後改寫，是中文就換句話說。
規則：保留品牌、型號、數字、技術名詞；句式全部換掉；標題必須是具體問題，含「多久／多少／怎麼／能不能／費用」其中之一。
輸出嚴格 JSON，不要程式碼區塊：{"title":"標題","tags":["tag1","tag2"],"body":"markdown 正文，400-900字，含 2-3 個 ## 小標，最後一段導到：板橋黑儀時計，可預約檢修，全台可寄件"}
原文：
${t.slice(0,6000)}`;
async function call(txt){
  const body = JSON.stringify({ model:"openai", messages:[{role:"system",content:SYS},{role:"user",content:mk(txt)}], temperature:0.75 });
  const r = await fetch("https://text.pollinations.ai/openai",{method:"POST",headers:{"content-type":"application/json"},body});
  if(!r.ok) throw new Error("HTTP "+r.status);
  const j = await r.json();
  return (j.choices?.[0]?.message?.content||"").trim();
}
const parse = s => { const m = s.match(/\{[\s\S]*\}/); if(!m) return null; try{ const o=JSON.parse(m[0]); return (o.title&&o.body)?o:null }catch{ return null } };
const files = fs.readdirSync(RAW).filter(f=>f.endsWith(".json"));
let ok=0,bad=0;
for(const f of files){
  const out = RW+"/"+f;
  if(fs.existsSync(out)){ ok++; continue }
  const d = JSON.parse(fs.readFileSync(RAW+"/"+f,"utf8"));
  const src = (d.title||"")+"\n"+(d.h2||[]).join("\n")+"\n"+(d.paras||[]).join("\n");
  if(src.length < 500){ bad++; continue }
  let o=null;
  for(let a=0;a<2&&!o;a++){
    try{ o = parse(await call(src)) }catch(e){ if(String(e.message).includes("429")) await sleep(12000) }
    if(!o) await sleep(1800);
  }
  if(!o){ bad++; console.log("bad",f); await sleep(900); continue }
  fs.writeFileSync(out, JSON.stringify({...o, srcUrl:d.url, id:f.replace(".json",""), at:new Date().toISOString()}));
  ok++; if(ok%5===0) console.log("rw",ok);
  await sleep(14000);
}
console.log("done ok="+ok+" bad="+bad);
