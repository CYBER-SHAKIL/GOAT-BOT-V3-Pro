"use strict";

const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

module.exports = {
  config: {
    name: "uid2",
    version: "1.1.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Get user's UID and stylish banner" },
    longDescription: { en: "Generates a cyberpunk banner with the user's ID and profile photo." },
    category: "info",
    guide: { en: "{pn} [mention | reply | UID | leave blank]" }
  },

  onStart: async function ({ api, event, args = [], usersData }) {
    const { threadID, messageID, senderID, type, messageReply, mentions = {} } = event;
    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, "uid2_" + Date.now() + "_" + String(senderID) + ".png");
    let processMsg = null;

    // Priority: reply > mention > numeric UID > command sender.
    let targetID = String(senderID || "");
    if (type === "message_reply" && messageReply?.senderID) {
      targetID = String(messageReply.senderID);
    } else {
      const mentionedIDs = Object.keys(mentions);
      if (mentionedIDs.length) targetID = String(mentionedIDs[0]);
      else if (args[0] && /^\d{6,}$/.test(String(args[0]).trim())) {
        targetID = String(args[0]).trim();
      }
    }

    try {
      if (!/^\d{6,}$/.test(targetID)) throw new Error("Valid Facebook UID পাওয়া যায়নি।");
      try {
        processMsg = await api.sendMessage("UID card তৈরি হচ্ছে…", threadID);
      } catch (_) {}

      const userData = await usersData.get(targetID);
      const name = String(userData?.name || "Unknown User").trim();
      await fs.ensureDir(cacheDir);

      const width = 1200;
      const height = 500;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // Dark cyberpunk background and grid.
      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(0, 255, 255, 0.10)";
      ctx.lineWidth = 2;
      for (let x = 0; x < width; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 60) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const accent = ctx.createLinearGradient(0, 0, width, height);
      accent.addColorStop(0, "#00f260");
      accent.addColorStop(1, "#0575e6");
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(300, 0);
      ctx.lineTo(250, 50);
      ctx.lineTo(0, 50);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(width, height);
      ctx.lineTo(width - 300, height);
      ctx.lineTo(width - 250, height - 50);
      ctx.lineTo(width, height - 50);
      ctx.closePath();
      ctx.fill();

      // Load avatar through the shared helper; no hard-coded access token.
      const avatarBuffer = await getAvatarBuffer(api, targetID);
      if (!Buffer.isBuffer(avatarBuffer) || avatarBuffer.length < 1000) throw new Error("Profile photo download returned empty or invalid data.");
      let avatarImg;
      try {
        avatarImg = await loadImage(avatarBuffer);
      } catch (imageError) {
        // Optional image normalization for formats unsupported by node-canvas.
        try {
          const JimpModule = require("jimp");
          const Jimp = JimpModule.Jimp || JimpModule;
          const normalized = await Jimp.read(avatarBuffer);
          const pngBuffer = await normalized.getBuffer("image/png");
          avatarImg = await loadImage(pngBuffer);
        } catch (_) {
          throw new Error("Profile photo format is not supported: " + (imageError?.message || "image decode failed"));
        }
      }

      // Hexagon avatar frame.
      const centerX = 250;
      const centerY = 250;
      const hexSize = 160;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        const x = centerX + hexSize * Math.cos(angle);
        const y = centerY + hexSize * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.shadowColor = "#00ffff";
      ctx.shadowBlur = 28;
      ctx.strokeStyle = "#00ffff";
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.clip();
      ctx.drawImage(avatarImg, centerX - hexSize, centerY - hexSize, hexSize * 2, hexSize * 2);
      ctx.restore();

      // Fit long names and IDs inside the banner's safe text area.
      const maxTextWidth = 660;
      let displayName = name.toUpperCase();
      let fontSize = 60;
      do {
        ctx.font = "bold " + fontSize + "px Arial";
        if (ctx.measureText(displayName).width <= maxTextWidth || fontSize <= 30) break;
        fontSize -= 2;
      } while (fontSize >= 30);

      if (ctx.measureText(displayName).width > maxTextWidth) {
        while (displayName.length > 4 && ctx.measureText(displayName + "…").width > maxTextWidth) {
          displayName = displayName.slice(0, -1);
        }
        displayName += "…";
      }

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold " + fontSize + "px Arial";
      ctx.shadowColor = "#000000";
      ctx.shadowBlur = 10;
      ctx.fillText(displayName, 480, 200, maxTextWidth);

      ctx.fillStyle = "#00ffff";
      ctx.font = "bold 35px Courier New";
      ctx.shadowColor = "#00ffff";
      ctx.shadowBlur = 15;
      ctx.fillText("UID: " + targetID, 480, 270, maxTextWidth);

      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.font = "25px Courier New";
      ctx.shadowBlur = 0;
      ctx.fillText("/// IDENTITY VERIFIED ///", 480, 330, maxTextWidth);
      ctx.font = "bold 22px Arial";
      ctx.fillText("⚡ POWERED BY: SHAKIL-HOSSEN", 480, 370, maxTextWidth);

      // Decorative barcode.
      ctx.fillStyle = "#ffffff";
      for (let k = 0; k < 20; k++) {
        const barWidth = 2 + ((k * 7) % 9);
        ctx.fillRect(480 + k * 20, 400, barWidth, 20);
      }

      await fs.writeFile(cachePath, canvas.toBuffer("image/png"));
      if (processMsg?.messageID) {
        try { await api.unsendMessage(processMsg.messageID); } catch (_) {}
        processMsg = null;
      }

      await new Promise((resolve, reject) => {
        api.sendMessage(
          { body: "🆔 UID: " + targetID, attachment: fs.createReadStream(cachePath) },
          threadID,
          error => error ? reject(error) : resolve(),
          messageID
        );
      });
    } catch (error) {
      console.error("[UID2 ERROR]", error?.stack || error);
      if (processMsg?.messageID) {
        try { await api.unsendMessage(processMsg.messageID); } catch (_) {}
      }
      const errorText = String(error?.message || error).slice(0, 180);
      await api.sendMessage("❌ Error generating UID card: " + errorText, threadID, sendError => { if (sendError) console.error("[UID2 ERROR NOTICE]", sendError); }, messageID);
    } finally {
      try { if (await fs.pathExists(cachePath)) await fs.remove(cachePath); } catch (_) {}
    }
  }
};
