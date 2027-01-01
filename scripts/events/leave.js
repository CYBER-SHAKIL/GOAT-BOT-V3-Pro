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
    const centerLine = value => {
      const text = String(value);
      const width = 37;
      const length = Array.from(text).length;
      if (length >= width) return text;
      const left = Math.floor((width - length) / 2);
      return " ".repeat(left) + text;
    };
    const wrapName = value => {
      const words = String(value).trim().split(/\\s+/);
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
    ].join("\\n");

    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, "leave_" + uid + "_" + Date.now() + ".png");

    try {
      await fs.ensureDir(cacheDir);
      const width = 1200, height = 630;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#090b1d"); bg.addColorStop(0.5, "#35145c"); bg.addColorStop(1, "#a51c70");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
      const glow = ctx.createRadialGradient(270, 300, 10, 270, 300, 380);
      glow.addColorStop(0, "rgba(255,255,255,0.20)"); glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
      let avatar = null;
      try { avatar = await loadImage(await getAvatarBuffer(api, uid)); }
      catch (error) { console.warn("[LEAVE] Avatar unavailable:", error.message); }
      const cx = 285, cy = 315, radius = 150;
      ctx.save(); ctx.shadowColor = "#ff6aab"; ctx.shadowBlur = 32; ctx.strokeStyle = "#ff8bc2"; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
      if (avatar) ctx.drawImage(avatar, cx - radius, cy - radius, radius * 2, radius * 2);
      else { ctx.fillStyle = "#24243a"; ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2); ctx.fillStyle = "#fff"; ctx.font = "bold 110px Arial"; ctx.textAlign = "center"; ctx.fillText(userName.trim().charAt(0).toUpperCase() || "?", cx, cy + 38); }
      ctx.restore();
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(255,255,255,0.25)";
      ctx.shadowBlur = 18;
      ctx.font = "bold 76px Arial";
      ctx.fillText("GOOD BYE", 535, 155, 590);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ff9acb";
      ctx.fillRect(540, 185, 220, 5);

      const cardStatus = isKicked ? "was removed from the group" : "left the group";
      let nameSize = 48;
      ctx.font = nameSize + "px Arial";
      while (ctx.measureText(userName + " " + cardStatus).width > 590 && nameSize > 25) {
        nameSize -= 1;
        ctx.font = nameSize + "px Arial";
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillText(userName + " " + cardStatus, 535, 315, 590);

      ctx.font = "bold 27px Arial";
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.textAlign = "center";
      ctx.fillText("POWERED BY MD SHAKIL HOSSEN", 600, 570);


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
