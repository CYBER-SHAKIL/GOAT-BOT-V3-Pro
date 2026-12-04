const fs = require("fs-extra");

const MAIN_OWNER_UID = "61595978663077";
const ADDITIONAL_OWNER_UIDS = [];
const normalizeUID = value => String(value ?? "").trim();
const uniqueUIDs = values => [...new Set((Array.isArray(values) ? values : []).map(normalizeUID).filter(uid => /^\d+$/.test(uid)))];

function getMainOwnerUID(config = global.GoatBot?.config || {}) {
        return normalizeUID(config?.ownerUID) || MAIN_OWNER_UID;
}
function getOwnerUIDs(config = global.GoatBot?.config || {}) {
        const main = getMainOwnerUID(config);
        const mirrored = normalizeUID(config?.ownerUID) ? uniqueUIDs(config?.ownerUIDs) : [];
        return uniqueUIDs([main, ...ADDITIONAL_OWNER_UIDS, ...mirrored]);
}
function isOwnerUID(uid, config = global.GoatBot?.config || {}) {
        return getOwnerUIDs(config).includes(normalizeUID(uid));
}
function isMainOwner(uid, config = global.GoatBot?.config || {}) {
        return normalizeUID(uid) === getMainOwnerUID(config);
}
function getTargetUIDs(event, args) {
        const ids = [];
        if (event?.messageReply?.senderID) ids.push(event.messageReply.senderID);
        if (event?.mentions && typeof event.mentions === "object") ids.push(...Object.keys(event.mentions));
        for (const arg of args || []) {
                for (const part of String(arg).split(/[\s,]+/)) {
                        const uid = part.replace(/[<>]/g, "");
                        if (/^\d+$/.test(uid)) ids.push(uid);
                }
        }
        return uniqueUIDs(ids);
}
async function displayName(usersData, uid) {
        try { return await usersData.getName(uid) || "Unknown"; }
        catch { return "Unknown"; }
}
function persistAdditionalOwners(ownerUIDs, config = global.GoatBot?.config || {}) {
        const next = uniqueUIDs(ownerUIDs).filter(uid => uid !== getMainOwnerUID(config));
        const source = fs.readFileSync(__filename, "utf8");
        const replacement = "const ADDITIONAL_OWNER_UIDS = " + JSON.stringify(next, null, 4) + ";";
        const updated = source.replace(/const ADDITIONAL_OWNER_UIDS = \[[\s\S]*?\];/, replacement);
        if (updated === source) throw new Error("Could not find the Owner UID storage section in admin.js");
        fs.writeFileSync(__filename, updated, "utf8");
        ADDITIONAL_OWNER_UIDS.splice(0, ADDITIONAL_OWNER_UIDS.length, ...next);

        // Mirror additional Owners into config only when config.ownerUID is explicitly set.
        if (normalizeUID(config?.ownerUID)) {
                config.ownerUIDs = next;
                if (!global.client?.dirConfig) throw new Error("Config path is unavailable");
                fs.writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2), "utf8");
        }
        return next;
}

