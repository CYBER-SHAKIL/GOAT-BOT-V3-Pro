const fs = require("fs-extra");
const path = require("path");
const request = require("request");

module.exports.config = {
  name: "prefix",
  version: "1.1.0",
  hasPermssion: 0,
  credits: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
  description: "Display the bot's prefix",
  commandCategory: "Information",
  usages: "",
  cooldowns: 5
};

// Direct link din (.gif .jpg .png .mp4) — video/image o ekhane add korte paren
const MEDIA_LINKS = [
  "https://i.imgur.com/GZsIMDD.gif",
  "https://i.imgur.com/TeCvnYx.gif",
  "https://i.imgur.com/61hTdN3.gif",
  "https://i.imgur.com/oYpzLg0.gif",
  "https://i.imgur.com/MOuHXRh.gif",
  "https://i.imgur.com/NWrwi30.gif",
  "https://i.imgur.com/QklhKzM.gif",
  "https://i.imgur.com/YUKbZeN.gif",
  "https://i.imgur.com/GPd6rdT.gif",
  "https://i.imgur.com/DT4rWmV.gif",
  "https://i.imgur.com/L8C6OKO.gif",
  "https://i.imgur.com/EJC0nN5.gif",
  "https://i.imgur.com/1TT7J4s.gif",
  "https://i.imgur.com/aHExnbz.gif",
  "https://i.imgur.com/T4nc1dC.gif",
  "https://i.imgur.com/wtS2oC0.gif",
  "https://i.imgur.com/ZplnzRl.gif",
  "https://i.imgur.com/Kj9cK5G.gif",
  "https://i.imgur.com/lbaSgl2.gif"
];

const TRIGGERS = new Set([
  "prefix", "mprefix", "mpre", "bot prefix", "what is the prefix", "bot name",
  "how to use bot", "bot not working", "bot is offline", "prefx", "prfix",
  "perfix", "bot not talking", "where is bot", "bot dead", "bots dead",
  "dấu lệnh", "daulenh", "what prefix", "freefix", "what is bot", "what prefix bot",
  "how use bot", "where are the bots", "where prefix"
]);

const CACHE_DIR = path.join(__dirname, "cache");
const LOCAL_DIR = path.join(CACHE_DIR, "prefix_media"); // nijer file ekhane rakhte paren
const STATE_FILE = path.join(CACHE_DIR, "prefix_state.json");
const EXT = /\.(gif|jpe?g|png|mp4)$/i;

let state = null;

function loadState() {
  if (state) return state;
  try {
    state = fs.readJsonSync(STATE_FILE);
  } catch (e) {
    state = {};
  }
  return state;
}

function getPool() {
  fs.ensureDirSync(LOCAL_DIR);
  const local = fs.readdirSync(LOCAL_DIR)
    .filter(f => EXT.test(f))
    .map(f => path.join(LOCAL_DIR, f));
  return [...new Set([...MEDIA_LINKS, ...local])];
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Sob media ekbar kore na jawa porjonto kono ta repeat hobe na
function nextMedia(threadID) {
  const all = loadState();
  const pool = getPool();
  const info = all[threadID] || { queue: [], last: null };
  let queue = info.queue.filter(item => pool.includes(item));

  if (!queue.length) {
    queue = shuffle([...pool]);
    if (queue.length > 1 && queue[0] === info.last) queue.push(queue.shift());
  }

  const item = queue.shift();
  all[threadID] = { queue, last: item };
  try {
    fs.outputJsonSync(STATE_FILE, all);
  } catch (e) {
    console.log("[prefix] state save error:", e.message);
  }
  return item;
}

function download(url, filePath) {
  return new Promise((resolve, reject) => {
    const fail = err => fs.remove(filePath, () => reject(err));
    const req = request({ url, timeout: 20000, headers: { "User-Agent": "Mozilla/5.0" } });

    req.on("error", fail);
    req.on("response", res => {
      const type = res.headers["content-type"] || "";
      const removed = req.uri.pathname.includes("removed");
      if (res.statusCode !== 200 || !/^(image|video)\//.test(type) || removed) {
        req.abort();
        return fail(new Error("Bad link: " + url));
      }
      const file = fs.createWriteStream(filePath);
      file.on("error", fail);
      file.on("finish", () => resolve(filePath));
      res.on("error", fail);
      res.on("aborted", () => fail(new Error("Download incomplete: " + url)));
      req.pipe(file);
    });
  });
}

async function sendPrefix(api, event) {
  const { threadID, messageID } = event;
  const threadData = global.data.threadData;
  const setting = threadData.get(String(threadID)) || threadData.get(parseInt(threadID)) || {};
  const systemPrefix = global.config.PREFIX;
  const boxPrefix = setting.PREFIX || systemPrefix;

  const body =
    `🌐 𝗦𝘆𝘀𝘁𝗲𝗺 𝗽𝗿𝗲𝗳𝗶𝘅: ${systemPrefix}\n` +
    `🛸 𝗬𝗼𝘂𝗿 𝗯𝗼𝘅 𝗰𝗵𝗮𝘁 𝗽𝗿𝗲𝗳𝗶𝘅: ${boxPrefix}`;

  // Kono link noshto hole porer ta try korbe
  for (let i = 0; i < 3; i++) {
    const item = nextMedia(threadID);
    if (!item) break;

    let filePath = item;
    let isTemp = false;
    try {
      if (item.startsWith("http")) {
        const ext = (item.split("?")[0].match(EXT) || [".gif"])[0];
        filePath = path.join(CACHE_DIR, `prefix_${Date.now()}_${Math.floor(Math.random() * 1e6)}${ext}`);
        await download(item, filePath);
        isTemp = true;
      }

      return api.sendMessage(
        { body, attachment: fs.createReadStream(filePath) },
        threadID,
        err => {
          if (err) {
            console.log("[prefix] send error:", err);
            api.sendMessage(body, threadID);
          }
          if (isTemp) fs.remove(filePath, () => {});
        },
        messageID
      );
    } catch (e) {
      console.log("[prefix]", e.message);
    }
  }

  // Media na pawa gele shudhu text
  return api.sendMessage(body, threadID, messageID);
}

module.exports.handleEvent = async ({ event, api }) => {
  if (!event.body || event.senderID == api.getCurrentUserID()) return;

  const text = event.body.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
  if (!TRIGGERS.has(text)) return;

  try {
    await sendPrefix(api, event);
  } catch (e) {
    console.log("[prefix]", e);
  }
};

module.exports.run = async ({ event, api }) => sendPrefix(api, event);
