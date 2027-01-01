const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");

async function loadAvatar(targetID, usersData) {
	const sources = [
		() => `https://graph.facebook.com/${targetID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`,
		() => usersData.getAvatarUrl(targetID),
		() => `https://graph.facebook.com/${targetID}/picture?type=large`
	];

	for (const getUrl of sources) {
		try {
			const url = await getUrl();
			const response = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
			return await loadImage(Buffer.from(response.data));
		} catch (e) {
			console.log("uid2 avatar source failed:", e.message);
		}
	}
	return null;
}

function hexagonPath(ctx, x, y, size) {
	ctx.beginPath();
	for (let i = 0; i < 6; i++) {
		const angle = (i * Math.PI) / 3;
		ctx.lineTo(x + size * Math.cos(angle), y + size * Math.sin(angle));
	}
	ctx.closePath();
}

module.exports = {
	config: {
		name: "uid2",
		version: "0.0.2",
		author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
		countDown: 5,
		role: 0,
		shortDescription: {
			en: "Get user's UID and Stylist Banner"
		},
		longDescription: {
			en: "Generates an advanced Cool style banner with User ID and Avatar."
		},
		category: "info",
		guide: {
			en: "{pn} [mention | reply | uid | leave blank]"
		}
	},

	onStart: async function ({ api, event, args, usersData }) {
		const { threadID, messageID, senderID, type, messageReply, mentions = {} } = event;

		// 1. Target user ID
		let targetID = senderID;
		if (type === "message_reply" && messageReply) {
			targetID = messageReply.senderID;
		} else if (Object.keys(mentions).length > 0) {
			targetID = Object.keys(mentions)[0];
		} else if (args[0] && /^\d+$/.test(args[0])) {
			targetID = args[0];
		}

		const cacheDir = path.join(__dirname, "cache");
		const cachePath = path.join(cacheDir, `uid_card_${targetID}_${Date.now()}.png`);
		const removeCache = () => fs.remove(cachePath).catch(console.error);
		let processMsg;

		try {
			processMsg = await api.sendMessage("-ˋˏ✄┈┈┈┈", threadID);

			// 2. User data
			const userData = await usersData.get(targetID);
			const username = ((userData && userData.name) || "Unknown User").toUpperCase();

			// 3. Canvas
			const width = 1200;
			const height = 500;
			const canvas = createCanvas(width, height);
			const ctx = canvas.getContext("2d");

			ctx.fillStyle = "#050505";
			ctx.fillRect(0, 0, width, height);

			// Grid
			ctx.strokeStyle = "rgba(0, 255, 255, 0.1)";
			ctx.lineWidth = 2;
			for (let i = 0; i < width; i += 60) {
				ctx.beginPath();
				ctx.moveTo(i, 0);
				ctx.lineTo(i, height);
				ctx.stroke();
			}
			for (let i = 0; i < height; i += 60) {
				ctx.beginPath();
				ctx.moveTo(0, i);
				ctx.lineTo(width, i);
				ctx.stroke();
			}

			// Corner decorations
			const gradient = ctx.createLinearGradient(0, 0, width, height);
			gradient.addColorStop(0, "#00f260");
			gradient.addColorStop(1, "#0575e6");
			ctx.fillStyle = gradient;

			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.lineTo(300, 0);
			ctx.lineTo(250, 50);
			ctx.lineTo(0, 50);
			ctx.fill();

			ctx.beginPath();
			ctx.moveTo(width, height);
			ctx.lineTo(width - 300, height);
			ctx.lineTo(width - 250, height - 50);
			ctx.lineTo(width, height - 50);
			ctx.fill();

			// Avatar
			const avatarImg = await loadAvatar(targetID, usersData);
			const centerX = 250;
			const centerY = 250;
			const hexSize = 160;

			ctx.save();
			hexagonPath(ctx, centerX, centerY, hexSize);
			ctx.clip();
			if (avatarImg) {
				ctx.drawImage(avatarImg, centerX - hexSize, centerY - hexSize, hexSize * 2, hexSize * 2);
			} else {
				ctx.fillStyle = "#222222";
				ctx.fillRect(centerX - hexSize, centerY - hexSize, hexSize * 2, hexSize * 2);
				ctx.fillStyle = "#00ffff";
				ctx.font = "bold 140px sans-serif";
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				ctx.fillText("?", centerX, centerY);
			}
			ctx.restore();

			// Border is drawn after the image so the image does not cover it
			ctx.save();
			hexagonPath(ctx, centerX, centerY, hexSize);
			ctx.lineWidth = 10;
			ctx.strokeStyle = "#00ffff";
			ctx.shadowColor = "#00ffff";
			ctx.shadowBlur = 30;
			ctx.stroke();
			ctx.restore();

			// Name (shrinks to fit)
			let fontSize = 60;
			ctx.font = `bold ${fontSize}px Arial, sans-serif`;
			while (ctx.measureText(username).width > 680 && fontSize > 28) {
				fontSize -= 2;
				ctx.font = `bold ${fontSize}px Arial, sans-serif`;
			}
			ctx.fillStyle = "#ffffff";
			ctx.shadowColor = "#000000";
			ctx.shadowBlur = 10;
			ctx.fillText(username, 480, 200, 680);

			// UID
			ctx.fillStyle = "#00ffff";
			ctx.font = "bold 35px 'Courier New', monospace";
			ctx.shadowColor = "#00ffff";
			ctx.shadowBlur = 15;
			ctx.fillText(`UID: ${targetID}`, 480, 270);

			// System text
			ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
			ctx.font = "25px 'Courier New', monospace";
			ctx.shadowBlur = 0;
			ctx.fillText("/// IDENTITY VERIFIED ///", 480, 330);
			ctx.fillText("POWERED BY: 𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡", 480, 370);

			// Bar code
			ctx.fillStyle = "#ffffff";
			for (let k = 0; k < 20; k++) {
				const w = Math.random() * 10 + 2;
				ctx.fillRect(480 + k * 20, 400, w, 20);
			}

			// 4. Save and send
			await fs.ensureDir(cacheDir);
			await fs.writeFile(cachePath, canvas.toBuffer("image/png"));

			api.unsendMessage(processMsg.messageID);
			processMsg = null;

			return api.sendMessage({
				body: `UID: ${targetID}`,
				attachment: fs.createReadStream(cachePath)
			}, threadID, removeCache, messageID);

		} catch (error) {
			console.error(error);
			if (processMsg) api.unsendMessage(processMsg.messageID);
			removeCache();
			return api.sendMessage("❌ Error generating image. Details: " + error.message, threadID, messageID);
		}
	}
};
