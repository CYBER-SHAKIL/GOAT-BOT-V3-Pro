const { chat: askProvider } = require('../../system/AIProvider');
const fs = require('fs-extra');
const path = require('path');

const TEACH_FILE = path.join(__dirname, '../../database/babyTeach.json');

const getTeaches = () => {
    try { return fs.existsSync(TEACH_FILE) ? JSON.parse(fs.readFileSync(TEACH_FILE, 'utf8')) : {}; }
    catch { return {}; }
};

const saveTeaches = (data) => {
    fs.ensureDirSync(path.dirname(TEACH_FILE));
    fs.writeFileSync(TEACH_FILE, JSON.stringify(data, null, 2));
};

const askAI = async (text) => {
    const result = await askProvider([
        { role: "system", content: "তুমি SHAKIL এর Baby Bot। বাংলায় মজার, বন্ধুসুলভ ও সংক্ষিপ্ত উত্তর দাও।" },
        { role: "user", content: text }
    ], { maxTokens: 140, timeout: 8000, preferGemini: true, geminiModels: ['gemini-2.5-flash-lite', 'gemini-2.5-flash'] });
    return result.text;
};

const reactWing = (api, messageID) => {
    try { api.setMessageReaction?.("🪽", messageID, () => {}, true); } catch (error) {
        console.error("[baby] reaction failed:", error?.message || error);
    }
};
const makePrompt = (text, quoted) => quoted
    ? `এই মেসেজটির প্রসঙ্গ বুঝে স্বাভাবিক মানুষের মতো সংক্ষিপ্ত, প্রাসঙ্গিক বাংলায় উত্তর দাও।\nমূল মেসেজ: "${String(quoted).slice(0, 1800)}"\nব্যবহারকারীর কথা: "${String(text || "এই মেসেজটির উত্তর দাও").slice(0, 1000)}"`
    : text;

const findTeachMatch = (text) => {
    const teaches = getTeaches();
    const lowerText = text.toLowerCase();
    for (const key of Object.keys(teaches)) {
        if (lowerText.includes(key.toLowerCase())) return teaches[key];
    }
    return null;
};

const triggerWords = ["baby", "shakil", "bby", "শাকিল", "bbu", "jan", "sona", "জান", "জানু", "বেবি", "janu", "bbz"];

const randomReplies = [
    "কি খবর জান 😼", "বার বার ডাকিস কেন 😒", "বল কি লাগবে 🐸",
    "আমি বস 𝗦𝗛𝗔𝗞𝗜𝗟 এর সাথে বিজি 😎", "কি করতেছো সবাই 👀",
    "আমাকে ডাকলে কিস করে দিবো কিন্তু 😘",
    "Bot না , জানু বল জানু 😘", "বার বার Disturb করেছিস কোনো 😾",
    "হা বলো 😒, কি করতে পারি 😐😑?", "এতো ডাকছিস কোনো? গালি শুনবি নাকি? 🤬",
    "আমি এখন বস ‌「 ✦ 𝗦𝗛𝗔𝗞𝗜𝗟 ✦ 」এর সাথে বিজি আছি 😕",
    "উফফ বুঝলাম না এতো ডাকছেন কেনো 😤",
    "Bolo Babu, তুমি কি আমাকে ভালোবাসো? 🙈💋",
    "বেশি bot bot করলে leave নিবো কিন্তু 😒",
    "Bot না জানু, বল 😌", "হা জানু , এইদিক এ আসো কিস দেই 🤭 😘",
    "আমি গরীব এর সাথে কথা বলি না 😼",
    "এত কাছেও এসো না, প্রেম এ পরে যাবো তো 🙈",
    "দূরে যা, তোর কোনো কাজ নাই 😉", "কি হলো, মিস টিস করছিস নাকি 🤣",
    "হা বলো, শুনছি আমি 😏", "বলো কি করতে পারি তোমার জন্য 😊"
];

