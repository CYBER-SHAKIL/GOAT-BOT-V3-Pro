const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "botnick",
    aliases: ["botnickname"],
    version: "4.0",
    author: "MD_SHAKIL",
    countDown: 30,
    role: 1,
    shortDescription: { en: "Set or clear the bot nickname in every group" },
    longDescription: { en: "botnick <name> updates all joined groups; botnick clear removes the bot nickname everywhere." },
    category: "owner",
    guide: { en: "{pn} <new nickname>\n{pn} clear" }
  },

  onStart: async function ({ api, event, args, message }) {
    const botID = String(api.getCurrentUserID());
    const input = args.join(" ").trim();
    const clear = /^(clear|reset|remove)$/i.test(input);

    if (!input) {
      return message.reply("❌ Nickname দিন।\nExample: -botnick Shakil Bot\nClear: -botnick clear");
    }
    if (!clear && input.length > 32) {
      return message.reply("❌ Nickname সর্বোচ্চ 32 characters হতে পারবে।");
    }

    const configPath = path.join(process.cwd(), "config.json");
    let config = null;
    try {
      config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    } catch (error) {
      console.warn("[botnick] Could not read config.json:", error.message);
    }

    const groups = new Map();
    const maxPages = 100;

    try {
      // Include both Inbox and Archived conversations so old groups are not skipped.
      for (const tag of ["INBOX", "ARCHIVED"]) {
        let cursor = null;
        for (let pageNo = 0; pageNo < maxPages; pageNo++) {
          const page = await api.getThreadList(100, cursor, [tag]);
          if (!Array.isArray(page) || page.length === 0) break;

          for (const thread of page) {
            if (thread?.isGroup && thread.threadID) {
              groups.set(String(thread.threadID), thread);
            }
          }

          if (page.length < 100) break;
          const timestamps = page
            .map(thread => Number(thread.timestamp || thread.lastMessageTimestamp || thread.serverTimestamp))
            .filter(value => Number.isInteger(value) && value > 0);
          if (!timestamps.length) break;
          const oldest = Math.min(...timestamps);
          if (cursor !== null && oldest >= Number(cursor)) break;
          cursor = oldest - 1;
        }
      }
    } catch (error) {
      console.error("[botnick] Group list fetch failed:", error?.stack || error);
      return message.reply("❌ Group list আনতে সমস্যা হয়েছে: " + (error?.message || "Unknown error"));
    }

    if (!groups.size) return message.reply("⚠️ Bot-এর কোনো group পাওয়া যায়নি।");

    const nickname = clear ? "" : input;
    let success = 0;
    const failed = [];

    const list = [...groups.values()];
    for (let i = 0; i < list.length; i++) {
      const thread = list[i];
      try {
        await api.changeNickname(nickname, thread.threadID, botID);
        success++;
      } catch (error) {
        failed.push({ name: thread.name || thread.threadID, reason: error?.message || String(error) });
        console.error("[botnick] Update failed:", thread.threadID, error?.message || error);
      }
      if (i < list.length - 1) await new Promise(resolve => setTimeout(resolve, 250));
    }

    if (config) {
      config.nickNameBot = nickname;
      try {
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2), "utf8");
        if (global.GoatBot) global.GoatBot.config = config;
      } catch (error) {
        console.error("[botnick] Config save failed:", error.message);
      }
    }

    const title = clear ? "Bot nickname cleared" : "Bot nickname updated";
    return message.reply(
      `✅ ${title}\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `📝 Nickname: ${clear ? "(empty)" : nickname}\n` +
      `👥 Groups found: ${groups.size}\n` +
      `✅ Updated: ${success}\n` +
      `❌ Failed: ${failed.length}` +
      (failed.length ? `\n\nFailed groups:\n${failed.slice(0, 8).map(item => "• " + item.name + ": " + item.reason).join("\n")}` : "")
    );
  }
};
