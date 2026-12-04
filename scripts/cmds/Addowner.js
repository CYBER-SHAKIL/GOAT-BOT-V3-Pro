const { getMainOwnerUID, isMainOwner, getOwnerUIDs, persistAdditionalOwners } = require("./admin.js");

const normalizeUID = value => String(value ?? "").trim();
const uniqueUIDs = values => [...new Set(values.map(normalizeUID).filter(uid => /^\d+$/.test(uid)))];

module.exports = {
        config: {
                name: "addowner",
                aliases: ["owneradd"],
                version: "2.0",
                author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
                countDown: 5,
                role: 0,
                shortDescription: { en: "Manage additional bot Owners (Main Owner only)" },
                longDescription: { en: "Only the configured/fallback Main Owner can add, remove or list additional Owner UIDs." },
                category: "owner",
                guide: { en: "{pn} add @mention/UID | {pn} remove @mention/UID | {pn} list" }
        },
        onStart: async function ({ message, args = [], event = {}, usersData }) {
                const cfg = global.GoatBot?.config || {};
                const senderID = normalizeUID(event.senderID);
                const mainOwnerUID = getMainOwnerUID(cfg);
                if (!isMainOwner(senderID, cfg))
                        return message.reply("❌ এই কমান্ডটি শুধু Main Owner ব্যবহার করতে পারবেন।");

                const action = String(args[0] || "").toLowerCase();
                const current = getOwnerUIDs(cfg).filter(uid => uid !== mainOwnerUID);
                if (action === "list" || action === "-l") {
                        const all = getOwnerUIDs(cfg);
                        const rows = await Promise.all(all.map(async uid => {
                                let name = uid;
                                try { name = await usersData.getName(uid) || uid; } catch {}
                                return "• " + name + " (" + uid + ")" + (uid === mainOwnerUID ? " [MAIN OWNER]" : "");
                        }));
                        return message.reply("👑 OWNER LIST\n━━━━━━━━━━━━━━━━━━\n" + rows.join("\n"));
                }
                if (!["add", "-a", "remove", "-r"].includes(action))
                        return message.reply("Usage:\n-addowner add @mention/UID\n-addowner remove @mention/UID\n-addowner list");

                const ids = [];
                if (event.messageReply?.senderID) ids.push(event.messageReply.senderID);
                if (event.mentions && typeof event.mentions === "object") ids.push(...Object.keys(event.mentions));
                for (const arg of args.slice(1)) {
                        for (const part of String(arg).split(/[\s,]+/)) {
                                const uid = part.replace(/[<>]/g, "");
                                if (/^\d+$/.test(uid)) ids.push(uid);
                        }
                }
                const targets = uniqueUIDs(ids);
                if (!targets.length) return message.reply("⚠️ Mention/reply to a user or provide numeric UID.");
                if (targets.includes(mainOwnerUID)) return message.reply("❌ Main Owner UID cannot be added or removed from the additional Owner list.");

                const isAdd = action === "add" || action === "-a";
                const changed = [];
                for (const uid of targets) {
                        const exists = current.includes(uid);
                        if (isAdd && !exists) { current.push(uid); changed.push(uid); }
                        else if (!isAdd && exists) { current.splice(current.indexOf(uid), 1); changed.push(uid); }
                }
                try {
                        persistAdditionalOwners(current, cfg);
                } catch (error) {
                        return message.reply("❌ Owner list save failed: " + error.message);
                }
                const rows = await Promise.all(changed.map(async uid => {
                        let name = uid;
                        try { name = await usersData.getName(uid) || uid; } catch {}
                        return "• " + name + " (" + uid + ")";
                }));
                return message.reply("👑 ADDITIONAL OWNER " + (isAdd ? "ADDED" : "REMOVED") + "\n━━━━━━━━━━━━━━━━━━\n" + (rows.length ? rows.join("\n") : "No changes made.") + (cfg.ownerUID ? "\n\nConfig ownerUID is set: mirrored ownerUIDs into config.json." : "\n\nConfig ownerUID is blank: saved only in admin.js."));
        }
};