module.exports = {
    config: {
        name: "baby",
        aliases: ["bby", "bbu", "jan", "janu", "bbz", "শাকিল"],
        version: "3.0",
        author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
        countDown: 2,
        role: 0,
        shortDescription: { en: "Advanced AI Chat Bot" },
        longDescription: { en: "Chat with Shakil AI and teach it new things" },
        category: "chat",
        guide: {
            en: "{pn} hi\n{pn} teach question - answer\n{pn} edit question - new answer\n{pn} remove question\n{pn} list"
        }
    },

    langs: {
        en: {
            noInput: "🥺 | Bolo baby...",
            teachUsage: "❌ | Usage:\nbaby teach question - answer",
            teachSuccess: "✅ শিখে গেছি!\n📝 প্রশ্ন: %1\n💬 উত্তর: %2\n👤 শিক্ষক: %3\n📚 মোট: %4",
            editUsage: "❌ | Usage:\nbaby edit question - new answer",
            editSuccess: "✅ উত্তর আপডেট হয়েছে!\n📝 প্রশ্ন: %1\n💬 নতুন উত্তর: %2",
            removeUsage: "❌ | Usage:\nbaby remove question",
            error: "❌ Error: %1"
        }
    },

    onStart: async function ({ api, event, args, usersData, getLang, commandName }) {
        const { threadID, messageID, senderID } = event;
        try {
            reactWing(api, messageID);
            if (!args[0] && event.messageReply?.body) {
                const reply = await askAI(makePrompt("", event.messageReply.body));
                return api.sendMessage(reply || "😔 AI এখন busy! একটু পরে try করুন।", threadID, (err, info) => {
                    if (!err && info?.messageID) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
                }, messageID);
            }
            if (!args[0]) {
                const rand = randomReplies[Math.floor(Math.random() * randomReplies.length)];
                return api.sendMessage(rand, threadID, (err, info) => {
                    if (!err && info?.messageID) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
                }, messageID);
            }

            const action = args[0].toLowerCase();
            const teaches = getTeaches();

            if (action === "teach") {
                const input = args.slice(1).join(" ");
                const parts = input.split(" - ");
                if (parts.length < 2) return api.sendMessage(getLang("teachUsage"), threadID, messageID);
                const trigger = parts[0].trim().toLowerCase();
                const response = parts.slice(1).join(" - ").trim();
                teaches[trigger] = response;
                saveTeaches(teaches);
                const name = await usersData.getName(senderID).catch(() => "User");
                return api.sendMessage(getLang("teachSuccess", parts[0].trim(), response, name, Object.keys(teaches).length), threadID, messageID);
            }

            if (action === "edit") {
                const input = args.slice(1).join(" ");
                const parts = input.split(" - ");
                if (parts.length < 2) return api.sendMessage(getLang("editUsage"), threadID, messageID);
                const trigger = parts[0].trim().toLowerCase();
                const newResp = parts.slice(1).join(" - ").trim();
                if (!teaches[trigger]) return api.sendMessage(`❌ "${parts[0].trim()}" পাওয়া যায়নি।`, threadID, messageID);
                teaches[trigger] = newResp;
                saveTeaches(teaches);
                return api.sendMessage(getLang("editSuccess", parts[0].trim(), newResp), threadID, messageID);
            }

            if (action === "remove") {
                const trigger = args.slice(1).join(" ").trim().toLowerCase();
                if (!trigger) return api.sendMessage(getLang("removeUsage"), threadID, messageID);
                if (!teaches[trigger]) return api.sendMessage(`❌ "${args.slice(1).join(" ").trim()}" পাওয়া যায়নি।`, threadID, messageID);
                delete teaches[trigger];
                saveTeaches(teaches);
                return api.sendMessage(`✅ "${args.slice(1).join(" ").trim()}" মুছে ফেলা হয়েছে।`, threadID, messageID);
            }

            if (action === "list") {
                const keys = Object.keys(teaches);
                if (!keys.length) return api.sendMessage("📚 এখনো কিছু শেখানো হয়নি। ব্যবহার করুন: baby teach Q - A", threadID, messageID);
                const list = keys.slice(0, 30).map((k, i) => `${i+1}. ${k}`).join("\n");
                return api.sendMessage(`📚 শেখানো প্রশ্ন (${keys.length} টি):\n\n${list}`, threadID, messageID);
            }

            const question = args.join(" ");
            const taught = findTeachMatch(question);
            if (taught) {
                return api.sendMessage(taught, threadID, (err, info) => {
                    if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
                }, messageID);
            }

            const reply = await askAI(makePrompt(question, event.messageReply?.body));
            return api.sendMessage(reply || "😔 AI এখন busy! একটু পরে try করুন।", threadID, (err, info) => {
                if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: senderID });
            }, messageID);

        } catch (err) {
            return api.sendMessage(getLang("error", err.message), threadID, () => {}, messageID);
        }
    },

    onReply: async function ({ api, event, commandName }) {
        try {
            const text = event.body?.trim();
            if (!text) return;
            const taught = findTeachMatch(text);
            if (taught) {
                return api.sendMessage(taught, event.threadID, (err, info) => {
                    if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: event.senderID });
                }, event.messageID);
            }
            const reply = await askAI(makePrompt(text, event.messageReply?.body));
            return api.sendMessage(reply || "⚠️ AI service busy/error. Render Logs দেখুন।", event.threadID, (err, info) => {
                if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: event.senderID });
            }, event.messageID);
        } catch (error) {
            console.error("[baby] onReply failed:", error?.status, error?.message || error);
            return api.sendMessage("⚠️ AI service থেকে উত্তর আসেনি। Render Logs-এ [baby] onReply failed error দেখুন।", event.threadID, () => {}, event.messageID);
        }
    },

    onChat: async function ({ api, event, commandName, isUserCallCommand }) {
        if (isUserCallCommand) return;
        try {
            if (!event.body) return;
            const msgLower = event.body.toLowerCase().trim();
            // Bare trigger and command-style messages are handled by onStart only.
            if (triggerWords.some(word => msgLower === word || msgLower.startsWith(`${word} `))) return;

            reactWing(api, event.messageID);

            const text = event.body.replace(/^(shakil|baby|bby|শাকিল|bbu|jan|sona|জান|জানু|বেবি|janu|bbz)\s*/i, "").trim();
            const quoted = event.messageReply?.body;

            if (!text && quoted) {
                const reply = await askAI(makePrompt("", quoted));
                return api.sendMessage(reply || "⚠️ AI service busy/error. পরে আবার চেষ্টা করুন।", event.threadID, (err, info) => {
                    if (!err && info?.messageID) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: event.senderID });
                }, event.messageID);
            }

            if (text) {
                const taught = findTeachMatch(text);
                if (taught) {
                    return api.sendMessage(taught, event.threadID, (err, info) => {
                        if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: event.senderID });
                    }, event.messageID);
                }
                const reply = await askAI(text);
                return api.sendMessage(reply || "⚠️ AI service busy/error. Render Logs দেখুন।", event.threadID, (err, info) => {
                        if (!err) global.GoatBot?.onReply?.set(info.messageID, { commandName, author: event.senderID });
                    }, event.messageID);
            }

            const rand = randomReplies[Math.floor(Math.random() * randomReplies.length)];
            return api.sendMessage(rand, event.threadID, (err, info) => {
                if (!err && info?.messageID)
                    global.GoatBot?.onReply?.set(info.messageID, { commandName, author: event.senderID });
            }, event.messageID);
        } catch (error) {
            console.error("[baby] onChat failed:", error?.status, error?.message || error);
        }
    }
};
