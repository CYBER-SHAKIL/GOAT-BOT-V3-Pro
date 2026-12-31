const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { getTargetUID } = require("../../system/TargetResolver");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

function clean(value) {
  if (value === undefined || value === null || value === "") return "Not available";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}
function genderLabel(value) {
  if (value === undefined || value === null || value === "") return "Not available";
  const v = String(value).toLowerCase();
  if (v === "1" || v.includes("female") || v === "f") return "Female";
  if (v === "2" || v.includes("male") || v === "m") return "Male";
  if (v === "0" || v.includes("unknown")) return "Not specified";
  return String(value);
}
function resolveLink(link) {
  const numeric = link.match(/(?:profile\.php\?id=|\/)(\d{5,})/);
  if (numeric) return numeric[1];
  const vanity = link.match(/facebook\.com\/([^/?#]+)/i);
  return vanity ? vanity[1] : null;
}

async function sendProfile({ api, message, args, event, getLang, usersData }) {
  let uid = getTargetUID(event, [], { allowSelf: false }) || event.senderID;
  if (!getTargetUID(event, [], { allowSelf: false }) && args[0]) {
    if (/^\d+$/.test(args[0])) uid = args[0];
    else if (/facebook\.com\//i.test(args[0])) {
      const key = resolveLink(args[0]);
      if (!key) return message.reply("❌ Invalid Facebook profile link.");
      if (/^\d+$/.test(key)) uid = key;
      else {
        try {
          const response = await axios.get("https://www.facebook.com/" + key, {
            headers: { "User-Agent": "Mozilla/5.0" }, timeout: 10000
          });
          const match = response.data.match(/"userID"\s*:\s*"(\d+)"/) ||
            response.data.match(/"profile_id"\s*:\s*"(\d+)"/);
          if (!match) return message.reply("❌ Could not resolve this Facebook username. Try a numeric profile link or mention/reply.");
          uid = match[1];
        } catch {
          return message.reply("❌ Could not read that Facebook profile link.");
        }
      }
    }
  }

  if (!uid) return message.reply("❌ User not found.");
  await message.reply("🔎 Fetching available profile information...");

  let info = {};
  try {
    const result = await api.getUserInfo([String(uid)]);
    info = result?.[String(uid)] || {};
  } catch (error) {
    console.error("getUserInfo failed:", error);
  }

  const userName = info.name || info.firstName || await usersData.getName(String(uid)) || "Unknown";
  const profileUrl = info.profileUrl || (info.vanity ? "https://www.facebook.com/" + info.vanity : "https://www.facebook.com/profile.php?id=" + uid);
  const fields = [
    ["👤 Name", userName],
    ["🆔 UID", uid],
    ["⚧ Gender", genderLabel(info.gender)],
    ["🔗 Profile", profileUrl],
    ["🌐 Username", info.vanity],
    ["🤝 Friend", info.isFriend],
    ["🎂 Birthday status", info.isBirthday],
    ["🏷️ Account type", info.type]
  ];

  const body = "╭━━━〔 ✨ 𝗨𝗦𝗘𝗥 𝗣𝗥𝗢𝗙𝗜𝗟𝗘 ✨ 〕━━━╮\n" +
    fields.map(([label, value]) => label + ": " + clean(value)).join("\n") +
    "\n╰━━━━━━━━━━━━━━━━━━━━╯\n\n📌 Only information returned by Facebook is shown.";

  let cachePath;
  try {
    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);
    cachePath = path.join(cacheDir, "profile_" + uid + "_" + Date.now() + ".jpg");
    const avatarBuffer = await getAvatarBuffer(api, String(uid));
    await fs.writeFile(cachePath, avatarBuffer);
    await message.reply({ body, attachment: fs.createReadStream(cachePath) });
  } catch (error) {
    console.error("Profile fetch error:", error);
    await message.reply(body);
  } finally {
    if (cachePath) setTimeout(() => fs.remove(cachePath).catch(() => {}), 12000);
  }
}

module.exports = {
  config: {
    name: "profile",
    aliases: ["pp", "profilepic", "fbinfo"],
    version: "2.0",
    author: "SHAKIL-HOSSEN",
    countDown: 5,
    role: 0,
    shortDescription: "Show available Facebook profile details",
    longDescription: "Show the selected user's available profile information and profile picture.",
    category: "utility",
    guide: {
      en: "{pn} [@mention / reply / Facebook profile link / UID]"
    }
  },
  onStart: sendProfile
};