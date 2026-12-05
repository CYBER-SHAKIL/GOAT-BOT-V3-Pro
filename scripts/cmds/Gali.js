const fs = require("fs");
const path = require("path");

const GALI_NAME = /(?:^|[^a-z])(gali|badword|abuse|roast|murgi|chudi|chud|fuck|fck|mgchudi|warn|war|latti|vcgali|rajakar|nigga|shakil[_-]?son|son)(?:$|[^a-z])/i;

function getGaliFiles(commandDir) {
  return fs.readdirSync(commandDir)
    .filter(file => file.endsWith(".js"))
    .map(file => {
      const fullPath = path.join(commandDir, file);
      let source = "";
      try { source = fs.readFileSync(fullPath, "utf8"); } catch (_) {}

      const commandName =
        (source.match(/\bname\s*:\s*["']([^"']+)["']/i) || [])[1] ||
        path.basename(file, ".js");
      const category =
        (source.match(/\bcategory\s*:\s*["']([^"']+)["']/i) || [])[1] || "";

      const matchesName = GALI_NAME.test(file) || GALI_NAME.test(commandName);
      const matchesCategory = /gali|abuse|bad.?word|roast/i.test(category);
      if (!matchesName && !matchesCategory) return null;

      return { file, commandName, category };
    })
    .filter(Boolean)
    .sort((a, b) => a.file.localeCompare(b.file, undefined, { sensitivity: "base" }));
}

module.exports = {
  config: {
    name: "gali",
    aliases: ["galilist", "abusefiles"],
    version: "1.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    shortDescription: { en: "List gali and roast command files" },
    longDescription: { en: "Automatically scans scripts/cmds and lists matching gali/roast command files." },
    category: "fun",
    guide: { en: "{pn}" }
  },

  onStart: async function ({ message }) {
    const commandDir = path.join(process.cwd(), "scripts", "cmds");
    if (!fs.existsSync(commandDir)) {
      return message.reply("❌ scripts/cmds folder পাওয়া যায়নি।");
    }

    const files = getGaliFiles(commandDir);
    if (!files.length) {
      return message.reply("😶 কোনো Gali command file পাওয়া যায়নি।");
    }

    const list = files.map((item, index) =>
      `${index + 1}. ${item.file}  —  -${item.commandName}`
    );

    return message.reply(
      "😈 SHAKIL BOT — GALI COMMAND FILES\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      list.join("\n") +
      `\n\nTotal: ${files.length} files\n` +
      "ℹ️ scripts/cmds folder-এর ফাইল অনুযায়ী এই list নিজে থেকেই update হবে।"
    );
  }
};
