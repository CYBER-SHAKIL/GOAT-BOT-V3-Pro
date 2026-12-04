const adminCommand = require("./admin.js");

module.exports = {
        config: {
                name: "vip",
                aliases: [],
                version: "1.0",
                author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
                countDown: 5,
                role: 0,
                shortDescription: { en: "Show and manage VIP users" },
                longDescription: { en: "VIP list, VIP permissions, and VIP role management. Logic is centralized in admin.js." },
                category: "admin",
                guide: { en: "{pn} | {pn} permission | {pn} list | {pn} add @mention/UID | {pn} remove @mention/UID" }
        },
        onStart: async function (params) {
                return adminCommand.onStart({ ...params, commandName: "vip" });
        }
};
