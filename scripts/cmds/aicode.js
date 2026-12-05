const { chat: askProvider } = require("../../system/AIProvider");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
config: {
name: "aicode",
version: "1.0",
author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
countDown: 10,
role: 2,
shortDescription: "AI generate command code",
category: "tools",
guide: {
en: "/aicode <command idea>"
}
},

onStart: async function ({ api, event, args, message }) {
	try {
		const prompt = args.join(" ");
		if (!prompt)
			return message.reply("❌ Please give command idea\nExample: /aicode uid command");

		await message.reply("🧠 Generating code... please wait");

		const result = await askProvider([
			{ role: "system", content: "You are a professional Node.js chatbot command generator for Goat Bot V3 Pro. Return ONLY clean module.exports code without explanation." },
			{ role: "user", content: `Create a Goat Bot V3 Pro command for: ${prompt}` }
		], { maxTokens: 4000, temperature: 0.2 });


		let code = result.text.replace(/^\\s*\\`\\`\\`(?:javascript|js)?\\s*/i, '').replace(/\\s*\\`\\`\\`\\s*$/i, '');

		const fileName = `aicode_${Date.now()}.js`;
		const filePath = path.join(__dirname, fileName);

		fs.writeFileSync(filePath, code);

		return message.reply({
			body: `✅ Code Generated!\n📄 File: ${fileName}\n⚠️ Please review before use`,
			attachment: fs.createReadStream(filePath)
		});

	} catch (err) {
		console.log(err);
		return message.reply("❌ Failed to generate code");
	}
}

};
