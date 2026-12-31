const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { loadImage, createCanvas } = require("canvas");
const { getTargetUID } = require("../../system/TargetResolver");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

module.exports = {
  config: {
    name: "wish",
    version: "2.0",
    author: "MD_SHAKIL",
    role: 0,
    shortDescription: "Beautiful happy birthday wish",
    longDescription: "Generate a premium style birthday wish card with avatar",
    category: "birthday",
    guide: {
      en: "{pn} @mention / reply"
    }
  },

  wrapText(ctx, text, maxWidth) {
    return new Promise(resolve => {
      if (ctx.measureText(text).width < maxWidth) return resolve([text]);
      const words = text.split(" ");
      const lines = [];
      let line = "";

      for (let word of words) {
        const testLine = line + word + " ";
        if (ctx.measureText(testLine).width > maxWidth) {
          lines.push(line.trim());
          line = word + " ";
        } else line = testLine;
      }
      lines.push(line.trim());
      resolve(lines);
    });
  },

  onStart: async function ({ api, event, args, usersData }) {
    try {
      const mentionKeys = Object.keys(event.mentions || {});
      const mentionID = String(
        (event.type === "message_reply" && event.messageReply?.senderID) ||
        mentionKeys[0] ||
        event.messageReply?.senderID ||
        (args || []).find(value => /^\d{6,}$/.test(String(value))) ||
        ""
      );
      if (!mentionID) {
        return api.sendMessage("⚠️ যাকে Wish করতে চাও তাকে @mention করো অথবা তার মেসেজে reply দিয়ে -wish লেখো।", event.threadID, event.messageID);
      }

      const cacheDir = path.join(__dirname, "cache");
      fs.ensureDirSync(cacheDir);
      const unique = Date.now() + "_" + String(event.senderID) + "_" + String(mentionID);
      const bgPath = path.join(cacheDir, "wish_bg_" + unique + ".png");
      const avtPath = path.join(cacheDir, "wish_avt_" + unique + ".png");

      const targetName = await usersData.getName(mentionID);
      const senderName = await usersData.getName(event.senderID);

      // Background
      const bgURL = "https://i.postimg.cc/k4RS69d8/20230921-195836.png";

      // Fetch avatar
      const avtData = await getAvatarBuffer(api, mentionID);
      fs.writeFileSync(avtPath, avtData);

      // Fetch bg
      const bgData = (await axios.get(bgURL, { responseType: "arraybuffer", timeout: 15000 })).data;
      fs.writeFileSync(bgPath, Buffer.from(bgData));

      // Canvas
      const bg = await loadImage(bgPath);
      const avt = await loadImage(avtPath);

      const canvas = createCanvas(bg.width, bg.height);
      const ctx = canvas.getContext("2d");

      ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);

      // Avatar Circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(270, 470, 200, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(avt, 70, 270, 400, 400);
      ctx.restore();

      // Name text
      ctx.font = "bold 40px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";

      const nameLines = await this.wrapText(ctx, targetName, 900);
      nameLines.forEach((line, index) => ctx.fillText(line, 550, 420 + index * 52));

      const imageBuffer = canvas.toBuffer();
      fs.writeFileSync(bgPath, imageBuffer);

      // Premium Birthday Message
      const caption =
        `🎉💐✨ *Happy Birthday, ${targetName}!* ✨💐🎉\n\n` +
        `🌟 আজকের এই দিনটা তোমার জন্য অতি বিশেষ! 🌟\n` +
        `কারণ আজ তোমার জন্মদিন — Happiness & Blessings এর দিন! 🎂💝\n\n` +
        `💖 তোমার হাসি যেন সবসময় এমনই উজ্জ্বল থাকে,\n` +
        `💖 স্বপ্নগুলো সত্যি হোক,\n` +
        `💖 জীবনটা রঙে ভরে উঠুক ✨✨\n\n` +
        `🩷 *Many Many Happy Returns Of The Day!* 🎉\n` +
        `🕊️ আল্লাহ তোমার জন্য সুন্দর পথ সহজ করে দিন!\n\n` +
        `— Best Wishes From: *${senderName}* 💙`;

      api.sendMessage(
        {
          body: caption,
          mentions: [
            {
              id: mentionID,
              tag: targetName
            }
          ],
          attachment: fs.createReadStream(bgPath)
        },
        event.threadID,
        (error) => {
          for (const file of [bgPath, avtPath]) {
            try { if (fs.existsSync(file)) fs.unlinkSync(file); } catch (_) {}
          }
          if (error) console.error("[WISH SEND ERROR]", error);
        }
      );
    } catch (e) {
      console.error("[WISH ERROR]", e?.stack || e);
      api.sendMessage("❌ Wish তৈরি করা যায়নি। Profile photo বা card load করতে সমস্যা হয়েছে; একটু পরে আবার চেষ্টা করো।", event.threadID, event.messageID);
    }
  }
};
