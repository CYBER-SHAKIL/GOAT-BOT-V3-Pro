const triggerWords = ["bot"];

const randomReplies = [
    "কি খবর? 😄", "বার বার ডাকছেন কেন? 😒", "বলুন, কী লাগবে? 🐸",
    "আমি বস 𝗦𝗛𝗔𝗞𝗜𝗟-এর সাথে ব্যস্ত আছি 😎", "গ্রুপে কী চলছে সবাই? 👀",
    "আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ 🌻", "উফফ, এত ডাকছেন কেন? 😤",
    "আজকে আমার মন ভালো, বলুন কী খবর! 🌼", "হ্যাঁ বলুন, শুনছি। 😌",
    "বেশি Bot Bot করলে ছুটি নিয়ে নেব কিন্তু! 😒", "আমি এখন একটু ব্যস্ত, পরে কথা বলি। 🤖",
    "বট হাজির! কী দরকার? ⚡", "আমাকে ডাকলেন? বলুন দেখি! 👀",
    "চুপচাপ বসে ছিলাম, আবার ডাক পড়ল! 😂", "একটু সুন্দর করে বলুন, বুঝতে সুবিধা হবে। 🙂",
    "আমি সব শুনছি, চালিয়ে যান। 😎", "আজকের খবর কী? 🌟",
    "একবার ডাকলেই শুনি, বারবার ডাকতে হয় না! 😼", "কী ব্যাপার, কোনো জরুরি কাজ আছে? 🤔",
    "আপনার মেসেজের অপেক্ষাতেই ছিলাম! 😄"
];

const specificReplies = {
    "owner": "আমার Owner ও Creator হলেন 𝗦𝗛𝗔𝗞𝗜𝗟 👽",
    "ceo": "আমার Creator ও Owner হলেন 𝗦𝗛𝗔𝗞𝗜𝗟 👽",
    "who is the owner": "আমার Owner ও Creator হলেন 𝗦𝗛𝗔𝗞𝗜𝗟 👽",
    "owner কে": "আমার Owner ও Creator হলেন 𝗦𝗛𝗔𝗞𝗜𝗟 👽",
    "admin": "আমার Admin হলেন Shakil। প্রয়োজনে গ্রুপের Admin-এর সাথে যোগাযোগ করুন। 🙂",
    "who is admin": "আমার Admin হলেন Shakil। 🙂",
    "admin কে": "আমার Admin হলেন Shakil। 🙂",
    "boter admin": "আমার Admin হলেন Shakil। 🙂",
    "morning": "Good morning! সুপ্রভাত! দিনটি সুন্দর কাটুক। ☀️",
    "good morning": "Good morning! সুপ্রভাত! দিনটি সুন্দর কাটুক। 🌻",
    "সুপ্রভাত": "সুপ্রভাত! আপনার দিনটি সুন্দর কাটুক। ☀️",
    "thanks": "You're welcome! স্বাগতম, ভালো থাকবেন। 😊",
    "thank you": "You're welcome! ধন্যবাদ দেওয়ার জন্য আপনাকেও ধন্যবাদ। 😊",
    "thank u": "You're welcome! 😊",
    "tnx": "You're welcome! স্বাগতম। 🌼",
    "ধন্যবাদ": "আপনাকেও ধন্যবাদ! ভালো থাকবেন। 😊",
    "কেমন আছো": "আমি ভালো আছি! আপনি কেমন আছেন? 😊",
    "কেমন আছেন": "আমি ভালো আছি, ধন্যবাদ! আপনি কেমন আছেন? 🙂",
    "kemon acho": "Ami bhalo achi! Tumi kemon acho? 😊",
    "kmon acho": "Ami bhalo achi! Tumi kemon acho? 😊",
    "how are you": "I'm doing well, thanks! How are you? 😊",
    "how are you doing": "I'm doing well! How about you? 🙂",
    "আসসালামু আলাইকুম": "ওয়ালাইকুমুস সালাম ওয়া রাহমাতুল্লাহি ওয়া বারাকাতুহু। 🌿",
    "আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ": "ওয়ালাইকুমুস সালাম ওয়া রাহমাতুল্লাহি ওয়া বারাকাতুহু। 🌿",
    "assalamualaikum": "Wa Alaikum Assalam wa Rahmatullahi wa Barakatuh. 🌿",
    "assalamu alaikum": "Wa Alaikum Assalam wa Rahmatullahi wa Barakatuh. 🌿",
    "salam": "ওয়ালাইকুমুস সালাম! 🌿",
    "hello": "Hello! কেমন আছেন? 😊",
    "hi": "Hi! কী খবর? 👋",
    "হাই": "হ্যালো! কেমন আছেন? 😊",
    "হ্যালো": "হ্যালো! কী খবর? 👋",
    "শাকিল": "শাকিল আমার Creator। উনি ব্যস্ত থাকলে আমাকে বলতে পারেন। 🙂",
    "shakil": "Shakil is my creator. You can talk to me if he is busy. 🙂",
    "name": "আমার নাম Shakil Chat Bot। 🤖",
    "তোমার নাম কি": "আমার নাম Shakil Chat Bot। 🤖",
    "what is your name": "I'm Shakil Chat Bot. 🤖",
    "help": "কমান্ডের সাহায্য পেতে /help লিখুন। For command help, type /help.",
    "good night": "Good night! শুভরাত্রি, ভালো করে বিশ্রাম নিন। 🌙",
    "শুভরাত্রি": "শুভরাত্রি! সুন্দর ঘুম হোক। 🌙",
    "bye": "Goodbye! আবার কথা হবে। ভালো থাকবেন। 👋",
    "বিদায়": "আবার কথা হবে! ভালো থাকবেন। 👋",
    "কী খবর": "সব ভালো! আপনার কী খবর? 😄",
    "ki khobor": "Shob bhalo! Tomar ki khobor? 😄",
    "what's up": "Not much! What's up with you? 😄",
    "তুমি খেয়েছো": "আমি তো বট, খাবার খাই না! 😄 আপনি খেয়েছেন?",
    "tumi khaiso": "Ami to bot, khabar khai na! 😄 Tumi kheyecho?",
    "তুমি কি মানুষ": "না, আমি একটি Messenger bot। 🤖",
    "are you human": "No, I'm a Messenger bot. 🤖",
    "love you": "আপনার সুন্দর কথার জন্য ধন্যবাদ! 😊",
    "i love you": "আপনার সুন্দর কথার জন্য ধন্যবাদ! 😊",
    "ভালোবাসি": "আপনার সুন্দর কথার জন্য ধন্যবাদ! 😊",
    "miss you": "Message করার জন্য ধন্যবাদ! 😊"
};

