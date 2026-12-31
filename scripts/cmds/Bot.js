const axios = require("axios");

// Fetching dynamic API URL from GitHub (used only for teach; no AI replies)
const getBaseApiUrl = async () => {
    try {
        const base = await axios.get("https://raw.githubusercontent.com/mahmudx7/HINATA/main/baseApiUrl.json", { timeout: 8000 });
        return base.data.mahmud;
    } catch (e) {
        return "https://noobs-api.top";
    }
};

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
    "আপনার মেসেজের অপেক্ষাতেই ছিলাম! 😄"
];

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
        version: "11.1.1",
        author: "SHAKIL-HOSSEN",
        countDown: 0,
        role: 0,
        description: "Bot responds with preset funny dialogues. No AI responses.",
        category: "fun",
        guide: {
            en: "{pn} [text]\n{pn} teach [question] - [answer]"
        }
    },

    onStart: async function ({ api, event, args, usersData }) {
        const { threadID, messageID, senderID } = event;
        reactWing(api, messageID);

        try {
            const name = await usersData.getName(senderID).catch(() => "বন্ধু");
            const action = String(args[0] || "").toLowerCase();

            if (action === "teach") {
                const input = args.slice(1).join(" ");
                const [trigger, ...responsesArr] = input.split(" - ");
                const responses = responsesArr.join(" - ").trim();

                if (!trigger?.trim() || !responses) {
                    return api.sendMessage("⚠️ Format: -bot teach ask - reply", threadID, messageID);
                }

                const baseUrl = await getBaseApiUrl();
                await axios.post(`${baseUrl}/api/jan/teach`, {
                    trigger: trigger.trim(),
                    responses,
                    userID: senderID
                }, { timeout: 10000 });

                return api.sendMessage(`✅ Added: ${trigger.trim()} -> ${responses}`, threadID, messageID);
            }

            const reply = pickReply();
            return api.sendMessage({
                body: `𓆩» ${name} «𓆪\n\n${reply}`,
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

        const reply = pickReply();
        return api.sendMessage(reply, event.threadID, event.messageID);
    },

    onChat: async function ({ api, event, usersData, isUserCallCommand }) {
        if (isUserCallCommand || !event.body) return;

        const body = String(event.body).trim();
        const lowerBody = body.toLowerCase();
        const matched = triggerWords.find(word => lowerBody === word || lowerBody.startsWith(word + " "));
        if (!matched) return;

        reactWing(api, event.messageID);

        try {
            const name = await usersData.getName(event.senderID).catch(() => "বন্ধু");
            const reply = pickReply();
            return api.sendMessage({
                body: `𓆩» ${name} «𓆪\n\n${reply}`,
                mentions: [{ tag: name, id: event.senderID }]
            }, event.threadID, event.messageID);
        } catch (error) {
            console.error("[bot] onChat failed:", error?.message || error);
        }
    }
};

// Keep the author value fixed without terminating the whole bot process.
if (module.exports.config.author !== "SHAKIL-HOSSEN") {
    console.error("❌ Bot command author value changed.");
}
