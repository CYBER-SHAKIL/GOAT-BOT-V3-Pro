"use strict";
const fs = require("fs");
const path = require("path");
const { isMainOwner } = require("./admin.js");
const cacheDir = path.join(__dirname, "cache");
const dataPath = path.join(cacheDir, "son.json");
function readData() {
  fs.mkdirSync(cacheDir, { recursive: true });
  if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, "{}");
  try { return JSON.parse(fs.readFileSync(dataPath, "utf8")); } catch { return {}; }
}
function writeData(data) { fs.mkdirSync(cacheDir, { recursive: true }); fs.writeFileSync(dataPath, JSON.stringify(data, null, 2)); }
function targetFrom(event) {
  if (event?.messageReply?.senderID) return String(event.messageReply.senderID);
  const ids = Object.keys(event?.mentions || {});
  return ids.length ? String(ids[0]) : null;
}
module.exports = {
  config: { name: "son", aliases: ["sonmode"], version: "4.0", author: "SHAKIL", category: "automation", role: 0, countDown: 3,
    guide: { en: "{pn} on @mention (or reply) | {pn} off @mention (or reply) | {pn} off all" } },
  onStart: async function ({ api, event, args = [], message }) {
    if (!isMainOwner(event.senderID)) return message.reply("❌ এই command শুধু Main Owner ব্যবহার করতে পারবেন।");
    const action = String(args[0] || "").toLowerCase(), data = readData();
    if (action === "on") {
      const uid = targetFrom(event);
      if (!uid) return message.reply("একজনকে mention অথবা reply করে -son on লিখো।");
      let name = event.mentions?.[uid] || uid;
      try { const info = await api.getUserInfo(uid); name = info?.[uid]?.name || name; } catch (_) {}
      data[event.threadID] = { uid, name, index: 0 }; writeData(data);
      const body = "✅ Son mode ON for " + name;
      return message.reply({ body, mentions: [{ tag: name, id: uid, fromIndex: body.indexOf(name) }] });
    }
    if (action === "off") {
      const uid = targetFrom(event);
      if (uid && data[event.threadID]?.uid !== uid) return message.reply("এই user-এর জন্য Son mode চালু নেই।");
      if (!uid && String(args[1] || "").toLowerCase() !== "all") return message.reply("ব্যক্তিকে mention/reply করো, অথবা -son off all ব্যবহার করো।");
      delete data[event.threadID]; writeData(data);
      return message.reply("✅ Son mode OFF করা হয়েছে।");
    }
    return message.reply("ব্যবহার:\n-son on @mention / reply\n-son off @mention / reply\n-son off all");
  },
  onChat: async function ({ api, event }) {
    if (!event.body) return;
    const data = readData(), target = data[event.threadID];
    if (!target || String(event.senderID) !== String(target.uid)) return;
    const replies = ["এই যে, তোমার মেসেজ পেয়েছি 😄", "একটু শান্ত হও, সব ঠিক আছে! 🙂", "মেসেজের উত্তর পরে দিচ্ছি 👀", "হ্যালো! কী খবর? 🌼"];
    const index = Number(target.index || 0) % replies.length, body = target.name + ": " + replies[index];
    target.index = index + 1; writeData(data);
    return api.sendMessage({ body, mentions: [{ tag: target.name, id: target.uid, fromIndex: 0 }] }, event.threadID, event.messageID);
  }
};
