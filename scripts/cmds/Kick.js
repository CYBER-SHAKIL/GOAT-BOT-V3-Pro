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
        "{pn} (reply)          — kick replied user\n" +
        "{pn} [UID]            — kick by user ID"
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
      const rawAdminIDs = Array.isArray(threadInfo.adminIDs) ? threadInfo.adminIDs : [];
      const adminIDs = new Set(rawAdminIDs.map(item =>
        String(item && typeof item === "object" ? (item.id ?? item.userID ?? item.uid ?? "") : item)
      ).filter(Boolean));
      const participantIDs = new Set((threadInfo.participantIDs || []).map(String));

      if (!adminIDs.has(botID)) {
        return message.reply("⚠️ Bot-কে আগে এই group-এর admin করতে হবে।");
      }

      const mentionCandidates = Object.entries(mentions || {}).flatMap(([key, value]) => [
        key,
        typeof value === "string" ? value : value?.id || value?.userID || value?.uid
      ]).filter(Boolean).map(String);
      const targets = new Set(mentionCandidates.filter(uid => participantIDs.has(uid)));

      if (targets.size === 0 && messageReply?.senderID)
        targets.add(String(messageReply.senderID));

      if (targets.size === 0) {
        const uidMatch = (args.join(" ").match(/\b\d{6,}\b/) || [])[0];
        if (uidMatch) targets.add(uidMatch);
      }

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
          "• UID: -kick 100000000000000"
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
      console.error("[Kick.js]", error?.stack || error);
      return message.reply("❌ Kick failed: " + (error?.message || "Unknown error"));
    }
  }
};
