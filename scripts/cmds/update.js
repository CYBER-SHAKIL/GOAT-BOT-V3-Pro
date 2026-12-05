"use strict";
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { execFileSync } = require("child_process");
const { isMainOwner } = require("./admin.js");

const UPSTREAM = "https://github.com/CYBER-SHAKIL/GOAT-BOT-V3-Pro.git";
const API = "https://api.github.com/repos/CYBER-SHAKIL/GOAT-BOT-V3-Pro";
const ROOT = path.resolve(__dirname, "../..");

function git(args, options = {}) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore","pipe","pipe"], timeout: 120000, ...options }).trim();
}
function hasGit() {
  try { git(["rev-parse","--is-inside-work-tree"]); return true; } catch (_) { return false; }
}
function upstreamSHA() {
  const result = git(["ls-remote",UPSTREAM,"refs/heads/main"]);
  const sha = result.split(/\s+/)[0];
  if (!/^[a-f0-9]{40}$/i.test(sha)) throw new Error("Official main branch পাওয়া যায়নি।");
  return sha;
}
function dirtyFiles() {
  return git(["status","--porcelain"]).split(/\r?\n/).filter(Boolean)
    .map(line=>({line,file:line.slice(3).trim().replace(/^.* -> /,"")}))
    .filter(x=>!["config.json","configCommands.json"].includes(x.file));
}
async function latestInfo() {
  const {data}=await axios.get(API+"/commits/main",{timeout:15000,headers:{Accept:"application/vnd.github+json"}});
  return data;
}
async function installUpdate(message) {
  const configPath=path.join(ROOT,"config.json");
  const commandsPath=path.join(ROOT,"configCommands.json");
  const configBackup=fs.existsSync(configPath)?fs.readFileSync(configPath):null;
  const commandsBackup=fs.existsSync(commandsPath)?fs.readFileSync(commandsPath):null;
  let mergeStarted=false;
  try {
    if(!hasGit()) throw new Error("এই project-এ .git history নেই। GitHub থেকে repository clone/import করে আবার চালাও।");
    const dirty=dirtyFiles();
    if(dirty.length) throw new Error("আগে local code changes commit/backup করো; নিরাপত্তার জন্য update থামানো হয়েছে:\n"+dirty.slice(0,8).map(x=>x.line).join("\n"));

    // Preserve each install's local settings while syncing all upstream code files.
    try { git(["checkout","--","config.json","configCommands.json"]); } catch (_) {}
    await message.reply("📥 Official repository থেকে latest source আনছি...");
    git(["fetch",UPSTREAM,"main"]);
    try {
      git(["merge-base","--is-ancestor","FETCH_HEAD","HEAD"]);
      if(configBackup) fs.writeFileSync(configPath,configBackup);
      if(commandsBackup) fs.writeFileSync(commandsPath,commandsBackup);
      return message.reply("✅ তোমার bot ইতিমধ্যে latest upstream code-এ আছে।");
    } catch (_) {}

    mergeStarted=true;
    try { git(["merge","--no-edit","FETCH_HEAD"]); }
    catch (e) {
      try { git(["merge","--abort"]); } catch (_) {}
      throw new Error("Upstream merge conflict হয়েছে। তোমার custom code নিরাপদ রাখতে update বাতিল করা হয়েছে।");
    }

    if(configBackup) fs.writeFileSync(configPath,configBackup);
    if(commandsBackup) fs.writeFileSync(commandsPath,commandsBackup);
    await message.reply("📦 নতুন, পরিবর্তিত ও deleted source files merge হয়েছে। npm dependencies update করছি...");
    execFileSync("npm",["install","--legacy-peer-deps","--no-audit","--prefer-offline"],{
      cwd:ROOT,encoding:"utf8",stdio:"pipe",timeout:240000,maxBuffer:10*1024*1024
    });
    await message.reply("✅ Update সফল! Bot এখন restart হচ্ছে...");
    setTimeout(()=>process.exit(2),1800);
  } catch(error) {
    if(mergeStarted) {
      try { git(["merge","--abort"]); } catch (_) {}
    }
    if(configBackup) fs.writeFileSync(configPath,configBackup);
    if(commandsBackup) fs.writeFileSync(commandsPath,commandsBackup);
    throw error;
  }
}

module.exports={
  config:{
    name:"update",aliases:["upgrade","botupdate"],version:"4.1",author:"SHAKIL",
    countDown:10,role:0,category:"owner",
    shortDescription:{en:"Check and install latest official upstream updates"},
    guide:{en:"{pn} — check updates; reply 'Update now' to install"}
  },

  onStart:async function({message,event}){
    if(!isMainOwner(event.senderID)) return message.reply("❌ শুধু Main Owner update check/install করতে পারবেন।");
    try{
      const [latest,remoteSHA]=await Promise.all([latestInfo(),Promise.resolve(upstreamSHA())]);
      const localSHA=hasGit()?git(["rev-parse","HEAD"]):"no-git";
      if(localSHA===remoteSHA) return message.reply("✅ Bot already latest version-এ আছে।\nCommit: "+remoteSHA.slice(0,12));
      const sent=await message.reply(
        "🚀 OFFICIAL UPDATE AVAILABLE\n━━━━━━━━━━━━━━━━━━\n"+
        "Latest commit: "+remoteSHA.slice(0,12)+"\n"+
        "Date: "+new Date(latest.commit.committer.date).toLocaleString()+"\n"+
        "Changes: "+(latest.commit.message||"Repository update").split("\n")[0]+"\n\n"+
        "নতুন file, code changes এবং deleted files upstream থেকে merge হবে। তোমার config.json ও configCommands.json settings অক্ষত থাকবে।\n\n"+
        "ইনস্টল করতে এই মেসেজে reply দিয়ে লিখো: Update now"
      );
      if(sent?.messageID) global.GoatBot.onReply.set(sent.messageID,{
        name:"update",author:String(event.senderID),threadID:String(event.threadID),latestSHA:remoteSHA
      });
    }catch(error){
      return message.reply("❌ Update check failed: "+error.message);
    }
  },

  onReply:async function({message,event,handleReply}){
    if(!isMainOwner(event.senderID)||String(event.senderID)!==String(handleReply.author))
      return message.reply("❌ শুধু যে Main Owner update check করেছে, সে-ই install করতে পারবে।");
    if(String(event.body||"").trim().toLowerCase()!=="update now")
      return message.reply("Update বাতিল। Install করতে ঠিক 'Update now' লিখে reply দাও।");
    try{
      const latest=await latestInfo(),remoteSHA=upstreamSHA();
      if(remoteSHA!==handleReply.latestSHA) return message.reply("ℹ️ নতুন commit এসেছে। আবার -update দিয়ে check করো।");
      await installUpdate(message);
    }catch(error){
      return message.reply("❌ Update failed: "+error.message);
    }
  }
};
