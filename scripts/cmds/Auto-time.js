"use strict";

const moment = require("moment-timezone");
const fs = require("fs");
const path = require("path");
const { createCanvas } = require("canvas");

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
        timeout: null,
        lastNewYearKey: null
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


async function sendNewYearGreeting(api, now, stage) {
    const state = global.__autoTimerState;
    if (now.month() !== 0 || now.date() !== 1) return;
    const minute = stage === "followup" ? 15 : 0;
    const dueAt = now.clone().hour(0).minute(minute).second(0).millisecond(0);
    // Catch up once after a restart if the scheduled New Year send was missed.
    if (now.isBefore(dueAt)) return;
    const year = now.year();
    const yearKey = String(year);
    const markerPath = path.join(__dirname, "..", "..", "database", "data", "happy-new-year.json");
    const markerKey = stage === "followup" ? "followupYear" : "midnightYear";
    if (state[markerKey] === yearKey) return;
    let saved = {};
    try { saved = JSON.parse(fs.readFileSync(markerPath, "utf8")); } catch (_) {}
    if (Number(saved[markerKey]) === year) {
        state[markerKey] = yearKey;
        return;
    }

    const previousYear = year - 1;
    const intro = stage === "followup"
        ? "🌟 নতুন বছরের প্রথম ১৫ মিনিট পেরিয়ে গেল—তবুও শুভকামনা রইল প্রতিটি মুহূর্তের জন্য!"
        : "আলহামদুলিল্লাহ, আরেকটা বছর শেষ হয়ে গেল।";
    const greeting = [
        "🎆 𝗛𝗔𝗣𝗣𝗬 𝗡𝗘𝗪 𝗬𝗘𝗔𝗥 " + year + " 🎆",
        "📅 " + previousYear + "  ➜  " + year,
        "",
        intro,
        "পুরনো বছরের সব কষ্ট, ব্যর্থতা আর হতাশা পেছনে ফেলে",
        "নতুন বছর শুরু হোক নতুন স্বপ্ন, আশা ও সাহস নিয়ে। ✨",
        "",
        "যারা পাশে ছিলে, সবাইকে মন থেকে ধন্যবাদ। ❤️",
        "যারা দূরে আছো, তোমাদের জন্যও রইল আন্তরিক দোয়া। 🤲",
        "",
        year + " সবার জীবনে নিয়ে আসুক শান্তি, সুখ,",
        "সুস্থতা, ভালোবাসা আর সাফল্য। 🌸",
        "প্রতিটি দিন হোক আগের দিনের চেয়ে সুন্দর।",
        "",
        "🥳 নতুন বছর, নতুন সম্ভাবনা—শুভ হোক সবার পথচলা!",
        "— 𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡"
    ].join("\n");

    let threads = [];
    try {
        threads = await api.getThreadList(1000, null, ["INBOX"]);
    } catch (error) {
        console.error("[HappyNewYear] Could not load groups:", error?.stack || error);
        return;
    }
    const groups = (threads || []).filter(thread => thread && thread.isGroup && thread.threadID);
    let filePath;
    try {
        filePath = createNewYearCard(previousYear, year);
        const results = await Promise.all(groups.map(thread => new Promise(resolve => {
            let settled = false;
            const done = error => {
                if (settled) return;
                settled = true;
                resolve({ threadID: thread.threadID, error: error || null });
            };
            const timer = setTimeout(() => done(new Error("send timeout")), 30000);
            try {
                api.sendMessage({ body: greeting, attachment: fs.createReadStream(filePath) }, thread.threadID, error => {
                    clearTimeout(timer);
                    done(error);
                });
            } catch (error) {
                clearTimeout(timer);
                done(error);
            }
        })));
        const sent = results.filter(item => !item.error).length;
        console.log("[HappyNewYear] " + stage + " " + previousYear + " -> " + year + ": sent " + sent + "/" + groups.length + " groups.");
        for (const item of results) if (item.error) console.error("[HappyNewYear] Failed for " + item.threadID + ":", item.error?.message || item.error);
        if (sent > 0) {
            saved[markerKey] = year;
            saved.updatedAt = now.toISOString();
            fs.mkdirSync(path.dirname(markerPath), { recursive: true });
            fs.writeFileSync(markerPath, JSON.stringify(saved, null, 2));
            state[markerKey] = yearKey;
        }
    } catch (error) {
        console.error("[HappyNewYear] Greeting error:", error?.stack || error);
    } finally {
        if (filePath && fs.existsSync(filePath)) setTimeout(() => fs.existsSync(filePath) && fs.unlinkSync(filePath), 60000);
    }
}

