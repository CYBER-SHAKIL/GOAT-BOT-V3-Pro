const triggerWords = [
    "shakil", "baby", "bby", "শাকিল", "bbu",
    "jan", "sona", "জান", "জানু", "বেবি", "janu", "bbz"
];

const randomReplies = [
    "কি খবর? 😄",
    "বলো, কী হয়েছে? 👀",
    "আমি শুনছি, বলো! 🌸",
    "আবার ডাকলে? 😌",
    "কী জানতে চাও? 💬",
    "আজ এত চুপচাপ কেন? 🌼",
    "হ্যাঁ, বলো দেখি! 😊",
    "কী ব্যাপার, সব ঠিক আছে তো? ✨",
    "আমি হাজির! 🤖",
    "একটু গুছিয়ে বলো, বুঝতে সুবিধা হবে। 🙂",
    "তোমার মেসেজ পেয়েছি! 😎",
    "কী নিয়ে কথা বলবে আজ? 🌟",
    "ওহে, শুনছি! 👂",
    "বলেই ফেলো, কী দরকার? 😄",
    "আবার আমার ডাক পড়েছে! 😂",
    "চলো, গল্প করা যাক! 🌻"
];

const pickReply = () => randomReplies[Math.floor(Math.random() * randomReplies.length)];

const reactWing = (api, messageID) => {
    try {
        api.setMessageReaction?.("🪽", messageID, () => {}, true);
    } catch (error) {
        console.error("[baby] reaction failed:", error?.message || error);
    }
};

const registerReply = (info, commandName, author) => {
    if (!info?.messageID) return;
    try {
        global.GoatBot?.onReply?.set(info.messageID, { commandName, author });
    } catch (error) {
        console.error("[baby] failed to register reply:", error?.message || error);
    }
};

module.exports = {
    config: {
        name: "baby",
        aliases: ["shakil", "bby", "bbu", "jan", "janu", "bbz", "শাকিল"],
        version: "3.1",
        author: "SHAKIL-HOSSEN",
        countDown: 2,
        role: 0,
        shortDescription: { en: "Preset dialogue chat bot" },
        longDescription: { en: "Replies with preset dialogues. No API or AI responses." },
        category: "chat",
        guide: { en: "{pn}" }
    },

    onStart: async function ({ api, event, commandName }) {
        reactWing(api, event.messageID);
        const reply = pickReply();
        return api.sendMessage(reply, event.threadID, (err, info) => {
            if (!err) registerReply(info, commandName, event.senderID);
        }, event.messageID);
    },

    onReply: async function ({ api, event, commandName }) {
        if (api.getCurrentUserID?.() === event.senderID) return;
        reactWing(api, event.messageID);
        const reply = pickReply();
        return api.sendMessage(reply, event.threadID, (err, info) => {
            if (!err) registerReply(info, commandName, event.senderID);
        }, event.messageID);
    },

    onChat: async function ({ api, event, commandName, isUserCallCommand }) {
        if (isUserCallCommand || !event.body) return;

        const message = String(event.body).trim();
        const lowerMessage = message.toLowerCase();
        const matched = triggerWords.find(word =>
            lowerMessage === word || lowerMessage.startsWith(word + " ")
        );
        if (!matched) return;

        reactWing(api, event.messageID);
        const reply = pickReply();
        return api.sendMessage(reply, event.threadID, (err, info) => {
            if (!err) registerReply(info, commandName, event.senderID);
        }, event.messageID);
    }
};
