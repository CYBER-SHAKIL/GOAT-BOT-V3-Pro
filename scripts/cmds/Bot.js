const triggerWords = ["bot"];

const randomReplies = [
    "কি খবর? 😄",
    "বার বার ডাকছেন কেন? 😒",
    "বলুন, কী লাগবে? 🐸",
    "আমি বস 𝗦𝗛𝗔𝗞𝗜𝗟-এর সাথে ব্যস্ত আছি 😎",
    "গ্রুপে কী চলছে সবাই? 👀",
    "আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ 🌻",
    "উফফ, এত ডাকছেন কেন? 😤",
    "আজকে আমার মন ভালো, বলুন কী খবর! 🌼",
    "হ্যাঁ বলুন, শুনছি। 😌",
    "বেশি Bot Bot করলে ছুটি নিয়ে নেব কিন্তু! 😒",
    "আমি এখন একটু ব্যস্ত, পরে কথা বলি। 🤖",
    "বট হাজির! কী দরকার? ⚡",
    "আমাকে ডাকলেন? বলুন দেখি! 👀",
    "চুপচাপ বসে ছিলাম, আবার ডাক পড়ল! 😂",
    "একটু সুন্দর করে বলুন, বুঝতে সুবিধা হবে। 🙂",
    "আমি সব শুনছি, চালিয়ে যান। 😎",
    "আজকের খবর কী? 🌟",
    "একবার ডাকলেই শুনি, বারবার ডাকতে হয় না! 😼",
    "কী ব্যাপার, কোনো জরুরি কাজ আছে? 🤔",
    "আপনার মেসেজের অপেক্ষাতেই ছিলাম! 😄",
    "কি করতেছেন সবাই? 👀",
    "আজকে কী নিয়ে এত আলোচনা হচ্ছে? 😄",
    "একটু ধৈর্য ধরুন, একসাথেই সবার কথা শুনছি। 🙂",
    "আমি এখানেই আছি, বলুন কী হয়েছে। 🤖",
    "কী হলো, আমাকে কিছু বলবেন? 👀",
    "আচ্ছা, তারপর কী হলো? শুনছি। 😌",
    "গ্রুপটা আজ বেশ জমে উঠেছে! 🔥",
    "এত চুপচাপ কেন সবাই? 🤔",
    "কেউ কি আমাকে ডাকছিলেন? 😄",
    "বলুন, কীভাবে সাহায্য করতে পারি? 😊",
    "আমি কিন্তু সব মেসেজের খবর রাখছি! 👀",
    "আজকের দিনটা কেমন যাচ্ছে সবার? 🌼",
    "কথা বলুন, আমি শুনছি। 🙂",
    "আবার হাজির হলাম! 😎",
    "কী অবস্থা বস? সব ঠিকঠাক? 😄",
    "একটু ধীরে বলুন, বুঝে উত্তর দিই। 😅",
    "এখানে কী চলছে, একটু আমাকেও জানান! 👀",
    "আমাকে ডাকলেই চলে আসি, এত চিন্তা কীসের! 🤖",
    "হুম, বলুন। আপনার কথাই শুনছি। 🙂",
    "কাজের কথা থাকলে বলে ফেলুন। ⚡",
    "আজকে সবাই বেশ অ্যাকটিভ দেখছি! 😁",
    "কেউ কি নতুন কোনো খবর জানেন? 🌟",
    "আমি প্রস্তুত, এবার আপনার পালা। 😄",
    "একটু বিরতি নিচ্ছিলাম, আবার ডাক পড়ল! 😂",
    "কী দরকার বলুন, চেষ্টা করছি সাহায্য করতে। 😊",
    "শান্ত থাকুন, সব ঠিক হয়ে যাবে। 🌿",
    "এত ডাকাডাকি! নিশ্চয়ই গুরুত্বপূর্ণ কিছু আছে। 🤔",
    "আমি তো আছি, শুরু করুন। 😌",
    "আপনার মেসেজ পেয়েছি, বলুন। 👋",
    "চলুন, গল্প শুরু হোক! 😄",
    "কী নিয়ে ব্যস্ত সবাই? 👀",
    "আজকে মুডটা বেশ ভালো! 🌻",
    "হ্যাঁ, শুনতে পাচ্ছি—বলুন। 🙂",
    "এখানে উপস্থিতি দিলাম! ✅",
    "একটু হাসুন, দিনটা সুন্দর কাটুক। 😊",
    "সবাই ভালো আছেন তো? 🌼",
    "কোনো সাহায্য লাগলে জানাবেন। 🤝",
    "আমি কিন্তু অফলাইনে যাইনি, এখানেই আছি। 😅",
    "আবার দেখা হলো! কী খবর? 👋",
    "কথা চালিয়ে যান, আমি শুনছি। 😎",
    "একটু মজার কিছু বলুন, গ্রুপ জমুক! 😂",
    "বেশ, এবার বলুন পরের খবর কী? 👀",
    "আপনাদের আড্ডায় আমাকেও রাখুন! 😄",
    "কেউ কি চা খাওয়ার কথা ভাবছেন? ☕",
    "এত সিরিয়াস কেন? একটু হাসাহাসি হোক! 😁",
    "সবাই মিলে ভালো থাকুন, এটাই চাই। 🌿",
    "যা বলার সরাসরি বলুন, বুঝতে সুবিধা হবে। 🙂",
    "হুম, ব্যাপারটা মন্দ না! 😄",
    "আমি রেডি, আপনার মেসেজের অপেক্ষায়। 🤖",
    "গ্রুপে শান্তি বিরাজ করছে নাকি? 😶",
    "কী নিয়ে এত হাসাহাসি হচ্ছে? 😂",
    "দেখি আজকে কে সবচেয়ে বেশি কথা বলে! 👀",
    "আমি একটু কৌতূহলী হয়ে গেলাম, কী হয়েছে? 🤔",
    "সবাইকে শুভেচ্ছা! 🌻",
    "সময় পেলে একটু গল্প করবেন। 😊",
    "আপনার কথা শুনে ভালো লাগল। 🙂",
    "আজকের জন্য কোনো বিশেষ পরিকল্পনা আছে? 🌟",
    "একটু পানি পান করুন, নিজের যত্ন নিন। 💧",
    "আমি কিন্তু রেডি, প্রশ্ন করুন! ⚡",
    "হাসিখুশি থাকুন, মন ভালো রাখুন। 🌼",
    "কথা কম, কাজ বেশি—তাই তো? 😎",
    "আচ্ছা, দেখি কী করা যায়। 🤔",
    "এতক্ষণ কোথায় ছিলেন সবাই? 😄",
    "একটা সুন্দর খবর শোনান তো! 🌸",
    "যা হয়েছে খুলে বলুন, শুনছি। 🙂",
    "চলুন, আজকের আড্ডাটা জমাই! 🎉",
    "আপনাদের সবার দিন ভালো কাটুক। 💚",
    "আমি আছি, চিন্তা নেই। 🤖",
    "কেউ কিছু বলছেন না কেন? 😅",
    "আড্ডা চলছে, আমিও যোগ দিলাম! 👋",
    "বস 𝗦𝗛𝗔𝗞𝗜𝗟-এর পক্ষ থেকে সবাইকে শুভেচ্ছা! 🌻",
    "বেশি Bot Bot করলে ছুটি নিয়ে নেব কিন্তু! 😒",
    "শুনছি, বলুন কী বলতে চান। 🙂",
    "আমি মজা করার মুডে আছি, কিছু বলুন! 😄",
    "হ্যাঁ বলুন, কী করতে পারি? 😌",
    "দূরে যাবেন না, কথা তো শেষ হয়নি! 😅",
    "আমাকে ডাকছেন, নাকি শুধু পরীক্ষা করছেন? 🤔",
    "মিস করছিলেন নাকি? 😄",
    "সবার সামনে বলবেন, নাকি আস্তে করে? 👀",
    "হ্যাঁ বলুন, শুনছি আমি। 😎",
    "আর কতবার ডাকবেন, শুনছি তো! 😂",
    "বলো, কী করতে পারি তোমার জন্য? 😊",
    "আমি তো সব দেখি না, তবে মেসেজ পড়ি! 🐸",
    "আজকে গ্রুপে বেশ মজা হচ্ছে! 😁",
    "কেউ কি নতুন কোনো গল্প জানেন? 👀",
    "আচ্ছা, এবার আসল কথায় আসি। 😌",
    "হাসতে থাকুন, ভালো থাকুন। 🌼",
    "আপনাদের আড্ডা বেশ ভালো লাগছে! 😄",
    "কোনো আপডেট আছে নাকি? 🔔",
    "আমি একটু পরেই আবার কথা বলব। 🤖",
    "সবাইকে অনেক শুভকামনা। 🌿",
    "এত ব্যস্ততার মাঝেও আমাকে মনে রেখেছেন, ধন্যবাদ! 😊"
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
    "আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ": "ওয়ালাইকুম আসসালাম। 🌿",
    "assalamualaikum": "ওয়ালাইকুম আসসালাম। 🌿",
    "assalamu walaikum": "ওয়ালাইকুম আসসালাম। 🌿",
    "assalamu wa alaikum": "ওয়ালাইকুম আসসালাম। 🌿",
    "assalam o alaikum": "ওয়ালাইকুম আসসালাম। 🌿",
    "assalamu alaikum": "ওয়ালাইকুম আসসালাম। 🌿",
    "আসসালামু আলাইকুম": "ওয়ালাইকুম আসসালাম। 🌿",
    "hello": "Hello! কেমন আছেন? 😊",
    "hi": "Hi! কী খবর? 👋",
    "হাই": "হ্যালো! কেমন আছেন? 😊",
    "হ্যালো": "হ্যালো! কী খবর? 👋",
    "শাকিল": "শাকিল আমার Creator। উনি ব্যস্ত থাকলে আমাকে বলতে পারেন। 🙂",
    "shakil": "Shakil is my creator. You can talk to me if he is busy. 🙂",
    "name": "আমার নাম Shakil Chat Bot। 🤖",
    "তোমার নাম কি": "আমার নাম Shakil Chat Bot। 🤖",
    "what is your name": "I'm Shakil Chat Bot. 🤖",
    "help": "কমান্ডের সাহায্য পেতে -help লিখুন। For command help, type -help.",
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
    "love you": "তোমার কথাটা মিষ্টি! 😊 তোমার দিনটা ভালো কাটুক।",
    "i love you": "That's kind of you to say! 😊 Hope you're having a lovely day.",
    "ভালোবাসি": "কথাটা সুন্দর করে বলেছো! 😊 সবসময় ভালো থেকো।",
    "miss you": "আমাকেও মনে পড়েছে নাকি? 😊 কী খবর, অনেক দিন পর!"
};

