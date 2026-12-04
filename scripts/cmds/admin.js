const { writeFileSync } = require("fs-extra");

const normalizeUID = value => String(value ?? "").trim();

function getTargetUIDs(event, args) {
        const ids = [];
        if (event?.messageReply?.senderID)
                ids.push(event.messageReply.senderID);

        const mentions = event?.mentions && typeof event.mentions === "object"
                ? Object.keys(event.mentions)
                : [];
        ids.push(...mentions);

        // Also accept one or more numeric Facebook UIDs after the action.
        for (const arg of args || []) {
                const uid = String(arg).replace(/[<>,]/g, "");
                if (/^\d+$/.test(uid))
                        ids.push(uid);
        }

        return [...new Set(ids.map(normalizeUID).filter(Boolean))];
}

async function getDisplayName(usersData, uid) {
        try {
                return await usersData.getName(uid) || "Unknown";
        } catch {
                return "Unknown";
        }
}

module.exports = {
        config: {
                name: "admin",
                aliases: ["operator"],
                version: "3.1",
                author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
                countDown: 5,
                role: 0,
                shortDescription: { en: "Manage bot operators" },
                longDescription: { en: "Add/remove bot operators (owner only), list operators (everyone)" },
                category: "box chat",
                guide: {
                        en: "{pn} add @tag | reply + {pn} add | {pn} add UID\n{pn} remove @tag | reply + {pn} remove | {pn} remove UID\n{pn} list"
                }
        },

        langs: {
                en: {
                        added: "✅ Added %1 operator(s):\\n%2",
                        alreadyAdmin: "\\n⚠️ Already operator:\\n%1",
                        missingIdAdd: "⚠️ Mention/reply to a user or provide a numeric UID.",
                        removed: "✅ Removed %1 operator(s):\\n%2",
                        notAdmin: "⚠️ Not an operator:\\n%1",
                        missingIdRemove: "⚠️ Mention/reply to a user or provide a numeric UID."
                }
        },

        onStart: async function ({ message, args = [], usersData, event = {}, getLang }) {
                const cfg = global.GoatBot?.config || {};
                const senderID = normalizeUID(event.senderID);
                const owners = [cfg.ownerUID, process.env.OWNER_UID]
                        .map(normalizeUID)
                        .filter(Boolean);
                const isOwner = owners.includes(senderID);

                const action = String(args[0] || "").toLowerCase();
                const reply = (key, ...values) => typeof getLang === "function"
                        ? message.reply(getLang(key, ...values))
                        : message.reply(values.length ? values.join("\\n") : key);

                if (action === "list" || action === "-l") {
                        const operators = Array.isArray(cfg.adminBot) ? cfg.adminBot : [];
                        const names = await Promise.all(operators.map(async uid => ({
                                uid: normalizeUID(uid),
                                name: await getDisplayName(usersData, normalizeUID(uid))
                        })));
                        const ownerUID = normalizeUID(cfg.ownerUID) || "Not configured";
                        return message.reply(
`👑 BOT OPERATOR LIST
━━━━━━━━━━━━━━━━━━
Owner UID: ${ownerUID}

Operators (${names.length}):
${names.length
        ? names.map((item, index) => `${index + 1}. ${item.name} ( ${item.uid} )`).join("\\n")
        : "No operators added yet."}
━━━━━━━━━━━━━━━━━━`
                        );
                }

                if (!["add", "-a", "remove", "-r"].includes(action))
                        return message.reply("Usage:\\n-admin add @mention\\n-admin remove @mention\\n-admin list");

                if (!isOwner)
                        return message.reply("❌ Access denied. Only the configured bot owner can manage operators.");

                const isAdd = action === "add" || action === "-a";
                const uids = getTargetUIDs(event, args.slice(1));
                if (!uids.length)
                        return reply(isAdd ? "missingIdAdd" : "missingIdRemove");

                if (!Array.isArray(cfg.adminBot))
                        cfg.adminBot = [];

                const current = new Set(cfg.adminBot.map(normalizeUID));
                const changed = [];
                const unchanged = [];

                for (const uid of uids) {
                        if (isAdd) {
                                if (current.has(uid)) {
                                        unchanged.push(uid);
                                } else {
                                        cfg.adminBot.push(uid);
                                        current.add(uid);
                                        changed.push(uid);
                                }
                        } else {
                                if (current.has(uid)) {
                                        cfg.adminBot = cfg.adminBot.filter(id => normalizeUID(id) !== uid);
                                        current.delete(uid);
                                        changed.push(uid);
                                } else {
                                        unchanged.push(uid);
                                }
                        }
                }

                try {
                        if (!global.client?.dirConfig)
                                throw new Error("global.client.dirConfig is not configured");
                        writeFileSync(global.client.dirConfig, JSON.stringify(cfg, null, 2), "utf8");
                } catch (error) {
                        // Restore in-memory state from the on-disk config on next restart;
                        // do not report a successful update when persistence failed.
                        return message.reply(`❌ Could not save config.json: ${error.message}`);
                }

                const changedLines = await Promise.all(changed.map(async uid =>
                        `• ${await getDisplayName(usersData, uid)} (${uid})`
                ));
                const unchangedLines = unchanged.map(uid => `• ${uid}`);

                const heading = isAdd ? "✅ OPERATOR ADDED" : "✅ OPERATOR REMOVED";
                const unchangedHeading = isAdd ? "Already operator:" : "Not an operator:";
                return message.reply(
` ${heading}
${changed.length ? changedLines.join("\\n") : "No changes made."}
${unchanged.length ? `\\n⚠️ ${unchangedHeading}\\n${unchangedLines.join("\\n")}` : ""}`
                );
        }
};
