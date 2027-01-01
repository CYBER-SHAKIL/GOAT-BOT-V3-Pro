const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { loadImage, createCanvas } = require("canvas");

const ACCESS_TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";

// Used when "@name" is in the text but Messenger sent no mention data.
function findByName(text, users = []) {
  const clean = value => String(value || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  let rest = clean(text);
  const found = [];
  const names = [...new Set(users.map(u => clean(u.name)).filter(Boolean))].sort((a, b) => b.length - a.length);
  for (const name of names) {
    if (!rest.includes("@" + name)) continue;
    const same = users.filter(u => clean(u.name) === name);
    if (same.length === 1) found.push(String(same[0].id)); // same name twice: do not guess
    rest = rest.split("@" + name).join(" ");
  }
  return found;
}

async function fetchImage(url) {
  const res = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
  return loadImage(Buffer.from(res.data));
}

async function fetchAvatar(uid, usersData) {
  try {
    return await fetchImage(`https://graph.facebook.com/${uid}/picture?width=720&height=720&access_token=${ACCESS_TOKEN}`);
  } catch (error) {
    console.error("[wish] graph avatar failed:", error.message);
    return fetchImage(await usersData.getAvatarUrl(uid));
  }
}

function fitText(ctx, text, maxWidth, size, style) {
  do {
    ctx.font = `${style} ${size}px Arial`;
  } while (ctx.measureText(text).width > maxWidth && --size > 24);
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function balloon(ctx, x, y, r, color) {
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.2);
  ctx.bezierCurveTo(x - 25, y + r * 2, x + 25, y + r * 2.5, x, y + r * 3.2);
  ctx.stroke();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 1.2);
  circle(ctx, 0, 0, r, color);
  ctx.restore();
  circle(ctx, x - r * 0.35, y - r * 0.45, r * 0.2, "rgba(255,255,255,0.65)");
}

function drawCard(avatar, name, sender) {
  const W = 1200, H = 630;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const colors = ["#ffd166", "#ff5d8f", "#4cc9f0", "#80ed99", "#c77dff", "#ff9f1c"];

  const gradient = (x1, x2, stops) => {
    const g = ctx.createLinearGradient(x1, 0, x2, 0);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  };

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#240046");
  bg.addColorStop(0.5, "#7b2cbf");
  bg.addColorStop(1, "#f72585");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft lights and confetti (random on every card)
  for (let i = 0; i < 18; i++) {
    circle(ctx, Math.random() * W, Math.random() * H, 20 + Math.random() * 70, "rgba(255,255,255,0.045)");
  }
  for (let i = 0; i < 130; i++) {
    ctx.save();
    ctx.translate(Math.random() * W, Math.random() * H);
    ctx.rotate(Math.random() * Math.PI);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-6, -3, 6 + Math.random() * 8, 5);
    ctx.restore();
  }

  // Glass panel with gold border
  ctx.fillStyle = "rgba(20, 0, 45, 0.48)";
  ctx.fillRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = gradient(40, W - 40, ["#fff1b8", "#ffb703", "#fff1b8", "#ffb703"]);
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.lineWidth = 1;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  balloon(ctx, 85, 90, 38, "#4cc9f0");
  balloon(ctx, 1120, 100, 44, "#ffd166");
  balloon(ctx, 1065, 60, 30, "#ff5d8f");

  // Photo with rainbow ring
  const cx = 305, cy = 315, r = 180;
  ctx.save();
  ctx.shadowColor = "#ff9ecb";
  ctx.shadowBlur = 40;
  circle(ctx, cx, cy, r + 16, gradient(cx - r, cx + r, ["#4cc9f0", "#c77dff", "#ff5d8f", "#ffd166"]));
  ctx.restore();
  circle(ctx, cx, cy, r + 6, "#ffffff");
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  // Text
  const tx = 820, maxWidth = 560;
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 12;

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 58px Arial";
  ctx.fillText("HAPPY", tx, 180);

  ctx.fillStyle = gradient(tx - 260, tx + 260, ["#ffd166", "#ff9ecb", "#8be9ff"]);
  fitText(ctx, "BIRTHDAY", maxWidth, 100, "bold");
  ctx.fillText("BIRTHDAY", tx, 280);

  ctx.fillStyle = "#ffffff";
  fitText(ctx, name, maxWidth, 52, "bold");
  ctx.fillText(name, tx, 370, maxWidth);

  ctx.fillStyle = gradient(tx - 180, tx + 180, colors);
  ctx.fillRect(tx - 180, 395, 360, 5);

  ctx.fillStyle = "#f5e9ff";
  ctx.font = "italic 28px Arial";
  ctx.fillText("May all your dreams come true!", tx, 450);

  ctx.fillStyle = "#ffd166";
  fitText(ctx, `With love from ${sender}`, maxWidth, 25, "bold");
  ctx.fillText(`With love from ${sender}`, tx, 520, maxWidth);

  return canvas;
}

