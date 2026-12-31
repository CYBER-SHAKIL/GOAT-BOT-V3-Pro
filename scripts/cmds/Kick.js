module.exports = {
  config: {
    name: "kick",
    aliases: ["remove"],
    version: "3.2",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 1,
    description: { en: "Kick member(s) from group" },
    category: "box chat",
    guide: {
      en: "{pn} @mention — kick mentioned user(s)\n{pn} (reply) — kick replied user\n{pn} [UID] — kick by user ID"
    }
  },

  onStart: async function ({ message, event, args = [], api }) {
    const { threadID, senderID, mentions = {}, messageReply } = event;
    const botID = String(api.getCurrentUserID());
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const normalizeID = value => {
      if (value === null || value === undefined) return "";
      if (typeof value === "object")
        return normalizeID(value.id ?? value.userID ?? value.uid ?? value.senderID);
      const id = String(value).trim();
      return /^\d+$/.test(id) ? id : "";
    };

    try {
      const threadInfo = await api.getThreadInfo(threadID);
      if (!threadInfo || !threadInfo.isGroup)
        return message.reply("❌ এই command শুধু group-এ ব্যবহার করা যাবে।");

      const adminIDs = new Set((Array.isArray(threadInfo.adminIDs) ? threadInfo.adminIDs : []).map(normalizeID).filter(Boolean));
      const participantIDs = new Set((Array.isArray(threadInfo.participantIDs) ? threadInfo.participantIDs : []).map(normalizeID).filter(Boolean));

      if (!adminIDs.has(botID))
        return message.reply("⚠️ Bot-কে আগে এই group-এর admin করতে হবে।");

      const rawArgs = args.map(value => String(value).trim());
      if (rawArgs.some(value => /^all$/i.test(value)))
        return message.reply("⚠️ নিরাপত্তার জন্য এই command দিয়ে একসাথে সবাইকে kick করা যাবে না। একজনকে mention, reply অথবা UID দিয়ে নির্বাচন করো।");

      const targets = new Set();

      // Resolve only one target source: mention > replied user > numeric UID.
      if (mentions && typeof mentions === "object" && Object.keys(mentions).length) {
        for (const key of Object.keys(mentions)) {
          const uid = normalizeID(key);
          if (uid) targets.add(uid);
        }
      } else {
        const replyUID = normalizeID(messageReply?.senderID);
        if (replyUID) {
          targets.add(replyUID);
        } else {
          for (const arg of rawArgs) {
            for (const match of (arg.match(/\b\d{6,}\b/g) || [])) {
              const uid = normalizeID(match);
              if (uid) targets.add(uid);
            }
          }
        }
      }

      if (!targets.size) {
        return message.reply(
          "কাকে kick করতে হবে?\n" +
          "• Mention: -kick @Name\n" +
          "• Reply: -kick (কাউকে reply করে)\n" +
          "• UID: -kick 100000000000000"
        );
      }

      for (const uid of targets) {
        if (uid === botID) return message.reply("❌ Bot নিজেকে kick করতে পারবে না।");
        if (uid === String(senderID)) return message.reply("❌ নিজেকে kick করা যাবে না।");
        if (participantIDs.size > 0 && !participantIDs.has(uid))
          return message.reply(`⚠️ UID ${uid} এই group-এর member নয়।`);
        if (adminIDs.has(uid))
          return message.reply(`❌ Group admin-কে kick করা যাবে না: ${uid}`);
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

      const lines = [
        "👢 𝗞𝗜𝗖𝗞 𝗥𝗘𝗦𝗨𝗟𝗧",
        "━━━━━━━━━━━━━━━━",
        "✅ Removed: " + kicked,
        "❌ Failed: " + failed.length
      ];
      for (const item of failed.slice(0, 5)) {
        const reason = String(item.reason || "Unknown error").replace(/[\r\n]+/g, " ").slice(0, 90);
        lines.push("• " + item.uid + ": " + reason);
      }
      lines.push("━━━━━━━━━━━━━━━━", "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡");
      return message.reply(lines.join("\n"));
    } catch (error) {
      console.error("[Kick.js]", error?.stack || error);
      return message.reply("❌ Kick failed: " + (error?.message || "Unknown error"));
    }
  }
};
