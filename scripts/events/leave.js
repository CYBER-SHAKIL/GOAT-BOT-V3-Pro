const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

function sendMessage(api, payload, threadID, messageID) {
  return new Promise((resolve, reject) => {
    api.sendMessage(payload, threadID, error => error ? reject(error) : resolve(), messageID);
  });
}

module.exports = {
  config: {
    name: "leave",
    version: "3.2",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    category: "events"
  },

  onStart: async ({ threadsData, event, api, usersData }) => {
    if (event.logMessageType !== "log:unsubscribe") return;

    const threadID = event.threadID;
    const logData = event.logMessageData || {};
    const uid = String(
      logData.leftParticipantFbId ||
      logData.leftParticipantID ||
      logData.participantID ||
      ""
    ).trim();

    if (!/^\d{6,}$/.test(uid) || uid === String(api.getCurrentUserID())) return;

    let threadData;
    try {
      threadData = await threadsData.get(threadID);
    } catch (error) {
      console.error("[LEAVE] Cannot read thread settings:", error);
      return;
    }
    if (!threadData?.settings?.sendLeaveMessage) return;

    let userName = String(logData.leftParticipantName || "").trim();
    try {
      userName = (await usersData.getName(uid)) || userName;
    } catch (_) {}
    if (!userName && typeof api.getUserInfo === "function") {
      try {
        const info = await api.getUserInfo([uid]);
        userName = info?.[uid]?.name || "";
      } catch (_) {}
    }
    userName = String(userName || "Unknown member").replace(/\s+/g, " ").trim();

    const actorID = String(event.author || logData.actorFbId || logData.removedBy || "").trim();
    const isKicked = Boolean(actorID && actorID !== uid);
    const boldName = value => String(value).replace(/[A-Za-z0-9]/g, ch => {
      const normal = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
      const bold = "𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵";
      return bold[normal.indexOf(ch)] || ch;
    });
    const displayName = boldName(userName);
    const leaveMessage = isKicked
      ? [
          "🚫 𝗚𝗥𝗢𝗨𝗣 𝗘𝗫𝗜𝗧",
          "👤 " + displayName + "-এর 𝗚𝗿𝗼𝘂𝗽",
          "😏 𝗝𝗼𝘂𝗿𝗻𝗲𝘆 এখানেই শেষ!",
          "🎭 ভাই, তোমার 𝗱𝗿𝗮𝗺𝗮-র",
          "⏳ 𝗘𝗽𝗶𝘀𝗼𝗱𝗲 অনেক হলো —",
          "😂 এবার group-কে একটু শান্তিতে থাকতে দাও!"
        ].join("\\n")
      : [
          "🚪 𝗟𝗘𝗔𝗩𝗘 𝗡𝗢𝗧𝗘",
          "👤 " + displayName + " চুপিচুপি 𝗴𝗿𝗼𝘂𝗽 ছেড়ে গেল! 😂",
          "👀 ভাবছিলে কেউ 𝗻𝗼𝘁𝗶𝗰𝗲 করবে না?",
          "🤣 আরে ভাই, 𝗲𝘅𝗶𝘁 নিলেও খবর আসে!",
          "🚪 যাও, ঘুরে এসো — দরজা খোলা,",
          "😜 তবে 𝗰𝗼𝗺𝗲𝗯𝗮𝗰𝗸-এ মিষ্টি নিয়ে এসো!"
        ].join("\\n");

    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, "leave_" + uid + "_" + Date.now() + ".png");

    try {
      await fs.ensureDir(cacheDir);
      const width = 1200, height = 630;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#101044");
      bg.addColorStop(0.35, "#4b176f");
      bg.addColorStop(0.7, "#b51f69");
      bg.addColorStop(1, "#ff8b35");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(270, 315, 10, 270, 315, 390);
      glow.addColorStop(0, "rgba(255,255,255,0.28)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < 150; i++) {
        ctx.fillStyle = ["#ffd166", "#06d6a0", "#4cc9f0", "#ffffff", "#ff4d8d"][i % 5];
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc((i * 97 + 31) % width, (i * 53 + 19) % height, 2 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, width - 40, height - 40);
      ctx.strokeStyle = "rgba(255,220,120,0.8)";
      ctx.lineWidth = 2;
      ctx.strokeRect(34, 34, width - 68, height - 68);

      let avatar = null;
      try {
        const avatarBuffer = await getAvatarBuffer(api, uid);
        avatar = await loadImage(avatarBuffer);
      } catch (error) {
        console.warn("[LEAVE] Avatar unavailable:", error.message);
      }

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
      if (avatar) {
        ctx.drawImage(avatar, cx - radius, cy - radius, radius * 2, radius * 2);
      } else {
        ctx.fillStyle = "#25283d";
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 110px Arial";
        ctx.textAlign = "center";
        ctx.fillText(userName.charAt(0).toUpperCase(), cx, cy + 38);
      }
      ctx.restore();

      const textX = 500, maxWidth = 635;
      const drawFit = (value, y, startSize, color, minSize, bold) => {
        let size = startSize;
        do {
          ctx.font = (bold ? "bold " : "") + size + "px Arial";
          if (ctx.measureText(value).width <= maxWidth || size <= minSize) break;
          size--;
        } while (size >= minSize);
        ctx.font = (bold ? "bold " : "") + size + "px Arial";
        ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.fillText(value, textX, y, maxWidth);
      };

      drawFit("THE EXIT SCENE 🎬", 145, 25, "#ffb1c2", 18, true);
      drawFit(isKicked ? "GROUP EXIT" : "BYE BYE!", 235, 62, "#ffffff", 34, true);
      drawFit(userName, 315, 39, "#ffd2dc", 18, true);
      drawFit(isKicked ? "Removed from the group" : "Chose to leave the group", 380, 24, "rgba(255,255,255,0.9)", 17, false);
      drawFit(isKicked ? "ONE EXIT, ZERO DRAMA ✨" : "Quiet exit? Bot noticed. 😂", 455, 24, "#ffffff", 17, true);
      drawFit(isKicked ? "সবাই ভালো থাকুন, group-এর vibe চলুক!" : "GROUP VIBE GOES ON! 😎", 510, 22, "#ffd2dc", 16, false);
      drawFit("POWERED BY MD SHAKIL HOSSEN", 570, 20, "rgba(255,255,255,0.88)", 16, true);

      await fs.writeFile(cachePath, canvas.toBuffer("image/png"));
      await sendMessage(api, { body: leaveMessage, attachment: fs.createReadStream(cachePath) }, threadID, event.messageID);
    } catch (error) {
      console.error("[LEAVE ERROR]", error && error.stack ? error.stack : error);
      try {
        await sendMessage(api, leaveMessage, threadID, event.messageID);
      } catch (sendError) {
        console.error("[LEAVE TEXT FALLBACK ERROR]", sendError);
      }
    } finally {
      setTimeout(() => fs.remove(cachePath).catch(() => {}), 15000);
    }
  }
};
