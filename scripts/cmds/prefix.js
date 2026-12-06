const axios = require("axios");
const { Readable } = require("stream");

const IMAGE_URLS = [
  "https://i.imgur.com/ZOloNAC.jpeg",
  "https://i.imgur.com/LTB5bEf.jpeg",
  "https://i.imgur.com/QaEMWoS.jpeg",
  "https://i.imgur.com/Etdgpz8.jpeg",
  "https://i.imgur.com/pOQ3A7q.jpeg",
  "https://i.imgur.com/JHhtvae.jpeg",
  "https://i.imgur.com/UvvlKmK.jpeg",
  "https://i.imgur.com/EOSKEF5.jpeg"
];

// Shuffle-bag: use every image once before reshuffling.
let imageDeck = [];
let lastImage = null;

function nextImage() {
  if (!imageDeck.length) {
    imageDeck = [...IMAGE_URLS];
    for (let i = imageDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [imageDeck[i], imageDeck[j]] = [imageDeck[j], imageDeck[i]];
    }
    if (imageDeck.length > 1 && imageDeck[imageDeck.length - 1] === lastImage) {
      [imageDeck[0], imageDeck[imageDeck.length - 1]] =
        [imageDeck[imageDeck.length - 1], imageDeck[0]];
    }
  }
  lastImage = imageDeck.pop();
  return lastImage;
}

async function getImageAttachment(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 20000,
    maxContentLength: 15 * 1024 * 1024,
    headers: { "User-Agent": "Mozilla/5.0 GOAT-BOT-V3-Pro" }
  });
  const contentType = String(response.headers["content-type"] || "");
  if (!contentType.startsWith("image/")) {
    throw new Error("Image host did not return an image (" + contentType + ")");
  }
  const stream = Readable.from(Buffer.from(response.data));
  stream.path = "prefix-" + Date.now() + "." + (contentType.split("/")[1].split(";")[0] || "jpg");
  return stream;
}

module.exports = {
  config: {
    name: "prefix",
    version: "2.1",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Show bot, box and owner information" },
    longDescription: { en: "Show prefix and bot/box/owner information" },
    category: "system",
    guide: { en: "{pn} — show prefix information" }
  },

  onStart: async function ({ api, event, message, usersData }) {
    const config = global.GoatBot.config || {};
    const threadID = String(event.threadID);
    const botID = String(api.getCurrentUserID());
    const botPrefix = config.prefix || "-";

    let boxPrefix = botPrefix;
    try {
      boxPrefix = global.utils.getPrefix(threadID) || botPrefix;
    } catch (_) {}

    let boxName = "Unknown";
    try {
      const info = await api.getThreadInfo(threadID);
      boxName = info?.threadName || "Unnamed Group";
    } catch (_) {}

    const adminIDs = [...new Set((config.adminBot || []).map(String))]
      .filter(uid => /^\d+$/.test(uid) && uid !== botID);
    let botAdminName = "";
    for (const uid of adminIDs) {
      try {
        const name = await usersData.getName(uid);
        if (name) {
          botAdminName = name;
          break;
        }
      } catch (_) {}
    }
    // The main owner is the fallback contact when no separate Bot Admin is configured.
    if (!botAdminName) {
      try {
        const ownerUID = require("./admin.js").getMainOwnerUID(config);
        botAdminName = (await usersData.getName(ownerUID)) || "MD SHAKIL HOSSEN";
        botAdminName += " (Owner)";
      } catch (_) {
        botAdminName = "MD SHAKIL HOSSEN (Owner)";
      }
    }

    const botName = config.nickNameBot || "GOAT BOT V3 Pro";
    const ownerName = "ᙏᗪ SᕼᗩKIᒪ ᕼOSSᙓᑎ";
    const ownerFacebook = "https://www.facebook.com/profile.php?id=61595978663077";
    const ownerMessenger = "https://m.me/61595978663077";
    const whatsapp = "https://wa.me/+8801602892579";

    const body =
`🌟━━━━━━━━━━━━━━━━━🌟
『 𝐏𝐑𝐄𝐅𝐈𝐗 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍 』
🌟━━━━━━━━━━━━━━━━━🌟
『 𝐁𝐎𝐓 𝐈𝐍𝐅𝐎 』

➤ 𝗕𝗼𝘁 𝗽𝗿𝗲𝗳𝗶𝘅 : [ ${botPrefix} ]
➤ 𝗕𝗼𝘁 𝗡𝗮𝗺𝗲   : ${botName}
➤ 𝗕𝗼𝘁 𝗔𝗱𝗺𝗶𝗻 : ${botAdminName}

『 𝐁𝐎𝐗 𝐈𝐍𝐅𝐎 』

➤ 𝗕𝗼𝘅 𝗣𝗿𝗲𝗳𝗶𝘅 : ${boxPrefix}
➤ 𝗕𝗼𝘅 𝗡𝗮𝗺𝗲  : ${boxName}
➤ 𝗕𝗼𝘅 𝗧𝗜𝗗     : ${threadID}

『 𝐎𝐖𝐍𝐄𝐑 𝐈𝐍𝐅𝐎 』

➤ 𝗢𝘄𝗻𝗲𝗿 𝗡𝗮𝗺𝗲 : ${ownerName}
➤ 𝗙𝗮𝗰𝗲𝗯𝗼𝗼𝗸    : ${ownerFacebook}
➤ 𝗠𝗲𝘀𝘀𝗲𝗻𝗴𝗲𝗿  : ${ownerMessenger}
➤ 𝗪𝗵𝗮𝘁𝘀𝗔𝗽𝗽    : ${whatsapp}

🌟━━━━━━━━━━━━━━━━━🌟
　　𝗧𝗵𝗮𝗻𝗸 𝗬𝗼𝘂 𝗙𝗼𝗿 𝗨𝘀𝗶𝗻𝗴!
🌟━━━━━━━━━━━━━━━━━🌟`;

    try {
      const attachment = await getImageAttachment(nextImage());
      return message.reply({ body, attachment });
    } catch (error) {
      console.error("[PREFIX IMAGE ERROR]", error?.message || error);
      return message.reply(body + "\\n\\n⚠️ Image temporarily unavailable.");
    }
  }
};
