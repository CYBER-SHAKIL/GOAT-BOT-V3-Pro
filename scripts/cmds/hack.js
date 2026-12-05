const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { loadImage, createCanvas } = require("canvas");
const { getTargetUID } = require("../../system/TargetResolver");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

module.exports = {
  config: {
    name: "hack",
    version: "1.1.0",
    author: "SHAKIL-HOSSEN",
    countDown: 5,
    role: 0,
    shortDescription: "Fake FB hack generator",
    longDescription: "Creates a fictional hacking-style joke card using a selected profile photo.",
    category: "fun",
    guide: { en: "{pn} @mention / reply / UID" }
  },

  onStart: async function ({ api, event, message, args = [], usersData }) {
    const targetID = getTargetUID(event, args, { allowSelf: true });
    if (!targetID) return message.reply("কাউকে mention/reply করো অথবা UID দাও।");

    let avatarPath, bgPath;
    try {
      const userName = await usersData.getName(targetID).catch(() => "User");
      const [avatarData, bgData] = await Promise.all([
        getAvatarBuffer(api, targetID),
        axios.get("https://drive.google.com/uc?id=1_S9eqbx8CxMMxUdOfATIDXwaKWMC-8ox&export=download", {
          responseType: "arraybuffer", timeout: 20000
        }).then(r => Buffer.from(r.data))
      ]);

      const cacheDir = path.join(__dirname, "cache");
      fs.ensureDirSync(cacheDir);
      const stamp = Date.now();
      avatarPath = path.join(cacheDir, `hack_avatar_${stamp}.png`);
      bgPath = path.join(cacheDir, `hack_card_${stamp}.png`);
      fs.writeFileSync(avatarPath, avatarData);

      const background = await loadImage(bgData);
      const avatar = await loadImage(avatarData);
      const canvas = createCanvas(background.width, background.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(background, 0, 0, canvas.width, canvas.height);

      ctx.font = "400 23px Arial";
      ctx.fillStyle = "#1878F3";
      ctx.textAlign = "start";
      const words = String(userName).split(/\\s+/);
      const lines = [];
      let line = "";
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > 1160 && line) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      if (line) lines.push(line);
      lines.slice(0, 2).forEach((text, index) => ctx.fillText(text, 136, 335 + index * 30));

      ctx.drawImage(avatar, 57, 290, 66, 68);
      fs.writeFileSync(bgPath, canvas.toBuffer("image/png"));

      await message.reply({
        body: "😅 এটা শুধু মজার fake-hack card — আসল account hack হয়নি!",
        attachment: fs.createReadStream(bgPath)
      });
    } catch (error) {
      console.error("[hack]", error);
      return message.reply("❌ Card তৈরি হয়নি: " + (error.message || "Unknown error"));
    } finally {
      for (const file of [avatarPath, bgPath]) {
        if (file) { try { fs.unlinkSync(file); } catch (_) {} }
      }
    }
  }
};
