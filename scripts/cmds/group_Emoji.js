module.exports = {
  config: {
    name: "emoji",
    version: "1.1.0",
    author: "SHAKIL-HOSSEN",
    countDown: 0,
    role: 0,
    shortDescription: "Change group emoji 😘",
    longDescription: "Messenger গ্রুপের ইমোজি (Quick Reaction) পরিবর্তন করো মাত্র এক কমান্ডে!",
    category: "box chat",
    guide: "{pn} 😘"
  },

  onStart: async function ({ api, event, args }) {
    const emoji = args.join("").trim();
    const { threadID, messageID } = event;

    if (!emoji) {
      return api.sendMessage("❌ | একটি মাত্র ইমোজি দিন। উদাহরণ: -emoji 😘", threadID, messageID);
    }

    // Some FCA-compatible API builds do not expose this method.
    // Check before calling so an unsupported method cannot crash the command.
    if (typeof api.changeThreadEmoji !== "function") {
      return api.sendMessage(
        "⚠️ | এই bot API library-তে গ্রুপ emoji পরিবর্তনের method নেই। তাই এই command দিয়ে emoji বদলানো যাচ্ছে না। API library-তে changeThreadEmoji support যোগ না হওয়া পর্যন্ত commandটি unavailable থাকবে।",
        threadID,
        messageID
      );
    }

    // Messenger expects one emoji grapheme, not a sentence or multiple emojis.
    if (typeof Intl.Segmenter !== "function") {
      return api.sendMessage("⚠️ | এই Node.js version-এ emoji validation support নেই।", threadID, messageID);
    }
    const segments = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(emoji)];
    if (segments.length !== 1) {
      return api.sendMessage("❌ | একবারে শুধু একটি ইমোজি দিন।", threadID, messageID);
    }

    return api.changeThreadEmoji(emoji, threadID, (err) => {
      if (err) {
        console.error("[emoji] changeThreadEmoji failed:", err);
        const status = err.statusCode || err.status || err.response?.status;
        const detail = status === 403
          ? "Facebook অনুমতি দেয়নি। বটের গ্রুপে অ্যাডমিন অধিকার ও লগইন সেশন পরীক্ষা করুন।"
          : (err.error || err.message || "Facebook API request failed");
        return api.sendMessage(`⚠️ | ইমোজি পরিবর্তন হয়নি। কারণ: ${String(detail).slice(0, 180)}`, threadID, messageID);
      }
      return api.sendMessage(`✅ | গ্রুপের ইমোজি ${emoji} করা হয়েছে!`, threadID, messageID);
    });
  }
};
