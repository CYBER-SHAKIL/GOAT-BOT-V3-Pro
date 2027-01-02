const axios = require("axios");
const { createCanvas, loadImage, registerFont } = require("canvas");
const fs = require("fs");
const path = require("path");

// V3 bot's own resolver, if it exists
let getTargetUID = null;
try {
  ({ getTargetUID } = require("../../system/TargetResolver"));
} catch (e) {
  console.error("[love] TargetResolver not loaded:", e.message);
}

// "𝐒𝐇𝐀𝐊𝐈𝐋" -> "SHAKIL", so fancy letters do not turn into boxes
const clean = name => String(name || "").normalize("NFKC").trim();

// Match the text after "@" with member names and group nicknames
function matchByName(body, members) {
  const text = clean(body).toLowerCase();
  const at = text.indexOf("@");
  if (at < 0) return null;
  const typed = text.slice(at + 1).trim();
  if (!typed) return null;

  const names = [];
  for (const u of members) {
    for (const raw of [u.name, u.nickname]) {
      const name = clean(raw).toLowerCase();
      if (name) names.push({ id: u.id, name });
    }
  }
  const full = names
    .filter(n => typed.startsWith(n.name))
    .sort((a, b) => b.name.length - a.name.length)[0];
  if (full) return full.id;

  // partial name, only when exactly one person fits
  const ids = [...new Set(names.filter(n => n.name.includes(typed)).map(n => n.id))];
  return ids.length === 1 ? ids[0] : null;
}

async function getMembers(api, threadID) {
  try {
    const info = await api.getThreadInfo(threadID);
    let users = info.userInfo || [];
    if (!users.length && info.participantIDs) {
      const found = await api.getUserInfo(info.participantIDs);
      users = Object.entries(found).map(([id, u]) => ({ id, name: u.name }));
    }
    return users.map(u => ({ ...u, nickname: info.nicknames?.[u.id] }));
  } catch (e) {
    console.error("[love] thread info:", e.message);
    return [];
  }
}

// Mention > reply > "@name" in text > bot resolver > UID
async function findTarget(event, args = [], members = []) {
  const m = event.mentions || {};
  const mentioned = Array.isArray(m) ? m.map(x => x.id) : Object.keys(m);
  if (mentioned.length) return mentioned[0];

  const byName = matchByName(event.body, members);
  if (byName) return byName;
  if (event.messageReply) return event.messageReply.senderID;

  try {
    const uid = getTargetUID && await getTargetUID(event, args);
    if (uid) return uid;
  } catch (e) {
    console.error("[love] resolver:", e.message);
  }
  return args.find(a => /^\d{6,}$/.test(a)) || null;
}

async function getName(api, usersData, members, uid) {
  const sources = [
    () => members.find(u => u.id == uid)?.name,
    async () => (await api.getUserInfo(uid))[uid]?.name,
    () => usersData.getName(uid)
  ];
  for (const source of sources) {
    try {
      const name = clean(await source());
      if (name && !/^(unknown|facebook user)$/i.test(name)) return name;
    } catch (e) {
      console.error("[love] name:", e.message);
    }
  }
  return "My Love";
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

// Optional script font: put GreatVibes-Regular.ttf in a "fonts" folder beside this file
let SCRIPT = "serif";
try {
  const fontFile = path.join(__dirname, "fonts", "GreatVibes-Regular.ttf");
  if (fs.existsSync(fontFile)) {
    registerFont(fontFile, { family: "LoveScript" });
    SCRIPT = "LoveScript";
  }
} catch (e) {
  console.error("[love] font:", e.message);
}

const QUOTES = [
  "In a sea of people, my heart found you.",
  "You are my favourite place to be.",
  "Two souls, one beautiful story.",
  "Every love song suddenly makes sense.",
  "Written in the stars, sealed in our hearts."
];

const MESSAGES = [
  "তোমাদের গল্পটা যেন ভালোবাসার রঙেই লেখা 🌹",
  "দুটি মন, একটাই স্পন্দন 💓",
  "চাঁদও আজ তোমাদের জুটি দেখে মুচকি হাসছে 🌙",
  "এই বন্ধন থাকুক হাজার বসন্ত জুড়ে 🌸"
];

const pick = list => list[Math.floor(Math.random() * list.length)];

// Noto fonts for every name script, downloaded once into ./fonts
const BASE = "https://github.com/google/fonts/raw/main/ofl/";
const NAME_FONTS = [
  ["LoveLatin", "notosans/NotoSans%5Bwdth%2Cwght%5D.ttf"],
  ["LoveBangla", "notosansbengali/NotoSansBengali%5Bwdth%2Cwght%5D.ttf"],
  ["LoveKorean", "notosanskr/NotoSansKR%5Bwght%5D.ttf"],
  ["LoveChinese", "notosanssc/NotoSansSC%5Bwght%5D.ttf"],
  ["LoveArabic", "notosansarabic/NotoSansArabic%5Bwdth%2Cwght%5D.ttf"]
];
const NAME_STACK = NAME_FONTS.map(f => `"${f[0]}"`).join(", ") + ", sans-serif";
const loaded = new Set();

async function loadFonts() {
  const dir = path.join(__dirname, "fonts");
  fs.mkdirSync(dir, { recursive: true });
  for (const [family, url] of NAME_FONTS) {
    if (loaded.has(family)) continue;
    try {
      const file = path.join(dir, `${family}.ttf`);
      if (!fs.existsSync(file)) {
        const res = await axios.get(BASE + url, { responseType: "arraybuffer", timeout: 60000 });
        fs.writeFileSync(file + ".tmp", Buffer.from(res.data));
        fs.renameSync(file + ".tmp", file);
      }
      registerFont(file, { family });
      loaded.add(family);
    } catch (e) {
      console.error("[love] font download failed:", family, e.message);
    }
  }
}

let fontJob = null;
const fontsReady = () => (fontJob = fontJob || loadFonts().finally(() => (fontJob = null)));
fontsReady().catch(e => console.error("[love] fonts:", e.message));

// emoji cannot be drawn by these fonts
const cardName = name => name.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim() || "My Love";

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.2, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.6, y - s * 0.1, x, y + s * 0.9);
  ctx.closePath();
}

