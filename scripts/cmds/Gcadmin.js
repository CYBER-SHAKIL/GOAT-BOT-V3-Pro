module.exports = {
  config: {
    name: "groupadmin",
    aliases: ["gcadmin"],
    version: "2.0",
    author: "SHAKIL-HOSSEN",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Manage Facebook group admins" },
    longDescription: { en: "Promote or demote a group member. The bot account must already be a group admin." },
    category: "Group",
    guide: {
      en: "{pn} add @mention | reply + {pn} add | {pn} add UID\n{pn} remove @mention | reply + {pn} remove | {pn} remove UID"
    }
  },

  onStart: async function ({ api, event, args = [], message }) {
    const OWNER_UID = "61595978663077";
    const cfg = global.GoatBot?.config || {};
    const senderID = String(event.senderID || "");
    const botAdmins = (cfg.adminBot || []).map(String);
    const action = String(args[0] || "").toLowerCase();

    if (!["add", "remove", "-a", "-r", "list", "-l"].includes(action))
      return message.reply("Usage: -groupadmin add @mention\\n-groupadmin remove @mention\\n-groupadmin list");

    let threadInfo;
    try {
      threadInfo = await api.getThreadInfo(event.threadID);
    } catch (error) {
      return message.reply("❌ Could not read this group's admin list: " + error.message);
    }

    const adminIDs = (threadInfo.adminIDs || []).map(item => String(item?.id ?? item));
    const isOwner = senderID === OWNER_UID && String(cfg.ownerUID || "") === OWNER_UID;
    const isBotAdmin = botAdmins.includes(senderID);
    const isVIP = (cfg.vipUsers || []).map(String).includes(senderID);
    const isGroupAdmin = adminIDs.includes(senderID);

    if (!isOwner && !isVIP && !isBotAdmin && !isGroupAdmin)
      return message.reply("❌ Only the main Owner, VIP, Bot Admin, or a group admin can use this command.");

    const botID = String(api.getCurrentUserID());
    if (action === "list" || action === "-l") {
      const rows = await Promise.all(adminIDs.map(async uid => {
        let name = uid;
        try { name = await global.db.usersData.getName(uid) || uid; } catch {}
        return `• ${name} (${uid})`;
      }));
      return message.reply(`👥 FACEBOOK GROUP ADMIN LIST\n━━━━━━━━━━━━━━━━━━\n${rows.length ? rows.join("\n") : "No group admins found."}`);
    }

    if (!adminIDs.includes(botID))
      return message.reply("❌ The bot account is not a group admin. Promote the bot first, then try again.");

    const mentions = event.mentions && typeof event.mentions === "object" ? Object.keys(event.mentions) : [];
    const rawUIDs = [
      event.messageReply?.senderID,
      ...mentions,
      ...args.slice(1).map(value => String(value).replace(/[<>,]/g, ""))
    ].filter(Boolean);
    const uid = [...new Set(rawUIDs.map(String).filter(value => /^\d+$/.test(value)))][0];

    if (!uid)
      return message.reply("⚠️ Mention a member, reply to their message, or provide a numeric UID.");

    const makeAdmin = action === "add" || action === "-a";
    const alreadyAdmin = adminIDs.includes(uid);
    if (makeAdmin && alreadyAdmin)
      return message.reply("ℹ️ This member is already a group admin.");
    if (!makeAdmin && !alreadyAdmin)
      return message.reply("ℹ️ This member is not a group admin.");

    try {
      await api.changeAdminStatus(event.threadID, uid, makeAdmin);
      let name = uid;
      try { name = await global.db.usersData.getName(uid) || uid; } catch {}
      return message.reply(
        makeAdmin
          ? `✅ GROUP ADMIN ADDED\n👤 ${name}\n🆔 ${uid}`
          : `✅ GROUP ADMIN REMOVED\n👤 ${name}\n🆔 ${uid}`
      );
    } catch (error) {
      console.error("[groupadmin]", error);
      return message.reply("❌ Facebook could not change this member's admin status. Check that the bot still has group-admin permission.");
    }
  }
};
