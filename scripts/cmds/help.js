const { getPrefix } = global.utils;
const { commands, aliases } = global.GoatBot;

module.exports = {
  config: {
    name: "help",
    aliases: ["cmdlist", "menu", "cmd"],
    version: "6.0.0",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 3,
    role: 0,
    shortDescription: {
      en: "View all commands or learn how to use any command",
      bn: "সব কমান্ডের তালিকা এবং যেকোনো কমান্ড ব্যবহারের নিয়ম জানুন"
    },
    longDescription: {
      en: "Shows a command list, or explains a selected command with its purpose, usage, examples, aliases and access level.",
      bn: "কমান্ডের কাজ কী, কীভাবে ব্যবহার করতে হয়, উদাহরণ, বিকল্প নাম এবং প্রয়োজনীয় অনুমতি সুন্দরভাবে দেখায়।"
    },
    category: "info",
    guide: {
      en: "{pn} — show all commands\n{pn} <command> — explain a command\nExample: {p}help uid",
      bn: "{pn} — সব কমান্ড দেখুন\n{pn} <কমান্ডের নাম> — নির্দিষ্ট কমান্ডের বিস্তারিত জানুন\nউদাহরণ: {p}help uid"
    },
    priority: 1
  },

  onStart: async function ({ message, args, event, threadsData, role }) {
    const threadData = await threadsData.get(event.threadID);
    const prefix = getPrefix(event.threadID);
    const lang = threadData?.data?.lang || global.GoatBot.config.language || "en";
    const isBn = String(lang).toLowerCase().startsWith("bn");

    if (!args.length) {
      const categories = {};
      for (const [name, command] of commands) {
        if ((command.config.role || 0) > role) continue;
        const category = String(command.config.category || "misc").toLowerCase();
        (categories[category] ||= []).push(name);
      }

      let body = "╭━━━〔 📚 𝗦𝗛𝗔𝗞𝗜𝗟 𝗕𝗢𝗧 𝗛𝗘𝗟𝗣 〕━━━╮\n";
      body += "┃ ✨ কমান্ড ব্যবহার শিখতে লিখুন / Learn any command:\n";
      body += `┃   ${prefix}help <command>\n`;
      body += "┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
      for (const category of Object.keys(categories).sort()) {
        body += `┃ ${categoryEmoji(category)} ${category.toUpperCase()}\n`;
        const names = [...new Set(categories[category])].sort();
        for (let i = 0; i < names.length; i += 3) {
          body += `┃   ${names.slice(i, i + 3).map(n => prefix + n).join("   ")}\n`;
        }
      }
      body += "┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
      body += `┃ 📌 মোট কমান্ড / Total: ${commands.size}\n`;
      body += `┃ উদাহরণ / Example: ${prefix}help autosticker\n`;
      body += "╰━━━〔 𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡 〕━━━╯";
      return message.reply({ body });
    }

    const query = String(args[0]).toLowerCase().replace(/^[-/!]+/, "");
    const actualName = commands.has(query) ? query : aliases.get(query);
    const command = actualName ? commands.get(actualName) : null;

    if (!command?.config) {
      const suggestions = [...commands.keys()]
        .filter(name => name.includes(query) || query.includes(name.slice(0, Math.min(3, name.length))))
        .slice(0, 5);
      let body = "╭━━━〔 🔎 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗡𝗢𝗧 𝗙𝗢𝗨𝗡𝗗 〕━━━╮\n";
      body += `┃ ❌ "${query}" নামে কমান্ড পাওয়া যায়নি।\n`;
      body += "┃ কমান্ডের সঠিক নাম লিখে আবার চেষ্টা করুন।\n";
      if (suggestions.length) body += `┃ কাছাকাছি কমান্ড / Suggestions:\n${suggestions.map(n => `┃ • ${prefix}help ${n}`).join("\n")}\n`;
      body += "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯";
      return message.reply(body);
    }

    const c = command.config;
    const pick = value => {
      if (!value) return "";
      if (typeof value === "string" || typeof value === "number") return String(value);
      return value[lang] || value.bn || value.en || Object.values(value)[0] || "";
    };
    const description = pick(c.longDescription) || pick(c.description) || pick(c.shortDescription) ||
      "এই কমান্ডটি নির্দিষ্ট একটি কাজ সম্পন্ন করে। বিস্তারিত ব্যবহারের নিয়ম নিচে দেওয়া হলো।";
    const short = pick(c.shortDescription);
    const rawGuide = pick(c.guide) || c.usages || `${prefix}${c.name}`;
    const guide = String(rawGuide)
      .replace(/{pn}/g, prefix + c.name)
      .replace(/{p}/g, prefix)
      .replace(/{n}/g, c.name)
      .replace(/{(user|mention|uid|amount|text|query|number|link)}/g, "<$1>")
      .trim();
    const aliasList = Array.isArray(c.aliases) ? c.aliases.filter(a => a && a !== c.name) : [];
    const cooldown = c.countDown ? `${c.countDown} sec` : "Not specified";
    const access = roleLabel(c.role || 0);
    const category = c.category || "Misc";
    const examples = guide.split("\n").filter(line => line.trim()).slice(0, 5);

    let body = "╭━━━〔 📖 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗚𝗨𝗜𝗗𝗘 〕━━━╮\n";
    body += `┃ 🎯 কমান্ড / Command: ${prefix}${c.name}\n`;
    if (aliasList.length) body += `┃ 🔗 বিকল্প নাম / Aliases: ${aliasList.join(", ")}\n`;
    body += `┃ 📂 ক্যাটাগরি / Category: ${category}\n`;
    body += "┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
    body += `┃ 🧠 কাজ কী / What it does:\n┃ ${description}\n`;
    if (short && short !== description) body += `┃ 📌 সংক্ষেপে / Summary: ${short}\n`;
    body += "┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
    body += "┃ 🚀 ব্যবহারবিধি / How to use:\n";
    for (const line of examples) body += `┃ • ${line}\n`;
    body += "┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
    body += `┃ ⏳ কুলডাউন / Cooldown: ${cooldown}\n`;
    body += `┃ 🔐 অনুমতি / Required access: ${access}\n`;
    body += `┃ 🏷️ Version: ${c.version || "N/A"}\n`;
    body += "┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
    body += `┃ 💡 আরও জানতে / More help: ${prefix}help ${c.name}\n`;
    body += "╰━━━〔 𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡 〕━━━╯";

    return message.reply({ body });
  }
};

function roleLabel(role) {
  const labels = {
    0: "সবার জন্য / Everyone",
    1: "গ্রুপ অ্যাডমিন / Group Admin",
    2: "বট অ্যাডমিন / Bot Admin",
    3: "ডেভেলপার / Developer",
    4: "VIP সদস্য / VIP Member",
    5: "Restricted / সীমাবদ্ধ"
  };
  return labels[role] || `Level ${role}`;
}

function categoryEmoji(category) {
  const map = {
    info: "ℹ️", fun: "🎮", media: "🎬", music: "🎵", game: "🎲",
    economy: "💰", utility: "🔧", admin: "👑", owner: "🔑",
    "box chat": "📦", ai: "🤖", "ai-image": "🖼️", image: "🖼️",
    system: "⚙️", social: "👥", search: "🔍", download: "⬇️",
    group: "👥", anime: "🎌", moderation: "🛡️", reaction: "💬",
    tools: "🛠️", misc: "📌"
  };
  return map[String(category).toLowerCase()] || "📂";
}
