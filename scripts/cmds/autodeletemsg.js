'use strict';
const fs = require("fs-extra");
const path = require("path");

const CFG_FILE = path.join(process.cwd(), "database", "data", "autodeletemsg.json");

function load() {
  try {
    const data = fs.readJsonSync(CFG_FILE);
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch (_) {
    return {};
  }
}
function save(data) {
  fs.ensureDirSync(path.dirname(CFG_FILE));
  fs.writeJsonSync(CFG_FILE, data, { spaces: 2 });
}

module.exports = {
  config: {
    name: "autodeletemsg",
    aliases: ["adm", "unsenddetect", "deletedmsg", "antiunsend"],
    version: "2.0.0",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 2,
    shortDescription: { en: "Globally control deleted-message detection" },
    category: "owner",
    guide: {
      en: "{pn} on — enable in all groups\\n{pn} off — disable in all groups\\n{pn} status — check global status"
    }
  },

  onStart: async function ({ message, args }) {
    const sub = String(args[0] || "status").toLowerCase();
    const cfg = load();
    const enabled = cfg.globalEnabled === true;
    const replyLines = (lines) => message.reply(lines.join("\n"));

    if (sub === "on" || sub === "enable") {
      cfg.globalEnabled = true;
      save(cfg);
      return replyLines([
        "🗑️ AUTO DELETE MSG",
        "Status: ON",
        "সব গ্রুপে deleted-message detection চালু হয়েছে।"
      ]);
    }
    if (sub === "off" || sub === "disable") {
      cfg.globalEnabled = false;
      save(cfg);
      return replyLines([
        "🗑️ AUTO DELETE MSG",
        "Status: OFF",
        "সব গ্রুপে deleted-message detection বন্ধ হয়েছে।"
      ]);
    }
    if (sub === "status") {
      return replyLines([
        "🗑️ AUTO DELETE MSG",
        "Global Status: " + (enabled ? "ON ✅" : "OFF ⛔"),
        "ON: -autodeletemsg on",
        "OFF: -autodeletemsg off"
      ]);
    }
    return message.reply("ব্যবহার: -autodeletemsg on / off / status");
  }
};
