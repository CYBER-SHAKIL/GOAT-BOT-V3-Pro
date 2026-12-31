const { chat: askProvider } = require("../../system/AIProvider");
const fs = require("fs-extra");
const path = require("path");

const TEACH_FILE = path.join(__dirname, "../../database/botTeach.json");
const triggerWords = ["bot", "বট"];

const getTeaches = () => {
    try {
        if (!fs.existsSync(TEACH_FILE)) return {};
        const data = JSON.parse(fs.readFileSync(TEACH_FILE, "utf8"));
        return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch (error) {
        console.error("[bot] failed to read teach database:", error.message);
        return {};
    }
};

const saveTeaches = (data) => {
    fs.ensureDirSync(path.dirname(TEACH_FILE));
    fs.writeFileSync(TEACH_FILE, JSON.stringify(data, null, 2));
};

const askAI = async (text, quoted) => {
    const prompt = quoted
        ? `এই মেসেজটির প্রসঙ্গ বুঝে স্বাভাবিক, সংক্ষিপ্ত ও বন্ধুসুলভ বাংলায় উত্তর দাও।
মূল মেসেজ: "${String(quoted).slice(0, 1800)}"
ব্যবহারকারীর কথা: "${String(text || "এই মেসেজটির উত্তর দাও").slice(0, 1000)}"`
        : String(text || "হ্যালো");
    const result = await askProvider([
        { role: "system", content: "তুমি SHAKIL BOT, SHAKIL-এর তৈরি একটি মজার ও বন্ধুসুলভ বাংলা AI বট। সংক্ষিপ্ত, প্রাসঙ্গিক এবং সম্মানজনক উত্তর দাও।" },
        { role: "user", content: prompt }
    ], { maxTokens: 140, timeout: 12000, preferGemini: true, geminiModels: ["gemini-2.5-flash-lite", "gemini-2.5-flash"] });
    return result?.text || "";
};

const reactWing = (api, messageID) => {
    try { api.setMessageReaction?.("🪽", messageID, () => {}, true); }
    catch (error) { console.error("[bot] reaction failed:", error?.message || error); }
};

const saveReply = (info, commandName, author) => {
    if (info?.messageID) global.GoatBot?.onReply?.set(info.messageID, { commandName, author });
};

const randomReplies = [
    "কি খবর? 😄",
    "আবার ডাকলেন? বলুন, শুনছি! 👀",
    "আমি প্রস্তুত—কী সাহায্য লাগবে? 🤖",
    "এত জরুরি ডাক? বলুন দেখি! ⚡",
    "গ্রুপে কী চলছে আজ? 🌟",
    "একটু বিস্তারিত বলুন, দেখি কী করা যায়।",
    "বট হাজির! 😎",
    "শুনছি, আপনার কথাই বলুন।"
];

const findTeach = (text) => {
    const teaches = getTeaches();
    const query = String(text || "").trim().toLowerCase();
    const key = Object.keys(teaches).find(item => item.toLowerCase() === query);
    return key ? teaches[key] : null;
};

module.exports = {
    config: {
        name: "bot",
        aliases: ["Bot", "বট"],
        version: "12.1.0",
        author: "SHAKIL-HOSSEN",
        countDown: 0,
        role: 0,
        description: "Bot responds to the bot trigger with AI or taught replies.",
        category: "fun",
        guide: { en: "{pn} [text]\n{pn} teach question - answer\n{pn} list" }
    },

    onStart: async function ({ api, event, args, usersData, commandName }) {
        const { threadID, messageID, senderID } = event;
        try {
            reactWing(api, messageID);
            const action = String(args[0] || "").toLowerCase();

            if (action === "teach") {
                const parts = args.slice(1).join(" ").split(" - ");
                const question = (parts.shift() || "").trim();
                const answer = parts.join(" - ").trim();
                if (!question || !answer) {
                    return api.sendMessage("⚠️ ব্যবহার: -bot teach প্রশ্ন - উত্তর", threadID, messageID);
                }
                const teaches = getTeaches();
                teaches[question.toLowerCase()] = answer;
                saveTeaches(teaches);
                return api.sendMessage(`✅ শিখেছি!\n📝 প্রশ্ন: ${question}\n💬 উত্তর: ${answer}`, threadID, messageID);
            }

            if (action === "list") {
                const keys = Object.keys(getTeaches());
                if (!keys.length) return api.sendMessage("📚 এখনো কিছু শেখানো হয়নি।", threadID, messageID);
                return api.sendMessage("📚 শেখানো প্রশ্নসমূহ:\n" + keys.slice(0, 40).map((key, i) => `${i + 1}. ${key}`).join("\n"), threadID, messageID);
            }

            const input = args.join(" ").trim();
            if (!input && event.messageReply?.body) {
                const answer = await askAI("", event.messageReply.body);
                return api.sendMessage(answer || "⚠️ AI service এখন ব্যস্ত। পরে আবার চেষ্টা করুন।", threadID, (err, info) => {
                    if (!err) saveReply(info, commandName, senderID);
                }, messageID);
            }

            if (!input) {
                const name = await usersData.getName(senderID).catch(() => "বন্ধু");
                const reply = randomReplies[Math.floor(Math.random() * randomReplies.length)];
                return api.sendMessage({
                    body: `𓆩» ${name} «𓆪\n\n${reply}`,
                    mentions: [{ tag: name, id: senderID }]
                }, threadID, (err, info) => {
                    if (!err) saveReply(info, commandName, senderID);
                }, messageID);
            }

            const taught = findTeach(input);
            if (taught) return api.sendMessage(taught, threadID, messageID);

            const answer = await askAI(input, event.messageReply?.body);
            return api.sendMessage(answer || "⚠️ AI service এখন ব্যস্ত। পরে আবার চেষ্টা করুন।", threadID, (err, info) => {
                if (!err) saveReply(info, commandName, senderID);
            }, messageID);
        } catch (error) {
            console.error("[bot] onStart failed:", error?.message || error);
            return api.sendMessage("❌ Bot command-এ সমস্যা হয়েছে। Render Logs পরীক্ষা করুন।", threadID, messageID);
        }
    },

    onReply: async function ({ api, event, commandName }) {
        if (api.getCurrentUserID?.() === event.senderID) return;
        try {
            const text = String(event.body || "").trim();
            if (!text) return;
            const taught = findTeach(text);
            const answer = taught || await askAI(text, event.messageReply?.body);
            return api.sendMessage(answer || "⚠️ AI service এখন ব্যস্ত। পরে আবার চেষ্টা করুন।", event.threadID, (err, info) => {
                if (!err) saveReply(info, commandName, event.senderID);
            }, event.messageID);
        } catch (error) {
            console.error("[bot] onReply failed:", error?.message || error);
            return api.sendMessage("⚠️ AI থেকে উত্তর পাওয়া যায়নি। পরে আবার চেষ্টা করুন।", event.threadID, event.messageID);
        }
    },

    onChat: async function ({ api, event, usersData, commandName, isUserCallCommand }) {
        if (isUserCallCommand || !event.body) return;
        const body = String(event.body).trim();
        const lowerBody = body.toLowerCase();
        const matched = triggerWords.find(word => lowerBody === word || lowerBody.startsWith(word + " "));
        if (!matched) return;

        reactWing(api, event.messageID);
        const text = body.slice(matched.length).trim();
        const quoted = event.messageReply?.body;

        try {
            if (!text && !quoted) {
                const name = await usersData.getName(event.senderID).catch(() => "বন্ধু");
                const reply = randomReplies[Math.floor(Math.random() * randomReplies.length)];
                return api.sendMessage({
                    body: `𓆩» ${name} «𓆪\n\n${reply}`,
                    mentions: [{ tag: name, id: event.senderID }]
                }, event.threadID, (err, info) => {
                    if (!err) saveReply(info, commandName, event.senderID);
                }, event.messageID);
            }

            const taught = text ? findTeach(text) : null;
            const answer = taught || await askAI(text, quoted);
            return api.sendMessage(answer || "⚠️ AI service এখন ব্যস্ত। পরে আবার চেষ্টা করুন।", event.threadID, (err, info) => {
                if (!err) saveReply(info, commandName, event.senderID);
            }, event.messageID);
        } catch (error) {
            console.error("[bot] onChat failed:", error?.message || error);
            return api.sendMessage("⚠️ AI service থেকে উত্তর আসেনি। পরে আবার চেষ্টা করুন।", event.threadID, event.messageID);
        }
    }
};
