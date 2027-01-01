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
      title,
      ...noteLines.map(centerLine),
      "╰━━━━━━━━━━━━━━━━━━━╯"
    ].join("\n");

    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, "leave_" + uid + "_" + Date.now() + ".png");

    try {
      await fs.ensureDir(cacheDir);
      const width = 1200, height = 630;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // Premium black-and-purple goodbye card, matching the supplied reference.
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#05030d");
      bg.addColorStop(0.48, "#10051f");
      bg.addColorStop(1, "#07020d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const glowAt = (x, y, radius, color) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, color);
        g.addColorStop(1, "rgba(120,0,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      };
      glowAt(170, 80, 300, "rgba(150,0,255,0.36)");
      glowAt(1030, 550, 330, "rgba(145,0,255,0.30)");
      glowAt(600, 260, 270, "rgba(115,0,220,0.20)");

      // Thin neon rounded frame and corner accents.
      ctx.save();
      ctx.shadowColor = "#a52bff";
      ctx.shadowBlur = 22;
      ctx.strokeStyle = "#a83cff";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(28, 24, width - 56, height - 48, 42);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = "#7b16ff";
      ctx.beginPath(); ctx.moveTo(30, 25); ctx.lineTo(230, 25); ctx.lineTo(30, 225); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(width - 30, height - 25); ctx.lineTo(width - 230, height - 25); ctx.lineTo(width - 30, height - 225); ctx.closePath(); ctx.fill();
      ctx.restore();

      // Load and display the actual member profile photo.
      let avatar = null;
      try {
        const avatarBuffer = await getAvatarBuffer(api, uid);
        avatar = await loadImage(avatarBuffer);
      } catch (error) {
        console.warn("[LEAVE] Profile photo unavailable for " + uid + ":", error.message);
      }

      const cx = width / 2, cy = 205, radius = 112;
      ctx.save();
      ctx.shadowColor = "#b52cff";
      ctx.shadowBlur = 34;
      ctx.strokeStyle = "#d66aff";
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
      if (avatar) {
        ctx.drawImage(avatar, cx - radius, cy - radius, radius * 2, radius * 2);
      } else {
        ctx.fillStyle = "#211036";
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 100px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(userName.trim().charAt(0).toUpperCase() || "?", cx, cy);
      }
      ctx.restore();

      // Goodbye headline in a large italic display face.
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.shadowColor = "rgba(205, 165, 255, 0.85)";
      ctx.shadowBlur = 26;
      ctx.font = "italic bold 112px Georgia";
      const goodbyeGrad = ctx.createLinearGradient(280, 0, 920, 0);
      goodbyeGrad.addColorStop(0, "#fff8e8");
      goodbyeGrad.addColorStop(0.28, "#f7f0ff");
      goodbyeGrad.addColorStop(0.62, "#d8c5ff");
      goodbyeGrad.addColorStop(0.84, "#f2d9ff");
      goodbyeGrad.addColorStop(1, "#e8c98b");
      ctx.fillStyle = goodbyeGrad;
      ctx.fillText("Goodbye", cx, 430);
      ctx.shadowBlur = 0;

      // Refined lavender and champagne underline.
      ctx.strokeStyle = "#d7b6ff";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(380, 450); ctx.quadraticCurveTo(cx, 420, 820, 450); ctx.stroke();

      const statusText = isKicked ? "You have been kicked from this group." : "You have left this group.";
      ctx.font = "400 35px Arial";
      ctx.fillStyle = "#f7f1ff";
      ctx.fillText(statusText, cx, 510, 1020);

      ctx.font = "italic 25px Arial";
      ctx.fillStyle = "#eadcfb";
      ctx.fillText("Take care and stay well!!", cx, 558);

      ctx.font = "bold 19px Arial";
      ctx.fillStyle = "#f3dfb2";
      ctx.fillText("POWERED BY MD SHAKIL HOSSEN", cx, 600);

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
