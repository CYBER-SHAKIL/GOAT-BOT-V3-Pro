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

      await api.addUserToGroup(leftUser, tid);
      api.sendMessage({
        body: "╭━━━〔 ✨ 𝗪𝗘𝗟𝗖𝗢𝗠𝗘 𝗕𝗔𝗖𝗞 ✨ 〕━━━╮\n\n🎉 " + userName + "\n💖 Welcome back to our group!\n\n🏡 We’re happy to have you here again.\n╰━━━━━━━━━━━━━━━━━━━━╯",
        mentions: [{ tag: userName, id: leftUser }]
      }, tid);
    } catch (error) {
      const latest = load();
      if (latest.__welcomeBack?.[tid]?.userID === String(leftUser)) {
        delete latest.__welcomeBack[tid];
        save(latest);
      }
      api.sendMessage("❌ Could not add the member back automatically.", tid);
    }
  }
};