function goldFill(ctx, x1, x2) {
  const g = ctx.createLinearGradient(x1, 0, x2, 0);
  g.addColorStop(0, "#b8860b");
  g.addColorStop(0.5, "#fff1b8");
  g.addColorStop(1, "#d4a017");
  return g;
}

function drawBackground(ctx, w, h) {
  const bg = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, 750);
  bg.addColorStop(0, "#8a1c4a");
  bg.addColorStop(0.55, "#4a0d2e");
  bg.addColorStop(1, "#14030f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 45; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 30, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,182,193,0.07)";
    ctx.fill();
  }
  for (let i = 0; i < 28; i++) {
    heartPath(ctx, Math.random() * w, Math.random() * h, 6 + Math.random() * 14);
    ctx.fillStyle = "rgba(255,105,150,0.25)";
    ctx.fill();
  }

  ctx.strokeStyle = goldFill(ctx, 0, w);
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, w - 76, h - 76);
}

function drawAvatar(ctx, img, x, y, r, name) {
  ctx.save();
  ctx.shadowColor = "#ff5c93";
  ctx.shadowBlur = 45;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#5b2140";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (img) {
    ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  } else {
    ctx.fillStyle = "#ffd6e4";
    ctx.font = `120px ${NAME_STACK}`;
    ctx.fillText(Array.from(cardName(name))[0], x, y + 42);
  }
  ctx.restore();

  ctx.strokeStyle = goldFill(ctx, x - r, x + r);
  for (const [gap, width] of [[3, 8], [18, 2]]) {
    ctx.beginPath();
    ctx.arc(x, y, r + gap, 0, Math.PI * 2);
    ctx.lineWidth = width;
    ctx.stroke();
  }

  ctx.fillStyle = "#fff0f5";
  ctx.font = `40px ${NAME_STACK}`;
  ctx.fillText(cardName(name), x, y + r + 75, 380);
}

function drawCard(ctx, w, h, sender, match, percent) {
  drawBackground(ctx, w, h);
  ctx.textAlign = "center";

  ctx.fillStyle = goldFill(ctx, 350, 850);
  ctx.font = SCRIPT === "serif" ? "italic bold 82px serif" : `96px ${SCRIPT}`;
  ctx.fillText("Forever Yours", w / 2, 135);
  ctx.fillStyle = "#ffc2d6";
  ctx.font = "italic 28px serif";
  ctx.fillText("~ a love written in the stars ~", w / 2, 180);

  drawAvatar(ctx, sender.img, 270, 380, 150, sender.name);
  drawAvatar(ctx, match.img, 930, 380, 150, match.name);

  ctx.save();
  ctx.shadowColor = "#ff2e6e";
  ctx.shadowBlur = 55;
  heartPath(ctx, w / 2, 365, 115);
  ctx.fillStyle = "#e0245e";
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 62px serif";
  ctx.fillText(`${percent}%`, w / 2, 380);

  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(350, 628, 500, 12);
  ctx.fillStyle = goldFill(ctx, 350, 850);
  ctx.fillRect(350, 628, 5 * percent, 12);

  ctx.fillStyle = "#ffe4ec";
  ctx.font = "italic 32px serif";
  ctx.fillText(`“${pick(QUOTES)}”`, w / 2, 690, 1000);
}

module.exports = {
  config: {
    name: "love",
    aliases: ["bf", "gf"],
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    version: "3.1.0",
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
      const members = await getMembers(api, threadID);

      const targetID = await findTarget(event, args, members);
      if (!targetID) {
        console.log("[love] no target:", event.type, event.body, event.mentions);
        return api.sendMessage("⚠️ একজনকে mention করুন অথবা তার মেসেজে reply দিন!", threadID, messageID);
      }
      if (targetID == senderID) {
        return api.sendMessage("😅 নিজেকে বাদে অন্য কাউকে mention করুন!", threadID, messageID);
      }

      const senderName = await getName(api, usersData, members, senderID);
      const matchName = await getName(api, usersData, members, targetID);
      const [senderImg, matchImg] = await Promise.all([
        getAvatar(api, usersData, senderID),
        getAvatar(api, usersData, targetID)
      ]);

      const width = 1200;
      const height = 750;
      await fontsReady();
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      const percent = Math.floor(Math.random() * 51) + 50; // 50-100

      drawCard(ctx, width, height,
        { img: senderImg, name: senderName },
        { img: matchImg, name: matchName },
        percent);

      const cacheDir = path.join(__dirname, "cache");
      fs.mkdirSync(cacheDir, { recursive: true });
      filePath = path.join(cacheDir, `love_${messageID.replace(/\W/g, "")}.png`);
      fs.writeFileSync(filePath, canvas.toBuffer("image/png"));

      const cleanup = err => {
        if (err) console.error("[love] send failed:", err);
        fs.unlink(filePath, () => {});
      };

      return api.sendMessage(
        {
          body: `💞 ${senderName} ❤️ ${matchName}\n💘 Love Match: ${percent}%\n\n${pick(MESSAGES)}`,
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
