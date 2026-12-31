const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { Readable } = require("stream");
const { loadImage, createCanvas } = require("canvas");
const { getTargetUID } = require("../../system/TargetResolver");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? line + " " + word : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

module.exports = {
  config: {
    name: "wish",
    version: "2.1",
    author: "MD_SHAKIL",
    role: 0,
    shortDescription: "Beautiful happy birthday wish",
    longDescription: "Generate a premium style birthday wish card with avatar",
    category: "birthday",
    guide: { en: "{pn} @mention / reply / UID" }
  },

  onStart: async function ({ api, event, args = [], usersData }) {
    let bgPath = "";
    let avtPath = "";
    try {
      const mentionID = getTargetUID(event, args, { allowSelf: false });
      if (!mentionID) {
        return api.sendMessage(
          "⚠️ যাকে Wish করতে চাও তাকে @mention করো, অথবা তার মেসেজে reply দিয়ে -wish লেখো।",
          event.threadID,
          error => { if (error) console.error("[WISH NOTICE ERROR]", error); },
          event.messageID
        );
      }

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      const unique = Date.now() + "_" + String(event.senderID) + "_" + mentionID;
      bgPath = path.join(cacheDir, "wish_bg_" + unique + ".png");
      avtPath = path.join(cacheDir, "wish_avt_" + unique + ".png");

      let targetName = "বন্ধু";
      let senderName = "বন্ধু";
      try { targetName = (await usersData.getName(mentionID)) || targetName; } catch (_) {}
      try { senderName = (await usersData.getName(event.senderID)) || senderName; } catch (_) {}

      const bgURL = "https://i.postimg.cc/k4RS69d8/20230921-195836.png";
      const [avatarBuffer, bgResponse] = await Promise.all([
        getAvatarBuffer(api, mentionID),
        axios.get(bgURL, { responseType: "arraybuffer", timeout: 20000, maxRedirects: 5 })
      ]);
      await Promise.all([
        fs.writeFile(avtPath, avatarBuffer),
        fs.writeFile(bgPath, Buffer.from(bgResponse.data))
      ]);

      const bg = await loadImage(bgPath);
      let avt;
      try {
        avt = await loadImage(avtPath);
      } catch (_) {
        const JimpModule = require("jimp");
        const Jimp = JimpModule.Jimp || JimpModule;
        const normalized = await Jimp.read(avtPath);
        const pngBuffer = await normalized.getBuffer("image/png");
        avt = await loadImage(pngBuffer);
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
      wrapText(ctx, targetName, 900).slice(0, 3)
        .forEach((line, index) => ctx.fillText(line, 550, 420 + index * 52));

      const imageBuffer = canvas.toBuffer("image/png");
      const caption =
        `🎉💐✨ Happy Birthday, ${targetName}! ✨💐🎉\n\n` +
        "🌟 আজকের এই দিনটা তোমার জন্য অতি বিশেষ! 🌟\n" +
        "কারণ আজ তোমার জন্মদিন — Happiness & Blessings এর দিন! 🎂💝\n\n" +
        "💖 তোমার হাসি যেন সবসময় এমনই উজ্জ্বল থাকে,\n" +
        "💖 স্বপ্নগুলো সত্যি হোক,\n" +
        "💖 জীবনটা রঙে ভরে উঠুক ✨✨\n\n" +
        "🩷 Many Many Happy Returns Of The Day! 🎉\n" +
        "🕊️ আল্লাহ তোমার জন্য সুন্দর পথ সহজ করে দিন!\n\n" +
        `— Best Wishes From: ${senderName} 💙`;

      await new Promise((resolve, reject) => {
        api.sendMessage({
          body: caption,
          mentions: [{ id: mentionID, tag: String(targetName) }],
          attachment: Readable.from([imageBuffer])
        }, event.threadID, error => error ? reject(error) : resolve(), event.messageID);
      });
    } catch (error) {
      console.error("[WISH ERROR]", error?.stack || error);
      return api.sendMessage(
        "❌ Wish তৈরি করা যায়নি: " + String(error?.message || error).slice(0, 180),
        event.threadID,
        sendError => { if (sendError) console.error("[WISH ERROR NOTICE]", sendError); },
        event.messageID
      );
    } finally {
      for (const file of [bgPath, avtPath]) {
        if (file) await fs.remove(file).catch(() => {});
      }
    }
  }
};
