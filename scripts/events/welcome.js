const { drive } = global.utils || {};
const { nickNameBot } = (global.GoatBot || {}).config || {};
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { execFile } = require("child_process");
const { promisify } = require("util");
const execFileAsync = promisify(execFile);

module.exports = {
	config: {
		name: "welcome",
		version: "8.1",
		author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
		category: "events"
	},

	langs: {
		en: {
			defaultWelcomeMessage: "╭━━━〔 🎉 𝗪𝗘𝗟𝗖𝗢𝗠𝗘 𝗧𝗢 𝗧𝗛𝗘 𝗦𝗤𝗨𝗔𝗗 🎉 〕━━━╮\n\n👑 Hey {userName}!\n💜 Welcome to {threadName}!\n🥳 The whole group is happy to have you with us.\n🤝 Make new friends, share good vibes & enjoy every moment!\n✨ A special welcome from Shakil and everyone in {threadName}!\n📌 Need help? Type -help to explore my commands.\n\n╰━━━〔 🖤 RESPECT • FRIENDSHIP • GOOD VIBES 〕━━━╯",
			botAddedMessage: "╭━━━〔 👑 𝗦𝗛𝗔𝗞𝗜𝗟’𝗦 𝗕𝗢𝗧 〕━━━╮\n\n😈 New group, new territory!\nআমি হাজির — এখন থেকে group-এর vibe একটু বেশি premium হবে।\n\n⚙️ Commands: -help\n🖤 Keep it respectful, keep it active.\n\n— 𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡\n╰━━━━━━━━━━━━━━━━━━━━╯"
		}
	},

	onStart: async ({ threadsData, message, event, api, usersData, getLang }) => {
		if (event.logMessageType !== "log:subscribe") return;

		const { threadID } = event;
		const threadData = await threadsData.get(threadID);
		if (threadData.settings.sendWelcomeMessage === false) return;

		const addedMembers = event.logMessageData.addedParticipants;
		const threadName = threadData.threadName || "our group";
		const prefix = global.utils.getPrefix(threadID);
		const inviterID = event.author;

		for (const user of addedMembers) {
			const userID = user.userFbId;
			const botID = api.getCurrentUserID();

			if (userID == botID) {
				if (nickNameBot) await api.changeNickname(nickNameBot, threadID, botID);
				return message.send(getLang("botAddedMessage", prefix));
			}

			const userName = user.fullName;
			const inviterName = await usersData.getName(inviterID);
			let memberCount = (event.participantIDs || []).length || 0;
			try {
				const liveGroupInfo = await api.getThreadInfo(threadID);
				if (Array.isArray(liveGroupInfo.participantIDs)) memberCount = liveGroupInfo.participantIDs.length;
			} catch (countError) {
				console.error("Welcome member count lookup failed:", countError);
			}

			let isWelcomeBack = false;
			const autoreaddFile = path.join(__dirname, "..", "cmds", "autoreadd.json");
			try {
				if (fs.existsSync(autoreaddFile)) {
					const autoreaddData = JSON.parse(fs.readFileSync(autoreaddFile, "utf8"));
					const marker = autoreaddData.__welcomeBack?.[threadID];
					if (marker && String(marker.userID) === String(userID) && Date.now() - marker.at < 60000) {
						isWelcomeBack = true;
						delete autoreaddData.__welcomeBack[threadID];
						fs.writeFileSync(autoreaddFile, JSON.stringify(autoreaddData, null, 2));
					}
				}
			} catch (markerError) {
				console.error("Welcome-back marker error:", markerError);
			}

			let { welcomeMessage = getLang("defaultWelcomeMessage") } = threadData.data;
			if (isWelcomeBack) {
				welcomeMessage = "╭━━━〔 🔥 𝗥𝗘-𝗘𝗡𝗧𝗥𝗬 𝗨𝗡𝗟𝗢𝗖𝗞𝗘𝗗 🔥 〕━━━╮\n\n😏 {userName} আবার ফিরে এসেছে!\nআগের episode শেষ হয়নি নাকি? 😂\n\n🖤 Welcome back — এবার একটু বেশি active থেকো!\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯";
			}
			welcomeMessage = welcomeMessage
				.replace(/\{userName\}/g, userName)
				.replace(/\{userTag\}/g, userName)
				.replace(/\{threadName\}/g, threadName)
				.replace(/\{memberCount\}/g, memberCount)
				.replace(/\{inviterName\}/g, inviterName);

			const mediaPath = await createRandomWelcomeVideo({
				userName, threadName, memberCount, inviterName,
				newUserID: userID, inviterID, threadID, api
			});
			if (mediaPath) {
				const videoForm = { attachment: fs.createReadStream(mediaPath) };
				// Both randomly selected videos receive the group welcome message above them.
				videoForm.body = welcomeMessage;
				videoForm.mentions = [{ tag: userName, id: userID }];
				message.send(videoForm);
				setTimeout(() => fs.remove(mediaPath).catch(() => {}), 30000);
			} else {
				message.send({ body: welcomeMessage, mentions: [{ tag: userName, id: userID }] });
			}
		}
	}
};

