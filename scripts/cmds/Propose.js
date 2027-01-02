const fs = require('fs-extra');
const path = require('path');
const { createCanvas, loadImage } = require('canvas');

// Chobir size (radius). Aro boro korte 55, choto korte 40 din.
const AVATAR_RADIUS = 48;

module.exports = {
    config: {
        name: "propose",
        version: "3.1",
        author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
        countDown: 10,
        role: 0,
        description: "Propose someone with gender-based images",
        category: "love",
        guide: { en: "{p}{n} @mention | reply | uid" }
    },

    onStart: async function ({ api, event, args, usersData }) {
        const { threadID, messageID, senderID, mentions, type, messageReply } = event;

        // Target khuje ber kora: reply > mention > uid
        let targetID;
        if (type === "message_reply" && messageReply) {
            targetID = messageReply.senderID;
        } else if (mentions && Object.keys(mentions).length > 0) {
            targetID = Object.keys(mentions)[0];
        } else if (args[0] && /^\d+$/.test(args[0])) {
            targetID = args[0];
        }

        // Fallback: mention data na asle @naam diye group member khoja
        const text = args.join(" ").replace(/^@/, "").trim().toLowerCase();
        if (!targetID && text) {
            try {
                const info = await api.getThreadInfo(threadID);
                const users = info.userInfo || [];
                let found = users.filter(u => (u.name || "").toLowerCase() === text);
                if (!found.length) found = users.filter(u => (u.name || "").toLowerCase().includes(text));
                if (found.length === 1) targetID = found[0].id;
            } catch (e) {
                console.error("propose member search error:", e);
            }
        }
        console.log("propose debug:", { type, mentions, args, targetID });

        if (!targetID) {
            return api.sendMessage("Please mention someone or reply to a message! 💍", threadID, messageID);
        }
        if (String(targetID) === String(senderID)) {
            return api.sendMessage("Nijeke propose kora jabe na 😅 Onno kauke mention ba reply korun.", threadID, messageID);
        }

        try {
            const [senderInfo, targetInfo] = await Promise.all([
                usersData.get(senderID),
                usersData.get(targetID)
            ]);

            const sName = senderInfo.name;
            const mName = targetInfo.name;

            let bgUrl, sP, mP;
            if (senderInfo.gender === 1) {
                bgUrl = "https://i.ibb.co/HpXZtX2t/fd52b9bc7357.jpg";
                sP = { x: 335, y: 370 };
                mP = { x: 185, y: 310 };
            } else {
                bgUrl = "https://i.ibb.co/5hRddLFs/053afb72e171.jpg";
                sP = { x: 185, y: 310 };
                mP = { x: 335, y: 370 };
            }

            const getAvatar = (id) => `https://graph.facebook.com/${id}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

            const [bgImg, avatarS, avatarM] = await Promise.all([
                loadImage(bgUrl),
                loadImage(getAvatar(senderID)),
                loadImage(getAvatar(targetID))
            ]);

            const canvas = createCanvas(bgImg.width, bgImg.height);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);

            const drawCircle = (img, p, r) => {
                ctx.save();
                ctx.beginPath();
                ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
                ctx.clip();
                ctx.drawImage(img, p.x - r, p.y - r, r * 2, r * 2);
                ctx.restore();
            };

            drawCircle(avatarS, sP, AVATAR_RADIUS);
            drawCircle(avatarM, mP, AVATAR_RADIUS);

            const cacheDir = path.join(__dirname, 'cache');
            fs.ensureDirSync(cacheDir);
            const cachePath = path.join(cacheDir, `propose_${Date.now()}.png`);
            fs.writeFileSync(cachePath, canvas.toBuffer());

            return api.sendMessage({
                body: `${sName} is proposing to ${mName}! ❤💍`,
                mentions: [
                    { tag: sName, id: senderID },
                    { tag: mName, id: targetID }
                ],
                attachment: fs.createReadStream(cachePath)
            }, threadID, () => fs.unlinkSync(cachePath), messageID);

        } catch (e) {
            console.error("propose error:", e);
            return api.sendMessage("An error occurred. Please try again.", threadID, messageID);
        }
    }
};
