const fs = require("fs");
const path = require("path");

const ROMANTIC_NAME = /(?:^|[^a-z])(romantic|love|hug|kiss|marry|married|wedding|propose|proposal|couple|pair|crush|ship|date|valentine|soulmate|boyfriend|girlfriend|husband|wife|myking|myqueen)(?:$|[^a-z])/i;

function getRomanticFiles(commandDir) {
  return fs.readdirSync(commandDir)
    .filter(file => file.endsWith(".js"))
    .map(file => {
      const fullPath = path.join(commandDir, file);
      let source = "";
      try { source = fs.readFileSync(fullPath, "utf8"); } catch (_) {}

      const commandName = (source.match(/\bname\s*:\s*["']([^"']+)["']/i) || [])[1] || path.basename(file, ".js");
      const category = (source.match(/\bcategory\s*:\s*["']([^"']+)["']/i) || [])[1] || "";
      const isRomanticCategory = /romantic|relationship|love/i.test(category);
      const isRomanticName = ROMANTIC_NAME.test(file) || ROMANTIC_NAME.test(commandName);

      // fun.js exposes hug/kiss and other relationship-style actions as subcommands.
      const hasRomanticFunTypes = /NEKOS_TYPES/.test(source) && /["']hug["']/.test(source) && /["']kiss["']/.test(source);

      if (!isRomanticCategory && !isRomanticName && !hasRomanticFunTypes) return null;
      return { file, commandName, category };
    })
    .filter(Boolean)
    .sort((a, b) => a.file.localeCompare(b.file, undefined, { sensitivity: "base" }));
}

module.exports = {
  config: {
    name: "romantic",
    aliases: ["romance", "romanticlist", "lovelist"],
    version: "1.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    shortDescription: { en: "List romantic and relationship commands" },
    longDescription: { en: "Automatically scans scripts/cmds and lists romantic command files currently present." },
    category: "fun",
    guide: { en: "{pn}" }
  },

  onStart: async function ({ message }) {
    const commandDir = path.join(process.cwd(), "scripts", "cmds");
    if (!fs.existsSync(commandDir)) {
      return message.reply("❌ scripts/cmds folder পাওয়া যায়নি।");
    }

    const files = getRomanticFiles(commandDir);
    if (!files.length) {
      return message.reply("💗 এখনো কোনো Romantic command file পাওয়া যায়নি।");
    }

    const list = files.map((item, index) =>
      `${index + 1}. ${item.file}  —  -${item.commandName}`
    );

    return message.reply(
      "💗 SHAKIL BOT — ROMANTIC COMMANDS\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      list.join("\n") +
      `\n\n💞 Total: ${files.length} files\n` +
      "ℹ️ scripts/cmds-এ romantic command file add/delete করলে এই list নিজে থেকেই update হবে।"
    );
  }
};
