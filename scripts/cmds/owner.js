const fs = require("fs-extra");
const { getMainOwnerUID, getOwnerUIDs, isMainOwner } = require("./admin.js");
const { getTargetUID } = require("../../system/TargetResolver");

const uniqueUIDs = values => [...new Set((Array.isArray(values) ? values : []).map(value => String(value ?? "").trim()).filter(uid => /^\d+$/.test(uid)))];

module.exports = {
    config: {
        name: "owner",
        aliases: [],
        version: "1.0",
        author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
        countDown: 5,
        role: 0,
        shortDescription: { en: "Manage additional bot owners" },
        longDescription: { en: "Only the main owner can add or remove additional owners." },
        category: "admin",
        guide: { en: "{pn} list | {pn} add @mention/UID | {pn} remove @mention/UID" }
    },

    onStart: async function ({ message, args = [], usersData, event = {} }) {
        const cfg = global.GoatBot?.config || {};
        const senderID = String(event.senderID || "");
        const mainOwner = getMainOwnerUID(cfg);
        const owners = getOwnerUIDs(cfg);
        const action = String(args[0] || "").toLowerCase();

        if (!isMainOwner(senderID, cfg))
            return message.reply("⛔ শুধু Main Owner অতিরিক্ত Owner add/remove করতে পারবেন।");

        if (!action || ["list", "-l"].includes(action)) {
            const rows = await Promise.all(owners.map(async uid => {
                let name = "Unknown";
                try { name = await usersData.getName(uid) || name; } catch {}
                return "• " + name + " (" + uid + ")" + (uid === mainOwner ? " [MAIN OWNER]" : " [OWNER]");
            }));
            return message.reply("👑 BOT OWNER LIST\n━━━━━━━━━━━━━━━━━━\n" + rows.join("\n"));
        }

        if (!["add", "-a", "remove", "-r"].includes(action))
            return message.reply("Usage:\n-owner list\n-owner add @mention/UID\n-owner remove @mention/UID");

        const target = getTargetUID(event, args.slice(1));
        if (!target)
            return message.reply("⚠️ কাউকে mention/reply করো অথবা numeric Facebook UID দাও।");
        if (target === mainOwner)
            return message.reply("👑 Main Owner-কে এই command দিয়ে remove করা যাবে না।");

        const additional = uniqueUIDs(cfg.ownerUIDs).filter(uid => uid !== mainOwner);
        const adding = action === "add" || action === "-a";
        const exists = additional.includes(target);
        if (adding && !exists) additional.push(target);
        else if (!adding && exists) additional.splice(additional.indexOf(target), 1);
        else return message.reply(adding ? "ℹ️ এই UID আগে থেকেই Owner আছে।" : "ℹ️ এই UID Additional Owner list-এ নেই।");

        cfg.ownerUIDs = additional;
        try {
            if (!global.client?.dirConfig) throw new Error("Config path is unavailable");
            fs.writeFileSync(global.client.dirConfig, JSON.stringify(cfg, null, 2), "utf8");
        } catch (error) {
            return message.reply("❌ config.json save করা যায়নি: " + error.message);
        }

        let name = "Unknown";
        try { name = await usersData.getName(target) || name; } catch {}
        return message.reply("👑 OWNER " + (adding ? "ADDED" : "REMOVED") + "\n━━━━━━━━━━━━━━━━━━\n• " + name + " (" + target + ")");
    }
};
