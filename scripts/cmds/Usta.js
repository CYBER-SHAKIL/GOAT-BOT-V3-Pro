const axios = require("axios");
const { getTargetUID } = require("../../system/TargetResolver");

module.exports = {
  config: {
    name: "usta",
    version: "10.1",
    author: "S AY EM",
    countDown: 3,
    role: 0,
    shortDescription: "Usta mare",
    category: "fun",
    guide: "{pn} @mention / reply / UID"
  },

  onStart: async function ({ api, event, args = [], message }) {
    try {
      const targetID = getTargetUID(event, args);
      if (!targetID) {
        return message.reply("কাকে USTA দিতে হবে? কাউকে mention/reply করো অথবা UID দাও।");
      }

      const senderID = String(event.senderID);
      const url = "https://sayem-meme-apixs.onrender.com/usta";
      const res = await axios.get(url, {
        params: { senderID, targetID },
        responseType: "stream",
        timeout: 45000
      });

      const contentType = String(res.headers?.["content-type"] || "");
      if (!contentType.startsWith("image/")) {
        res.data.destroy();
        throw new Error("USTA API did not return an image");
      }

      return api.sendMessage(
        { body: "💢 USTA LAGSE 😈", attachment: res.data },
        event.threadID,
        event.messageID
      );
    } catch (error) {
      console.error("[usta]", error);
      return message.reply("❌ USTA card তৈরি হয়নি: " + (error.response?.status || error.message));
    }
  }
};
