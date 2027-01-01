const normalizeUID = value => String(value ?? "").trim();

// Used when "@name" is in the text but Messenger sent no mention data.
function findByName(text, users = []) {
  const clean = value => String(value || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  let rest = clean(text);
  const found = [];
  const names = [...new Set(users.map(u => clean(u.name)).filter(Boolean))].sort((a, b) => b.length - a.length);
  for (const name of names) {
    if (!rest.includes("@" + name)) continue;
    const same = users.filter(u => clean(u.name) === name);
    if (same.length === 1) found.push(String(same[0].id)); // same name twice: do not guess
    rest = rest.split("@" + name).join(" ");
  }
  return found;
}

const running = new Set(); // groups where kick all is running

module.exports = {
  config: {
    name: "kick",
    aliases: ["remove"],
    version: "3.7",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 1,
    description: { en: "Kick member(s) from group" },
    category: "box chat",
    guide: {
      en: "{pn} @mention — kick mentioned user(s)\n{pn} (reply) — kick replied user\n{pn} [UID] — kick by user ID\n{pn} all — kick all ({pn} all stop to stop)"
    }
  },

  onStart: async function ({ message, event, args = [], api }) {
    const threadID = event.threadID;
    const senderID = normalizeUID(event.senderID);
    const botID = normalizeUID(api.getCurrentUserID());
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

    // Waits for the callback or promise, and gives up after 20 seconds.
    const removeMember = uid => new Promise((resolve, reject) => {
      let settled = false;
      const done = error => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) reject(error);
        else resolve();
      };
      const timer = setTimeout(() => done(new Error("Facebook থেকে সাড়া পাওয়া যায়নি")), 20000);
      try {
        const result = api.removeUserFromGroup(uid, threadID, done);
        if (result && typeof result.then === "function") result.then(() => done(), done);
      } catch (error) {
        done(error);
      }
    });

    try {
      if (!threadID) return message.reply("❌ Group information পাওয়া যায়নি।");
      const threadInfo = await api.getThreadInfo(threadID);
      if (!threadInfo || threadInfo.isGroup === false)
        return message.reply("❌ এই command শুধু group-এ ব্যবহার করা যাবে।");

      const adminIDs = new Set((threadInfo.adminIDs || []).map(item => normalizeUID(item?.id ?? item)));
      const participantIDs = new Set((threadInfo.participantIDs || []).map(normalizeUID).filter(Boolean));

      if (!adminIDs.has(botID))
        return message.reply("⚠️ Bot-কে আগে এই group-এর admin করতে হবে।");

      const mentionUIDs = Object.keys(event.mentions || {}).map(normalizeUID).filter(Boolean);

      // "all" is checked only without mentions, because a member's name can contain "All".
      if (!mentionUIDs.length && /^all$/i.test(args[0] || "")) {
        const botAdmins = (global.GoatBot.config.adminBot || []).map(String);
        if (!botAdmins.includes(String(senderID)) || !adminIDs.has(senderID))
          return message.reply("❌ kick all শুধু সেই bot admin পারবে, যে এই group-এরও admin।");

        const action = String(args[1] || "").toLowerCase();
        if (action === "stop") {
          running.delete(threadID);
          return message.reply("🛑 kick all বন্ধ করা হলো।");
        }
        if (running.has(threadID)) return message.reply("⏳ kick all আগে থেকেই চলছে।");

        // Bot, bot admins and group admins stay.
        const members = [...participantIDs].filter(uid =>
          uid !== botID && !botAdmins.includes(String(uid)) && !adminIDs.has(uid));
        if (!members.length) return message.reply("কাউকে kick করার মতো নেই।");

        running.add(threadID);
        let removed = 0, errors = 0;
        try {
          await message.reply(`👢 ${members.length} জনকে kick করা শুরু হলো...`);
          for (const uid of members) {
            if (!running.has(threadID)) break;
            try {
              await removeMember(uid);
              removed++;
            } catch (error) {
              errors++;
              console.error("[kick all] failed:", uid, error?.message || error);
            }
            await sleep(1000);
          }
        } finally {
          running.delete(threadID);
        }
        return message.reply(`✅ Removed: ${removed}\n❌ Failed: ${errors}`);
      }

      // Order: mention, reply, "@name" typed in the text, then UID.
      let targets = mentionUIDs;
      if (!targets.length && event.messageReply?.senderID) targets = [normalizeUID(event.messageReply.senderID)];
      if (!targets.length) targets = findByName(args.join(" "), threadInfo.userInfo);
      if (!targets.length) targets = args.filter(a => /^\d{6,}$/.test(a));
      targets = [...new Set(targets)];
      if (!targets.length) console.log("[kick] no target:", event.type, event.mentions, args);

      if (!targets.length) {
        const prefix = global.utils.getPrefix(threadID);
        return message.reply(
          "কাকে kick করতে হবে?\n" +
          `• Mention: ${prefix}kick @Name\n` +
          `• Reply: member-এর message-এ reply দিয়ে ${prefix}kick\n` +
          `• UID: ${prefix}kick 100000000000000`
        );
      }

      let kicked = 0;
      const failed = [];
      for (const uid of targets) {
        let reason = "";
        if (uid === botID) reason = "Bot নিজেকে kick করতে পারবে না";
        else if (uid === senderID) reason = "নিজেকে kick করা যাবে না";
        else if (participantIDs.size && !participantIDs.has(uid)) reason = "এই group-এর member নয়";
        else if (adminIDs.has(uid)) reason = "Group admin-কে kick করা যাবে না";

        // A blocked target is listed as failed; the others are still removed.
        if (reason) {
          failed.push({ uid, reason });
          continue;
        }

        try {
          await removeMember(uid);
          kicked++;
        } catch (error) {
          failed.push({ uid, reason: error?.errorDescription || error?.error || error?.message || String(error) });
          console.error("[kick] remove failed:", uid, error?.stack || error);
        }
        await sleep(350);
      }

      const lines = [
        "👢 𝗞𝗜𝗖𝗞 𝗥𝗘𝗦𝗨𝗟𝗧",
        "━━━━━━━━━",
        "✅ Removed: " + kicked,
        "❌ Failed: " + failed.length
      ];
      for (const item of failed.slice(0, 5)) {
        lines.push("• " + item.uid + ": " + String(item.reason).replace(/[\r\n]+/g, " ").slice(0, 90));
      }
      lines.push("━━━━━━━━━", "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡");
      return message.reply(lines.join("\n"));
    } catch (error) {
      console.error("[Kick.js]", error?.stack || error);
      return message.reply("❌ Kick failed: " + String(error?.message || error).slice(0, 160));
    }
  }
};
