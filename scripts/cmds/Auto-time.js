"use strict";

const moment = require("moment-timezone");

module.exports.config = {
    name: "autotimer",
    version: "9.0.0",
    role: 0,
    author: "SHAKIL-HOSSEN",
    description: "Sends one Bangladesh-time message to each group at every exact hour",
    category: "AutoTime",
    countDown: 3
};

const TIME_ZONE = "Asia/Dhaka";
const timerData = {
    "12:00 AM": "⌚┆এখন রাত ১২টা বাজে❥︎ দিন শেষ, এখন ঘুমাও 😴🌙",
    "01:00 AM": "⌚┆রাত ১টা বাজে❥︎ ঘুম না দিলে সকালে কষ্ট 😪",
    "02:00 AM": "⌚┆রাত ২টা বাজে❥︎ এখনো জেগে? ঘুমাও বেক্কল 😾",
    "03:00 AM": "⌚┆রাত ৩টা বাজে❥︎ নিরব শহর, শুধু তুমি জেগে 🫠",
    "04:00 AM": "⌚┆রাত ৪টা বাজে❥︎ ফজরের সময় ঘনিয়ে আসছে 🌄",
    "05:00 AM": "⌚┆সকাল ৫টা বাজে❥︎ নামাজ পড়ে দিন শুরু করো 🤲",
    "06:00 AM": "⌚┆সকাল ৬টা বাজে❥︎ ঘুম ভাঙানোর সময় 🌞",
    "07:00 AM": "⌚┆সকাল ৭টা বাজে❥︎ নতুন দিনের শুরু 🍞☕",
    "08:00 AM": "⌚┆সকাল ৮টা বাজে❥︎ কাজ শুরু করো মন দিয়ে 💼",
    "09:00 AM": "⌚┆সকাল ৯টা বাজে❥︎ ফোকাস করো নিজের লক্ষ্যে 🧠",
    "10:00 AM": "⌚┆সকাল ১০টা বাজে❥︎ এগিয়ে যাও 💪🔥",
    "11:00 AM": "⌚┆সকাল ১১টা বাজে❥︎ একটু বাকি, চালিয়ে যাও 😌",
    "12:00 PM": "⌚┆দুপুর ১২টা বাজে❥︎ খাওয়ার সময় 🍛❤️",
    "01:00 PM": "⌚┆দুপুর ১টা বাজে❥︎ নামাজ ভুল না 🤲",
    "02:00 PM": "⌚┆দুপুর ২টা বাজে❥︎ খাওয়া শেষ? 😋",
    "03:00 PM": "⌚┆বিকাল ৩টা বাজে❥︎ কাজ চালিয়ে যাও 🧑‍🔧",
    "04:00 PM": "⌚┆বিকাল ৪টা বাজে❥︎ আসরের নামাজ পড়ো 🌿",
    "05:00 PM": "⌚┆বিকাল ৫টা বাজে❥︎ একটু বিশ্রাম নাও 🙂",
    "06:00 PM": "⌚┆সন্ধ্যা ৬টা বাজে❥︎ পরিবারকে সময় দাও ❤️",
    "07:00 PM": "⌚┆সন্ধ্যা ৭টা বাজে❥︎ এশার নামাজ 🤲🌙",
    "08:00 PM": "⌚┆রাত ৮টা বাজে❥︎ দিনের কাজ শেষ 🧖",
    "09:00 PM": "⌚┆রাত ৯টা বাজে❥︎ ঘুমের প্রস্তুতি 😴",
    "10:00 PM": "⌚┆রাত ১০টা বাজে❥︎ ঘুমাতে যাও 🌙",
    "11:00 PM": "⌚┆রাত ১১টা বাজে❥︎ ভালোবাসা রইলো 🥰"
};

if (!global.__autoTimerState) {
    global.__autoTimerState = {
        started: false,
        running: false,
        lastHourKey: null,
        timeout: null
    };
}

function sendToThread(api, body, threadID) {
    return new Promise((resolve) => {
        let settled = false;
        const finish = (error, info) => {
            if (settled) return;
            settled = true;
            clearTimeout(fallback);
            resolve({ error: error || null, info: info || null });
        };
        const fallback = setTimeout(() => finish(new Error("sendMessage callback timed out")), 25000);
        try {
            const result = api.sendMessage(body, threadID, finish);
            if (result && typeof result.then === "function") {
                result.then(info => finish(null, info)).catch(finish);
            }
        } catch (error) {
            finish(error);
        }
    });
}

async function sendHourlyMessage(api) {
    const state = global.__autoTimerState;
    if (state.running) return;
    const now = moment().tz(TIME_ZONE);
    const hourKey = now.format("YYYY-MM-DD-HH");
    if (state.lastHourKey === hourKey) {
        console.log("[AutoTime] Duplicate hour skipped:", hourKey);
        return;
    }

    state.running = true;
    // Lock this hour before sending so overlapping scheduler calls cannot duplicate it.
    state.lastHourKey = hourKey;

    try {
        const time = now.format("hh:00 A");
        const text = timerData[time];
        if (!text) {
            console.error("[AutoTime] Missing message for:", time);
            return;
        }

        let threads;
        try {
            threads = await api.getThreadList(1000, null, ["INBOX"]);
        } catch (error) {
            console.error("[AutoTime] Could not load thread list:", error?.stack || error);
            return;
        }

        const groups = (threads || []).filter(thread =>
            thread && thread.isGroup && thread.threadID
        );
        const body = [
            "⏰ 𝗛𝗢𝗨𝗥𝗟𝗬 𝗨𝗣𝗗𝗔𝗧𝗘",
            "",
            "🕒 সময়: " + time,
            "💬 " + text,
            "📅 তারিখ: " + now.format("DD-MM-YYYY"),
            "",
            "✨ সময়ের প্রতিটি মুহূর্ত হোক সুন্দর।"
        ].join("\n");

        const results = await Promise.all(groups.map(thread =>
            sendToThread(api, body, thread.threadID).then(result => ({ threadID: thread.threadID, ...result }))
        ));
        const sent = results.filter(result => !result.error).length;
        for (const result of results) {
            if (result.error) {
                console.error("[AutoTime] Send failed for " + result.threadID + ":", result.error?.message || result.error);
            }
        }
        console.log("[AutoTime] " + hourKey + " completed; sent " + sent + "/" + groups.length + " groups.");
    } catch (error) {
        console.error("[AutoTime] Hourly scheduler error:", error?.stack || error);
    } finally {
        state.running = false;
    }
}

function scheduleNextHour(api) {
    const state = global.__autoTimerState;
    const now = moment().tz(TIME_ZONE);
    const nextHour = now.clone().startOf("hour").add(1, "hour");
    const delay = Math.max(1000, nextHour.diff(now));
    state.timeout = setTimeout(async () => {
        await sendHourlyMessage(api);
        scheduleNextHour(api);
    }, delay);
    if (typeof state.timeout.unref === "function") state.timeout.unref();
    console.log("[AutoTime] Next send scheduled for " + nextHour.format("YYYY-MM-DD hh:mm:ss A") + " Bangladesh time.");
}

module.exports.onLoad = async function ({ api }) {
    const state = global.__autoTimerState;
    if (state.started) {
        console.log("[AutoTime] Scheduler already active; duplicate startup ignored.");
        return;
    }
    state.started = true;
    scheduleNextHour(api);
};

module.exports.onStart = async function () {};
