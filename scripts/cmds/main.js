const fs = require("fs");
const path = require("path");

module.exports = {
        config: {
                name: "main",
                aliases: ["mainfile", "corefiles"],
                version: "1.0",
                author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
                countDown: 5,
                role: 0,
                shortDescription: { en: "Show the bot's main/core files" },
                longDescription: { en: "Lists important startup, config, handler and role-management files." },
                category: "system",
                guide: { en: "{pn}" }
        },
        onStart: async function ({ message }) {
                const root = process.cwd();
                const files = [
                        ["index.js", "Main entry point"],
                        ["Goat.js", "Bot startup and initialization"],
                        ["config.json", "Bot configuration"],
                        ["configCommands.json", "Command configuration"],
                        ["package.json", "Dependencies and scripts"],
                        ["bot/login/login.js", "Facebook login and session"],
                        ["bot/login/loadScripts.js", "Loads commands and event scripts"],
                        ["bot/handler/handlerEvents.js", "Message/event handler and role checks"],
                        ["scripts/cmds/admin.js", "Bot Admin management; combined role list"],
                        ["scripts/cmds/vip.js", "Standalone VIP list and management"],
                        ["scripts/cmds/Addowner.js", "Main Owner-only additional Owner manager"],
                        ["scripts/cmds/Gcadmin.js", "Facebook group admin manager"],
                        ["scripts/cmds/setting.js", "General bot settings panel"],
                        ["scripts/events/vip.js", "VIP event and cache handler"],
                        ["scripts/cmds/Shell.js", "Owner-only file manager"],
                        ["scripts/cmds/Shell3.js", "Owner-only shell command"],
                        ["scripts/cmds/fix.js", "Owner-only bot repair command"],
                        ["scripts/cmds/Owner2.js", "Owner information command"],
                        ["system/AIProvider.js", "Shared OpenRouter and Gemini AI fallback"],
                        ["scripts/cmds/ai.js", "General AI chat command"],
                        ["scripts/cmds/sysinfo.js", "System monitor command"],
                        ["scripts/cmds/up.js", "Uptime dashboard command"],
                        ["scripts/cmds/up2.js", "Second uptime dashboard"],
                        ["scripts/cmds/up3.js", "Third uptime dashboard"],
                        ["scripts/cmds/Bot.js", "Bot keyword AI reply"],
                        ["scripts/cmds/Baby.js", "Baby keyword AI reply"],
                        ["scripts/events/autoRelogin.js", "Connection watchdog and owner alerts"]
                ];
                const rows = files
                        .filter(([file]) => fs.existsSync(path.join(root, file)))
                        .map(([file, description], index) => (index + 1) + ". " + file + "\n   ↳ " + description);
                return message.reply("📂 BOT MAIN FILES\n━━━━━━━━━━━━━━━━━━\n" + rows.join("\n\n") + "\n\nTotal: " + rows.length + " core files");
        }
};
