const axios = require("axios");

module.exports = {
  config: {
    name: "latti",
    aliases: ["kik", "🦵"],
    version: "10.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 3,
    role: 0,
    shortDescription: "latti mare 😈",
    category: "fun",
    guide: "{pn} (reply someone)"
  },

  onStart: async function ({ api, event, args = [], message }) {
    try {

      const { getTargetUID } = require("../../system/TargetResolver");
      const targetID = getTargetUID(event, args);
      if (!targetID) {
        return message.reply("কাকে লাত্থি দিতে হবে? Mention, reply অথবা UID দাও।");
      }

      const senderID = event.senderID;
      const resolvedTargetID = targetID;

      const url = `https://sayem-meme-apixs.onrender.com/usta?senderID=${senderID}&targetID=${resolvedTargetID}`;

      const res = await axios.get(url, {
        responseType: "stream"
      });

      return api.sendMessage(
        {
          body: "💢 এই নে তুই latti খা তুই latti খাওয়ার যোগ্য, 🦵😈",
          attachment: res.data
        },
        event.threadID,
        event.messageID
      );

    } catch (err) {
      console.error(err);
      return api.sendMessage(
        "❌ Error hoise!",
        event.threadID,
        event.messageID
      );
    }
  }
};