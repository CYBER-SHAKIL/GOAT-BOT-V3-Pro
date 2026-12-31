"use strict";

const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");

module.exports.config = {
  name: "time",
  version: "12.0",
  author: "MD SHAKIL HOSSEN",
  countDown: 5,
  role: 0,
  shortDescription: "Shows current Bangladesh time with a neon calendar card",
  category: "utility",
  guide: { en: "{p}time" }
};

const TIME_ZONE = "Asia/Dhaka";
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function getDhakaDateTime() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date());
  const values = {};
  for (const part of parts) if (part.type !== "literal") values[part.type] = part.value;

  const year = Number(values.year);
  const month = Number(values.month) - 1;
  const date = Number(values.day);
  const hour24 = Number(values.hour);
  const minute = Number(values.minute);
  const second = Number(values.second);
  const day = new Date(Date.UTC(year, month, date)).getUTCDay();
  const hour12 = hour24 % 12 || 12;

  return {
    year, month, date, day,
    dayName: DAYS[day],
    monthName: MONTHS[month],
    timeStr: String(hour12).padStart(2, "0") + ":" + String(minute).padStart(2, "0") + ":" + String(second).padStart(2, "0") + (hour24 >= 12 ? " PM" : " AM"),
    dateStr: String(date).padStart(2, "0") + " " + MONTHS[month] + " " + year
  };
}

module.exports.onStart = async function ({ api, event }) {
  const { threadID, messageID } = event;
  let filePath;
  try {
    const data = getDhakaDateTime();
    filePath = generateTimeCard(data);
    await new Promise((resolve, reject) => {
      api.sendMessage({
        body: "⏰ Current Bangladesh Time\n📅 " + data.dayName + ", " + data.dateStr + "\n🕒 " + data.timeStr + "\n🌐 Asia/Dhaka (GMT+6)",
        attachment: fs.createReadStream(filePath)
      }, threadID, error => error ? reject(error) : resolve(), messageID);
    });
  } catch (error) {
    console.error("[Time] Could not send current-time card:", error && (error.stack || error));
    api.sendMessage("❌ সময়ের কার্ড তৈরি বা পাঠানো যায়নি। একটু পরে আবার চেষ্টা করো।", threadID, error => { if (error) console.error("[Time] Error notice failed:", error); }, messageID);
  } finally {
    if (filePath) setTimeout(() => {
      try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); }
      catch (error) { console.error("[Time] Temp-file cleanup failed:", error.message); }
    }, 30000);
  }
};

function generateTimeCard(data) {
  const width = 850, height = 980;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#02060d");
  bg.addColorStop(0.55, "#071522");
  bg.addColorStop(1, "#02070d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, 260, 30, width / 2, 260, 520);
  glow.addColorStop(0, "rgba(0, 255, 220, 0.13)");
  glow.addColorStop(1, "rgba(0, 255, 220, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(0, 235, 220, 0.075)";
  ctx.lineWidth = 1;
  for (let x = 70; x < width; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, height - 60); ctx.stroke();
  }
  for (let y = 60; y < height - 60; y += 40) {
    ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(width - 60, y); ctx.stroke();
  }

  ctx.save();
  ctx.shadowColor = "#00f5d4";
  ctx.shadowBlur = 28;
  ctx.strokeStyle = "#00f5d4";
  ctx.lineWidth = 4;
  roundRect(ctx, 34, 34, width - 68, height - 68, 34, false, true);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#6fffee";
  ctx.font = "bold 25px Arial";
  ctx.fillText("✦  LIVE BANGLADESH TIME  ✦", width / 2, 105);

  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 76px monospace";
  ctx.shadowColor = "#00eaff";
  ctx.shadowBlur = 34;
  ctx.fillText(data.timeStr, width / 2, 205);
  ctx.restore();

  ctx.fillStyle = "#00f5d4";
  ctx.font = "bold 49px Arial";
  ctx.fillText(data.dayName.toUpperCase(), width / 2, 290);
  ctx.fillStyle = "#d8e8f0";
  ctx.font = "italic 34px Arial";
  ctx.fillText(data.dateStr, width / 2, 350);

  const weekDays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const cellWidth = 100;
  const startX = (width - cellWidth * 7) / 2 + cellWidth / 2;
  const headerY = 435;
  ctx.font = "bold 25px Arial";
  weekDays.forEach((label, col) => {
    const x = startX + col * cellWidth;
    ctx.fillStyle = (col === 0 || col === 6) ? "#ff8294" : "#62f8e5";
    ctx.fillText(label, x, headerY);
  });

  const firstDay = new Date(Date.UTC(data.year, data.month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(data.year, data.month + 1, 0)).getUTCDate();
  const gridStartY = 505;
  const rowHeight = 63;
  ctx.font = "bold 30px Arial";

  for (let dayNumber = 1; dayNumber <= daysInMonth; dayNumber++) {
    const index = firstDay + dayNumber - 1;
    const row = Math.floor(index / 7);
    const col = index % 7;
    const x = startX + col * cellWidth;
    const y = gridStartY + row * rowHeight;

    if (dayNumber === data.date) {
      ctx.save();
      ctx.fillStyle = "#00f5d4";
      ctx.shadowColor = "#00f5d4";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#031016";
    } else {
      ctx.fillStyle = (col === 0 || col === 6) ? "#ff8294" : "#d4e2e9";
    }
    ctx.fillText(String(dayNumber), x, y);
  }

  ctx.save();
  ctx.strokeStyle = "rgba(0, 245, 212, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(115, 865);
  ctx.lineTo(width - 115, 865);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 29px Arial";
  ctx.shadowColor = "#00eaff";
  ctx.shadowBlur = 15;
  ctx.fillText("MD SHAKIL HOSSEN", width / 2, 900);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#63f7e5";
  ctx.font = "bold 23px Arial";
  ctx.fillText("GOAT BOT V3 Pro", width / 2, 935);
  ctx.restore();

  const cacheDir = path.join(__dirname, "cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const filePath = path.join(cacheDir, "time_card_" + Date.now() + ".png");
  fs.writeFileSync(filePath, canvas.toBuffer("image/png"));
  return filePath;
}

function roundRect(ctx, x, y, width, height, radius, fill = false, stroke = false) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}
