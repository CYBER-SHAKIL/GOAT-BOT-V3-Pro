const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

module.exports = {
  config: {
    name: "leave",
    version: "3.1",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    category: "events"
  },

  langs: {
    en: {
      leaveType1: "left the group",
      leaveType2: "was removed from the group",
      defaultLeaveMessage: "𝗘𝗫𝗜𝗧 𝗟𝗢𝗚\n😈 ${userName} group থেকে silent exit নিয়েছে!\nযাই হোক, দরজা খোলা — comeback করলে attitude না, activity দেখাইও। ✌️"
    }
  },

  onStart: async ({ threadsData, message, event, api, usersData, getLang }) => {
    if (event.logMessageType !== "log:unsubscribe") return;
    const { threadID } = event;
    const threadData = await threadsData.get(threadID);
    if (!threadData.settings.sendLeaveMessage) return;

    const uid = String(event.logMessageData?.leftParticipantFbId || event.logMessageData?.leftParticipantID || event.logMessageData?.participantID || "").trim();
    if (!/^\\d{6,}$/.test(uid) || uid === String(api.getCurrentUserID())) return;

    let userName = event.logMessageData?.leftParticipantName || "";
    try { userName = (await usersData.getName(uid)) || userName; } catch (_) {}
    if (!userName && typeof api.getUserInfo === "function") {
      try {
        const info = await api.getUserInfo([uid]);
        userName = info?.[uid]?.name || "";
      } catch (_) {}
    }
    userName = String(userName || "Unknown member").replace(/\\s+/g, " ").trim();
    const isKicked = uid != event.author;
    const cleanName = String(userName || "Unknown member").replace(/\s+/g, " ").trim();
    const shortName = cleanName.length > 13 ? cleanName.slice(0, 12) + "…" : cleanName;
    const leaveMessage = isKicked
      ? [
          "╭━━〔 🚫 𝗚𝗥𝗢𝗨𝗣 𝗘𝗫𝗜𝗧 〕━━╮",
          `┃ ${shortName}-এর Group`,
          "┃ journey এখানেই শেষ! 😏",
          "┃ ভাই, তোমার drama-র",
          "┃ episode অনেক হলো —",
          "┃ এবার group-কে একটু",
          "┃ শান্তিতে থাকতে দাও! 😂",
          "╰━━━━━━━━━━━━━━━━━━━╯"
        ].join("\n")
      : [
          "╭━━〔 🚪 𝗟𝗘𝗔𝗩𝗘 𝗡𝗢𝗧𝗘 〕━━╮",
          `┃ ${shortName} চুপিচুপি group ছেড়ে গেল! 😂`,
          "┃ ভাবছিলে কেউ notice করবে না?",
          "┃ আরে ভাই, exit নিলেও খবর আসে! 🤣",
          "┃ যাও, ঘুরে এসো — দরজা খোলা,",
          "┃ তবে comeback-এ মিষ্টি নিয়ে এসো! 😜",
          "╰━━━━━━━━━━━━━━━━━━━━╯"
        ].join("\n");

    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, "leave_" + uid + "_" + Date.now() + ".png");

    try {
      await fs.ensureDir(cacheDir);
      const W = 1200, H = 630;
      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#101044");
      bg.addColorStop(0.35, "#4b176f");
      bg.addColorStop(0.7, "#b51f69");
      bg.addColorStop(1, "#ff8b35");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const glow = ctx.createRadialGradient(270, 315, 10, 270, 315, 390);
      glow.addColorStop(0, "rgba(255,255,255,0.28)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      for (let i = 0; i < 150; i++) {
        const x = (i * 97 + 31) % W;
        const y = (i * 53 + 19) % H;
        ctx.fillStyle = ["#ffd166", "#06d6a0", "#4cc9f0", "#ffffff", "#ff4d8d"][i % 5];
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, W - 40, H - 40);
      ctx.strokeStyle = "rgba(255,220,120,0.8)";
      ctx.lineWidth = 2;
      ctx.strokeRect(34, 34, W - 68, H - 68);

      let avatar = null;
      try {
        const info = await api.getUserInfo([uid]);
        const src = info?.[uid]?.thumbSrc || "https://graph.facebook.com/" + uid + "/picture?width=512&height=512";
        const response = await axios.get(src, { responseType: "arraybuffer", timeout: 9000 });
        avatar = await loadImage(Buffer.from(response.data));
      } catch (_) {}

      const cx = 275, cy = 315, radius = 142;
      ctx.save();
      ctx.shadowColor = "#ff6688";
      ctx.shadowBlur = 28;
      ctx.strokeStyle = "rgba(255,110,145,0.9)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      if (avatar) ctx.drawImage(avatar, cx - radius, cy - radius, radius * 2, radius * 2);
      else {
        ctx.fillStyle = "#25283d";
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      }
      ctx.restore();

      // Adaptive typography keeps every line inside the right-side safe area.
      const textX = 500, maxWidth = 635;
      const fit = (value, startSize, minSize = 17, bold = true) => {
        let size = startSize;
        do {
          ctx.font = `${bold ? "bold " : ""}${size}px Arial`;
          if (ctx.measureText(value).width <= maxWidth) break;
          size--;
        } while (size >= minSize);
        return size;
      };
      const drawFit = (value, y, size, color, minSize = 16, bold = true) => {
        const safe = String(value || "");
        const actual = fit(safe, size, minSize, bold);
        ctx.font = `${bold ? "bold " : ""}${actual}px Arial`;
        ctx.fillStyle = color;
        ctx.fillText(safe, textX, y, maxWidth);
      };
      ctx.textAlign = "left";
      drawFit("THE EXIT SCENE 🎬", 145, 25, "#ffb1c2", 18);
      drawFit(isKicked ? "GROUP EXIT" : "BYE BYE!", 235, 62, "#ffffff", 34);
      drawFit(userName, 315, 39, "#ffd2dc", 18);
      drawFit(isKicked ? "Removed from the group" : "Chose to leave the group", 380, 24, "rgba(255,255,255,0.9)", 17, false);
      drawFit(isKicked ? "ONE EXIT, ZERO DRAMA ✨" : "Quiet exit? Bot noticed. 😂", 455, 24, "#ffffff", 17);
      drawFit(isKicked ? "সবাই ভালো থাকুন, group-এর vibe চলুক!" : "GROUP VIBE GOES ON! 😎", 510, 22, "#ffd2dc", 16, false);
      drawFit("POWERED BY MD SHAKIL HOSSEN", 570, 20, "rgba(255,255,255,0.88)", 16);

      await fs.writeFile(cachePath, canvas.toBuffer("image/png"));
      await message.reply({
        body: leaveMessage,
        attachment: fs.createReadStream(cachePath)
      });
    } catch (error) {
      console.error("Leave card error:", error);
      await message.reply(leaveMessage);
    } finally {
      setTimeout(() => fs.remove(cachePath).catch(() => {}), 15000);
    }
  }
};