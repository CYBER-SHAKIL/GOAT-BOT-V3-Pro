const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

const imagePath = threadID => path.join(__dirname, "cache", `protect_${threadID}.jpg`);

async function saveImage(url, threadID) {
  const res = await axios.get(url, { responseType: "arraybuffer" });
  await fs.outputFile(imagePath(threadID), Buffer.from(res.data));
}

module.exports = {
  config: {
    name: "protect",
    version: "2.0",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    role: 1,
    shortDescription: "Lock group name, nickname, theme, emoji, image",
    category: "group",
    guide: "{pn} on/off"
  },

  onStart: async ({ api, event, message, threadsData, args }) => {
    const { threadID } = event;
    const option = (args[0] || "").toLowerCase();

    if (option === "on") {
      const info = await api.getThreadInfo(threadID);

      let hasImage = false;
      await fs.remove(imagePath(threadID));
      if (info.imageSrc) {
        try {
          await saveImage(info.imageSrc, threadID);
          hasImage = true;
        } catch (e) {
          console.error("[protect] image save failed:", e.message || e);
        }
      }

      await threadsData.set(threadID, {
        enable: true,
        name: info.threadName || "",
        emoji: info.emoji || "👍",
        color: info.threadTheme?.id || info.color || "",
        nickname: { ...(info.nicknames || {}) }
      }, "data.protect");

      return message.reply(
        "🛡 𝗣𝗥𝗢𝗧𝗘𝗖𝗧 𝗘𝗡𝗔𝗕𝗟𝗘𝗗\n✨ Name, Nickname, Theme & Emoji are now LOCKED!\n" +
        (hasImage ? "🖼 Group image LOCKED!" : "⚠️ Group image could not be saved, so it is NOT locked.")
      );
    }

    if (option === "off") {
      await threadsData.set(threadID, {}, "data.protect");
      await fs.remove(imagePath(threadID));
      return message.reply("🔓 𝗣𝗥𝗢𝗧𝗘𝗖𝗧 𝗗𝗜𝗦𝗔𝗕𝗟𝗘𝗗\n💥 All locks are now OFF!");
    }

    return message.reply("⚠️ Usage: /protect on | /protect off");
  },

  onEvent: async ({ api, event, threadsData }) => {
    const { threadID, logMessageData = {} } = event;
    const type = event.type === "change_thread_image" ? "log:thread-image" : event.logMessageType;
    const types = ["log:thread-name", "log:thread-icon", "log:thread-color", "log:user-nickname", "log:thread-image"];
    if (!types.includes(type)) return;

    const protect = await threadsData.get(threadID, "data.protect");
    if (!protect?.enable) return;

    const author = String(event.author);
    if (author === String(api.getCurrentUserID())) return;

    try {
      const info = await api.getThreadInfo(threadID);
      const isAdmin = (info.adminIDs || []).some(a => String(a.id || a) === author);

      // Admin change: save as the new locked value
      if (isAdmin) {
        if (type === "log:thread-name")
          await threadsData.set(threadID, logMessageData.name || "", "data.protect.name");
        if (type === "log:thread-icon")
          await threadsData.set(threadID, logMessageData.thread_icon || "👍", "data.protect.emoji");
        if (type === "log:thread-color")
          await threadsData.set(threadID, logMessageData.theme_id || info.threadTheme?.id || "", "data.protect.color");
        if (type === "log:user-nickname")
          await threadsData.set(threadID, logMessageData.nickname || "", `data.protect.nickname.${logMessageData.participant_id}`);
        if (type === "log:thread-image") {
          const url = event.image?.url || info.imageSrc;
          if (url) await saveImage(url, threadID);
        }
        return;
      }

      // Member change: revert
      if (type === "log:thread-name")
        await api.setTitle(protect.name, threadID);
      if (type === "log:thread-icon")
        await api.changeThreadEmoji(protect.emoji, threadID);
      if (type === "log:thread-color" && protect.color)
        await api.changeThreadColor(protect.color, threadID);
      if (type === "log:user-nickname") {
        const id = logMessageData.participant_id;
        await api.changeNickname(protect.nickname?.[id] || "", threadID, id);
      }
      if (type === "log:thread-image" && await fs.pathExists(imagePath(threadID)))
        await api.changeGroupImage(fs.createReadStream(imagePath(threadID)), threadID);
    } catch (e) {
      console.error("[protect]", type, e);
    }
  }
};
