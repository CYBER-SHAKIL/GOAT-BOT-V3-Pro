const fs = require("fs-extra");
const path = require("path");

const SETTINGS_FILE = path.join(__dirname, "autosticker-settings.json");
const stickerList = [
  "997237917529747", "610031329418350", "610502019371281", "610569272697889",
  "610569976031152", "476425823021014", "476426593020937", "476429343020662",
  "476425429687720", "1303078524468983", "1303078351135667", "1303076361135866",
  "1303077221135780", "587748556953567", "587538733641216", "587532536975169",
  "587534000308356", "8298078730277844", "2041012262792914", "788171644590353",
  "2041021119458695", "456545803421865", "2041015016125972", "456536873422758",
  "456539756755803", "456538446755934", "456537923422653", "551710548197410",
  "3258106924322842", "3258108400989361", "529234074205621", "2041012539459553",
  "2041012109459596", "2041011389459668", "2041011836126290", "2041012406126233"
];

function readSettings() {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) return {};
    const data = fs.readJsonSync(SETTINGS_FILE);
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch (error) {
    console.error("[AutoSticker] Could not read settings:", error.message);
    return {};
  }
}

function writeSettings(settings) {
  fs.ensureDirSync(path.dirname(SETTINGS_FILE));
  fs.writeJsonSync(SETTINGS_FILE, settings, { spaces: 2 });
}

module.exports = {
  config: {
    name: "autosticker",
    aliases: ["asticker"],
    version: "2.0.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 2,
    role: 1,
    description: "Enable or disable automatic sticker replies in this group.",
    category: "group",
    guide: "{pn} on | off | status"
  },

  onStart: async function ({ args, message, event }) {
    const threadID = String(event.threadID);
    const action = String(args[0] || "status").toLowerCase();
    const settings = readSettings();
    const isEnabled = settings[threadID] !== false;

    if (action === "on" || action === "enable") {
      settings[threadID] = true;
      try {
        writeSettings(settings);
        return message.reply("╭━━〔 🎴 AUTO STICKER 〕━━╮\\n┃ ✅ এই গ্রুপে Auto Sticker ON করা হয়েছে।\\n┃ এখন কেউ sticker পাঠালে bot একটি random sticker reply দেবে।\\n╰━━━━━━━━━━━━━━━━━━━━╯");
      } catch (error) {
        console.error("[AutoSticker] Enable save failed:", error);
        return message.reply("❌ Auto Sticker ON করা যায়নি। Settings save করতে সমস্যা হয়েছে।");
      }
    }

    if (action === "off" || action === "disable") {
      settings[threadID] = false;
      try {
        writeSettings(settings);
        return message.reply("╭━━〔 🎴 AUTO STICKER 〕━━╮\\n┃ ⛔ এই গ্রুপে Auto Sticker OFF করা হয়েছে।\\n┃ আবার চালু করতে লিখো: -autosticker on\\n╰━━━━━━━━━━━━━━━━━━━━╯");
      } catch (error) {
        console.error("[AutoSticker] Disable save failed:", error);
        return message.reply("❌ Auto Sticker OFF করা যায়নি। Settings save করতে সমস্যা হয়েছে।");
      }
    }

    if (action === "status") {
      return message.reply(
        "╭━━〔 🎴 AUTO STICKER 〕━━╮\\n" +
        "┃ Status: " + (isEnabled ? "✅ ON" : "⛔ OFF") + "\\n" +
        "┃ Stickers: " + stickerList.length + "\\n" +
        "┃ ON: -autosticker on\\n" +
        "┃ OFF: -autosticker off\\n" +
        "╰━━━━━━━━━━━━━━━━━━━━╯"
      );
    }

    return message.reply("ব্যবহার: -autosticker on / off / status");
  },

  onChat: async function ({ api, event }) {
    const { attachments, type, threadID, messageID } = event;
    if (type !== "message" || !Array.isArray(attachments)) return;
    if (!attachments.some(item => item && item.type === "sticker")) return;

    const settings = readSettings();
    if (settings[String(threadID)] === false) return;

    const randomSticker = stickerList[Math.floor(Math.random() * stickerList.length)];
    try {
      return await api.sendMessage({ sticker: randomSticker }, threadID, messageID);
    } catch (error) {
      console.error("[AutoSticker] Sticker send failed:", error?.stack || error);
    }
  }
};
