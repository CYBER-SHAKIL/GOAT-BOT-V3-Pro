const { writeFileSync } = require("fs-extra");

const MAIN_OWNER_UID = "61595978663077";
const normalizeUID = value => String(value ?? "").trim();
const uniqueUIDs = values => [...new Set((Array.isArray(values) ? values : []).map(normalizeUID).filter(uid => /^\d+$/.test(uid)))];
function getMainOwnerUID(config) {
        return normalizeUID(config?.ownerUID) || MAIN_OWNER_UID;
}
function getTargetUIDs(event, args) {
        const ids = [];
        if (event?.messageReply?.senderID) ids.push(event.messageReply.senderID);
        if (event?.mentions && typeof event.mentions === "object") ids.push(...Object.keys(event.mentions));
        for (const arg of args || []) {
                const uid = String(arg).replace(/[<>,]/g, "");
                if (/^\d+$/.test(uid)) ids.push(uid);
        }
        return [...new Set(ids.map(normalizeUID).filter(uid => /^\d+$/.test(uid)))];
}
async function displayName(usersData, uid) {
        try { return await usersData.getName(uid) || "Unknown"; }
        catch { return "Unknown"; }
}

module.exports = {
        MAIN_OWNER_UID,
        getMainOwnerUID,
        config: {
                name: "admin",
                aliases: [],
                version: "4.0",
                author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
                countDown: 5,
                role: 0,
                shortDescription: { en: "Manage Owner, VIP and Bot Admin roles" },
                longDescription: { en: "Manage Bot Admins and VIPs, view role lists and check the main Owner UID from one command." },
                category: "admin",
                guide: { en: "{pn} add @tag/UID | {pn} remove @tag/UID | {pn} list\n{pn} vip add @tag/UID | {pn} vip remove @tag/UID | {pn} vip list\n{pn} owner" }
        },
        onStart: async function ({ message, args = [], usersData, event = {} }) {
                const cfg = global.GoatBot?.config || {};
                const senderID = normalizeUID(event.senderID);
                const ownerUID = getMainOwnerUID(cfg);
                const isOwner = senderID === ownerUID;
                const admins = uniqueUIDs(cfg.adminBot).filter(uid => uid !== ownerUID);
                const vips = uniqueUIDs(cfg.vipUsers).filter(uid => uid !== ownerUID);
                const role = isOwner ? "Owner" : vips.includes(senderID) ? "VIP" : admins.includes(senderID) ? "Bot Admin" : "User";

                let mode = String(args[0] || "").toLowerCase();
                let action = String(args[1] || "").toLowerCase();
                let targetArgs = args.slice(2);
                if (["add", "-a", "remove", "-r", "list", "-l"].includes(mode)) {
                        action = mode;
                        mode = "admin";
                        targetArgs = args.slice(1);
                }
                if (!mode) mode = "admin";
                if (mode === "owner") {
                        return message.reply("👑 MAIN OWNER\n━━━━━━━━━━━━━━━━━━\nUID: " + ownerUID + "\nSource: " + (normalizeUID(cfg.ownerUID) ? "config.json ownerUID" : "admin.js fallback") + "\nYour role: " + role);
                }
                if (!["admin", "vip"].includes(mode) || !["add", "-a", "remove", "-r", "list", "-l"].includes(action))
                        return message.reply("Usage:\n-admin add @mention/UID\n-admin remove @mention/UID\n-admin list\n-admin vip add @mention/UID\n-admin vip remove @mention/UID\n-admin vip list\n-admin owner");

                const isList = action === "list" || action === "-l";
                const isVIPMode = mode === "vip";
                if (isList) {
                        const list = isVIPMode ? vips : admins;
                        const rows = await Promise.all(list.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                        return message.reply((isVIPMode ? "💎 VIP USER LIST" : "🛡️ BOT ADMIN LIST") + "\n━━━━━━━━━━━━━━━━━━\n" + (rows.length ? rows.join("\n") : (isVIPMode ? "No VIP users added yet." : "No Bot Admins added yet.")));
                }

                const allowed = isOwner || vips.includes(senderID) || (!isVIPMode && admins.includes(senderID));
                if (!allowed)
                        return message.reply(isVIPMode
                                ? "❌ Only the main Owner or an existing VIP can manage VIP users."
                                : "❌ Only the main Owner, VIP, or Bot Admin can manage Bot Admins.");

                const targets = getTargetUIDs(event, targetArgs);
                if (!targets.length) return message.reply("⚠️ Mention/reply to a user or provide a numeric Facebook UID.");
                if (targets.includes(ownerUID)) return message.reply("👑 The main Owner UID is protected and cannot be added to or removed from role lists.");

                const current = isVIPMode ? vips : admins;
                const isAdd = action === "add" || action === "-a";
                const changed = [];
                const unchanged = [];
                for (const uid of targets) {
                        const exists = current.includes(uid);
                        if (isAdd && !exists) { current.push(uid); changed.push(uid); }
                        else if (!isAdd && exists) { current.splice(current.indexOf(uid), 1); changed.push(uid); }
                        else unchanged.push(uid);
                }

                cfg.adminBot = admins;
                cfg.vipUsers = vips;
                try {
                        if (!global.client?.dirConfig) throw new Error("Config path is unavailable");
                        writeFileSync(global.client.dirConfig, JSON.stringify(cfg, null, 2), "utf8");
                } catch (error) {
                        return message.reply("❌ Could not save config.json: " + error.message);
                }

                const lines = await Promise.all(changed.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                return message.reply((isVIPMode ? "💎 VIP " : "🛡️ BOT ADMIN ") + (isAdd ? "ADDED" : "REMOVED") + "\n━━━━━━━━━━━━━━━━━━\n" + (lines.length ? lines.join("\n") : "No changes made.") + (unchanged.length ? "\n\n⚠️ Unchanged: " + unchanged.join(", ") : ""));
        }
};
