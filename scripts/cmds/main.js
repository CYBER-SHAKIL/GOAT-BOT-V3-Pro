const fs = require("fs");
const path = require("path");

module.exports = {
  config: {
    name: "main",
    aliases: ["mainfile", "corefiles", "commandfiles"],
    version: "2.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Show all command files automatically" },
    longDescription: { en: "Lists every JavaScript command file currently present in scripts/cmds. New files appear and deleted files disappear automatically." },
    category: "system",
    guide: { en: "{pn} [page]" }
  },

  onStart: async function ({ message, args }) {
    const commandDir = path.join(process.cwd(), "scripts", "cmds");
    if (!fs.existsSync(commandDir)) return message.reply("❌ scripts/cmds directory পাওয়া যায়নি।");

    const files = fs.readdirSync(commandDir)
      .filter(file => file.endsWith(".js"))
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

    if (!files.length) return message.reply("📂 কোনো command file পাওয়া যায়নি।");

    const pageSize = 35;
    const totalPages = Math.ceil(files.length / pageSize);
    const requestedPage = Number.parseInt(args[0], 10);
    const page = Number.isFinite(requestedPage) ? Math.min(Math.max(requestedPage, 1), totalPages) : 1;
    const start = (page - 1) * pageSize;
    const current = files.slice(start, start + pageSize);

    const body = current.map((file, index) => {
      const number = start + index + 1;
      return number + ". " + path.basename(file, ".js") + ".js";
    }).join("\n");

    return message.reply(
      "📂 SHAKIL BOT — COMMAND FILES\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      body + "\n\n" +
      `📦 Total files: ${files.length}\n📄 Page: ${page}/${totalPages}\n` +
      (totalPages > 1 ? `Next: -main ${Math.min(page + 1, totalPages)} | Previous: -main ${Math.max(page - 1, 1)}` : "") +
      "\n\nℹ️ এই list scripts/cmds folder থেকে live scan হয়; নতুন file add বা delete করলে list নিজে থেকেই update হবে।"
    );
  }
};
