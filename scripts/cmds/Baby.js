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
const firstMentionForUser = (event) => {
    const root = global.GoatBot || (global.GoatBot = {});
    if (!(root.firstBotBabyMentions instanceof Set)) root.firstBotBabyMentions = new Set();
    const key = String(event.threadID || "") + ":" + String(event.senderID || "");
    if (root.firstBotBabyMentions.has(key)) return false;
    root.firstBotBabyMentions.add(key);
    return true;
};

const reactWing = (api, messageID) => {
    try {
        api.setMessageReaction?.("🪽", messageID, () => {}, true);
    } catch (error) {
        console.error("[baby] reaction failed:", error?.message || error);
    }
};

const sendNamedReply = async ({ api, event, commandName, usersData, body, includeMention = false }) => {
    let userName = "বন্ধু";
    try {
        if (event.senderID && typeof usersData?.getName === "function") {
            const foundName = await usersData.getName(event.senderID);
            if (foundName) userName = String(foundName).trim();
        }
    } catch (nameError) {
        console.error("[baby] could not fetch sender name:", nameError?.message || nameError);
    }

    const tag = `‎𓆩» ${userName} «𓆪`;
    const message = includeMention && event.senderID
        ? { body: `${tag}\\n${body}`, mentions: [{ tag, id: String(event.senderID) }] }
        : { body };
    return api.sendMessage(message, event.threadID, (err, info) => {
        if (err) {
            console.error("[baby] sendMessage failed:", err?.stack || err);
            return;
        }
        if (!info?.messageID) return;
        try {
            global.GoatBot?.onReply?.set(info.messageID, {
                commandName,
                author: String(event.senderID || "")
            });
        } catch (error) {
            console.error("[baby] failed to register reply:", error?.message || error);
        }
    }, event.messageID);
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

    onStart: async function ({ api, event, commandName, usersData }) {
        reactWing(api, event.messageID);
        return sendNamedReply({ api, event, commandName, usersData, body: pickReply(), includeMention: firstMentionForUser(event) });
    },

    onReply: async function ({ api, event, commandName, usersData }) {
        if (api.getCurrentUserID?.() === event.senderID) return;
        reactWing(api, event.messageID);
        return sendNamedReply({ api, event, commandName, usersData, body: pickReply(), includeMention: false });
    },

    onChat: async function ({ api, event, commandName, isUserCallCommand, usersData }) {
        if (isUserCallCommand || !event.body) return;

        const message = String(event.body).trim();
        const lowerMessage = message.toLowerCase();
        const matched = triggerWords.find(word =>
            lowerMessage === word || lowerMessage.startsWith(word + " ")
        );
        if (!matched) return;

        reactWing(api, event.messageID);
        return sendNamedReply({ api, event, commandName, usersData, body: pickReply(), includeMention: firstMentionForUser(event) });
    }
};
