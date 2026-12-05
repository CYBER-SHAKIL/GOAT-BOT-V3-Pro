module.exports = {
  config: {
    name: "kick",
    aliases: ["remove"],
    version: "3.1",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 1,
    description: { en: "Kick member(s) from group" },
    category: "box chat",
    guide: {
      en:
        "{pn} @mention         — kick mentioned user(s)\n" +
        "{pn} [UID]            — kick by user ID\n" +
        "{pn} (reply)          — kick replied user\n" +
        "{pn} all              — kick non-admin members"
    }
  },

  onStart: async function ({ message, event, args, api }) {
    const { threadID, senderID, mentions = {}, messageReply } = event;
    const botID = String(api.getCurrentUserID());
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

    try {
      const threadInfo = await api.getThreadInfo(threadID);
      if (!threadInfo || !threadInfo.isGroup) {
        return message.reply("❌ এই command শুধু group-এ ব্যবহার করা যাবে।");
      }

      // FCA builds return adminIDs either as UID strings or { id } objects.
      const rawAdminIDs = Array.isArray(threadInfo.adminIDs) ? threadInfo.adminIDs : [];\n      const adminIDs = new Set(rawAdminIDs.map(item =>
        String(item && typeof item === "object" ? (item.id ?? item.userID ?? item.uid ?? "") : item)
      ).filter(Boolean));
      const participantIDs = new Set((threadInfo.participantIDs || []).map(String));

      if (!adminIDs.has(botID)) {
        return message.reply("⚠️ Bot-কে আগে এই group-এর admin করতে হবে।");
      }

      if ((args[0] || "").toLowerCase() === "all") {
        const targets = [...participantIDs].filter(uid =>
          uid !== botID && uid !== String(senderID) && !adminIDs.has(uid)
        );
        if (!targets.length) return message.reply("ℹ️ Kick করার মতো member পাওয়া যায়নি।");

        const status = await message.reply(`⏳ ${targets.length} জন member remove করা হচ্ছে...`);
        let kicked = 0;
        const failed = [];

        for (const uid of targets) {
          try {
            await api.removeUserFromGroup(uid, threadID);
            kicked++;
          } catch (error) {
            failed.push(uid);
            console.error("[kick] remove failed:", uid, error?.message || error);
          }
          await sleep(350);
        }

        if (status?.messageID) {
          try { await api.unsendMessage(status.messageID); } catch (_) {}
        }
        return message.reply(
          `✅ Kick complete\n━━━━━━━━━━━━━━\n✅ Removed: ${kicked}\n❌ Failed: ${failed.length}` +
          (failed.length ? `\nUID: ${failed.slice(0, 10).join(", ")}` : "")
        );
      }

      const targets = new Set(Object.keys(mentions).map(String));
      if (targets.size === 0 && messageReply?.senderID) targets.add(String(messageReply.senderID));
      if (targets.size === 0 && /^\d{6,}$/.test(args[0] || "")) targets.add(String(args[0]));

      for (const uid of targets) {
        if (uid === botID) return message.reply("❌ Bot নিজেকে kick করতে পারবে না।");
        if (uid === String(senderID)) return message.reply("❌ নিজেকে kick করা যাবে না।");
        if (!participantIDs.has(uid)) return message.reply(`⚠️ UID ${uid} এই group-এর member নয়।`);
      }

      if (!targets.size) {
        return message.reply(
          "কাকে kick করতে হবে?\n" +
          "• Mention: -kick @Name\n" +
          "• Reply: -kick (কাউকে reply করে)\n" +
          "• UID: -kick 100000000000000\n" +
          "• Non-admin members: -kick all"
        );
      }

      let kicked = 0;
      const failed = [];
      for (const uid of targets) {
        try {
          await api.removeUserFromGroup(uid, threadID);
          kicked++;
        } catch (error) {
          failed.push({ uid, reason: error?.message || String(error) });
          console.error("[kick] remove failed:", uid, error?.message || error);
        }
        await sleep(350);
      }

      const lines = [`✅ Removed: ${kicked}`, `❌ Failed: ${failed.length}`];
      for (const item of failed.slice(0, 5)) lines.push(`• ${item.uid}: ${item.reason}`);
      return message.reply(lines.join("\n"));
    } catch (error) {
      console.error("[kick.js]", error?.stack || error);
      return message.reply("❌ Kick failed: " + (error?.message || "Unknown error"));
    }
  }
};
