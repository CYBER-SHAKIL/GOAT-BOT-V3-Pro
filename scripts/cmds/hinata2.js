const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getTargetUID } = require("../../system/TargetResolver");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

module.exports = {
  config: {
    name: "hinata2",
    version: "1.2",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    category: "image",
    guide: { en: "{pn} @mention / reply / UID" }
  },

  onStart: async function ({ api, event, message, args = [] }) {
    const uid = getTargetUID(event, args, { allowSelf: true });
    if (!uid) return message.reply("কাউকে mention/reply করো অথবা UID দাও।");

    let filePath;
    let loading;
    try {
      loading = await message.reply("⏳ Creating image...");
      const [avatarBuffer, bg] = await Promise.all([
        getAvatarBuffer(api, uid),
        loadImage("https://i.imgur.com/zTkguWx.jpeg")
      ]);
      const avatar = await loadImage(avatarBuffer);
      const canvas = createCanvas(900, 900);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bg, 0, 0, 900, 900);

      const centerX = 450, centerY = 380, radius = 120;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,200,255,0.25)";
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(avatar, centerX - radius, centerY - radius, radius * 2, radius * 2);
      ctx.restore();

      const cacheDir = path.join(__dirname, "cache");
      fs.mkdirSync(cacheDir, { recursive: true });
      filePath = path.join(cacheDir, `hinata2_${Date.now()}_${uid}.png`);
      fs.writeFileSync(filePath, canvas.toBuffer("image/png"));

      await message.reply({
        body: "✨ Done!",
        attachment: fs.createReadStream(filePath)
      });
    } catch (error) {
      console.error("[hinata2]", error);
      return message.reply("❌ ছবি তৈরি হয়নি: " + (error.message || "Profile photo unavailable"));
    } finally {
      if (filePath) { try { fs.unlinkSync(filePath); } catch (_) {} }
      if (loading?.messageID) {
        try { await api.unsendMessage(loading.messageID); } catch (_) {}
      }
    }
  }
};