const ACCESS_TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";

async function downloadHighQualityProfile(userID) {
	try {
		const url = `https://graph.facebook.com/${userID}/picture?width=500&height=500&access_token=${ACCESS_TOKEN}`;
		const res = await axios({ method: "GET", url, responseType: "arraybuffer", timeout: 10000 });
		return Buffer.from(res.data, "binary");
	} catch { return null; }
}

async function downloadImage(url) {
	try {
		const res = await axios({ method: "GET", url, responseType: "arraybuffer", timeout: 10000 });
		return Buffer.from(res.data, "binary");
	} catch { return null; }
}

async function getGroupImage(threadID, api) {
	try {
		const info = await api.getThreadInfo(threadID);
		if (info.imageSrc) {
			const res = await axios({ method: "GET", url: info.imageSrc, responseType: "arraybuffer", timeout: 10000 });
			return Buffer.from(res.data, "binary");
		}
	} catch {}
	return null;
}

function unicodeToPlain(str) {
	if (!str) return "";
	const ranges = [
		[0x1D400, 0x1D419, "A"], [0x1D41A, 0x1D433, "a"],
		[0x1D434, 0x1D44D, "A"], [0x1D44E, 0x1D467, "a"],
		[0x1D468, 0x1D481, "A"], [0x1D482, 0x1D49B, "a"],
		[0x1D5D4, 0x1D5ED, "A"], [0x1D5EE, 0x1D607, "a"],
		[0x1D63C, 0x1D655, "A"], [0x1D656, 0x1D66F, "a"],
		[0x1D7CE, 0x1D7D7, "0"],
		[0xFF21, 0xFF3A, "A"], [0xFF41, 0xFF5A, "a"],
		[0xFF10, 0xFF19, "0"], [0x24B6, 0x24CF, "A"], [0x24D0, 0x24E9, "a"]
	];
	const singles = {
		0x1D49C: "A", 0x212C: "B", 0x2102: "C", 0x2145: "D", 0x2130: "E",
		0x2131: "F", 0x210A: "g", 0x210B: "H", 0x2110: "I", 0x2111: "I",
		0x2112: "L", 0x2113: "l", 0x2115: "N", 0x2118: "P", 0x211A: "Q",
		0x211B: "R", 0x211C: "R", 0x2124: "Z", 0x2128: "Z",
		0x2070: "0", 0x00B9: "1", 0x00B2: "2", 0x00B3: "3", 0x2074: "4",
		0x2075: "5", 0x2076: "6", 0x2077: "7", 0x2078: "8", 0x2079: "9"
	};
	let result = "";
	for (const char of str) {
		const cp = char.codePointAt(0);
		if (singles[cp] !== undefined) { result += singles[cp]; continue; }
		let mapped = false;
		for (const [start, end, base] of ranges) {
			if (cp >= start && cp <= end) {
				result += String.fromCodePoint(base.codePointAt(0) + cp - start);
				mapped = true;
				break;
			}
		}
		if (!mapped) result += char;
	}
	return result;
}

function safeStr(str) {
	if (!str) return "";
	try { return Buffer.from(str, "latin1").toString("utf8"); } catch { return str; }
}

function readableText(str) {
	return unicodeToPlain(safeStr(str));
}

