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
  const datePart = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric" }).format(date);
  const timePart = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: true }).format(date);
  return datePart + ", " + timePart + " (Bangladesh Time)";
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
    const isRender = Boolean(process.env.RENDER || process.env.RENDER_SERVICE_ID);
    const deployHook = process.env.RENDER_DEPLOY_HOOK_URL;
    if (isRender) {
      if (!deployHook) {
        await message.reply(
          "✅ Update files complete!\\n" +
          "⚠️ Render redeploy চালুর জন্য RENDER_DEPLOY_HOOK_URL সেট করা নেই।\\n" +
          "Bot-কে বন্ধ করছি না—Render Dashboard থেকে Deploy latest commit চালু করো, অথবা Deploy Hook URL environment variable-এ যোগ করো।"
        );
        return;
      }
      try {
        await axios.post(deployHook, null, { timeout: 20000 });
        await message.reply(
          "✅ Update complete!\\n🕒 Last update: " + formatBD(readLastUpdate()) +
          "\\n🚀 Render redeploy request পাঠানো হয়েছে। Deployment শেষ হলে Bot নিজে চালু হবে।"
        );
        return;
      } catch (deployError) {
        await message.reply(
          "⚠️ Source update হয়েছে, কিন্তু Render redeploy request ব্যর্থ: " +
          String(deployError.message || deployError).slice(0, 180) +
          "\\nBot বন্ধ করা হয়নি। Render Dashboard থেকে Deploy latest commit চালু করো।"
        );
        return;
      }
    }
    await message.reply("✅ Update complete!\\n🕒 Last update: " + formatBD(readLastUpdate()) + "\\n🔄 Bot restart request পাঠানো হচ্ছে...");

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
      const localSHA = hasGit()
        ? (() => { try { return git(["rev-parse", "HEAD"]); } catch (_) { return ""; } })()
        : (process.env.RENDER_GIT_COMMIT || process.env.GITHUB_SHA ||
          (fs.existsSync(SHA_FILE) ? fs.readFileSync(SHA_FILE, "utf8").trim() : ""));
      const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
      let alreadyCurrent = Boolean(localSHA && localSHA.toLowerCase() === remoteSHA.toLowerCase());
      if (hasGit()) {
        try {
          git(["fetch", "https://github.com/" + REPO + ".git", BRANCH]);
          git(["merge-base", "--is-ancestor", "FETCH_HEAD", "HEAD"]);
          alreadyCurrent = true;
        } catch (_) { alreadyCurrent = false; }
      }
      // On hosts without Git metadata, compare the commit baked into the deployment.
      // Never claim an update is available when the installed revision cannot be identified.
      const updateStatusKnown = Boolean(localSHA);
      const runtimeInfo = [
        "🤖 Bot: GOAT BOT V3 Pro v" + (pkg.version || "unknown"),
        "🟢 Node.js: " + process.version,
        "🖥️ Runtime: " + process.platform + " / " + process.arch
      ].join("\n");
      const sent = await message.reply(
        "📊 𝗚𝗢𝗔𝗧 𝗕𝗢𝗧 𝗦𝗬𝗦𝗧𝗘𝗠 𝗜𝗡𝗙𝗢\n━━━━━━━━━━━━━━━━━━\n" + runtimeInfo +
        "\n\n🚀 𝗢𝗙𝗙𝗜𝗖𝗜𝗔𝗟 𝗨𝗣𝗗𝗔𝗧𝗘\n━━━━━━━━━━━━━━━━━━\n" +
        "📦 Latest GitHub commit: " + remoteSHA.slice(0, 12) + "\n" +
        "🕒 Latest update: " + formatBD(latest.commit.committer.date) + "\n\n" +
        (!updateStatusKnown
          ? "ℹ️ Installed version শনাক্ত করা যায়নি; update status verify করা সম্ভব হয়নি।"
          : alreadyCurrent
            ? "✅ 𝗨𝗣𝗗𝗔𝗧𝗘 𝗡𝗢𝗧 𝗔𝗩𝗔𝗜𝗟𝗔𝗕𝗟𝗘 — Bot is up to date."
            : "🆕 𝗨𝗣𝗗𝗔𝗧𝗘 𝗔𝗩𝗔𝗜𝗟𝗔𝗕𝗟𝗘!\nএই মেসেজে reply দিয়ে 𝗨𝗽𝗴𝗿𝗮𝗱𝗲 লিখো।")
      );
      if (updateStatusKnown && !alreadyCurrent && sent?.messageID) global.GoatBot.onReply.set(sent.messageID, {
        commandName: "update", author: String(event.senderID), threadID: String(event.threadID), latestSHA: remoteSHA
      });
    } catch (error) {
      return message.reply("❌ Update check failed: " + error.message);
    }
  },
  onReply: async function ({ message, event, Reply }) {
    const handleReply = Reply;
    if (!handleReply || !isMainOwner(event.senderID) || String(event.senderID) !== String(handleReply.author))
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
