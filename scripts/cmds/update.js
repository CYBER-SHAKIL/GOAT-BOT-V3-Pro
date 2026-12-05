"use strict";
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { execFileSync } = require("child_process");
const { isMainOwner } = require("./admin.js");

const REPO = "CYBER-SHAKIL/GOAT-BOT-V3-Pro";
const BRANCH = "main";
const API = "https://api.github.com/repos/" + REPO;
const ROOT = path.resolve(__dirname, "../..");
const SHA_FILE = path.join(ROOT, ".goat-upstream-sha");
const LAST_UPDATE_FILE = path.join(ROOT, ".goat-last-update.json");
function formatBD(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "সময় পাওয়া যায়নি";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }).format(date) + " (Bangladesh Time)";
}
function readLastUpdate() {
  try { const saved = JSON.parse(fs.readFileSync(LAST_UPDATE_FILE, "utf8")); return saved && saved.at ? saved.at : null; }
  catch (_) { return null; }
}
const KEEP_LOCAL = new Set(["config.json", "configCommands.json", ".goat-last-update.json", ".goat-upstream-sha"]);

function git(args, options = {}) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 120000, ...options }).trim();
}
function hasGit() {
  try { git(["rev-parse", "--is-inside-work-tree"]); return true; } catch (_) { return false; }
}
function gitRemoteSHA() {
  const result = git(["ls-remote", "https://github.com/" + REPO + ".git", "refs/heads/" + BRANCH]);
  const sha = result.split(/\s+/)[0];
  if (!/^[a-f0-9]{40}$/i.test(sha)) throw new Error("Official main branch পাওয়া যায়নি।");
  return sha;
}
function dirtyFiles() {
  return git(["status", "--porcelain"]).split(/\r?\n/).filter(Boolean)
    .map(line => ({ line, file: line.slice(3).trim().replace(/^.* -> /, "") }))
    .filter(x => !KEEP_LOCAL.has(x.file));
}
function githubHeaders() {
  const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) headers.Authorization = "Bearer " + token;
  return headers;
}
async function latestInfo() {
  try {
    const { data } = await axios.get(API + "/commits/" + BRANCH, {
      timeout: 15000, headers: githubHeaders()
    });
    return data;
  } catch (apiError) {
    // Public Atom feed fallback avoids GitHub REST API rate-limit 403 responses.
    const { data: feed } = await axios.get(
      "https://github.com/" + REPO + "/commits/" + BRANCH + ".atom",
      { timeout: 20000, headers: { "User-Agent": "GOAT-BOT-V3-Pro updater" } }
    );
    const block = (String(feed).match(/<entry>[\s\S]*?<\/entry>/i) || [])[0];
    const shaMatch = block && block.match(/commit\/(\w{40})/);
    if (!shaMatch) throw apiError;
    const dateMatch = block.match(/<updated>([^<]+)<\/updated>/);
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/);
    return {
      sha: shaMatch[1],
      commit: {
        committer: { date: dateMatch ? dateMatch[1] : new Date().toISOString() },
        message: titleMatch ? titleMatch[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">") : "Official upstream update"
      }
    };
  }
}
async function getRemoteSHA(latest) {
  if (hasGit()) {
    try { return gitRemoteSHA(); } catch (_) {}
  }
  return latest.sha;
}
async function installViaGit(message, remoteSHA, configBackup, commandsBackup) {
  const dirty = dirtyFiles();
  if (dirty.length) throw new Error("আগে local code changes commit/backup করো; নিরাপত্তার জন্য update থামানো হয়েছে:\n" + dirty.slice(0, 8).map(x => x.line).join("\n"));
  try { git(["checkout", "--", "config.json", "configCommands.json"]); } catch (_) {}
  await message.reply("📥 Official repository থেকে latest source আনছি...");
  git(["fetch", "https://github.com/" + REPO + ".git", BRANCH]);
  try {
    git(["merge-base", "--is-ancestor", "FETCH_HEAD", "HEAD"]);
    if (configBackup) fs.writeFileSync(path.join(ROOT, "config.json"), configBackup);
    if (commandsBackup) fs.writeFileSync(path.join(ROOT, "configCommands.json"), commandsBackup);
    return false;
  } catch (_) {}
  try { git(["merge", "--no-edit", "FETCH_HEAD"]); }
  catch (_) {
    try { git(["merge", "--abort"]); } catch (_) {}
    throw new Error("Upstream merge conflict হয়েছে। তোমার custom code নিরাপদ রাখতে update বাতিল করা হয়েছে।");
  }
  if (configBackup) fs.writeFileSync(path.join(ROOT, "config.json"), configBackup);
  if (commandsBackup) fs.writeFileSync(path.join(ROOT, "configCommands.json"), commandsBackup);
  return true;
}
async function installViaGitHubAPI(message, remoteSHA) {
  await message.reply("📥 Hosting-এ Git নেই—GitHub public archive fallback দিয়ে source files update করছি...");
  const os = require("os");
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "goat-update-"));
  const archive = path.join(temp, "source.tar.gz");
  const extracted = path.join(temp, "source");
  try {
    const response = await axios.get(
      "https://codeload.github.com/" + REPO + "/tar.gz/" + remoteSHA,
      { responseType: "arraybuffer", timeout: 120000, headers: { "User-Agent": "GOAT-BOT-V3-Pro updater" } }
    );
    await fs.ensureDir(extracted);
    await fs.writeFile(archive, Buffer.from(response.data));
    execFileSync("tar", ["-xzf", archive, "-C", extracted, "--strip-components=1"], {
      timeout: 120000, stdio: "pipe"
    });
    const blocked = new Set(["node_modules", ".git", "data", "database"]);
    await fs.copy(extracted, ROOT, {
      overwrite: true,
      filter: source => {
        const rel = path.relative(extracted, source).split(path.sep);
        if (rel[0] === ".." || rel.some(part => blocked.has(part))) return false;
        const relative = rel.join("/");
        if (KEEP_LOCAL.has(relative) || relative === ".goat-upstream-sha") return false;
        if (relative.startsWith("scripts/cmds/cache/")) return false;
        return true;
      }
    });
    await fs.writeFile(SHA_FILE, remoteSHA + "\n", "utf8");
    return "archive";
  } finally {
    await fs.remove(temp);
  }
}
async function installUpdate(message, remoteSHA) {
  const configPath = path.join(ROOT, "config.json");
  const commandsPath = path.join(ROOT, "configCommands.json");
  const configBackup = fs.existsSync(configPath) ? fs.readFileSync(configPath) : null;
  const commandsBackup = fs.existsSync(commandsPath) ? fs.readFileSync(commandsPath) : null;
  try {
    if (hasGit()) {
      await installViaGit(message, remoteSHA, configBackup, commandsBackup);
    } else {
      await installViaGitHubAPI(message, remoteSHA);
    }
    if (configBackup) fs.writeFileSync(configPath, configBackup);
    if (commandsBackup) fs.writeFileSync(commandsPath, commandsBackup);
    await message.reply("📦 Source update complete. npm dependencies install/check করছি...");
    try {
      execFileSync("npm", ["install", "--legacy-peer-deps", "--no-audit", "--prefer-offline"], {
        cwd: ROOT, encoding: "utf8", stdio: "pipe", timeout: 240000, maxBuffer: 10 * 1024 * 1024
      });
    } catch (error) {
      if (error.code === "ENOENT") {
        await message.reply("⚠️ Source files update হয়েছে, কিন্তু hosting-এ npm executable পাওয়া যায়নি। Hosting dashboard থেকে redeploy/rebuild করো।");
      } else throw error;
    }
    await fs.writeJson(LAST_UPDATE_FILE, { at: new Date().toISOString(), commit: remoteSHA }, { spaces: 2 });
    await message.reply("✅ Update complete!\n🕒 Last update: " + formatBD(readLastUpdate()) + "\n🔄 Bot এখন automatically restart নিচ্ছে...");
    setTimeout(() => process.exit(2), 1800);
  } catch (error) {
    if (configBackup) fs.writeFileSync(configPath, configBackup);
    if (commandsBackup) fs.writeFileSync(commandsPath, commandsBackup);
    throw error;
  }
}

