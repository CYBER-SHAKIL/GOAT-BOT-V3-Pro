const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

module.exports = {
  config: {
    name: "leave",
    version: "3.1",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    category: "events"
  },

  langs: {
    en: {
      leaveType1: "left the group",
      leaveType2: "was removed from the group",
      defaultLeaveMessage: "『 𝗘𝗫𝗜𝗧 𝗟𝗢𝗚 』\n😈 {userName} group থেকে silent exit নিয়েছে!\nযাই হোক, দরজা খোলা — comeback করলে attitude না, activity দেখাইও। ✌️"
    }
  },

  onStart: async ({ threadsData, message, event, api, usersData, getLang }) => {
    if (event.logMessageType !== "log:unsubscribe") return;
    const { threadID } = event;
    const threadData = await threadsData.get(threadID);
    if (!threadData.settings.sendLeaveMessage) return;

    const uid = event.logMessageData?.leftParticipantFbId;
    if (!uid || uid == api.getCurrentUserID()) return;

    const userName = await usersData.getName(uid);
    const isKicked = uid != event.author;
    const leaveMessage = isKicked
      ? `╭━━━〔 🚫 𝗚𝗥𝗢𝗨𝗣 𝗘𝗫𝗜𝗧 〕━━━╮\n\n『 ${userName} 』-এর এই chapter আপাতত এখানেই শেষ!\nNo worries, group চলবে নিজের গতিতে. 😌\n\n╰━━━〔 𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 〕━━━╯`
      : `╭━━━〔 🚪 𝗘𝗫𝗜𝗧 𝗥𝗘𝗣𝗢𝗥𝗧 〕━━━╮\n\n『 ${userName} 』 ভাবলো, exit নিলেই story শেষ? 😂\nআরে ভাই, এটা group — railway station না যে আসা-যাওয়া করলেই headline হবে! 😏\n\nতবুও take care… comeback হলে এবার একটু স্থির থেকো. 🔥\n\n╰━━━〔 𝗦𝗛𝗔𝗞𝗜𝗟 𝗦𝗤𝗨𝗔𝗗 〕━━━╯`;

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

      // Colourful confetti and layered neon framing.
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

      ctx.textAlign = "left";
      ctx.fillStyle = "#ff8ba3";
      ctx.font = "bold 25px Arial";
      ctx.fillText("THE EXIT SCENE 🎬", 500, 155);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 68px Arial";
      ctx.fillText("BYE BYE!", 495, 245);

      let displayName = String(userName || "Unknown member");
      ctx.font = "bold 37px Arial";
      while (ctx.measureText(displayName).width > 600 && displayName.length > 4) displayName = displayName.slice(0, -2);
      if (displayName !== userName) displayName += "…";
      ctx.fillStyle = "#ffd2dc";
      ctx.fillText(displayName, 500, 325);

      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "25px Arial";
      ctx.fillText(isKicked ? "Removed from the group" : "Chose to leave the group", 500, 385);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 25px Arial";
      ctx.fillText(isKicked ? "ONE EXIT, ZERO DRAMA ✨" : "Quiet exit? Bot noticed. 😂", 500, 465);

      ctx.fillStyle = "#ffd2dc";
      ctx.font = "23px Arial";
      ctx.fillText(isKicked ? "সবাই ভালো থাকুন, group-এর vibe চলুক!" : "GROUP VIBE GOES ON! 😎", 500, 520);

      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.font = "bold 19px Arial";
      ctx.fillText("POWERED BY MD SHAKIL HOSSEN", 500, 575);

      await fs.writeFile(cachePath, canvas.toBuffer("image/png"));
      await message.reply({
        body: leaveMessage,
        attachment: fs.createReadStream(cachePath)
      }, () => fs.remove(cachePath).catch(() => {}));
    } catch (error) {
      console.error("Leave card error:", error);
      await message.reply(leaveMessage);
    } finally {
      setTimeout(() => fs.remove(cachePath).catch(() => {}), 15000);
    }
  }
};