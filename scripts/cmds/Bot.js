const { chat: askProvider } = require('../../system/AIProvider');

const askAI = async (text) => {
    const result = await askProvider([
        { role: "system", content: "তুমি SHAKIL BOT, MD SHAKIL HOSSEN এর তৈরি একটি মজাদার বাংলা AI বট। সংক্ষিপ্ত, মজাদার এবং বন্ধুসুলভ উত্তর দাও। বাংলায় উত্তর দাও।" },
        { role: "user", content: text }
    ], { maxTokens: 140, timeout: 8000, preferGemini: true, geminiModels: ['gemini-2.5-flash-lite', 'gemini-2.5-flash'] });
    return result.text;
};

const triggerWords = ["bot", "বট"];
const reactWing = (api, messageID) => {
    try { api.setMessageReaction?.("🪽", messageID, () => {}, true); } catch (error) {
        console.error("[bot] reaction failed:", error?.message || error);
    }
};
const makePrompt = (text, quoted) => quoted
    ? `এই মেসেজটির প্রসঙ্গ বুঝে স্বাভাবিক মানুষের মতো সংক্ষিপ্ত, প্রাসঙ্গিক বাংলায় উত্তর দাও।\nমূল মেসেজ: "${String(quoted).slice(0, 1800)}"\nব্যবহারকারীর কথা: "${String(text || "এই মেসেজটির উত্তর দাও").slice(0, 1000)}"`
    : text;

module.exports = {
    config: {
        name: "bot",
        aliases: ["Bot", "বট"],
        version: "12.0",
        author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
        countDown: 0,
        role: 0,
        description: "Bot responds to 'bot' trigger with AI or funny dialogues",
        category: "fun",
        guide: { en: "{pn} [text]" }
    },

    onStart: async function ({ api, event, args, usersData, commandName }) {
        const { threadID, messageID, senderID } = event;
        try {
            reactWing(api, messageID);
            const name = await usersData.getName(senderID);
            if (!args[0] && event.messageReply?.body) {
                const reply = await askAI(makePrompt("", event.messageReply.body));
                return api.sendMessage(reply || "⚠️ AI service busy/error. পরে আবার চেষ্টা করুন।", threadID, (err, info) => {
                    if (!err && info?.messageID) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
                }, messageID);
            }
            if (!args[0]) {
                return api.sendMessage({
                    body: `𓆩» ${name} «𓆪\nবলুন আমি "বট" আপনাকে কিভাবে সাহায্য করতে পারি? 😘`,
                    mentions: [{ tag: name, id: senderID }]
                }, threadID, (err, info) => {
                    if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
                }, messageID);
            }
            const reply = await askAI(makePrompt(args.join(" "), event.messageReply?.body));
            return api.sendMessage(reply || "AI provider error: OpenRouter/Gemini API key ও quota পরীক্ষা করুন।", threadID, (err, info) => {
                if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
            }, messageID);
        } catch (err) {
            return api.sendMessage("❌ Error: " + err.message, threadID, () => {}, messageID);
        }
    },

    onReply: async function ({ api, event, commandName }) {
        if (api.getCurrentUserID() == event.senderID) return;
        try {
            const reply = await askAI(event.body || "hi");
            return api.sendMessage(reply || "⚠️ AI service busy/error. Render Logs দেখুন।", event.threadID, (err, info) => {
                if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: event.senderID });
            }, event.messageID);
        } catch (error) {
            console.error("[bot] onReply failed:", error?.status, error?.message || error);
            return api.sendMessage("⚠️ AI service থেকে উত্তর আসেনি। Render Logs-এ [bot] onReply failed error দেখুন।", event.threadID, () => {}, event.messageID);
        }
    },

    onChat: async function ({ api, event, usersData, commandName, isUserCallCommand }) {
        if (isUserCallCommand) return;
        const { body, senderID, threadID, messageID } = event;
        if (!body) return;

        const lowerBody = body.toLowerCase().trim();

        const matchedTrigger = triggerWords.find(word => lowerBody === word || lowerBody.startsWith(`${word} `));
        if (!matchedTrigger) return;

        {
            reactWing(api, messageID);
            const text = body.replace(/^(bot|বট)\s*/i, "").trim();
            const quoted = event.messageReply?.body;

            if (!text && quoted) {
                const reply = await askAI(makePrompt("", quoted));
                return api.sendMessage(reply || "⚠️ AI service busy/error. পরে আবার চেষ্টা করুন।", threadID, (err, info) => {
                    if (!err && info?.messageID) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
                }, messageID);
            }

            if (!text) {
                const name = await usersData.getName(senderID).catch(() => "জান");

                const randomReplies = [
                    "কি খবর? 😄",
                    "বলুন, কীভাবে সাহায্য করতে পারি? 🤖",
                    "আমি শুনছি! 👀",
                    "কী জানতে চান? 💬",
                    "আবার ডাকলেন? حاضر! 😎",
                    "আমি প্রস্তুত—বলুন! ⚡",
                    "সব ঠিকঠাক তো? 🌟",
                    "একটু বিস্তারিত বলুন, দেখি কী করা যায়।"
                ];

                const rand = randomReplies[Math.floor(Math.random() * randomReplies.length)];

                return api.sendMessage({
                    body: `𓆩» ${name} «𓆪\n\n${rand}`,
                    mentions: [{ tag: name, id: senderID }]
                }, threadID, (err, info) => {
                    if (!err && info?.messageID)
                        global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
                }, messageID);
            }

            try {
                const reply = await askAI(makePrompt(text, quoted));
                api.sendMessage(reply || "⚠️ AI service busy/error. Render Logs দেখুন।", threadID, (err, info) => {
                        if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
                    }, messageID);
            } catch (error) {
                console.error("[bot] onChat failed:", error?.message || error);
                return api.sendMessage("⚠️ AI service error: " + String(error?.message || "unknown").slice(0, 180), threadID, () => {}, messageID);
            }
        }
    }
};
