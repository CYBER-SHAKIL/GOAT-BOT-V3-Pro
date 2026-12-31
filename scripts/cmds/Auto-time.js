"use strict";
const moment = require("moment-timezone");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
  name: "autotimer", version: "8.3", role: 0,
  author: "SHAKIL-HOSSEN",
  description: "Hourly Bangladesh time messages without duplicate spam",
  category: "AutoTime", countDown: 3
};

if (!global.__autoTimerState) global.__autoTimerState = {
  started: false, sent: Object.create(null), running: false
};

const timerData = {
  "12:00 AM": { text: "⌚┆এখন রাত ১২টা বাজে❥︎ দিন শেষ, এখন ঘুমাও 😴🌙", video: "" },
  "01:00 AM": { text: "⌚┆রাত ১টা বাজে❥︎ ঘুম না দিলে সকালে কষ্ট 😪", video: "" },
  "02:00 AM": { text: "⌚┆রাত ২টা বাজে❥︎ এখনো জেগে? ঘুমাও বেক্কল 😾", video: "" },
  "03:00 AM": { text: "⌚┆রাত ৩টা বাজে❥︎ নিরব শহর, শুধু তুমি জেগে 🫠", video: "" },
  "04:00 AM": { text: "⌚┆রাত ৪টা বাজে❥︎ ফজরের সময় ঘনিয়ে আসছে 🌄", video: "" },
  "05:00 AM": { text: "⌚┆সকাল ৫টা বাজে❥︎ নামাজ পড়ে দিন শুরু করো 🤲", video: "" },
  "06:00 AM": { text: "⌚┆সকাল ৬টা বাজে❥︎ ঘুম ভাঙানোর সময় 🌞", video: "" },
  "07:00 AM": { text: "⌚┆সকাল ৭টা বাজে❥︎ নতুন দিনের শুরু 🍞☕", video: "" },
  "08:00 AM": { text: "⌚┆সকাল ৮টা বাজে❥︎ কাজ শুরু করো মন দিয়ে 💼", video: "" },
  "09:00 AM": { text: "⌚┆সকাল ৯টা বাজে❥︎ ফোকাস করো নিজের লক্ষ্যে 🧠", video: "" },
  "10:00 AM": { text: "⌚┆সকাল ১০টা বাজে❥︎ এগিয়ে যাও 💪🔥", video: "" },
  "11:00 AM": { text: "⌚┆সকাল ১১টা বাজে❥︎ একটু বাকি, চালিয়ে যাও 😌", video: "" },
  "12:00 PM": { text: "⌚┆দুপুর ১২টা বাজে❥︎ খাওয়ার সময় 🍛❤️", video: "" },
  "01:00 PM": { text: "⌚┆দুপুর ১টা বাজে❥︎ নামাজ ভুল না 🤲", video: "" },
  "02:00 PM": { text: "⌚┆দুপুর ২টা বাজে❥︎ খাওয়া শেষ? 😋", video: "" },
  "03:00 PM": { text: "⌚┆বিকাল ৩টা বাজে❥︎ কাজ চালিয়ে যাও 🧑‍🔧", video: "" },
  "04:00 PM": { text: "⌚┆বিকাল ৪টা বাজে❥︎ আসরের নামাজ পড়ো 🌿", video: "" },
  "05:00 PM": { text: "⌚┆বিকাল ৫টা বাজে❥︎ একটু বিশ্রাম নাও 🙂", video: "" },
  "06:00 PM": { text: "⌚┆সন্ধ্যা ৬টা বাজে❥︎ পরিবারকে সময় দাও ❤️", video: "" },
  "07:00 PM": { text: "⌚┆সন্ধ্যা ৭টা বাজে❥︎ এশার নামাজ 🤲🌙", video: "" },
  "08:00 PM": { text: "⌚┆রাত ৮টা বাজে❥︎ দিনের কাজ শেষ 🧖", video: "" },
  "09:00 PM": { text: "⌚┆রাত ৯টা বাজে❥︎ ঘুমের প্রস্তুতি 😴", video: "" },
  "10:00 PM": { text: "⌚┆রাত ১০টা বাজে❥︎ ঘুমাতে যাও 🌙", video: "" },
  "11:00 PM": { text: "⌚┆রাত ১১টা বাজে❥︎ ভালোবাসা রইলো 🥰", video: "" }
};

const cacheDir = path.join(__dirname, "cache");
const makeKey = (now, threadID) => now.format("YYYY-MM-DD_HH") + "_" + threadID;

async function getAttachment(videoUrl, now) {
  if (!videoUrl || !/^https?:\/\/\S+$/i.test(videoUrl)) return null;
  const filePath = path.join(cacheDir, "autotimer_" + now.format("YYYYMMDD_HH") + ".mp4");
  try {
    const response = await axios.get(videoUrl, {
      responseType: "arraybuffer", timeout: 15000,
      maxContentLength: 25 * 1024 * 1024
    });
    await fs.ensureDir(cacheDir);
    await fs.writeFile(filePath, Buffer.from(response.data));
    return filePath;
  } catch (error) {
    console.error("[AutoTime] Video unavailable; sending text only:", error.message);
    return null;
  }
}

module.exports.onLoad = async function ({ api }) {
  const state = global.__autoTimerState;
  if (state.started) return;
  state.started = true;
  await fs.ensureDir(cacheDir);

  const run = async () => {
    if (state.running) return;
    state.running = true;
    let filePath = null;
    try {
      const now = moment().tz("Asia/Dhaka");
      const time = now.format("hh:00 A");
      const data = timerData[time];
      if (!data) return;
      const body = "╔═══ ⏰ AUTO TIMER ═══╗\n" +
        "🕒 TIME: " + time + "\n" + data.text + "\n" +
        "📅 DATE: " + now.format("DD-MM-YYYY") + "\n" +
        "╚══════════════════╝";

      let threads;
      try {
        threads = await api.getThreadList(1000, null, ["INBOX"]);
      } catch (error) {
        console.error("[AutoTime] Could not load thread list:", error.message);
        return;
      }
      const groups = (threads || []).filter(t => t && t.isGroup && t.threadID);
      filePath = await getAttachment(data.video, now);

      for (const thread of groups) {
        const key = makeKey(now, thread.threadID);
        if (state.sent[key]) continue;
        try {
          const payload = filePath
            ? { body, attachment: fs.createReadStream(filePath) }
            : body;
          await api.sendMessage(payload, thread.threadID);
          state.sent[key] = true;
        } catch (error) {
          console.error("[AutoTime] Send failed for " + thread.threadID + ":", error.message);
        }
      }
      console.log("[AutoTime] Hourly message checked: " + time + "; groups: " + groups.length);
    } catch (error) {
      console.error("[AutoTime] Scheduler error:", error.stack || error);
    } finally {
      if (filePath) await fs.remove(filePath).catch(() => {});
      state.running = false;
    }
  };

  await run();
  state.interval = setInterval(run, 15000);
};

module.exports.onStart = async function () {};
