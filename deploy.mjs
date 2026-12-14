import { execSync } from "node:child_process";
import fs from "node:fs";
execSync("node build_w.mjs", { stdio: "inherit" });
const cwd = process.cwd();
const run = c => { try{ execSync(c, { cwd, stdio: "pipe" }) }catch(e){ console.log("skip:", c) } };
run("git add -A");
run('git commit -m "update ' + new Date().toISOString().slice(0,19) + '"');
execSync("git push -q", { cwd, stdio: "inherit" });
console.log("deployed", new Date().toISOString());