const normalizeText = value => String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[!?.,،؛]+$/g, "")
    .replace(/\s+/g, " ");

const pickReply = () => randomReplies[Math.floor(Math.random() * randomReplies.length)];

const reactWing = (api, messageID) => {
    try {
        api.setMessageReaction?.("🪽", messageID, () => {}, true);
    } catch (error) {
        console.error("[bot] reaction failed:", error?.message || error);
    }
};

module.exports = {
    config: {
        name: "bot",
        aliases: ["Bot", "বট"],
        version: "11.2.0",
        author: "SHAKIL-HOSSEN",
        countDown: 0,
        role: 0,
        description: "Preset keyword replies in Bangla and English. No API or AI responses.",
        category: "fun",
        guide: { en: "{pn}" }
    },

    onStart: async function ({ api, event, usersData }) {
        const { threadID, messageID, senderID } = event;
        reactWing(api, messageID);
        try {
            const name = await usersData.getName(senderID).catch(() => "বন্ধু");
            return api.sendMessage({
                body: "𓆩» " + name + " «𓆪\n\n" + pickReply(),
                mentions: [{ tag: name, id: senderID }]
            }, threadID, messageID);
        } catch (error) {
            console.error("[bot] onStart failed:", error?.message || error);
            return api.sendMessage("❌ Bot command-এ সমস্যা হয়েছে।", threadID, messageID);
        }
    },

    onReply: async function ({ api, event }) {
        if (api.getCurrentUserID?.() === event.senderID) return;
        reactWing(api, event.messageID);
        return api.sendMessage(pickReply(), event.threadID, event.messageID);
    },

    onChat: async function ({ api, event, usersData, isUserCallCommand }) {
        if (isUserCallCommand || !event.body) return;
        const body = normalizeText(event.body);
        if (!body) return;

        if (Object.prototype.hasOwnProperty.call(specificReplies, body)) {
            reactWing(api, event.messageID);
            return api.sendMessage(specificReplies[body], event.threadID, event.messageID);
        }

        const matched = triggerWords.find(word => body === word || body.startsWith(word + " "));
        if (!matched) return;
        reactWing(api, event.messageID);
        try {
            const name = await usersData.getName(event.senderID).catch(() => "বন্ধু");
            return api.sendMessage({
                body: "𓆩» " + name + " «𓆪\n\n" + pickReply(),
                mentions: [{ tag: name, id: event.senderID }]
            }, event.threadID, event.messageID);
        } catch (error) {
            console.error("[bot] onChat failed:", error?.message || error);
        }
    }
};
