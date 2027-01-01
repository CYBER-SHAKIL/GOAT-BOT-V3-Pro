const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { loadImage, createCanvas } = require("canvas");

const BG_URL = "https://i.postimg.cc/k4RS69d8/20230921-195836.png";
const ACCESS_TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";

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

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

module.exports = {
  config: {
    name: "wish",
    version: "2.1",
    author: "MD_SHAKIL",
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
      if (type === "message_reply" && messageReply) targetID = messageReply.senderID;
      else if (Object.keys(mentions).length) targetID = Object.keys(mentions)[0];
      else if (/^\d{6,}$/.test(args[0] || "")) targetID = args[0];

      const targetName = (await usersData.getName(targetID)) || "Friend";
      const senderName = (await usersData.getName(senderID)) || "Friend";

      const [bg, avatar] = await Promise.all([fetchImage(BG_URL), fetchAvatar(targetID, usersData)]);

      const canvas = createCanvas(bg.width, bg.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.beginPath();
      ctx.arc(270, 470, 200, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(avatar, 70, 270, 400, 400);
      ctx.restore();

      ctx.font = "bold 40px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";

      const maxWidth = Math.max(200, canvas.width - 550 - 30);
      wrapText(ctx, targetName.normalize("NFKC"), maxWidth).forEach((line, i) => {
        ctx.fillText(line, 550, 420 + i * 50, maxWidth);
      });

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
