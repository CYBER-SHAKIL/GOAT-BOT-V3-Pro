const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

module.exports = {
  config: {
    name: "leave",
    version: "3.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    category: "events"
  },

  langs: {
    en: {
      leaveType1: "left the group",
      leaveType2: "was removed from the group",
      defaultLeaveMessage: "𝗚𝗢𝗢𝗗𝗕𝗬𝗘 👋\n\n『 {userName} 』 {type}.\n\n💫 তোমার সাথে গ্রুপে কাটানো সময়ের জন্য ধন্যবাদ।\n🌸 ভালো থেকো, আবার দেখা হবে!"
    }
  },

  onStart: async ({ threadsData, message, event, api, usersData, getLang }) => {
    if (event.logMessageType !== "log:unsubscribe") return;
    const handleLeave = async () => {
      const { threadID } = event;
      const threadData = await threadsData.get(threadID);
      if (!threadData.settings.sendLeaveMessage) return;

      const uid = event.logMessageData?.leftParticipantFbId;
      if (!uid || uid == api.getCurrentUserID()) return;

      const userName = await usersData.getName(uid);
      const isKicked = uid != event.author;
      const type = isKicked ? getLang("leaveType2") : getLang("leaveType1");
      const leaveMessage = `𝗚𝗢𝗢𝗗𝗕𝗬𝗘 👋\n\n『 ${userName} 』 ${isKicked ? "𝘄𝗮𝘀 𝗿𝗲𝗺𝗼𝘃𝗲𝗱 𝗳𝗿𝗼𝗺 𝘁𝗵𝗲 𝗴𝗿𝗼𝘂𝗽." : "𝗹𝗲𝗳𝘁 𝘁𝗵𝗲 𝗴𝗿𝗼𝘂𝗽."}\n\n💫 তোমার সাথে গ্রুপে কাটানো সময়ের জন্য ধন্যবাদ।\n🌸 ভালো থেকো, আবার দেখা হবে!`;

      const cacheDir = path.join(__dirname, "cache");
      const cachePath = path.join(cacheDir, "leave_" + uid + "_" + Date.now() + ".png");

      try {
        await fs.ensureDir(cacheDir);
        const W = 1200, H = 630;
        const canvas = createCanvas(W, H);
        const ctx = canvas.getContext("2d");

        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#080b18");
        bg.addColorStop(0.55, "#17172b");
        bg.addColorStop(1, "#26152a");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        const glow = ctx.createRadialGradient(260, 300, 20, 260, 300, 360);
        glow.addColorStop(0, "rgba(255,90,120,0.28)");
        glow.addColorStop(1, "rgba(255,90,120,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = "rgba(255,255,255,0.13)";
        ctx.lineWidth = 2;
        ctx.strokeRect(22, 22, W - 44, H - 44);

        ctx.fillStyle = "rgba(255,255,255,0.045)";
        ctx.fillRect(54, 54, W - 108, H - 108);

        let avatar = null;
        try {
          const info = await api.getUserInfo([uid]);
          const src = info?.[uid]?.thumbSrc || "https://graph.facebook.com/" + uid + "/picture?width=512&height=512";
          const response = await axios.get(src, { responseType: "arraybuffer", timeout: 9000 });
          avatar = await loadImage(Buffer.from(response.data));
        } catch (_) {}

        const cx = 275, cy = 315, radius = 142;
        ctx.save();
        ctx.shadowColor = "#ff6688";
        ctx.shadowBlur = 28;
        ctx.strokeStyle = "rgba(255,110,145,0.9)";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();
        if (avatar) {
          ctx.drawImage(avatar, cx - radius, cy - radius, radius * 2, radius * 2);
        } else {
          ctx.fillStyle = "#25283d";
          ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 100px Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("?", cx, cy);
        }
        ctx.restore();

        ctx.textAlign = "left";
        ctx.fillStyle = "#ff8ba3";
        ctx.font = "bold 27px Arial";
        ctx.fillText("MEMBER LEFT", 500, 170);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 72px Arial";
        ctx.fillText("GOODBYE!", 495, 250);

        let displayName = String(userName || "Unknown member");
        ctx.font = "bold 39px Arial";
        while (ctx.measureText(displayName).width > 600 && displayName.length > 4) {
          displayName = displayName.slice(0, -2);
        }
        if (displayName !== userName) displayName += "…";
        ctx.fillStyle = "#ffd2dc";
        ctx.fillText(displayName, 500, 330);

        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.font = "28px Arial";
        ctx.fillText(isKicked ? "Was removed from the group" : "Left the group", 500, 390);

        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(500, 435);
        ctx.lineTo(1080, 435);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 27px Arial";
        ctx.fillText("TAKE CARE & STAY SAFE ✨", 500, 495);

        ctx.fillStyle = "#ffd2dc";
        ctx.font = "bold 18px Arial";
        ctx.fillText("💫 তোমার সাথে গ্রুপে কাটানো সময়ের জন্য ধন্যবাদ।", 500, 535);
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "20px Arial";
        ctx.fillText("🌸 ভালো থেকো, আবার দেখা হবে!", 500, 575);

        ctx.fillStyle = "rgba(255,255,255,0.52)";
        ctx.font = "14px Arial";
        ctx.fillText("『 𓆩𝗦𝗵𝗮𝗸𝗶𝗹𓆪 』 GROUP COMMUNITY", 500, 610);

        await fs.writeFile(cachePath, canvas.toBuffer("image/png"));
        await message.reply({
          body: leaveMessage,
          attachment: fs.createReadStream(cachePath)
        }, () => fs.remove(cachePath).catch(() => {}));
      } catch (error) {
        console.error("Leave card error:", error);
        await message.reply(leaveMessage);
      } finally {
        setTimeout(() => fs.remove(cachePath).catch(() => {}), 15000);
      }
    };
    return handleLeave();
  }
};