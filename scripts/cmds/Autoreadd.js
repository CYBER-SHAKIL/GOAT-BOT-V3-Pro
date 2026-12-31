const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "autoreadd.json");
if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify({}));

function load() {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch { return {}; }
}
function save(data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

module.exports = {
  config: {
    name: "autoreadd",
    aliases: ["anti"],
    version: "4.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    shortDescription: "Auto re-add left users",
    longDescription: "Automatically re-add members who leave the group.",
    category: "system",
    guide: { en: "{pn} on / off" }
  },

  onStart: async function ({ api, event, args }) {
    const tid = event.threadID;
    const sid = event.senderID;
    const info = await api.getThreadInfo(tid);
    const isGroupAdmin = (info.adminIDs || []).some(a => a.id == sid);
    const isBotAdmin = event.role >= 1;
    if (!isGroupAdmin && !isBotAdmin)
      return api.sendMessage("❌ Only Group Admin can use this command!", tid);

    const data = load();
    if (!args[0]) return api.sendMessage("Use: autoreadd on / autoreadd off", tid);
    if (args[0].toLowerCase() === "on") {
      data[tid] = true;
      save(data);
      return api.sendMessage("✅ Auto Re-Add is now ON!", tid);
    }
    if (args[0].toLowerCase() === "off") {
      data[tid] = false;
      save(data);
      return api.sendMessage("❌ Auto Re-Add is now OFF!", tid);
    }
  },

  onEvent: async function ({ api, event }) {
    if (event.logMessageType !== "log:unsubscribe") return;
    const tid = event.threadID;
    const leftUser = event.logMessageData?.leftParticipantFbId;
    if (!leftUser || leftUser == api.getCurrentUserID()) return;

    const data = load();
    if (data[tid] === false) return;

    try {
      let userName = "Member";
      try {
        const info = await api.getUserInfo([leftUser]);
        userName = info?.[leftUser]?.name || info?.[leftUser]?.firstName || userName;
      } catch (_) {}

      data.__welcomeBack = data.__welcomeBack || {};
      data.__welcomeBack[tid] = { userID: String(leftUser), at: Date.now() };
      save(data);

      await new Promise(resolve => setTimeout(resolve, 5000));\n      await api.addUserToGroup(leftUser, tid);
      // The welcome event sends the styled welcome-back card.
    } catch (error) {
      const latest = load();
      if (latest.__welcomeBack?.[tid]?.userID === String(leftUser)) {
        delete latest.__welcomeBack[tid];
        save(latest);
      }
      const reason = String(error?.message || error || "Unknown error").replace(/https?:\/\/\S+/g, "[link]").slice(0, 220);
      api.sendMessage(
        "╭━━━〔 ⚠️ 𝗔𝗨𝗧𝗢 𝗥𝗘-𝗔𝗗𝗗 𝗙𝗔𝗜𝗟𝗘𝗗 〕━━━╮\n\n👤 Member: " + userName +
        "\n\n❌ সদস্যকে আবার গ্রুপে যোগ করা যায়নি।\nকারণ: " + reason +
        "\n\n💡 Bot-এর group permission এবং member privacy/settings চেক করুন।\n╰━━━━━━━━━━━━━━━━━━━━╯",
        tid
      );
    }
  }
};