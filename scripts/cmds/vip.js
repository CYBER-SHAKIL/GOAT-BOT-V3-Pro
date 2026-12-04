const { writeFileSync } = require("fs-extra");

const OWNER_UID = "61595978663077";
const normalize = value => String(value ?? "").trim();

function getTargetUIDs(event, args) {
  const mentions = event?.mentions && typeof event.mentions === "object" ? Object.keys(event.mentions) : [];
  const raw = [
    event?.messageReply?.senderID,
    ...mentions,
    ...(args || []).map(value => String(value).replace(/[<>,]/g, ""))
  ];
  return [...new Set(raw.map(normalize).filter(uid => /^\d+$/.test(uid)))];
}

async function displayName(usersData, uid) {
  try { return await usersData.getName(uid) || "Unknown"; }
  catch { return "Unknown"; }
}

module.exports = {
  config: {
    name: "vip",
    version: "1.0.0",
    author: "SHAKIL-HOSSEN",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Manage VIP users" },
    longDescription: { en: "Add, remove and list VIP users. Only the main Owner and existing VIP users can change the list." },
    category: "owner",
    guide: {
      en: "{pn} add @mention | reply + {pn} add | {pn} add UID\n{pn} remove @mention | reply + {pn} remove | {pn} remove UID\n{pn} list"
    }
  },

  onStart: async function ({ message, event = {}, args = [], usersData }) {
    const cfg = global.GoatBot?.config || {};
    const senderID = normalize(event.senderID);
    const isOwner = senderID === OWNER_UID && normalize(cfg.ownerUID) === OWNER_UID;
    const isVIP = (Array.isArray(cfg.vipUsers) ? cfg.vipUsers : []).map(normalize).includes(senderID);
    const action = String(args[0] || "").toLowerCase();

    if (action === "list" || action === "-l") {
      const list = (Array.isArray(cfg.vipUsers) ? cfg.vipUsers : [])
        .map(normalize).filter(uid => uid && uid !== OWNER_UID);
      const lines = await Promise.all(list.map(async uid => `• ${await displayName(usersData, uid)} (${uid})`));
      return message.reply(`💎 VIP USER LIST\n━━━━━━━━━━━━━━━━━━\n${lines.length ? lines.join("\n") : "No VIP users added yet."}`);
    }

    if (!["add", "-a", "remove", "-r"].includes(action))
      return message.reply("Usage:\n-vip add @mention\n-vip remove @mention\n-vip list");

    if (!isOwner && !isVIP)
      return message.reply("❌ Only the main Owner or an existing VIP can add or remove VIP users.");

    const uids = getTargetUIDs(event, args.slice(1)).filter(uid => uid !== OWNER_UID);
    if (!uids.length)
      return message.reply("⚠️ Mention a user, reply to their message, or provide a numeric UID.");

    if (!Array.isArray(cfg.vipUsers)) cfg.vipUsers = [];
    cfg.vipUsers = [...new Set(cfg.vipUsers.map(normalize).filter(uid => uid && uid !== OWNER_UID))];

    const isAdd = action === "add" || action === "-a";
    const changed = [];
    const unchanged = [];

    for (const uid of uids) {
      const exists = cfg.vipUsers.includes(uid);
      if (isAdd && !exists) {
        cfg.vipUsers.push(uid);
        changed.push(uid);
      } else if (!isAdd && exists) {
        cfg.vipUsers = cfg.vipUsers.filter(item => item !== uid);
        changed.push(uid);
      } else {
        unchanged.push(uid);
      }
    }

    try {
      if (!global.client?.dirConfig) throw new Error("Config path is unavailable");
      writeFileSync(global.client.dirConfig, JSON.stringify(cfg, null, 2), "utf8");
    } catch (error) {
      return message.reply("❌ Could not save VIP list: " + error.message);
    }

    const lines = await Promise.all(changed.map(async uid => `• ${await displayName(usersData, uid)} (${uid})`));
    return message.reply(
      `${isAdd ? "💎 VIP ADDED" : "💎 VIP REMOVED"}\n${lines.length ? lines.join("\n") : "No changes made."}`
      + (unchanged.length ? `\n\nℹ️ Unchanged UID(s): ${unchanged.join(", ")}` : "")
    );
  }
};