module.exports = {
  config: {
    name: "update", aliases: ["upgrade", "botupdate", "ckk", "checkupdate", "ckkupdate"], version: "4.3", author: "SHAKIL",
    countDown: 10, role: 0, category: "owner",
    shortDescription: { en: "Check and install latest official upstream updates" },
    guide: { en: "{pn} / -ckkupdate — check latest commit; reply 'Update now' to install" }
  },
  onStart: async function ({ message, event }) {
    if (!isMainOwner(event.senderID)) return message.reply("❌ শুধু Main Owner update check/install করতে পারবেন।");
    try {
      const latest = await latestInfo();
      const remoteSHA = await getRemoteSHA(latest);
      const localSHA = hasGit() ? (() => { try { return git(["rev-parse", "HEAD"]); } catch (_) { return ""; } })() :
        (fs.existsSync(SHA_FILE) ? fs.readFileSync(SHA_FILE, "utf8").trim() : "");
      const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
      const keyManager = require("../../system/APIKeys");
      const activeAI = ["GEMINI", "OPENROUTER", "OPENAI", "GROQ"].filter(provider => keyManager.hasKey(provider));
      const currentModels = [];
      if (keyManager.hasKey("GEMINI")) currentModels.push("Gemini gemini-2.5-flash-lite / gemini-2.5-flash");
      if (keyManager.hasKey("OPENROUTER")) currentModels.push("OpenRouter openai/gpt-4o-mini");
      if (keyManager.hasKey("OPENAI")) currentModels.push("OpenAI gpt-4o-mini");
      let alreadyCurrent = Boolean(localSHA && localSHA === remoteSHA);
      if (hasGit()) {
        try {
          git(["fetch", "https://github.com/" + REPO + ".git", BRANCH]);
          git(["merge-base", "--is-ancestor", "FETCH_HEAD", "HEAD"]);
          alreadyCurrent = true;
        } catch (_) { alreadyCurrent = false; }
      }
      const runtimeInfo = [
        "🤖 Bot: GOAT BOT V3 Pro v" + (pkg.version || "unknown"),
        "🟢 Node.js: " + process.version + " (required " + (pkg.engines?.node || "not specified") + ")",
        "🧠 AI provider(s): " + (activeAI.length ? activeAI.join(", ") : "none detected"),
        "🧩 AI model(s): " + (currentModels.length ? currentModels.join(" | ") : "not configured"),
        "🖥️ Runtime: " + process.platform + " / " + process.arch,
        "📦 Local commit: " + (localSHA ? localSHA.slice(0, 12) : "not recorded")
      ].join("\n");
      const sent = await message.reply(
        "📊 GOAT BOT SYSTEM INFO\n━━━━━━━━━━━━━━━━━━\n" + runtimeInfo +
        "\n\n🚀 OFFICIAL UPDATE CHECK\n━━━━━━━━━━━━━━━━━━\n" +
        "Latest GitHub commit: " + remoteSHA.slice(0, 12) + "\n" +
        "Latest update date/time: " + formatBD(latest.commit.committer.date) + "\n" +
        "Latest update: " + (latest.commit.message || "Repository update").split("\n")[0] + "\n" +
        "Source: github.com/" + REPO + "\n" +
        "Last update: " + (readLastUpdate() ? formatBD(readLastUpdate()) : "এই installation-এ এখনো update-time record নেই") + "\n\n" +
        "তোমার config.json ও configCommands.json settings অক্ষত থাকবে। Git না থাকলে archive fallback ব্যবহার হবে।\n\n" +
        (alreadyCurrent ? "✅ Latest update version: " + formatBD(latest.commit.committer.date) + "\n✅ No update available — তোমার bot latest commit-এ আছে।" : "🆕 UPDATE AVAILABLE!\nInstall করতে এই মেসেজে reply দিয়ে লিখো: Update now অথবা Upgrade")
      );
      if (!alreadyCurrent && sent?.messageID) global.GoatBot.onReply.set(sent.messageID, {
        name: "update", author: String(event.senderID), threadID: String(event.threadID), latestSHA: remoteSHA
      });
    } catch (error) {
      return message.reply("❌ Update check failed: " + error.message);
    }
  },
  onReply: async function ({ message, event, handleReply }) {
    if (!isMainOwner(event.senderID) || String(event.senderID) !== String(handleReply.author))
      return message.reply("❌ শুধু যে Main Owner update check করেছে, সে-ই install করতে পারবে।");
    if (!["update now", "upgrade"].includes(String(event.body || "").trim().toLowerCase()))
      return message.reply("Update বাতিল। Install করতে reply দিয়ে 'Update now' অথবা 'Upgrade' লিখো।");
    try {
      const latest = await latestInfo();
      const remoteSHA = await getRemoteSHA(latest);
      if (remoteSHA !== handleReply.latestSHA) return message.reply("ℹ️ নতুন commit এসেছে। আবার -update দিয়ে check করো।");
      await installUpdate(message, remoteSHA);
    } catch (error) {
      return message.reply("❌ Update failed: " + error.message);
    }
  }
};
