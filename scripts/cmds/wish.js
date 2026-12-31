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

  onStart: async function ({ api, event, args = [], usersData }) {
    const path = require("path");
    const fs = require("fs-extra");
    const { getTargetUID } = require("../../system/TargetResolver");
    let bgPath = "";
    let avtPath = "";
    try {
      const mentionID = getTargetUID(event, args, { allowSelf: false });
      if (!mentionID) {
        return await api.sendMessage(
          "⚠️ যাকে Wish করতে চাও তাকে @mention করো, অথবা তার মেসেজে reply দিয়ে -wish লেখো।",
          event.threadID,
          event.messageID
        );
      }

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      const unique = Date.now() + "_" + String(event.senderID) + "_" + mentionID;
      bgPath = path.join(cacheDir, "wish_bg_" + unique + ".png");
      avtPath = path.join(cacheDir, "wish_avt_" + unique + ".png");

      const targetName = (await usersData.getName(mentionID)) || "বন্ধু";
      const senderName = (await usersData.getName(event.senderID)) || "বন্ধু";
      const bgURL = "https://i.postimg.cc/k4RS69d8/20230921-195836.png";

      const avtData = await getAvatarBuffer(api, mentionID);
      await fs.writeFile(avtPath, avtData);
      const bgResponse = await axios.get(bgURL, { responseType: "arraybuffer", timeout: 15000 });
      await fs.writeFile(bgPath, Buffer.from(bgResponse.data));

      const bg = await loadImage(bgPath);
      let avt;
      try {
        avt = await loadImage(avtPath);
      } catch (_) {
        const JimpModule = require("jimp");
        const Jimp = JimpModule.Jimp || JimpModule;
        const normalized = await Jimp.read(avtPath);
        avt = await loadImage(await normalized.getBuffer("image/png"));
      }

      const canvas = createCanvas(bg.width, bg.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.beginPath();
      ctx.arc(270, 470, 200, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(avt, 70, 270, 400, 400);
      ctx.restore();

      ctx.font = "bold 40px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      const nameLines = await this.wrapText(ctx, String(targetName), 900);
      nameLines.slice(0, 3).forEach((line, index) => ctx.fillText(line, 550, 420 + index * 52));

      const imageBuffer = canvas.toBuffer("image/png");
      const caption =
        `🎉💐✨ Happy Birthday, ${targetName}! ✨💐🎉\\n\\n` +
        "🌟 আজকের এই দিনটা তোমার জন্য অতি বিশেষ! 🌟\\n" +
        "কারণ আজ তোমার জন্মদিন — Happiness & Blessings এর দিন! 🎂💝\\n\\n" +
        "💖 তোমার হাসি যেন সবসময় এমনই উজ্জ্বল থাকে,\\n" +
        "💖 স্বপ্নগুলো সত্যি হোক,\\n" +
        "💖 জীবনটা রঙে ভরে উঠুক ✨✨\\n\\n" +
        "🩷 Many Many Happy Returns Of The Day! 🎉\\n" +
        "🕊️ আল্লাহ তোমার জন্য সুন্দর পথ সহজ করে দিন!\\n\\n" +
        `— Best Wishes From: ${senderName} 💙`;

      await api.sendMessage({
        body: caption,
        mentions: [{ id: mentionID, tag: targetName }],
        attachment: require("stream").Readable.from(imageBuffer)
      }, event.threadID, event.messageID);
    } catch (error) {
      console.error("[WISH ERROR]", error?.stack || error);
      await api.sendMessage(
        "❌ Wish তৈরি করা যায়নি: " + String(error?.message || error).slice(0, 180),
        event.threadID,
        event.messageID
      );
    } finally {
      for (const file of [bgPath, avtPath]) {
        if (file) await fs.remove(file).catch(() => {});
      }
    }
  }
};