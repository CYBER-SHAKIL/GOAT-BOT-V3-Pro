const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs");
const path = require("path");

// Reply > mention > UID
function findTarget(event, args) {
  if (event.type === "message_reply" && event.messageReply) {
    return event.messageReply.senderID;
  }
  const mentioned = Object.keys(event.mentions || {});
  if (mentioned.length) return mentioned[0];
  return args.find(a => /^\d{6,}$/.test(a)) || null;
}

async function getAvatar(api, usersData, uid) {
  const sources = [
    () => usersData.getAvatarUrl(uid),
    async () => (await api.getUserInfo(uid))[uid].thumbSrc
  ];
  for (const getUrl of sources) {
    try {
      const url = await getUrl();
      if (!url) continue;
      const res = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
      return await loadImage(Buffer.from(res.data));
    } catch (e) {
      console.error("[love] avatar failed:", uid, e.message);
    }
  }
  return null;
}

function drawFlower(ctx, x, y, r) {
  ctx.fillStyle = "rgba(255,192,203,0.25)";
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 / 5) * i;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r / 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r / 3, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,215,0,0.3)";
  ctx.fill();
}

function drawAvatar(ctx, img, x, y, r, name) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (img) {
    ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  } else {
    ctx.fillStyle = "#334155";
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#f472b6";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px sans-serif";
  ctx.fillText(name, x, y + r + 70, 420);
}

function drawHeart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.2, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.6, y - s * 0.1, x, y + s * 0.9);
  ctx.fillStyle = "#e11d48";
  ctx.fill();
}

module.exports = {
  config: {
    name: "love",
    aliases: ["bf", "gf"],
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    version: "1.2.0",
    role: 0,
    countDown: 5,
    category: "love",
    shortDescription: "🎀 Find your perfect gf/bf!",
    longDescription: "Premium soulmate match card",
    guide: "{p}{n} @mention | reply | UID"
  },

  onStart: async function ({ api, event, usersData, args }) {
    const { threadID, messageID, senderID } = event;
    let filePath;

    try {
      const targetID = findTarget(event, args);
      if (!targetID) {
        return api.sendMessage("⚠️ একজনকে mention করুন অথবা কোনো মেসেজে reply দিন!", threadID, messageID);
      }
      if (targetID == senderID) {
        return api.sendMessage("😅 নিজেকে বাদে অন্য কাউকে mention করুন!", threadID, messageID);
      }

      const senderName = (await usersData.getName(senderID)) || "Unknown";
      const matchName = (await usersData.getName(targetID)) || "Unknown";
      const [senderImg, matchImg] = await Promise.all([
        getAvatar(api, usersData, senderID),
        getAvatar(api, usersData, targetID)
      ]);

      const width = 1200;
      const height = 750;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, "#0f172a");
      gradient.addColorStop(0.5, "#1e293b");
      gradient.addColorStop(1, "#020617");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < 18; i++) {
        drawFlower(ctx, Math.random() * width, Math.random() * height, 18);
      }
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * width, Math.random() * height, 150, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,215,0,0.05)";
        ctx.fill();
      }

      const percent = Math.floor(Math.random() * 51) + 50; // 50-100

      ctx.textAlign = "center";
      ctx.fillStyle = "#fbcfe8";
      ctx.font = "bold 60px sans-serif";
      ctx.fillText("SOULMATE MATCH", width / 2, 110);

      drawAvatar(ctx, senderImg, 280, 380, 170, senderName);
      drawAvatar(ctx, matchImg, 920, 380, 170, matchName);
      drawHeart(ctx, width / 2, 360, 90);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 70px sans-serif";
      ctx.fillText(`${percent}%`, width / 2, 550);

      const cacheDir = path.join(__dirname, "cache");
      fs.mkdirSync(cacheDir, { recursive: true });
      filePath = path.join(cacheDir, `love_${messageID.replace(/\W/g, "")}.png`);
      fs.writeFileSync(filePath, canvas.toBuffer("image/png"));

      const cleanup = () => fs.unlink(filePath, () => {});

      return api.sendMessage(
        {
          body: `💞 ${senderName} ❤️ ${matchName}\n💘 Love Match: ${percent}%`,
          mentions: [
            { tag: senderName, id: senderID },
            { tag: matchName, id: targetID }
          ],
          attachment: fs.createReadStream(filePath)
        },
        threadID,
        cleanup,
        messageID
      );
    } catch (err) {
      console.error("[love]", err);
      if (filePath) fs.unlink(filePath, () => {});
      return api.sendMessage(`❌ Error: ${err.message}`, threadID, messageID);
    }
  }
};
