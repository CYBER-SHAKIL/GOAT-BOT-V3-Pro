const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { pipeline } = require("stream/promises");

module.exports = {
  config: {
    name: "islamic",
    version: "3.0.0",
    author: "SHAKIL",
    countDown: 5,
    role: 0,
    shortDescription: "ইসলামিক ভিডিও",
    longDescription: "র‍্যান্ডম ইসলামিক ভিডিও সুন্দর ক্যাপশনসহ পাঠায়।",
    category: "islamic",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ api, event }) {
    const captions = [
      `╭━━━〔 🕋 𝗜𝗦𝗟𝗔𝗠𝗜𝗖 𝗥𝗘𝗠𝗜𝗡𝗗𝗘𝗥 〕━━━╮

      ✨ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ✨

🤍 একটু থামুন, আল্লাহকে স্মরণ করুন।
🌙 দুনিয়ার ব্যস্ততায় আখিরাতের কথা ভুলে যাবেন না।
📿 প্রতিটি ভালো কাজের শুরু হোক বিসমিল্লাহ দিয়ে।
🤲 আল্লাহ আমাদের সবাইকে সঠিক পথে চলার তৌফিক দিন। আমিন।

╰━━━〔 🌿 DAILY ISLAMIC VIDEO 〕━━━╯
✦ 𝗥𝗝 𝗙𝗔𝗥𝗛𝗔𝗡  ×  𝗦𝗛𝗔𝗞𝗜𝗟 ✦
      𝗜𝗦𝗟𝗔𝗠𝗜𝗖 𝗥𝗘𝗠𝗜𝗡𝗗𝗘𝗥𝗦 • 𝗙𝗢𝗥 𝗘𝗩𝗘𝗥𝗬𝗢𝗡𝗘`,
      `╭━━━━━━━ ❀ 🕌 ❀ ━━━━━━━╮

          🌙 𝗔 𝗠𝗢𝗠𝗘𝗡𝗧 𝗙𝗢𝗥 𝗜𝗠𝗔𝗡 🌙

💚 নামাজকে জীবনের অংশ বানান,
জীবনকে নামাজের মাঝে সীমাবদ্ধ রাখুন।
📖 কুরআনের আলোয় হৃদয়কে আলোকিত করুন।
🤲 আল্লাহর রহমত থেকে কখনো নিরাশ হবেন না।

╰━━━━━━━ ❀ 🌸 ❀ ━━━━━━━╯
      𝗕𝗬 𝗥𝗝 𝗙𝗔𝗥𝗛𝗔𝗡
      𝗣𝗢𝗪𝗘𝗥𝗘𝗗 𝗕𝗬 𝗦𝗛𝗔𝗞𝗜𝗟`,
      `╭━━━〔 🤲 𝗥𝗘𝗠𝗜𝗡𝗗 𝗬𝗢𝗨𝗥 𝗛𝗘𝗔𝗥𝗧 〕━━━╮

🌿 যখন মন অস্থির হবে, আল্লাহকে ডাকুন।
🕋 যখন পথ কঠিন হবে, ধৈর্য ধরুন।
✨ যখন নিয়ামত পাবেন, শুকরিয়া আদায় করুন।
🤍 নিশ্চয়ই আল্লাহ উত্তম পরিকল্পনাকারী।

╰━━━〔 𝗞𝗘𝗘𝗣 𝗬𝗢𝗨𝗥 𝗜𝗠𝗔𝗡 𝗦𝗧𝗥𝗢𝗡𝗚 〕━━━╯
𝗥𝗝 𝗙𝗔𝗥𝗛𝗔𝗡  •  𝗦𝗛𝗔𝗞𝗜𝗟`
    ];

    const links = [
      "https://drive.google.com/uc?id=14emH_6vF3fuJe2vmeC52e575TppboHne",
      "https://drive.google.com/uc?id=15APJbSuGLY7zCiZsAgU7HjCJeinYDX9K",
      "https://drive.google.com/uc?id=15ImMIXM_mqPM8hXpQNPLTGCrm9sh0RPS",
      "https://drive.google.com/uc?id=14qUnMm3J3cUqImDDy4ehRjDiv_NeRpMo",
      "https://drive.google.com/uc?id=15ZqanDuEYrC-lHSsiIYAjWagr1h8yZpP",
      "https://drive.google.com/uc?id=155rlKywUHP3xzgJkQ1ztxXpKnDxXtXlb",
      "https://drive.google.com/uc?id=156MaTKck-_ureBfj7NI-iU7_rGut-ssD",
      "https://drive.google.com/uc?id=15l4gxljfoe9-WvQKzffjambLC5Tt1YNd",
      "https://drive.google.com/uc?id=15fauLjjElJ0loxajhUvDeaKTqW4YdskK",
      "https://drive.google.com/uc?id=16IBAHr7AlKM1RR4hiTBuvAn5x27ed6j4",
      "https://drive.google.com/uc?id=15amvNN6WLIKwg17ufgFhs7EqI0EXNxy5",
      "https://drive.google.com/uc?id=15OS5gFi2QGZm5TTStIn6iD3YRUNHw1Zm",
      "https://drive.google.com/uc?id=168qMjWaEyObyBgJrilyTb4vOcvgynQAD",
      "https://drive.google.com/uc?id=15FFHINVpAbr4ykjkhk1_vQ5uDQakTcpy",
      "https://drive.google.com/uc?id=14j501R3TheTH3YLInLZlLTU-oXVvjegw",
      "https://drive.google.com/uc?id=15UmCBW1ddt6Kpt9xytqPpXiJip-05bDG",
      "https://drive.google.com/uc?id=14e0lCDG6vwzGi8apiDcm38Wov911501y",
      "https://drive.google.com/uc?id=15Cbl-YGajKcV0QMp6bDtRT4dI-K6lWR0",
      "https://drive.google.com/uc?id=15hJ9St2amhdLnowAvuDn0BicgZ5Aw0rW",
      "https://drive.google.com/uc?id=15QIjrXblGNjf5b3J6dRQ4XMSV-_j7soB",
      "https://drive.google.com/uc?id=15tgfSnX-ICfO8V5T6vXbb_AwYkfl_EYX"
    ];

    const caption = captions[Math.floor(Math.random() * captions.length)];
    const link = links[Math.floor(Math.random() * links.length)];
    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, `islamic-${event.threadID}-${Date.now()}.mp4`);

    try {
      await fs.ensureDir(cacheDir);
      const response = await axios({
        url: link,
        method: "GET",
        responseType: "stream",
        timeout: 60000,
        maxRedirects: 5,
        validateStatus: status => status >= 200 && status < 300
      });

      await pipeline(response.data, fs.createWriteStream(cachePath));

      const stat = await fs.stat(cachePath);
      if (!stat.size) throw new Error("Downloaded video is empty");

      await api.sendMessage({
        body: caption,
        attachment: fs.createReadStream(cachePath)
      }, event.threadID);
    } catch (error) {
      console.error("[ISLAMIC VIDEO]", error);
      await api.sendMessage("❌ ইসলামিক ভিডিওটি পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।", event.threadID);
    } finally {
      await fs.remove(cachePath).catch(() => {});
    }
  }
};
