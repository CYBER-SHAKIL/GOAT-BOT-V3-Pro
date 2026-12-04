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
        onStart: async function ({ message, args = [], usersData, event = {} }) {
                const cfg = global.GoatBot?.config || {};
                const senderID = normalizeUID(event.senderID);
                const ownerUID = getMainOwnerUID(cfg);
                const ownerUIDs = getOwnerUIDs(cfg);
                const admins = uniqueUIDs(cfg.adminBot).filter(uid => !ownerUIDs.includes(uid));
                const vips = uniqueUIDs(cfg.vipUsers).filter(uid => !ownerUIDs.includes(uid));
                const action = String(args[0] || "").toLowerCase();
                const actionArgs = args.slice(1);
                const isOwner = isOwnerUID(senderID, cfg);
                const isVIP = vips.includes(senderID);
                const isBotAdmin = admins.includes(senderID);

                if (!action || ["permission", "permissions", "perm"].includes(action))
                        return message.reply("🛡️ BOT ADMIN PERMISSIONS\\n━━━━━━━━━━━━━━━━━━\\n• Bot Admin add/remove/list করতে পারবে\\n• Admin list-এ Main Owner, Additional Owner, VIP ও Bot Admin একসঙ্গে দেখতে পারবে\\n• Group Admin add/remove/list করতে পারবে\\n• VIP management শুধু VIP command দিয়ে হবে\\n• Owner-only command বা Addowner ব্যবহার করতে পারবে না");

                if (action === "list" || action === "-l") {
                        const ownerRows = await Promise.all(ownerUIDs.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")" + (uid === ownerUID ? " [MAIN]" : "")));
                        const vipRows = await Promise.all(vips.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                        const adminRows = await Promise.all(admins.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                        return message.reply("📋 BOT ROLE LISTS\\n━━━━━━━━━━━━━━━━━━\\n👑 OWNER LIST\\n" + (ownerRows.length ? ownerRows.join("\\n") : "None") + "\\n\\n💎 VIP LIST\\n" + (vipRows.length ? vipRows.join("\\n") : "None") + "\\n\\n🛡️ BOT ADMIN LIST\\n" + (adminRows.length ? adminRows.join("\\n") : "None"));
                }

                if (!["add", "-a", "remove", "-r"].includes(action))
                        return message.reply("Usage:\\n-admin list\\n-admin permission\\n-admin add @mention/UID\\n-admin remove @mention/UID");

                if (!isOwner && !isVIP && !isBotAdmin)
                        return message.reply("❌ Only an Owner, VIP, or existing Bot Admin can manage Bot Admins.");

                const targets = getTargetUIDs(event, actionArgs);
                if (!targets.length) return message.reply("⚠️ Mention/reply to a user or provide a numeric Facebook UID.");
                if (targets.some(uid => ownerUIDs.includes(uid)))
                        return message.reply("👑 Owner UIDs are protected and cannot be added to or removed from the Bot Admin list.");

                const isAdd = action === "add" || action === "-a";
                const changed = [];
                const unchanged = [];
                for (const uid of targets) {
                        const exists = admins.includes(uid);
                        if (isAdd && !exists) { admins.push(uid); changed.push(uid); }
                        else if (!isAdd && exists) { admins.splice(admins.indexOf(uid), 1); changed.push(uid); }
                        else unchanged.push(uid);
                }
                cfg.adminBot = admins;
                try {
                        if (!global.client?.dirConfig) throw new Error("Config path is unavailable");
                        fs.writeFileSync(global.client.dirConfig, JSON.stringify(cfg, null, 2), "utf8");
                } catch (error) {
                        return message.reply("❌ Could not save config.json: " + error.message);
                }
                const rows = await Promise.all(changed.map(async uid => "• " + await displayName(usersData, uid) + " (" + uid + ")"));
                return message.reply("🛡️ BOT ADMIN " + (isAdd ? "ADDED" : "REMOVED") + "\\n━━━━━━━━━━━━━━━━━━\\n" + (rows.length ? rows.join("\\n") : "No changes made.") + (unchanged.length ? "\\n\\n⚠️ Unchanged: " + unchanged.join(", ") : ""));
        }
};
