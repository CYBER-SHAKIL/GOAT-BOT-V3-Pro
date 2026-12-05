"use strict";
const axios = require("axios");
const { execFileSync } = require("child_process");
const { isMainOwner } = require("./admin.js");
const API = "https://api.github.com";
const PROTECTED = new Set(["Goat.js","index.js","config.json","configCommands.json","scripts/cmds/admin.js","scripts/cmds/Delete.js","scripts/cmds/Kick.js","scripts/cmds/update.js","scripts/events/onEvent.js","scripts/events/admin.js","scripts/events/vip.js"]);
function getRepository() {
  const configured = process.env.GITHUB_REPOSITORY || "";
  if (/^[\w.-]+\/[\w.-]+$/.test(configured)) return configured;
  try {
    const remote = execFileSync("git", ["config","--get","remote.origin.url"], { encoding:"utf8" }).trim();
    const match = remote.match(/github\.com[:/]([^/]+\/[^/.]+?)(?:\.git)?$/i);
    return match ? match[1] : null;
  } catch (_) { return null; }
}
function candidatePaths(input) {
  let value = String(input || "").trim().replace(/\\/g,"/");
  if (!value) throw new Error("ফাইলের নাম দাও।");
  if (!value.endsWith(".js")) value += ".js";
  if (value.startsWith("/") || value.split("/").includes("..")) throw new Error("Invalid file path.");
  if (!value.includes("/")) return ["scripts/cmds/"+value,"scripts/events/"+value];
  if (!value.startsWith("scripts/cmds/") && !value.startsWith("scripts/events/")) throw new Error("শুধু scripts/cmds/ অথবা scripts/events/ এর .js ফাইল delete করা যাবে।");
  return [value];
}
module.exports = {
  config: { name:"delete", aliases:["delcmd","removecmd"], version:"4.0", author:"SHAKIL", countDown:5, role:0, category:"owner",
    shortDescription:{en:"Delete a command/event file from GitHub"}, guide:{en:"{pn} filename.js | {pn} scripts/events/filename.js"} },
  onStart: async function ({ args=[], message, event }) {
    if (!isMainOwner(event.senderID)) return message.reply("❌ শুধু Main Owner এই command ব্যবহার করতে পারবেন।");
    const token=process.env.GITHUB_TOKEN || process.env.GH_TOKEN, repo=getRepository();
    if (!token) return message.reply("❌ GITHUB_TOKEN বা GH_TOKEN environment secret সেট করা নেই। Token config.json-এ রাখবে না।");
    if (!repo) return message.reply("❌ GitHub repo শনাক্ত হয়নি। GITHUB_REPOSITORY=owner/repo environment variable সেট করো।");
    let candidates; try { candidates=candidatePaths(args.join(" ")); } catch(e) { return message.reply("❌ "+e.message); }
    const headers={Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};
    try {
      const found=[];
      for (const filePath of candidates) {
        try { const r=await axios.get(API+"/repos/"+repo+"/contents/"+filePath,{headers,timeout:15000}); if(r.data?.type==="file") found.push({path:filePath,sha:r.data.sha}); }
        catch(e) { if(e.response?.status!==404) throw e; }
      }
      if(!found.length) return message.reply("❌ GitHub repository-তে file পাওয়া যায়নি।");
      if(found.length>1) return message.reply("⚠️ একই নামে একাধিক file আছে। পুরো path দাও:\n"+found.map(x=>x.path).join("\n"));
      const target=found[0];
      if(PROTECTED.has(target.path) || /(^|\/)(login|handler|database|system)\//i.test(target.path))
        return message.reply("🛡️ Core/system file protected; bot নষ্ট হওয়া ঠেকাতে এটি delete করা যাবে না।");
      const r=await axios.delete(API+"/repos/"+repo+"/contents/"+target.path,{headers,timeout:15000,data:{message:"Delete "+target.path+" via Main Owner command",sha:target.sha,branch:process.env.GITHUB_BRANCH||"main"}});
      return message.reply("✅ GitHub repository থেকে file স্থায়ীভাবে delete হয়েছে।\n📄 "+target.path+"\n🔗 Commit: "+(r.data?.commit?.html_url||"created")+"\n\nচলমান bot-এর loaded copy সরাতে update/restart করো।");
    } catch(e) {
      return message.reply("❌ GitHub delete failed: "+(e.response?.data?.message||e.message)+"\nToken-এ Contents: write permission এবং repository write access লাগবে।");
    }
  }
};
