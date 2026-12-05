const { getTargetUID } = require("../../system/TargetResolver");

module.exports = {
  config: {
    name: "fbinfo",
    aliases: ["fbi", "fbinformation"],
    version: "1.1",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    role: 0,
    shortDescription: "Facebook user info",
    longDescription: "Get Facebook user info safely",
    category: "info",
    guide: "{p}fbinfo @mention / reply / uid"
  },

  onStart: async function ({ api, event, args, message }) {
    try {
      const uid = getTargetUID(event, args, { allowSelf: true });

      const data = await api.getUserInfo(uid);
      const user = data[uid];

      if (!user) return message.reply("❌ User info not found");

      const gender =
        user.gender == 1 ? "Female" :
        user.gender == 2 ? "Male" : "Unknown";

      return message.reply(
`📘 FACEBOOK USER INFO

👤 Name: ${user.name || "Unknown"}
🆔 UID: ${uid}
👤 Username: ${user.vanity || "Not set"}
🚻 Gender: ${gender}
🔗 Profile: https://facebook.com/${uid}

─꯭─⃝͎̽𓆩𝐒𝐇𝐀𝐊𝐈𝐋 𝐀𝐑 𝐁𝐎𝐓‣᭄𓆪`
      );

    } catch (err) {
      return message.reply("⚠️ Error: fbinfo install version failed");
    }
  }
};