function ordinal(n) {
	const s = ["th", "st", "nd", "rd"], v = n % 100;
	return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function roundRect(ctx, x, y, w, h, r) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.lineTo(x + w - r, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + r);
	ctx.lineTo(x + w, y + h - r);
	ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	ctx.lineTo(x + r, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - r);
	ctx.lineTo(x, y + r);
	ctx.quadraticCurveTo(x, y, x + r, y);
	ctx.closePath();
}

function drawCircleAvatar(ctx, img, cx, cy, r) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.closePath();
	ctx.clip();
	ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
	ctx.restore();
}

function fitText(ctx, text, maxPx, maxSize = 34, minSize = 14, bold = true) {
	let t = text;
	let size = maxSize;
	const w = bold ? "bold" : "400";
	ctx.font = `${w} ${size}px "Segoe UI", Arial`;
	while (ctx.measureText(t).width > maxPx && size > minSize) {
		size--;
		ctx.font = `${w} ${size}px "Segoe UI", Arial`;
	}
	if (ctx.measureText(t).width > maxPx) {
		while (ctx.measureText(t + "…").width > maxPx && t.length > 1) t = t.slice(0, -1);
		t += "…";
	}
	return { text: t, size };
}

async function createRandomWelcomeVideo(data) {
	const urls = [
		"https://files.catbox.moe/im51lq.mp4",
		"https://files.catbox.moe/po4vnd.mp4"
	];
	const selected = urls[Math.floor(Math.random() * urls.length)];
	const isSecond = selected.includes("po4vnd.mp4");
	const dir = path.join(__dirname, "cache");
	await fs.ensureDir(dir);
	const rawPath = path.join(dir, `welcome_video_${isSecond ? "2" : "1"}_${Date.now()}.mp4`);
	const response = await axios.get(selected, { responseType: "stream", timeout: 30000 });
	await new Promise((resolve, reject) => {
		const out = fs.createWriteStream(rawPath);
		response.data.pipe(out);
		out.on("finish", resolve);
		out.on("error", reject);
		response.data.on("error", reject);
	});
	if (!isSecond) return rawPath;

	let cardPath;
	try {
		cardPath = await createWelcomeCard(data);
		const outputPath = path.join(dir, `welcome_video_2_${Date.now()}_rendered.mp4`);
		// Keep the source video's animation/audio and overlay the personalized welcome layout.
		await execFileAsync("ffmpeg", [
			"-y", "-i", rawPath, "-i", cardPath,
			"-filter_complex", "[0:v][1:v]overlay=(W-w)/2:(H-h)/2:format=auto[v]",
			"-map", "0:a?", "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast",
			"-crf", "21", "-c:a", "aac", "-shortest", outputPath
		], { timeout: 120000, maxBuffer: 1024 * 1024 * 4 });
		await fs.remove(rawPath).catch(() => {});
		return outputPath;
	} catch (error) {
		console.error("Welcome video overlay unavailable; sending original second video:", error.message);
		return rawPath;
	} finally {
		if (cardPath) await fs.remove(cardPath).catch(() => {});
	}
}

