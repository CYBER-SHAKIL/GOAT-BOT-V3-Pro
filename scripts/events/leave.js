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
    const toBold = value => {
      const normal = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
      const bold = Array.from("𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵");
      return Array.from(String(value)).map(ch => {
        const index = normal.indexOf(ch);
        return index < 0 ? ch : bold[index];
      }).join("");
    };
    const wrapName = value => {
      const words = String(value).trim().split(/\s+/);
      const lines = [];
      let line = "";
      for (const word of words) {
        const next = line ? line + " " + word : word;
        if (Array.from(next).length > 25 && line) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      if (line) lines.push(line);
      return lines;
    };
    const centerLine = value => {
      const text = String(value);
      const width = 37;
      const length = Array.from(text).length;
      return length >= width ? text : " ".repeat(Math.floor((width - length) / 2)) + text;
    };
    const title = isKicked ? "╭━━〔 🚫 𝗚𝗥𝗢𝗨𝗣 𝗘𝗫𝗜𝗧 〕━━╮" : "╭━━〔 🚪 𝗟𝗘𝗔𝗩𝗘 𝗡𝗢𝗧𝗘 〕━━╮";
    const nameLines = wrapName(toBold(userName));
    const noteLines = isKicked
      ? [
          ...nameLines.map(line => line + "-এর Group"),
          "journey এখানেই শেষ! 😏",
          "ভাই, তোমার drama-র",
          "episode অনেক হলো —",
          "এবার group-কে একটু",
          "শান্তিতে থাকতে দাও! 😂"
        ]
      : [
          ...nameLines.map(line => line + " চুপিচুপি group ছেড়ে গেল! 😂"),
          "ভাবছিলে কেউ notice করবে না?",
          "আরে ভাই, exit নিলেও খবর আসে! 🤣",
          "যাও, ঘুরে এসো — দরজা খোলা,",
          "তবে comeback-এ মিষ্টি নিয়ে এসো! 😜"
        ];
    const leaveMessage = [
      "╭━━━〔 ✦ 𝗚𝗥𝗢𝗨𝗣 𝗘𝗫𝗜𝗧 ✦ 〕━━━╮",
      "━━━━━━━━━━━━━━━━━━━━━━━━",
      ...noteLines.map(centerLine),
      "━━━━━━━━━━━━━━━━━━━━━━━━",
      "╰━━━━━━━━━━━━━━━━━━━━━━╯"
    ].join("\n");

    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, "leave_" + uid + "_" + Date.now() + ".png");

    try {
      await fs.ensureDir(cacheDir);
      const width = 1200, height = 630;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // Premium neon brick-wall goodbye card, based on the user's reference.
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#030612");
      bg.addColorStop(0.5, "#090b20");
      bg.addColorStop(1, "#10051b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Deep blue brick wall texture.
      for (let row = 0; row < 12; row++) {
        const y = row * 54;
        const offset = row % 2 ? -58 : 0;
        for (let col = -1; col < 9; col++) {
          const x = col * 150 + offset;
          ctx.fillStyle = row % 2 ? "rgba(70, 79, 145, 0.12)" : "rgba(35, 47, 105, 0.16)";
          ctx.fillRect(x + 3, y + 3, 144, 48);
          ctx.strokeStyle = "rgba(120, 135, 210, 0.10)";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 3, y + 3, 144, 48);
        }
      }

      const glowAt = (x, y, radius, color) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, color);
        g.addColorStop(1, "rgba(70, 30, 180, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      };
      glowAt(180, 160, 360, "rgba(50, 40, 210, 0.34)");
      glowAt(1010, 470, 370, "rgba(145, 30, 230, 0.28)");
      glowAt(600, 310, 340, "rgba(35, 65, 190, 0.18)");

      // Rounded neon frame.
      ctx.save();
      ctx.shadowColor = "#a64dff";
      ctx.shadowBlur = 30;
      ctx.strokeStyle = "#b65cff";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(42, 35, width - 84, height - 70, 38);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.shadowColor = "#f1c8ff";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = "rgba(244, 215, 255, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(52, 45, width - 104, height - 90, 31);
      ctx.stroke();
      ctx.restore();

      // Load the leaving/kicked member's profile photo.
      let avatar = null;
      try {
        const avatarBuffer = await getAvatarBuffer(api, uid);
        avatar = await loadImage(avatarBuffer);
      } catch (error) {
        console.warn("[LEAVE] Profile photo unavailable for " + uid + ":", error.message);
      }

      // Premium "GOOD bye" neon lettering on the left.
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = "500 76px Arial";
      ctx.letterSpacing = "13px";
      ctx.shadowColor = "#e8d7ff";
      ctx.shadowBlur = 24;
      const goodGrad = ctx.createLinearGradient(95, 0, 560, 0);
      goodGrad.addColorStop(0, "#fffdf6");
      goodGrad.addColorStop(0.55, "#e8e1ff");
      goodGrad.addColorStop(1, "#d8c2ff");
      ctx.fillStyle = goodGrad;
      ctx.fillText("GOOD", 100, 205);
      ctx.letterSpacing = "0px";
      ctx.font = "italic bold 112px Georgia";
      ctx.shadowColor = "#d5a8ff";
      ctx.shadowBlur = 28;
      const byeGrad = ctx.createLinearGradient(105, 0, 540, 0);
      byeGrad.addColorStop(0, "#fff0d2");
      byeGrad.addColorStop(0.45, "#e8c8ff");
      byeGrad.addColorStop(1, "#bd8cff");
      ctx.fillStyle = byeGrad;
      ctx.fillText("bye", 105, 315);
      ctx.shadowBlur = 0;

      // Small elegant accent stroke.
      ctx.strokeStyle = "#e8c8ff";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(110, 337);
      ctx.quadraticCurveTo(290, 360, 475, 330);
      ctx.stroke();

      // Member portrait on the right, framed by a soft violet/champagne halo.
      const px = 855, py = 255, pr = 128;
      ctx.save();
      ctx.shadowColor = "#b86bff";
      ctx.shadowBlur = 34;
      ctx.strokeStyle = "#d8b6ff";
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(px, py, pr + 14, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.clip();
      if (avatar) {
        ctx.drawImage(avatar, px - pr, py - pr, pr * 2, pr * 2);
      } else {
        ctx.fillStyle = "#211536";
        ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
        ctx.fillStyle = "#fff8ec";
        ctx.font = "bold 104px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(userName.trim().charAt(0).toUpperCase() || "?", px, py);
      }
      ctx.restore();

      // Status and farewell line.
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const statusText = isKicked ? "You have been kicked from this group." : "You have left this group.";
      ctx.font = "400 31px Arial";
      ctx.fillStyle = "#f7f0ff";
      ctx.shadowColor = "rgba(173, 125, 255, 0.45)";
      ctx.shadowBlur = 10;
      ctx.fillText(statusText, width / 2, 475, 1000);
      ctx.shadowBlur = 0;
      ctx.font = "italic 25px Arial";
      ctx.fillStyle = "#eadcfb";
      ctx.fillText("Take care and stay well!!", width / 2, 530);

      // Keep the powered-by credit comfortably above the lower neon frame.
      ctx.font = "bold 18px Arial";
      ctx.fillStyle = "#f5e6c8";
      ctx.shadowColor = "rgba(220, 190, 255, 0.55)";
      ctx.shadowBlur = 8;
      ctx.fillText("POWERED BY MD SHAKIL HOSSEN", width / 2, 565);
      ctx.shadowBlur = 0;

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
