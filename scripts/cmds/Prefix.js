const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

const triggerWords = [
  "prefix", "mprefix", "mpre", "bot prefix", "what is the prefix", "bot name",
  "how to use bot", "bot not working", "bot is offline", "prefx", "prfix",
  "perfix", "bot not talking", "where is bot", "bot dead", "bots dead",
  "dấu lệnh", "daulenh", "what prefix", "freefix", "what is bot", "what prefix bot",
  "how use bot", "where are the bots", "where prefix"
];

const gifs = [
  "GZsIMDD", "TeCvnYx", "61hTdN3", "oYpzLg0", "MOuHXRh", "NWrwi30", "QklhKzM",
  "YUKbZeN", "GPd6rdT", "DT4rWmV", "L8C6OKO", "EJC0nN5", "1TT7J4s", "aHExnbz",
  "T4nc1dC", "wtS2oC0", "ZplnzRl", "Kj9cK5G", "lbaSgl2"
].map(id => `https://i.imgur.com/${id}.gif`);

const handled = new Set(); // message IDs already answered

async function sendPrefix({ event, message }) {
  const { threadID, messageID } = event;
  if (handled.has(messageID)) return;
  handled.add(messageID);
  setTimeout(() => handled.delete(messageID), 60000).unref();
  const systemPrefix = global.GoatBot.config.prefix;
  const boxPrefix = global.utils.getPrefix(threadID);
  const body =
    `🌐 𝗦𝘆𝘀𝘁𝗲𝗺 𝗽𝗿𝗲𝗳𝗶𝘅: ${systemPrefix}\n` +
    `🛸 𝗬𝗼𝘂𝗿 𝗯𝗼𝘅 𝗰𝗵𝗮𝘁 𝗽𝗿𝗲𝗳𝗶𝘅: ${boxPrefix}`;

  const cacheDir = path.join(__dirname, "cache");
  const gifPath = path.join(cacheDir, `prefix_${threadID}_${Date.now()}.gif`);

  // Tries up to 5 different GIFs, because some links can be dead or blocked.
  const picks = [...gifs].sort(() => Math.random() - 0.5).slice(0, 5);
  let hasGif = false;

  for (const url of picks) {
    try {
      const res = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 10000,
        headers: { "User-Agent": "Mozilla/5.0" }
      });
      const data = Buffer.from(res.data);
      if (data.toString("ascii", 0, 3) !== "GIF") throw new Error("not a GIF file");
      await fs.ensureDir(cacheDir);
      await fs.writeFile(gifPath, data);
      hasGif = true;
      break;
    } catch (error) {
      console.error(`[PREFIX] GIF failed (${url}):`, error.message);
    }
  }

  try {
    await message.reply(hasGif ? { body, attachment: fs.createReadStream(gifPath) } : body);
  } catch (error) {
    console.error("[PREFIX] Send failed:", error);
  } finally {
    await fs.remove(gifPath).catch(() => {});
  }
}

module.exports = {
  config: {
    name: "prefix",
    version: "1.3.0",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Display the bot's prefix" },
    category: "info",
    guide: { en: "{pn}" }
  },

  onStart: async function ({ event, message }) {
    return sendPrefix({ event, message });
  },

  onChat: async function ({ event, message }) {
    const text = (event.body || "").trim().toLowerCase();
    if (!triggerWords.includes(text)) return;
    return sendPrefix({ event, message });
  }
};
