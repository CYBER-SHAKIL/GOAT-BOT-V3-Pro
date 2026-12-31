const { chat: askProvider } = require('../../system/AIProvider');

const askAI = async (text) => {
    const result = await askProvider([
        { role: "system", content: "তুমি SHAKIL BOT, MD SHAKIL HOSSEN এর তৈরি একটি মজাদার বাংলা AI বট। সংক্ষিপ্ত, মজাদার এবং বন্ধুসুলভ উত্তর দাও। বাংলায় উত্তর দাও।" },
        { role: "user", content: text }
    ], { maxTokens: 140, timeout: 8000, preferGemini: true, geminiModels: ['gemini-2.5-flash-lite', 'gemini-2.5-flash'] });
    return result.text;
};

const triggerWords = ["bot"];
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

        // Bare trigger is handled by onStart; do not send a second onChat reply.
        if (lowerBody === "bot" || lowerBody === "বট") return;

        if (triggerWords.some(word => lowerBody.startsWith(word))) {
            reactWing(api, messageID);
            const text = body.replace(/^bot\s*/i, "").trim();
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
          "কি খবর জান 😼",
          "বার বার ডাকিস কেন 😒",
          "বল কি লাগবে 🐸",
          "আমি বস 𝗦𝗛𝗔𝗞𝗜𝗟 এর সাথে বিজি 😎",
          "কি করতেছো সবাই 👀",
          "আমাকে ডাকলে কিস করে দিবো কিন্তু 😘","🌻🌺💚-আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ-💚🌺🌻","আমি এখন বস ‌「 ✦ 𝗦𝗛𝗔𝗞𝗜𝗟 ✦ 」এর সাথে বিজি আছি আমাকে ডাকবেন না-😕😏 ধন্যবাদ-🤝🌻","আমাকে না ডেকে আমার বস 𝐒𝐇𝐀𝐊𝐈𝐋 কে একটা জি এফ দাও-😽🫶🌺","ঝাং থুমালে আইলাপিউ পেপি-💝😽","উফফ বুঝলাম না এতো ডাকছেন কেনো-😤😡😈","জান তোমার নানি'রে আমার হাতে তুলে দিবা-🙊🙆‍♂","আজকে আমার মন ভালো নেই তাই আমারে ডাকবেন না-😪🤧","ঝাং 🫵থুমালে য়ামি রাইতে পালুপাসি উম্মম্মাহ-🌺🤤💦","চুনা ও চুনা আমার বস ‌「 ✦ 𝗦𝗛𝗔𝗞𝗜𝗟 ✦ 」 এর হবু বউ রে কেও দেকছো খুজে পাচ্ছি না😪🤧😭","স্বপ্ন তোমারে নিয়ে দেখতে চাই তুমি যদি আমার হয়ে থেকে যাও-💝🌺🌻","জান হাঙ্গা করবা-🙊😝🌻","জান মেয়ে হলে চিপায় আসো ইউটিউব থেকে অনেক ভালোবাসা শিখছি তোমার জন্য-🙊🙈😽","ইসস এতো ডাকো কেনো লজ্জা লাগে তো-🙈🖤🌼","আমার বস 𓆩‌🙂‌—͞𝐒𝐇𝐀𝐊𝐈𝐋𓆪❤️‍🩹 এর পক্ষ থেকে তোমারে এতো এতো ভালোবাসা-🥰😽🫶 আমার বস 𓆩𝗦𝗵𝗮𝗸𝗶𝗹𓆪 এর  জন্য দোয়া করবেন-💝💚🌺🌻","ভালোবাসা নামক আব্লামি করতে মন চাইলে আমার বস 𓆩𝗦𝗵𝗮𝗸𝗶𝗹𓆪 এর ইনবক্স চলে যাও-🙊🥱👅","জান তুমি শুধু আমার আমি তোমারে ৩৬৫ দিন ভালোবাসি-💝🌺😽","Bot না , জানু বল জানু 😘","বার বার Disturb করেছিস কোনো😾","হা বলো😒,কি করতে পারি😐😑?","এতো ডাকছিস কোনো?গালি শুনবি নাকি? 🤬","বেশি Bot Bot করলে leave নিবো কিন্তু😒😒","শুনবো না😼 তুমি আমাকে প্রেম করাই দাও নি🥺 পচা তুমি🥺","আমি আবাল দের সাতে কথা বলি না,ok😒","এত কাছেও এসো না,প্রেম এ পরে যাবো তো 🙈","Bolo Babu, তুমি কি আমাকে ভালোবাসো? 🙈💋","বার বার ডাকলে মাথা গরম হয় কিন্তু😑","হা বলো😒,কি করতে পারি😐😑?","আমি গরীব এর সাথে কথা বলি না😼😼","হা জানু , এইদিক এ আসো কিস দেই🤭 😘","দূরে যা, তোর কোনো কাজ নাই, শুধু bot bot করিস 😉😋🤣","তোর কথা তোর বাড়ি কেউ শুনে না ,তো আমি কোনো শুনবো ?🤔😂","আমাকে ডেকো না,আমি ব্যাস্ত আসি","কি হলো ,মিস টিস করচ্ছিস নাকি🤣","হা বলো, শুনছি আমি 😏","আর কত বার ডাকবি ,শুনছি তো","বলো কি করতে পারি তোমার জন্য","আমি তো অন্ধ কিছু দেখি না🐸 😎","Bot না জানু,বল 😌","তোর কি চোখে পড়ে না আমি বস ‌「 ✦ 𝗦𝗛𝗔𝗞𝗜𝗟 ✦ 」 এর সাথে ব্যাস্ত আসি😒"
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
