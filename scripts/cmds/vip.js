const fs = require("fs-extra");
const { getOwnerUIDs, isOwnerUID } = require("./admin.js");

const normalizeUID = value => String(value ?? "").trim();
const uniqueUIDs = values => [...new Set((Array.isArray(values) ? values : []).map(normalizeUID).filter(uid => /^\\d+$/.test(uid)))];

function getTargetUIDs(event, args) {
        const ids = [];
        if (event?.messageReply?.senderID) ids.push(event.messageReply.senderID);
        if (event?.mentions && typeof event.mentions === "object") ids.push(...Object.keys(event.mentions));
        for (const arg of args || []) {
                for (const part of String(arg).split(/[\\s,]+/)) {
                        const uid = part.replace(/[<>]/g, "");
                        if (/^\\d+$/.test(uid)) ids.push(uid);
                }
        }
        return uniqueUIDs(ids);
}
async function displayName(usersData, uid) {
        try { return await usersData.getName(uid) || "Unknown"; }
        catch { return "Unknown"; }
}

module.exports = {
        config: {
                name: "vip",
                aliases: [],
                version: "2.0",
                author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
                countDown: 5,
                role: 0,
                shortDescription: { en: "Manage VIP users" },
                longDescription: { en: "VIP list, VIP permissions and VIP add/remove management." },
                category: "admin",
                guide: { en: "{pn} | {pn} permission | {pn} list | {pn} add @mention/UID | {pn} remove @mention/UID" }
        },
        onStart: async function ({ message, args = [], usersData, event = {} }) {
                const cfg = global.GoatBot?.config || {};
                const senderID = normalizeUID(event.senderID);
                const ownerUIDs = getOwnerUIDs(cfg);
                const vips = uniqueUIDs(cfg.vipUsers).filter(uid => !ownerUIDs.includes(uid));
                const action = String(args[0] || "").toLowerCase();

                if (!action || ["permission", "permissions", "perm"].includes(action))
                        return message.reply("💎 VIP PERMISSIONS\\n━━━━━━━━━━━━━━━━━━\\n• Bot Admin add/remove/list করতে পারবে\\n• VIP add/remove/list করতে পারবে\\n• Group Admin add/remove/list করতে পারবে\\n• সাধারণ Bot Admin command ব্যবহার করতে পারবে\\n• Owner-only command বা Addowner ব্যবহার করতে পারবে না");

                if (action === "list" || action === "-l") {
                        const rows = await Promise.all(vips.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                        return message.reply("💎 VIP USER LIST\\n━━━━━━━━━━━━━━━━━━\\n" + (rows.length ? rows.join("\\n") : "No VIP users added yet."));
                }

                if (!["add", "-a", "remove", "-r"].includes(action))
                        return message.reply("Usage:\\n-vip list\\n-vip permission\\n-vip add @mention/UID\\n-vip remove @mention/UID");

                if (!isOwnerUID(senderID, cfg) && !vips.includes(senderID))
                        return message.reply("❌ Only an Owner or existing VIP can manage VIP users.");

                const targets = getTargetUIDs(event, args.slice(1));
                if (!targets.length) return message.reply("⚠️ Mention/reply to a user or provide a numeric Facebook UID.");
                if (targets.some(uid => ownerUIDs.includes(uid)))
                        return message.reply("👑 Owner UIDs are protected and cannot be added to or removed from the VIP list.");

                const isAdd = action === "add" || action === "-a";
                const changed = [];
                const unchanged = [];
                for (const uid of targets) {
                        const exists = vips.includes(uid);
                        if (isAdd && !exists) { vips.push(uid); changed.push(uid); }
                        else if (!isAdd && exists) { vips.splice(vips.indexOf(uid), 1); changed.push(uid); }
                        else unchanged.push(uid);
                }
                cfg.vipUsers = vips;
                try {
                        if (!global.client?.dirConfig) throw new Error("Config path is unavailable");
                        fs.writeFileSync(global.client.dirConfig, JSON.stringify(cfg, null, 2), "utf8");
                } catch (error) {
                        return message.reply("❌ Could not save config.json: " + error.message);
                }
                const rows = await Promise.all(changed.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                return message.reply("💎 VIP " + (isAdd ? "ADDED" : "REMOVED") + "\\n━━━━━━━━━━━━━━━━━━\\n" + (rows.length ? rows.join("\\n") : "No changes made.") + (unchanged.length ? "\\n\\n⚠️ Unchanged: " + unchanged.join(", ") : ""));
        }
};
