const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");

module.exports = {
  config: {
    name: "uid3",
    version: "1.0.0",
    author: "SHAKIL-HOSSEN",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Get a stylish UID card" },
    longDescription: { en: "Creates a UID banner for yourself, a mentioned user, or a replied user." },
    category: "info",
    guide: { en: "{pn} [mention | reply | UID]" }
  },
  onStart: async function ({ api, event, args = [], usersData }) {
    const { threadID, messageID, senderID, messageReply, mentions = {} } = event;
    let targetID = senderID;
    if (messageReply?.senderID) targetID = messageReply.senderID;
    else if (Object.keys(mentions).length) targetID = Object.keys(mentions)[0];
    else if (args[0] && /^\\d{5,}$/.test(String(args[0]))) targetID = String(args[0]);

    let processMessage;
    let cachePath;
    try {
      processMessage = await api.sendMessage("⏳ UID card তৈরি হচ্ছে...", threadID);
      const info = await api.getUserInfo([targetID]).catch(() => ({}));
      const userData = await usersData.get(targetID).catch(() => null);
      const name = userData?.name || info?.[targetID]?.name || "Unknown User";
      const avatarUrl = info?.[targetID]?.thumbSrc || info?.[targetID]?.profileUrl;
      let avatar = null;
      if (avatarUrl) {
        try {
          const response = await axios.get(avatarUrl, { responseType: "arraybuffer", timeout: 10000 });
          avatar = await loadImage(Buffer.from(response.data));
        } catch (error) {
          console.warn("[uid3] avatar unavailable:", error.message);
        }
      }

      const width = 1200, height = 500;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#080b16";
      ctx.fillRect(0, 0, width, height);
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, "#101b35");
      gradient.addColorStop(1, "#172b4d");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(0, 220, 255, 0.12)";
      ctx.lineWidth = 2;
      for (let x = 0; x < width; x += 55) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      }
      for (let y = 0; y < height; y += 55) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      }

      const cx = 250, cy = 250, size = 155;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        if (i === 0) ctx.moveTo(cx + size * Math.cos(angle), cy + size * Math.sin(angle));
        else ctx.lineTo(cx + size * Math.cos(angle), cy + size * Math.sin(angle));
      }
      ctx.closePath(); ctx.clip();
      if (avatar) ctx.drawImage(avatar, cx - size, cy - size, size * 2, size * 2);
      else {
        ctx.fillStyle = "#263b5e";
        ctx.fillRect(cx - size, cy - size, size * 2, size * 2);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 100px Arial";
        ctx.textAlign = "center";
        ctx.fillText(String(name).charAt(0).toUpperCase(), cx, cy + 35);
      }
      ctx.restore();

      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        if (i === 0) ctx.moveTo(cx + size * Math.cos(angle), cy + size * Math.sin(angle));
        else ctx.lineTo(cx + size * Math.cos(angle), cy + size * Math.sin(angle));
      }
      ctx.closePath();
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = 8;
      ctx.shadowColor = "#00e5ff";
      ctx.shadowBlur = 22;
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 52px Arial";
      const displayName = String(name).toUpperCase();
      ctx.fillText(displayName.length > 22 ? displayName.slice(0, 22) + "…" : displayName, 480, 195);
      ctx.fillStyle = "#00e5ff";
      ctx.font = "bold 34px Courier New";
      ctx.fillText("UID: " + targetID, 480, 270);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = "24px Arial";
      ctx.fillText("/// IDENTITY CARD ///", 480, 335);
      ctx.fillText("POWERED BY SHAKIL BOT V3", 480, 380);

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      cachePath = path.join(cacheDir, "uid3_" + targetID + "_" + Date.now() + ".png");
      await fs.writeFile(cachePath, canvas.toBuffer("image/png"));
      if (processMessage?.messageID) await api.unsendMessage(processMessage.messageID);
      return api.sendMessage({
        body: "‎𓆩» " + name + " «𓆪\\n🆔 UID: " + targetID,
        attachment: fs.createReadStream(cachePath)
      }, threadID, () => { fs.unlink(cachePath).catch(() => {}); }, messageID);
    } catch (error) {
      console.error("[uid3] card generation failed:", error?.stack || error);
      if (processMessage?.messageID) await api.unsendMessage(processMessage.messageID).catch(() => {});
      return api.sendMessage("❌ UID card তৈরি করা যায়নি: " + (error?.message || "Unknown error"), threadID, messageID);
    }
  }
};
