const axios = require("axios");
const fs = require("fs-extra");

module.exports = {
  config: {
    name: "xreply",
    aliases: ["x"],
    author: "𓆩𝗦𝗵𝗮𝗸𝗶𝗹𓆪",
    category: "fun",
    version: "8.0",
    countDown: 5,
    role: 3,
    shortDescription: "Double message fakechat style",
    guide: {
      en: "{pn} <your text> | reply to someone"
    }
  },

  onStart: async function ({ message, usersData, event, args, api }) {
    const { senderID, messageReply, messageID, mentions = {} } = event;
    const targetID = String(messageReply?.senderID || Object.keys(mentions)[0] || "");
    if (!targetID) return message.reply("কাউকে reply অথবা mention করে ব্যবহার করো।");

    message.reaction("⏳", messageID);

    try {
      // রিপ্লাই দেওয়া ব্যক্তির তথ্য (Target)
      const targetName = await usersData.getName(targetID);
      const targetAvatar = `https://graph.facebook.com/${targetID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
      const targetMsg = messageReply?.body || "Hello!";

      // আপনার তথ্য (You)
      const myName = await usersData.getName(senderID);
      const myAvatar = `https://graph.facebook.com/${senderID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
      const myMsg = args.join(" ") || "Taile amar shate shate repeat koro";

      const quoteData = {
        "type": "quote",
        "format": "png",
        "backgroundColor": "#1a1a1a",
        "width": 512,
        "height": 768,
        "scale": 1.5,
        "messages": [
          {
            "entities": [],
            "avatar": true,
            "from": {
              "id": parseInt(targetID),
              "name": targetName,
              "photo": { "url": targetAvatar }
            },
            "text": targetMsg,
            "reply_to": null
          },
          {
            "entities": [],
            "avatar": true,
            "from": {
              "id": parseInt(senderID),
              "name": myName,
              "photo": { "url": myAvatar }
            },
            "text": myMsg,
            "reply_to": null
          }
        ]
      };

      const res = await axios.post("https://bot.lyo.su/quote/generate", quoteData, { timeout: 30000 });
      const pathImg = __dirname + `/fake_double_${messageID}.png`;
      if (!res.data?.result?.image) throw new Error("Quote image API returned no image");
      fs.writeFileSync(pathImg, Buffer.from(res.data.result.image, "base64"));

      message.reaction("✅", messageID);
      await message.reply({
        body: "", 
        attachment: fs.createReadStream(pathImg)
      });
      
      try { fs.unlinkSync(pathImg); } catch (_) {}

    } catch (err) {
      console.error("[xreply]", err?.stack || err);
      message.reaction("❌", messageID);
      return message.reply("Error! Try again later.");
    }
  }
};