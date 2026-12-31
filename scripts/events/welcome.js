const { drive } = global.utils || {};
const { nickNameBot } = (global.GoatBot || {}).config || {};
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

module.exports = {
	config: {
		name: "welcome",
		version: "8.1",
		author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
		category: "events"
	},

	langs: {
		en: {
			defaultWelcomeMessage: "╭━━━〔 ⚡ 𝗦𝗛𝗔𝗞𝗜𝗟 𝗦𝗧𝗬𝗟𝗘 ⚡ 〕━━━╮\n\n👑 𝗛𝗘𝗬 {userName} !\n😈 Welcome to the zone — এখানে entry free, কিন্তু vibe maintain করা mandatory!\n\n🖤 Respect everyone, keep the chat alive & enjoy the madness.\n🤖 Powered by 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡’𝗦 𝗕𝗢𝗧\n📌 Commands জানতে -help লিখো।\n\n╰━━━〔 𝗡𝗢 𝗗𝗥𝗔𝗠𝗔 • 𝗢𝗡𝗟𝗬 𝗩𝗜𝗕𝗘𝗦 〕━━━╯",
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
			const memberCount = (event.participantIDs || event.logMessageData?.addedParticipants || []).length || 0;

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
				.replace(/\\{userName\\}/g, userName)
				.replace(/\\{userTag\\}/g, userName)
				.replace(/\\{threadName\\}/g, threadName)
				.replace(/\\{memberCount\\}/g, memberCount)
				.replace(/\\{inviterName\\}/g, inviterName);

			let welcomeImagePath = null;
			try {
				welcomeImagePath = await createWelcomeCard({
					userName, threadName, memberCount,
					inviterName, newUserID: userID,
					inviterID, threadID, api
				});
			} catch (err) {
				console.error("Welcome image creation failed:", err);
			}

			const form = {
				body: welcomeMessage,
				mentions: [{ tag: userName, id: userID }]
			};

			if (welcomeImagePath && fs.existsSync(welcomeImagePath)) {
				form.attachment = fs.createReadStream(welcomeImagePath);
			} else if (threadData.data.welcomeAttachment) {
				const attachments = threadData.data.welcomeAttachment.map(f => drive.getFile(f, "stream"));
				form.attachment = (await Promise.allSettled(attachments))
					.filter(({ status }) => status === "fulfilled")
					.map(({ value }) => value);
			}

			message.send(form);

			if (welcomeImagePath && fs.existsSync(welcomeImagePath)) {
				setTimeout(() => { try { fs.unlinkSync(welcomeImagePath); } catch (_) {} }, 5000);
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
	const safeUser = readableText(userName);
	const safeInviter = readableText(inviterName);
	const safeGroup = readableText(threadName);

	ctx.fillStyle = "#09090f";
	ctx.fillRect(0, 0, W, H);
	const rng = s => { let x = Math.sin(s) * 10000; return x - Math.floor(x); };
	ctx.fillStyle = "rgba(255,255,255,0.014)";
	for (let i = 0; i < 280; i++) {
		ctx.beginPath();
		ctx.arc(rng(i * 2.3) * W, rng(i * 4.7) * H, rng(i * 7.1) * 1.3 + 0.2, 0, Math.PI * 2);
		ctx.fill();
	}
	const splitX = Math.round(W * 0.385), PAD = 44;
	ctx.fillStyle = "#0d0d16";
	ctx.fillRect(0, 0, splitX, H);
	const leftCX = splitX / 2, avatarR = 115, avatarY = H / 2 - 18;
	ctx.save();
	ctx.textAlign = "center";
	ctx.font = "600 17px Arial";
	ctx.fillStyle = "rgba(255,145,70,0.9)";
	ctx.fillText("N E W   M E M B E R", leftCX, 50);
	ctx.restore();
	ctx.strokeStyle = "rgba(255,145,70,0.85)";
	ctx.lineWidth = 4;
	ctx.beginPath(); ctx.arc(leftCX, avatarY, avatarR + 8, 0, Math.PI * 2); ctx.stroke();
	if (newUserImg) drawCircleAvatar(ctx, newUserImg, leftCX, avatarY, avatarR);
	else {
		ctx.fillStyle = "#161628";
		ctx.beginPath(); ctx.arc(leftCX, avatarY, avatarR, 0, Math.PI * 2); ctx.fill();
	}
	const nameFit = fitText(ctx, safeUser, splitX - 32, 34, 15);
	ctx.save();
	ctx.textAlign = "center";
	ctx.font = `bold ${nameFit.size}px Arial`;
	ctx.fillStyle = "#f0f0f8";
	ctx.fillText(nameFit.text, leftCX, avatarY + avatarR + 40);
	ctx.restore();

	const rX = splitX + PAD, rRight = W - PAD, rW = rRight - rX;
	ctx.save();
	ctx.textAlign = "left";
	ctx.font = "bold 40px Arial";
	ctx.fillStyle = "#ffffff";
	ctx.fillText("WELCOME TO THE ZONE", rX, 90);
	ctx.restore();
	ctx.fillStyle = "rgba(255,145,70,0.85)";
	ctx.fillRect(rX, 108, 150, 3);

	ctx.fillStyle = "rgba(255,255,255,0.55)";
	ctx.font = "bold 14px Arial";
	ctx.fillText("GROUP", rX, 155);
	ctx.fillStyle = "#e8e8f2";
	const groupFit = fitText(ctx, safeGroup, rW, 32, 14);
	ctx.font = `bold ${groupFit.size}px Arial`;
	ctx.fillText(groupFit.text, rX, 205);

	ctx.fillStyle = "rgba(255,255,255,0.55)";
	ctx.font = "bold 14px Arial";
	ctx.fillText("ADDED BY", rX, 270);
	ctx.fillStyle = "#e8e8f2";
	const inviterFit = fitText(ctx, safeInviter, rW, 30, 14);
	ctx.font = `bold ${inviterFit.size}px Arial`;
	ctx.fillText(inviterFit.text, rX, 315);

	ctx.fillStyle = "rgba(255,145,70,0.12)";
	roundRect(ctx, rX, 380, rW, 115, 16); ctx.fill();
	ctx.fillStyle = "#ffffff";
	ctx.textAlign = "center";
	ctx.font = "bold 27px Arial";
	ctx.fillText("RESPECT • GOOD VIBES • NO DRAMA", rX + rW / 2, 435);
	ctx.fillStyle = "rgba(255,255,255,0.7)";
	ctx.font = "20px Arial";
	ctx.fillText("Powered by MD SHAKIL HOSSEN", rX + rW / 2, 470);

	const tempPath = path.join(__dirname, `temp_welcome_${Date.now()}.png`);
	await fs.writeFile(tempPath, canvas.toBuffer("image/png"));
	return tempPath;
}