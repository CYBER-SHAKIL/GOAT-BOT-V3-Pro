const { getTargetUID, getMentionUIDs, normalizeUID } = require("../../system/TargetResolver");

module.exports = {
  config: {
    name: "kick",
    aliases: ["remove"],
    version: "3.3",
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
    const threadID = event.threadID;
    const senderID = normalizeUID(event.senderID);
    const botID = normalizeUID(api.getCurrentUserID());
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

    // This FCA method is callback-based; awaiting its return value alone can
    // report success before the removal request has actually completed.
    const removeMember = uid => new Promise((resolve, reject) => {
      let settled = false;
      const done = error => {
        if (settled) return;
        settled = true;
        if (error) reject(error);
        else resolve();
      };
      try {
        const result = api.removeUserFromGroup(uid, threadID, done);
        if (result && typeof result.then === "function") result.then(() => done(), done);
      } catch (error) {
        done(error);
      }
    });

    try {
      if (!threadID) return message.reply("❌ Group information পাওয়া যায়নি।");
      const threadInfo = await api.getThreadInfo(threadID);
      if (!threadInfo || threadInfo.isGroup === false)
        return message.reply("❌ এই command শুধু group-এ ব্যবহার করা যাবে।");

      const adminIDs = new Set((threadInfo.adminIDs || []).map(item => normalizeUID(item?.id ?? item)));
      const participantIDs = new Set((threadInfo.participantIDs || []).map(normalizeUID).filter(Boolean));

      if (!adminIDs.has(botID))
        return message.reply("⚠️ Bot-কে আগে এই group-এর admin করতে হবে।");

      if (args.some(value => /^all$/i.test(String(value).trim())))
        return message.reply("⚠️ একসাথে সবাইকে kick করা যাবে না। নির্দিষ্ট member-কে mention, reply অথবা UID দাও।");

      const mentionUIDs = getMentionUIDs(event);
      const targetUID = getTargetUID(event, args, { allowSelf: false });
      const targets = mentionUIDs.length ? [...new Set(mentionUIDs)] : (targetUID ? [targetUID] : []);

      if (!targets.length) {
        return message.reply(
          "কাকে kick করতে হবে?\n" +
          "• Mention: -kick @Name\n" +
          "• Reply: member-এর message-এ reply দিয়ে -kick\n" +
          "• UID: -kick 100000000000000"
        );
      }

      for (const uid of targets) {
        if (uid === botID) return message.reply("❌ Bot নিজেকে kick করতে পারবে না।");
        if (uid === senderID) return message.reply("❌ নিজেকে kick করা যাবে না।");
        if (participantIDs.size && !participantIDs.has(uid))
          return message.reply(`⚠️ UID ${uid} এই group-এর member নয়।`);
        if (adminIDs.has(uid))
          return message.reply(`❌ Group admin-কে kick করা যাবে না: ${uid}`);
      }

      let kicked = 0;
      const failed = [];
      for (const uid of targets) {
        try {
          await removeMember(uid);
          kicked++;
        } catch (error) {
          failed.push({ uid, reason: error?.message || String(error) });
          console.error("[kick] remove failed:", uid, error?.stack || error);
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
        lines.push("• " + item.uid + ": " + String(item.reason || "Unknown error").replace(/[\r\n]+/g, " ").slice(0, 90));
      }
      lines.push("━━━━━━━━━━━━━━━━", "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡");
      return message.reply(lines.join("\n"));
    } catch (error) {
      console.error("[Kick.js]", error?.stack || error);
      return message.reply("❌ Kick failed: " + String(error?.message || "Unknown error").slice(0, 160));
    }
  }
};