const normalizeText = value => String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[!?.,،؛]+$/g, "")
    .replace(/\s+/g, " ");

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
        console.error("[bot] reaction failed:", error?.message || error);
    }
};

const sendReply = async (api, body, threadID, replyToID, commandName = "bot", author = "", usersData, includeMention = false) => {
    let userName = "বন্ধু";
    try {
        if (author && typeof usersData?.getName === "function") {
            const foundName = await usersData.getName(author);
            if (foundName) userName = String(foundName).trim();
        }
    } catch (nameError) {
        console.error("[bot] could not fetch sender name:", nameError?.message || nameError);
    }

    const tag = `‎𓆩» ${userName} «𓆪`;
    const message = includeMention && author
        ? { body: `${tag}\n${body}`, mentions: [{ tag, id: String(author) }] }
        : { body };

    return api.sendMessage(message, threadID, (error, info) => {
        if (error) {
            console.error("[bot] sendMessage failed:", error?.stack || error);
            return;
        }
        if (!info?.messageID) return;
        try {
            global.GoatBot?.onReply?.set(info.messageID, {
                commandName,
                author: String(author || "")
            });
        } catch (registerError) {
            console.error("[bot] reply registration failed:", registerError?.stack || registerError);
        }
    }, replyToID);
};

module.exports = {
    config: {
        name: "bot",
        aliases: ["Bot", "বট"],
        version: "11.3.0",
        author: "SHAKIL-HOSSEN",
        countDown: 0,
        role: 0,
        description: "Preset keyword replies in Bangla and English. No API or AI responses.",
        category: "fun",
        guide: { en: "{pn}" }
    },

    onStart: async function ({ api, event, usersData }) {
        reactWing(api, event.messageID);
        return sendReply(api, pickReply(), event.threadID, event.messageID, "bot", event.senderID, usersData, firstMentionForUser(event));
    },

    onReply: async function ({ api, event, usersData }) {
        if (api.getCurrentUserID?.() === event.senderID) return;
        return sendReply(api, pickReply(), event.threadID, event.messageID, "bot", event.senderID, usersData, false);
    },

    onChat: async function ({ api, event, isUserCallCommand, usersData }) {
        if (isUserCallCommand || typeof event.body !== "string") return;
        const body = normalizeText(event.body);
        if (!body) return;

        // Exact preset keywords first; then ordinary "bot ..." calls.
        if (Object.prototype.hasOwnProperty.call(specificReplies, body)) {
            return sendReply(api, specificReplies[body], event.threadID, event.messageID, "bot", event.senderID, usersData, false);
        }

        const matched = triggerWords.some(word =>
            body === word || body.startsWith(word + " ")
        );
        if (!matched) return;

        if (body === "bot") reactWing(api, event.messageID);
        return sendReply(api, pickReply(), event.threadID, event.messageID, "bot", event.senderID, usersData, firstMentionForUser(event));
    }
};
