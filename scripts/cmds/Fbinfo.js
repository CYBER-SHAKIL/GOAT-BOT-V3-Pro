const { getTargetUID } = require("../../system/TargetResolver");

module.exports = {
  config: {
    name: "fbinfo2",
    aliases: ["fb", "userinfo"],
    version: "4.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    role: 0,
    shortDescription: "Facebook user info",
    longDescription: "Get Facebook user information safely",
    category: "info",
    guide: "{pn} @mention / reply / uid"
  },

  onStart: async function ({ api, event, args, message }) {
    try {
      const uid = getTargetUID(event, args, { allowSelf: true });

      // Get user info
      const userInfo = await api.getUserInfo(uid);

      if (!userInfo || !userInfo[uid]) {
        return message.reply("❌ | User info not found.");
      }

      const user = userInfo[uid];

      // Username
      let username = user.vanity || "Not set";

      // Gender Fix
      let gender = "Unknown";

      // Female
      if (
        user.gender == 1 ||
        user.gender == "1" ||
        String(user.gender).toLowerCase() == "female"
      ) {
        gender = "Female";
      }

      // Male
      else if (
        user.gender == 2 ||
        user.gender == "2" ||
        String(user.gender).toLowerCase() == "male"
      ) {
        gender = "Male";
      }

      // Final Message
      const msg = `
╭─❍ FACEBOOK INFO ❍─╮

👤 Name: ${user.name || "Unknown"}
🆔 UID: ${uid}
🌐 Username: ${username}
🚻 Gender: ${gender}
🔗 Profile:
https://facebook.com/${uid}

╰─✦ 𝗣𝗢𝗢𝗞𝗜𝗘 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧 ✦─╯
`;

      return message.reply(msg);

    } catch (error) {
      console.log(error);

      return message.reply(
`⚠️ FBINFO ERROR

${error.message || "Unknown error"}`
      );
    }
  }
};
