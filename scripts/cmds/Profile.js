const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { getTargetUID } = require("../../system/TargetResolver");
const { getAvatarBuffer } = require("../../system/FacebookMedia");

module.exports = {
        config: {
                name: "profile",
                aliases: ["pp", "profilepic", "fbinfo"],
                version: "1.0",
                author: "SHAKIL-HOSSEN",
                countDown: 5,
                role: 0,
                description: {
                        vi: "Lấy ảnh đại diện của người dùng",
                        en: "Fetch user's profile picture"
                },
                category: "utility",
                guide: {
                        vi: '   {pn}: Lấy ảnh đại diện của bạn'
                                + '\n   {pn} <@tag>: Lấy ảnh đại diện của người được tag'
                                + '\n   {pn} <uid>: Lấy ảnh đại diện từ UID'
                                + '\n   {pn} <profile_link>: Lấy ảnh đại diện từ link profile'
                                + '\n   (Hoặc reply tin nhắn của ai đó)',
                        en: '   {pn}: Fetch your profile picture'
                                + '\n   {pn} <@tag>: Fetch tagged user\'s profile picture'
                                + '\n   {pn} <uid>: Fetch profile picture from UID'
                                + '\n   {pn} <profile_link>: Fetch profile picture from profile link'
                                + '\n   (Or reply to someone\'s message)'
                }
        },

        langs: {
                vi: {
                        fetching: "🔍 Đang lấy ảnh đại diện...",
                        success: "✓ Ảnh đại diện của %1",
                        error: "× Không thể lấy ảnh đại diện: %1",
                        invalidUID: "! UID không hợp lệ"
                },
                en: {
                        fetching: "🔍 Fetching profile picture...",
                        success: "✓ Profile picture of %1",
                        error: "× Could not fetch profile picture: %1",
                        invalidUID: "! Invalid UID"
                }
        },

        onStart: async function ({ api, message, args, event, getLang, usersData }) {
                try {
                        const selectedUID = getTargetUID(event, [], { allowSelf: false });
                        let uid = selectedUID || event.senderID;
                        
                        if (!selectedUID && args[0]) {
                                if (!isNaN(args[0])) {
                                        uid = args[0];
                                } else if (args[0].includes("facebook.com/")) {
                                        const match = args[0].match(/(?:profile\.php\?id=|\/)([\d]+)/);
                                        if (match)
                                                uid = match[1];
                                        else {
                                                const vanityMatch = args[0].match(/facebook\.com\/([^/?]+)/);
                                                if (vanityMatch) {
                                                        try {
                                                                const response = await axios.get(`https://www.facebook.com/${vanityMatch[1]}`);
                                                                const uidMatch = response.data.match(/"userID":"(\d+)"/);
                                                                if (uidMatch)
                                                                        uid = uidMatch[1];
                                                        } catch (err) {
                                                                return message.reply(getLang("error", "Could not extract UID from link"));
                                                        }
                                                }
                                        }
                                }
                        }
                        
                        if (!uid || isNaN(uid))
                                return message.reply(getLang("invalidUID"));
                        
                        await message.reply(getLang("fetching"));
                        
                        const userName = await usersData.getName(uid);
                        const cachePath = path.join(__dirname, "cache", `pfp_${uid}.jpg`);
                        await fs.ensureDir(path.dirname(cachePath));
                        
                        const avatarBuffer = await getAvatarBuffer(api, uid);
                        await fs.writeFile(cachePath, avatarBuffer);
                        
                        await message.reply({
                                body: getLang("success", userName),
                                attachment: fs.createReadStream(cachePath)
                        });
                        
                        await fs.remove(cachePath);
                } catch (err) {
                        console.error("Error in pfp command:", err);
                        return message.reply(getLang("error", err.message));
                }
        }
};
