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

// Shuffle-bag: every image is used once before the list is shuffled again.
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

module.exports = {
  config: {
    name: "prefix",
    version: "2.0",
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
      if (global.utils?.getPrefix) {
        boxPrefix = global.utils.getPrefix(threadID) || botPrefix;
      }
    } catch (_) {}

    let boxName = "Unknown";
    try {
      const threadInfo = await api.getThreadInfo(threadID);
      boxName = threadInfo?.threadName || "Unnamed Group";
    } catch (_) {}

    let botAdminName = "Not set";
    try {
      const adminIDs = (config.adminBot || []).map(String);
      const displayAdminID = adminIDs.find(id => id !== botID) || adminIDs[0];
      if (displayAdminID && usersData?.getName) {
        botAdminName = await usersData.getName(displayAdminID);
      } else if (displayAdminID) {
        botAdminName = displayAdminID;
      }
    } catch (_) {}

    const ownerName = "MD SHAKIL HOSSEN";
    const ownerFacebook = "https://www.facebook.com/profile.php?id=61595978663077";
    const ownerMessenger = "https://m.me/61595978663077";
    const whatsapp = "https://wa.me/+8801602892579";
    const botName = config.nickNameBot || "GOAT BOT V3 Pro";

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
      const imageURL = nextImage();
      const attachment = await global.utils.getStreamFromURL(imageURL);
      return message.reply({ body, attachment });
    } catch (error) {
      // Keep the information command useful even if an image host is temporarily unavailable.
      return message.reply(body);
    }
  }
};