async function createWelcomeCard({ userName, threadName, memberCount, inviterName, newUserID, inviterID, threadID, api }) {
	const W = 1200, H = 630;
	const canvas = createCanvas(W, H);
	const ctx = canvas.getContext("2d");

	async function loadProfile(uid) {
		const buf = await downloadHighQualityProfile(uid);
		if (buf) return loadImage(buf).catch(() => null);
		try {
			const info = await api.getUserInfo([uid]);
			const src = info[uid]?.thumbSrc;
			if (src) { const b2 = await downloadImage(src); if (b2) return loadImage(b2).catch(() => null); }
		} catch {}
		return null;
	}
	const [newUserImg, inviterImg, groupImg] = await Promise.all([
		loadProfile(newUserID), loadProfile(inviterID),
		getGroupImage(threadID, api).then(b => b ? loadImage(b).catch(() => null) : null)
	]);
	const bg = ctx.createLinearGradient(0, 0, W, H);
	bg.addColorStop(0, "#100b2b"); bg.addColorStop(0.5, "#35105c"); bg.addColorStop(1, "#8b176b");
	ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
	for (let i = 0; i < 110; i++) {
		ctx.fillStyle = i % 2 ? "rgba(255,255,255,.18)" : "rgba(205,120,255,.22)";
		ctx.beginPath(); ctx.arc((i * 83) % W, (i * 47) % H, 1 + (i % 3), 0, Math.PI * 2); ctx.fill();
	}
	ctx.strokeStyle = "rgba(224,170,255,.9)"; ctx.lineWidth = 5; roundRect(ctx, 18, 18, W - 36, H - 36, 28); ctx.stroke();

	function drawCard(x, title, img, name, subtitle) {
		ctx.save();
		ctx.shadowColor = "#d45cff"; ctx.shadowBlur = 24;
		ctx.fillStyle = "rgba(13,8,35,.88)"; roundRect(ctx, x, 145, 315, 420, 25); ctx.fill();
		ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(229,190,255,.85)"; ctx.lineWidth = 3;
		roundRect(ctx, x + 12, 157, 291, 396, 19); ctx.stroke();
		ctx.textAlign = "center"; ctx.fillStyle = "#eacaff"; ctx.font = "bold 18px Arial"; ctx.fillText(title, x + 157, 195);
		ctx.strokeStyle = "#d66cff"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + 157, 285, 72, 0, Math.PI * 2); ctx.stroke();
		if (img) drawCircleAvatar(ctx, img, x + 157, 285, 65);
		else { ctx.fillStyle = "#33204c"; ctx.beginPath(); ctx.arc(x + 157, 285, 65, 0, Math.PI * 2); ctx.fill(); }
		const fitted = fitText(ctx, readableText(name || "Member"), 270, 25, 13);
		ctx.fillStyle = "#fff"; ctx.font = `bold ${fitted.size}px Arial`; ctx.fillText(fitted.text, x + 157, 390);
		ctx.fillStyle = "#d9c5ef"; ctx.font = "16px Arial"; ctx.fillText(subtitle, x + 157, 430);
		ctx.restore();
	}
	drawCard(42, "INVITED BY", inviterImg, inviterName, "Thanks for bringing a new vibe!");
	drawCard(843, "WELCOME ABOARD", newUserImg, userName, "You're our newest squad member!");

	ctx.save();
	ctx.textAlign = "center";
	ctx.fillStyle = "#fff"; ctx.font = "bold 31px Arial"; ctx.fillText("WELCOME TO THE SQUAD", 600, 70);
	ctx.fillStyle = "#e8c8ff"; ctx.font = "bold 20px Arial"; ctx.fillText(readableText(threadName), 600, 108);
	ctx.shadowColor = "#d96cff"; ctx.shadowBlur = 25;
	ctx.strokeStyle = "#f2c9ff"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(600, 315, 108, 0, Math.PI * 2); ctx.stroke();
	ctx.shadowBlur = 0;
	if (groupImg) drawCircleAvatar(ctx, groupImg, 600, 315, 99);
	else { ctx.fillStyle = "#2d1745"; ctx.beginPath(); ctx.arc(600, 315, 99, 0, Math.PI * 2); ctx.fill(); }
	ctx.fillStyle = "#fff"; ctx.font = "bold 27px Arial"; ctx.fillText(`YOU ARE OUR ${ordinal(Number(memberCount) || 1)} MEMBER!`, 600, 475);
	ctx.fillStyle = "#f5d9ff"; ctx.font = "bold 17px Arial"; ctx.fillText("WELCOME • RESPECT • GOOD VIBES", 600, 515);
	const brandGradient = ctx.createLinearGradient(275, 0, 925, 0);
	brandGradient.addColorStop(0, "#ffcf5c");
	brandGradient.addColorStop(0.28, "#ff78c8");
	brandGradient.addColorStop(0.62, "#8ee7ff");
	brandGradient.addColorStop(1, "#d8a2ff");
	ctx.shadowColor = "#e56cff"; ctx.shadowBlur = 22;
	ctx.fillStyle = brandGradient;
	ctx.font = "bold 34px Arial";
	ctx.fillText("POWERED BY MD SHAKIL HOSSEN", 600, 585);
	ctx.shadowBlur = 0;
	ctx.restore();

	const tempPath = path.join(__dirname, `temp_welcome_${Date.now()}.png`);
	await fs.writeFile(tempPath, canvas.toBuffer("image/png"));
	return tempPath;
}
