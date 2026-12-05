const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs");
const path = require("path");

module.exports = {
  config: {
    name: "pair",
    version: "1.0",
    author: "SHAKIL-HOSSEN",
    role: 0,
    countDown: 30,
    shortDescription: { en: "Random pair with a group member" },
    category: "love",
  },

  onStart: async function ({ api, event, usersData }) {
    try {
      const senderData = await usersData.get(event.senderID);
      const senderName = senderData.name;
      const threadData = await api.getThreadInfo(event.threadID);
      const users = threadData.userInfo;

      const requestedTargetID = Object.keys(event.mentions || {})[0] || event.messageReply?.senderID;
      const requestedTarget = requestedTargetID ? users.find(user => String(user.id) === String(requestedTargetID)) : null;
      if (requestedTargetID && !requestedTarget)
        return api.sendMessage("❌ যাকে mention/reply করেছেন তাকে এই group-এ পাওয়া যায়নি।", event.threadID, event.messageID);

      const myData = users.find(user => String(user.id) === String(event.senderID));
      let selectedMatch = requestedTarget;
      if (!selectedMatch) {
        if (!myData || !myData.gender)
          return api.sendMessage("⚠️ Gender পাওয়া যায়নি। নির্দিষ্ট কাউকে pair করতে mention/reply করুন।", event.threadID, event.messageID);
        const myGender = myData.gender.toUpperCase();
        let matchCandidates = [];
        if (myGender === "MALE") matchCandidates = users.filter(user => user.gender === "FEMALE" && String(user.id) !== String(event.senderID));
        else if (myGender === "FEMALE") matchCandidates = users.filter(user => user.gender === "MALE" && String(user.id) !== String(event.senderID));
        else return api.sendMessage("⚠️ Gender পাওয়া যায়নি। নির্দিষ্ট কাউকে mention/reply করুন।", event.threadID, event.messageID);
        if (!matchCandidates.length) return api.sendMessage("❌ No suitable match found in the group.", event.threadID, event.messageID);
        selectedMatch = matchCandidates[Math.floor(Math.random() * matchCandidates.length)];
      }
      if (String(selectedMatch.id) === String(event.senderID))
        return api.sendMessage("❌ নিজের সাথে pair করা যাবে না। অন্য কাউকে mention/reply করুন।", event.threadID, event.messageID);
      const matchName = selectedMatch.name;

      const width = 800;
      const height = 400;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // ✅ Use your given background
      const background = await loadImage("https://i.postimg.cc/pdv5dFVX/611905695-855684437229208-8377464727643815456-n.png");
      ctx.drawImage(background, 0, 0, width, height);

      // Load profile pictures
      const sIdImage = await loadImage(
        `https://graph.facebook.com/${event.senderID}/picture?width=720&height=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`
      );
      const pairPersonImage = await loadImage(
        `https://graph.facebook.com/${selectedMatch.id}/picture?width=720&height=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`
      );

      // Draw circular avatars (same position)
      function drawCircle(ctx, img, x, y, size) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, x, y, size, size);
        ctx.restore();
      }

      drawCircle(ctx, sIdImage, 385, 40, 170);
      drawCircle(ctx, pairPersonImage, width - 213, 190, 170);

      // Save to file
      const outputPath = path.join(__dirname, "pair_output.png");
      const out = fs.createWriteStream(outputPath);
      const stream = canvas.createPNGStream();
      stream.pipe(out);

      out.on("finish", () => {
        const lovePercent = Math.floor(Math.random() * 31) + 70;

        const message = `🥰𝗦𝘂𝗰𝗰𝗲𝘀𝘀𝗳𝘂𝗹 𝗽𝗮𝗶𝗿𝗶𝗻𝗴
・${senderName} 🎀
・${matchName} 🎀
💌 𝗪𝗶𝘀𝗵 𝘆𝗼𝘂 𝘁𝘄𝗼 𝗵𝘂𝗻𝗱𝗿𝗲𝗱 𝘆𝗲𝗮𝗿𝘀 𝗼𝗳 𝗵𝗮𝗽𝗽𝗶𝗻𝗲𝘀𝘀 ❤️❤️

𝗟𝗼𝘃𝗲 𝗣𝗲𝗿𝗰𝗲𝗻𝘁𝗮𝗴𝗲: ${lovePercent}% 💙`;

        api.sendMessage(
          {
            body: message,
            attachment: fs.createReadStream(outputPath),
          },
          event.threadID,
          () => {
            fs.unlinkSync(outputPath);
          },
          event.messageID
        );
      });
    } catch (error) {
      api.sendMessage(
        "❌ An error occurred while trying to find a match.\n" + error.message,
        event.threadID,
        event.messageID
      );
    }
  },
};
