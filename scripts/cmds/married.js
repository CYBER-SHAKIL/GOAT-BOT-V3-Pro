const { getTargetUID } = require("../../system/TargetResolver");

module.exports = {
		config: {
				name: "married",
				aliases: ["mrrd"],
				version: "1.0",
				author: "SHAKIL-HOSSEN",
				countDown: 5,
				role: 0,
				shortDescription: "get a wife",
				longDescription: "",
				category: "married",
				guide: "{@mention}"
		}, 

		onLoad: async function () {
				const { resolve } = require ("path");
				const { existsSync, mkdirSync } = require ("fs-extra");
				const { downloadFile } = global.utils;
				const dirMaterial = __dirname + `/cache/canvas/`;
				const path = resolve(__dirname, 'cache/canvas', 'marriedv5.png');
				if (!existsSync(dirMaterial + "canvas")) mkdirSync(dirMaterial, { recursive: true });
				if (!existsSync(path)) await downloadFile("https://i.ibb.co/mhxtgwm/49be174dafdc259030f70b1c57fa1c13.jpg", path);
		},

		circle: async function (image) {
				const jimp = require("jimp");
				image = await jimp.read(image);
				image.circle();
				return await image.getBufferAsync("image/png");
		},

		makeImage: async function ({ one, two }) {
				const fs = require ("fs-extra");
				const path = require ("path");
				const axios = require ("axios"); 
				const jimp = require ("jimp");
				const __root = path.resolve(__dirname, "cache", "canvas");

				let batgiam_img = await jimp.read(__root + "/marriedv5.png");
				let pathImg = __root + `/batman${one}_${two}.png`;
				let avatarOne = __root + `/avt_${one}.png`;
				let avatarTwo = __root + `/avt_${two}.png`;

				let getAvatarOne = (await axios.get(`https://graph.facebook.com/${one}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`, { responseType: 'arraybuffer' })).data;
				fs.writeFileSync(avatarOne, Buffer.from(getAvatarOne, 'utf-8'));

				let getAvatarTwo = (await axios.get(`https://graph.facebook.com/${two}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`, { responseType: 'arraybuffer' })).data;
				fs.writeFileSync(avatarTwo, Buffer.from(getAvatarTwo, 'utf-8'));

				let circleOne = await jimp.read(await this.circle(avatarOne));
				let circleTwo = await jimp.read(await this.circle(avatarTwo));
				batgiam_img.composite(circleOne.resize(130, 130), 300, 150).composite(circleTwo.resize(130, 130), 170, 230);

				let raw = await batgiam_img.getBufferAsync("image/png");

				fs.writeFileSync(pathImg, raw);
				fs.unlinkSync(avatarOne);
				fs.unlinkSync(avatarTwo);

				return pathImg;
		},

		onStart: async function({ api, args, message, event, usersData }) {
			const { threadID, messageID, senderID } = event;
			const two = getTargetUID(event, args);
			if (!two) return api.sendMessage("কাউকে mention করুন অথবা তার মেসেজে reply দিন।", threadID, messageID);
			if (String(two) === String(senderID)) return api.sendMessage("নিজেকে বিয়ে করা যাবে না 😅", threadID, messageID);

			const senderData = await usersData.get(senderID);
			if (!senderData || senderData.money < 500) {
				return api.sendMessage("Oy Goribs Cmd use er jonno 500tk lagbe 😾", threadID, messageID);
			}

			const fs = require("fs-extra");
			try {
				const imagePath = await this.makeImage({ one: senderID, two });
				await usersData.set(senderID, { money: senderData.money - 500 });
				return api.sendMessage({ body: "", attachment: fs.createReadStream(imagePath) }, threadID, () => fs.unlink(imagePath).catch(() => {}), messageID);
			} catch (error) {
				console.error("married command:", error);
				return api.sendMessage("❌ বিয়ের ছবি তৈরি করা যায়নি। টাকা কাটা হয়নি।", threadID, messageID);
			}
		}
		}
};
