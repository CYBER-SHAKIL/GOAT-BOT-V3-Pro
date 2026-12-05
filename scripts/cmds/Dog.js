const axios = require('axios');
const { createCanvas, loadImage } = require('canvas');
const fs = require('fs-extra');
const path = require('path');
const { getTargetUID } = require('../../system/TargetResolver');
const { getAvatarBuffer } = require('../../system/FacebookMedia');

module.exports = {
    config: {
        name: "dog2",
        aliases: ["dogs", "kutta"],
        version: "3.0.0",
        author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
        countDown: 5,
        role: 3,
        shortDescription: { en: "Convert someone into a dog" },
        longDescription: { en: "Put user's profile picture on a dog image using canvas" },
        category: "fun",
        guide: { en: "{pn} @mention / reply / UID" }
    },

    onStart: async function ({ api, event, args }) {
        const { threadID, messageID } = event;
        const targetID = getTargetUID(event, args, { allowSelf: true });

        const cacheDir = path.join(__dirname, 'cache');
        if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir);
        const pathImg = path.join(cacheDir, `dog_${targetID}.png`);

        try {
            const userInfo = await api.getUserInfo(targetID);
            const name = userInfo[targetID].name;

            const dogImgUrl = "https://i.ibb.co/DDMySDsS/a5f597724c71.jpg"; 
            const [dogImg, avatarBuffer] = await Promise.all([
                loadImage(dogImgUrl),
                getAvatarBuffer(api, targetID)
            ]);
            const avatarImg = await loadImage(avatarBuffer);

            const canvasObj = createCanvas(dogImg.width, dogImg.height);
            const ctx = canvasObj.getContext('2d');

            ctx.drawImage(dogImg, 0, 0, canvasObj.width, canvasObj.height);
            
            const x = 290; 
            const y = 50;  
            const size = 100; 

            ctx.save();
            ctx.beginPath();
            ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2, true);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(avatarImg, x, y, size, size);
            ctx.restore();

            fs.writeFileSync(pathImg, canvasObj.toBuffer());

            return api.sendMessage({
                body: `${name}, তোর আসল রূপ 🐕`,
                attachment: fs.createReadStream(pathImg)
            }, threadID, () => {
                if (fs.existsSync(pathImg)) fs.unlinkSync(pathImg);
            }, messageID);

        } catch (e) {
            return api.sendMessage("Error executing command ❌", threadID, messageID);
        }
    }
};
                                   