module.exports = {
        MAIN_OWNER_UID,
        getMainOwnerUID,
        getOwnerUIDs,
        isOwnerUID,
        isMainOwner,
        persistAdditionalOwners,
        config: {
                name: "admin",
                aliases: [],
                version: "5.0",
                author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
                countDown: 5,
                role: 0,
                shortDescription: { en: "Manage Owner, VIP and Bot Admin roles" },
                longDescription: { en: "Manage all bot role lists and show role permissions from one command." },
                category: "admin",
                guide: { en: "{pn} list | {pn} add @tag/UID | {pn} remove @tag/UID\n{pn} vip list | {pn} vip add @tag/UID | {pn} vip remove @tag/UID\n-vip | -vip list" }
        },
        onStart: async function ({ message, args = [], usersData, event = {}, commandName = "admin" }) {
                const cfg = global.GoatBot?.config || {};
                const senderID = normalizeUID(event.senderID);
                const ownerUID = getMainOwnerUID(cfg);
                const ownerUIDs = getOwnerUIDs(cfg);
                const admins = uniqueUIDs(cfg.adminBot).filter(uid => !ownerUIDs.includes(uid));
                const vips = uniqueUIDs(cfg.vipUsers).filter(uid => !ownerUIDs.includes(uid));
                const invokedAsVIP = String(commandName).toLowerCase() === "vip";
                let mode = invokedAsVIP ? "vip" : "admin";
                let rest = args.slice();
                if (["admin", "vip"].includes(String(rest[0] || "").toLowerCase())) {
                        mode = String(rest[0]).toLowerCase();
                        rest = rest.slice(1);
                }
                const action = String(rest[0] || "").toLowerCase();
                const actionArgs = rest.slice(1);
                const isOwner = isOwnerUID(senderID, cfg);
                const isVIP = vips.includes(senderID);
                const isBotAdmin = admins.includes(senderID);

                if (!action || ["permission", "permissions", "perm"].includes(action)) {
                        if (mode === "vip")
                                return message.reply("💎 VIP PERMISSIONS\n━━━━━━━━━━━━━━━━━━\n• Bot Admin add/remove/list করতে পারবে\n• VIP add/remove/list করতে পারবে\n• Group Admin add/remove/list করতে পারবে\n• সাধারণ Bot Admin command ব্যবহার করতে পারবে\n• VIP ও Bot Admin management করতে পারবে\n• Owner-only command বা Addowner ব্যবহার করতে পারবে না");
                        return message.reply("🛡️ BOT ADMIN PERMISSIONS\n━━━━━━━━━━━━━━━━━━\n• Bot Admin add/remove/list করতে পারবে\n• Admin list-এ Owner, VIP ও Bot Admin দেখতে পারবে\n• Group Admin add/remove/list করতে পারবে\n• সাধারণ Bot Admin command ব্যবহার করতে পারবে\n• VIP list management বা Owner-only command ব্যবহার করতে পারবে না\n• Owner-only command ব্যবহার করতে পারবে না");
                }

                if (action === "list" || action === "-l") {
                        if (mode === "vip") {
                                const rows = await Promise.all(vips.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                                return message.reply("💎 VIP USER LIST\n━━━━━━━━━━━━━━━━━━\n" + (rows.length ? rows.join("\n") : "No VIP users added yet."));
                        }
                        const sections = [];
                        const ownerRows = await Promise.all(ownerUIDs.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")" + (uid === ownerUID ? " [MAIN]" : "")));
                        const vipRows = await Promise.all(vips.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                        const adminRows = await Promise.all(admins.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                        sections.push("👑 OWNER LIST\n" + (ownerRows.length ? ownerRows.join("\n") : "None"));
                        sections.push("💎 VIP LIST\n" + (vipRows.length ? vipRows.join("\n") : "None"));
                        sections.push("🛡️ BOT ADMIN LIST\n" + (adminRows.length ? adminRows.join("\n") : "None"));
                        return message.reply("📋 BOT ROLE LISTS\n━━━━━━━━━━━━━━━━━━\n" + sections.join("\n\n"));
                }

                if (!["add", "-a", "remove", "-r"].includes(action))
                        return message.reply("Usage:\n-admin list\n-admin add @mention/UID\n-admin remove @mention/UID\n-admin vip list\n-admin vip add @mention/UID\n-admin vip remove @mention/UID\n-vip | -vip list");

                const isVIPMode = mode === "vip";
                const allowed = isOwner || isVIP || (!isVIPMode && isBotAdmin);
                if (!allowed)
                        return message.reply(isVIPMode
                                ? "❌ Only an Owner or existing VIP can manage VIP users."
                                : "❌ Only an Owner, VIP, or Bot Admin can manage Bot Admins.");

                const targets = getTargetUIDs(event, actionArgs);
                if (!targets.length) return message.reply("⚠️ Mention/reply to a user or provide a numeric Facebook UID.");
                if (targets.some(uid => ownerUIDs.includes(uid)))
                        return message.reply("👑 Owner UIDs are protected and cannot be added to or removed from Admin/VIP lists.");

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
                        fs.writeFileSync(global.client.dirConfig, JSON.stringify(cfg, null, 2), "utf8");
                } catch (error) {
                        return message.reply("❌ Could not save config.json: " + error.message);
                }
                const rows = await Promise.all(changed.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                return message.reply((isVIPMode ? "💎 VIP " : "🛡️ BOT ADMIN ") + (isAdd ? "ADDED" : "REMOVED") + "\n━━━━━━━━━━━━━━━━━━\n" + (rows.length ? rows.join("\n") : "No changes made.") + (unchanged.length ? "\n\n⚠️ Unchanged: " + unchanged.join(", ") : ""));
        }
};
