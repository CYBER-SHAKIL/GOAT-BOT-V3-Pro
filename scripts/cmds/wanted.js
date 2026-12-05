const fs = require("fs-extra");
const axios = require("axios");
const { loadImage, createCanvas } = require("canvas");
const { getTargetUID } = require("../../system/TargetResolver");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

const toEnglishName = (name) => {
  const map = {
    'আ': 'A', 'ই': 'I', 'উ': 'U', 'এ': 'E', 'ও': 'O',
    'ক': 'K', 'খ': 'Kh', 'গ': 'G', 'ঘ': 'Gh', 'ঙ': 'Ng',
    'চ': 'Ch', 'ছ': 'Chh', 'জ': 'J', 'ঝ': 'Jh', 'ঞ': 'Ny',
    'ট': 'T', 'ঠ': 'Th', 'ড': 'D', 'ঢ': 'Dh', 'ণ': 'N',
    'ত': 'T', 'থ': 'Th', 'দ': 'D', 'ধ': 'Dh', 'ন': 'N',
    'প': 'P', 'ফ': 'Ph', 'ব': 'B', 'ভ': 'Bh', 'ম': 'M',
    'য': 'Y', 'র': 'R', 'ল': 'L', 'শ': 'Sh', 'ষ': 'Sh', 'স': 'S', 'হ': 'H',
    'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ে': 'e', 'ৈ': 'ai', 'ো': 'o', 'ৌ': 'au'
  };
  return name.split('').map(c => map[c] || c).join('').replace(/\s+/g, ' ').trim() || "Unknown";
};

module.exports = {
  config: {
    name: "wanted",
    version: "1.2",
    author: "MD_SHAKIL",
    countDown: 5,
    role: 0,
    shortDescription: "Wanted poster",
    longDescription: "Mention or reply someone to create wanted poster.",
    category: "fun",
    guide: { en: "{pn} @mention OR reply someone's message" }
  },

  getCrime() {
    const crimes = [
      "Stealing Hearts",
      "Being Too Cool",
      "Spreading Chaos",
      "Hacking Laughter",
      "Breaking Rules",
      "Too Much Swag"
    ];
    return crimes[Math.floor(Math.random() * crimes.length)];
  },

  getReward() {
    const rewards = [1000, 5000, 10000, 50000, 100000];
    return "$" + rewards[Math.floor(Math.random() * rewards.length)];
  },

  onStart: async function ({ event, message, api, usersData }) {
    try {

      // Explicit mention wins over a reply to a different message.
      const targetID = getTargetUID(event, [], { allowSelf: false });

      if (!targetID) {
        return message.reply("❌ Please mention someone or reply to a message!");
      }

      const rawName = await usersData.getName(targetID);
      const name = toEnglishName(rawName);

      const avatarBuffer = await getAvatarBuffer(api, targetID);

      const cacheDir = __dirname + "/cache";
      fs.ensureDirSync(cacheDir);
      const avatarPath = cacheDir + `/wanted_avatar_${Date.now()}.jpg`;
      const outputPath = cacheDir + `/wanted_poster_${Date.now()}.jpg`;

      fs.writeFileSync(avatarPath, avatarBuffer);

      const canvas = createCanvas(700, 900);
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#f5f5f5";
      ctx.fillRect(0, 0, 700, 900);

      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, 700, 150);

      ctx.font = "bold 100px Arial";
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.fillText("WANTED", 350, 120);

      const avatar = await loadImage(avatarPath);

      ctx.fillStyle = "#fff";
      ctx.fillRect(100, 180, 500, 500);
      ctx.save();
      ctx.beginPath();
      ctx.rect(100, 180, 500, 500);
      ctx.clip();

      ctx.drawImage(avatar, 100, 180, 500, 500);
      ctx.restore();

      ctx.lineWidth = 4;
      ctx.strokeStyle = "#000";
      ctx.strokeRect(100, 180, 500, 500);

      ctx.font = "bold 50px Arial";
      ctx.fillStyle = "#000";
      ctx.fillText(name.toUpperCase(), 350, 750);

      const crime = this.getCrime();
      ctx.font = "italic 32px Arial";
      ctx.fillText("CRIME: " + crime, 350, 800);

      const reward = this.getReward();
      ctx.font = "bold 36px Arial";
      ctx.fillStyle = "#d35400";
      ctx.fillText("REWARD: " + reward, 350, 850);

      ctx.font = "italic 24px Arial";
      ctx.fillStyle = "#7f8c8d";
      ctx.fillText("Author: MD_SHAKIL", 350, 890);

      fs.writeFileSync(outputPath, canvas.toBuffer("image/jpeg"));

      await message.reply({
        body: `📜 WANTED POSTER\n👤 Name: ${name}\n💣 Crime: ${crime}\n💰 Reward: ${reward}`,
        attachment: fs.createReadStream(outputPath)
      });

      [avatarPath, outputPath].forEach(p => fs.existsSync(p) && fs.unlinkSync(p));

    } catch (err) {
      console.error("Wanted Error:", err);
      message.reply("❌ Error while generating wanted poster!");
    }
  }
};