function createNewYearCard(previousYear, year) {
    const width = 1200, height = 800;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#090b24");
    bg.addColorStop(0.5, "#24104b");
    bg.addColorStop(1, "#071b35");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 100; i++) {
        const x = (i * 137) % width, y = (i * 83) % height;
        ctx.beginPath();
        ctx.fillStyle = i % 2 ? "rgba(255,190,70,.8)" : "rgba(90,220,255,.75)";
        ctx.arc(x, y, (i % 4) + 2, 0, Math.PI * 2);
        ctx.fill();
    }
    // Clean, borderless card: subtle glow and fireworks provide the visual structure.
    ctx.shadowBlur = 0;
    ctx.textAlign = "center";
    ctx.fillStyle = "#f9d77e";
    ctx.font = "bold 48px Arial";
    ctx.fillText("A NEW CHAPTER BEGINS", width / 2, 190);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#9c6cff";
    ctx.shadowBlur = 35;
    ctx.font = "bold 112px Arial";
    ctx.fillText("HAPPY NEW YEAR", width / 2, 345);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 105px Arial";
    ctx.fillText(String(year), width / 2, 485);
    ctx.fillStyle = "#f8d77e";
    ctx.font = "bold 44px Arial";
    ctx.fillText(previousYear + "  →  " + year, width / 2, 590);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px Arial";
    ctx.fillText("MD SHAKIL HOSSEN", width / 2, 690);
    const dir = path.join(__dirname, "cache");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, "happy_new_year_" + year + "_" + Date.now() + ".png");
    fs.writeFileSync(file, canvas.toBuffer("image/png"));
    return file;
}
 
function scheduleNewYearFollowup(api) {
    const state = global.__autoTimerState;
    if (state.newYearFollowupTimeout) clearTimeout(state.newYearFollowupTimeout);
    const now = moment().tz(TIME_ZONE);
    let target = now.clone().month(0).date(1).hour(0).minute(15).second(0).millisecond(0);
    if (!target.isAfter(now)) target.add(1, "year");
    const delay = Math.max(1000, target.diff(now));
    state.newYearFollowupTimeout = setTimeout(async () => {
        await sendNewYearGreeting(api, moment().tz(TIME_ZONE), "followup");
        scheduleNewYearFollowup(api);
    }, delay);
    if (typeof state.newYearFollowupTimeout.unref === "function") state.newYearFollowupTimeout.unref();
    console.log("[HappyNewYear] Follow-up scheduled for " + target.format("YYYY-MM-DD hh:mm A") + " Bangladesh time.");
}

function scheduleNextHour(api) {
    const state = global.__autoTimerState;
    const now = moment().tz(TIME_ZONE);
    const nextHour = now.clone().startOf("hour").add(1, "hour");
    const delay = Math.max(1000, nextHour.diff(now));
    state.timeout = setTimeout(async () => {
        const tick = moment().tz(TIME_ZONE);
        // Send the New Year card first at midnight so the hourly notice cannot delay it.
        await sendNewYearGreeting(api, tick, "midnight");
        await sendNewYearGreeting(api, tick, "followup");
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
    scheduleNewYearFollowup(api);
    // If the bot starts later on January 1, deliver any unsent New Year stages once.
    const startupNow = moment().tz(TIME_ZONE);
    if (startupNow.month() === 0 && startupNow.date() === 1) {
        setTimeout(async () => {
            await sendNewYearGreeting(api, moment().tz(TIME_ZONE), "midnight");
            await sendNewYearGreeting(api, moment().tz(TIME_ZONE), "followup");
        }, 5000);
    }
};

module.exports.onStart = async function () {};
