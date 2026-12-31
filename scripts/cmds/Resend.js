const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

const cache = new Map();
const SETTINGS_FILE = path.join(process.cwd(), "database", "data", "autodeletemsg.json");

fs.ensureDirSync(path.join(__dirname, "cache"));

function isAutoDeleteEnabled() {
  try {
    const settings = fs.readJsonSync(SETTINGS_FILE);
    return settings && settings.globalEnabled === true;
  } catch (_) {
    return false;
  }
}

module.exports = {
  config: {
    name: "resend",
    version: "4.2",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    role: 0,
    category: "events"
  },

  onStart: async () => {},

  onChat: async ({ api, event, usersData }) => {
    // Do not cache or resend messages while the global feature is OFF.
    if (!isAutoDeleteEnabled()) return;

    if (event.type === "message" || event.type === "message_reply") {
      cache.set(event.messageID, {
        body: event.body,
        senderID: event.senderID,
        attachments: event.attachments
      });

      // Keep memory bounded; stale cached messages are not useful indefinitely.
      if (cache.size > 1500) {
        const oldestKey = cache.keys().next().value;
        cache.delete(oldestKey);
      }
      return;
    }

    if (event.type !== "message_unsend") return;

    const msg = cache.get(event.messageID);
    if (!msg) return;
    cache.delete(event.messageID);

    let name = "Unknown User";
    try {
      const user = await usersData.get(msg.senderID);
      name = user?.name || name;
    } catch (_) {}

    const safeName = String(name || "Unknown User").replace(/[\r\n]+/g, " ").trim();
    const originalBody = String(msg.body || "No text").replace(/\r/g, "").trim();
    const text = [
      "🗑️ 𝗗𝗘𝗟𝗘𝗧𝗘𝗗 𝗠𝗘𝗦𝗦𝗔𝗚𝗘",
      "━━━━━━━━━━━━━━━━",
      "👤 Sender: " + safeName,
      "",
      "💬 Message:",
      originalBody || "No text",
      "",
      "━━━━━━━━━━━━━━━━",
      "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡"
    ].join("\n");

    if (msg.attachments && msg.attachments.length > 0) {
      const streams = [];
      const tempFiles = [];
      for (const file of msg.attachments) {
        try {
          if (!file?.url) continue;
          const filePath = path.join(__dirname, "cache", `resend-${Date.now()}-${Math.random().toString(36).slice(2)}`);
          const response = await axios.get(file.url, {
            responseType: "arraybuffer",
            timeout: 30000
          });
          fs.writeFileSync(filePath, Buffer.from(response.data));
          tempFiles.push(filePath);
          streams.push(fs.createReadStream(filePath));
        } catch (error) {
          console.error("[Resend] Attachment recovery failed:", error.message);
        }
      }

      return api.sendMessage(
        { body: text, attachment: streams },
        event.threadID,
        () => tempFiles.forEach(filePath => fs.remove(filePath).catch(() => {}))
      );
    }

    return api.sendMessage(text, event.threadID);
  }
};