module.exports = {
  config: {
    name: "wish",
    version: "3.1",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    role: 0,
    shortDescription: "Beautiful happy birthday wish",
    longDescription: "Generate a premium style birthday wish card with avatar",
    category: "birthday",
    guide: {
      en: "{pn} [@mention | reply | UID | blank]"
    }
  },

  onStart: async function ({ api, event, args = [], usersData }) {
    const { threadID, messageID, senderID, type, messageReply, mentions = {} } = event;
    const cacheDir = path.join(__dirname, "cache");
    const outPath = path.join(cacheDir, `wish_${senderID}_${Date.now()}.png`);
    const cleanup = () => fs.remove(outPath).catch(() => {});

    try {
      // Reply comes first, then mention, then UID, otherwise the sender.
      let targetID = senderID;
      const text = args.join(" ");
      if (Object.keys(mentions).length) targetID = Object.keys(mentions)[0];
      else if (messageReply?.senderID) targetID = messageReply.senderID;
      else if (text.includes("@")) {
        const info = await api.getThreadInfo(threadID);
        targetID = findByName(text, info.userInfo)[0];
        if (!targetID) {
          console.log("[wish] mention not found:", type, mentions, args);
          return api.sendMessage("⚠️ Mention ta dhora jay ni. Tar message e reply diye wish likhun.", threadID, messageID);
        }
      } else if (/^\d{6,}$/.test(args[0] || "")) targetID = args[0];

      const targetName = (await usersData.getName(targetID)) || "Friend";
      const senderName = (await usersData.getName(senderID)) || "Friend";

      const avatar = await fetchAvatar(targetID, usersData);
      const canvas = drawCard(avatar, targetName.normalize("NFKC"), senderName.normalize("NFKC"));

      await fs.ensureDir(cacheDir);
      await fs.writeFile(outPath, canvas.toBuffer("image/png"));

      const caption =
        `🎉💐✨ *Happy Birthday, ${targetName}!* ✨💐🎉\n\n` +
        `🌟 আজকের এই দিনটা তোমার জন্য অতি বিশেষ! 🌟\n` +
        `কারণ আজ তোমার জন্মদিন — Happiness & Blessings এর দিন! 🎂💝\n\n` +
        `💖 তোমার হাসি যেন সবসময় এমনই উজ্জ্বল থাকে,\n` +
        `💖 স্বপ্নগুলো সত্যি হোক,\n` +
        `💖 জীবনটা রঙে ভরে উঠুক ✨✨\n\n` +
        `🩷 *Many Many Happy Returns Of The Day!* 🎉\n` +
        `🕊️ আল্লাহ তোমার জন্য সুন্দর পথ সহজ করে দিন!\n\n` +
        `— Best Wishes From: *${senderName}* 💙`;

      api.sendMessage(
        {
          body: caption,
          mentions: [{ id: targetID, tag: targetName }],
          attachment: fs.createReadStream(outPath)
        },
        threadID,
        cleanup,
        messageID
      );
    } catch (error) {
      console.error("[wish]", error);
      cleanup();
      api.sendMessage("❌ Eʀʀᴏʀ Pʟᴇᴀsᴇ Tʀʏ Aɢᴀɪɴ", threadID, messageID);
    }
  }
};
