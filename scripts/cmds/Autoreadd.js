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
    shortDescription: "Notify when a member leaves",
    longDescription: "Notify the group when a member leaves; rejoining should be by invitation and consent.",
    category: "system",
    guide: { en: "{pn} on / off (leave notifications)" }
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
      return api.sendMessage("✅ Leave notifications are now ON!", tid);
    }
    if (args[0].toLowerCase() === "off") {
      data[tid] = false;
      save(data);
      return api.sendMessage("❌ Leave notifications are now OFF!", tid);
    }
  },

  onEvent: async function ({ api, event }) {
    if (event.logMessageType !== "log:unsubscribe") return;
    const tid = event.threadID;
    const leftUser = event.logMessageData?.leftParticipantFbId;
    if (!leftUser || String(leftUser) === String(api.getCurrentUserID())) return;

    const data = load();
    if (data[tid] === false) return;

    let userName = "Member";
    try {
      const info = await api.getUserInfo([leftUser]);
      userName = info?.[leftUser]?.name || info?.[leftUser]?.firstName || userName;
    } catch (_) {}

    // Do not automatically re-add someone who chose to leave.
    return api.sendMessage(
      "🚪 " + userName + " গ্রুপ ছেড়ে চলে গেছেন। তিনি নিজে থেকে ফিরতে চাইলে তবেই invite পাঠান।",
      tid
    );
  }
};