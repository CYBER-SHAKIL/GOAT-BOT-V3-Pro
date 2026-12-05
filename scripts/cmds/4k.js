const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { pipeline } = require("stream/promises");
const { getKey } = require("../../system/APIKeys");

const CACHE_DIR = path.join(__dirname, "cache");
const MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

function getImageAttachment(event) {
  const attachments = event.messageReply?.attachments || event.attachments || [];
  return attachments.find(item =>
    item && (item.type === "photo" || item.type === "image" ||
      String(item.mimeType || item.contentType || "").startsWith("image/")) && item.url
  );
}

async function loadInputImage(args, event) {
  const url = (args || []).find(value => /^https?:\\/\\//i.test(String(value)));
  const attachment = getImageAttachment(event);
  const imageUrl = url || attachment?.url;
  if (!imageUrl) throw new Error("কোনো ছবি পাওয়া যায়নি। একটি ছবিতে reply করে -4k লিখো অথবা image URL দাও।");

  const response = await axios.get(imageUrl, {
    responseType: "arraybuffer",
    timeout: 30000,
    maxContentLength: MAX_IMAGE_BYTES,
    maxBodyLength: MAX_IMAGE_BYTES,
    headers: { "User-Agent": "Mozilla/5.0" }
  });
  const mimeType = String(response.headers?.["content-type"] || attachment?.mimeType || "image/jpeg").split(";")[0];
  if (!mimeType.startsWith("image/")) throw new Error("লিংকটি image file ফেরত দেয়নি।");
  const buffer = Buffer.from(response.data);
  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) throw new Error("ছবির file size গ্রহণযোগ্য নয়।");
  return { buffer, mimeType };
}

module.exports = {
  config: {
    name: "4k",
    aliases: ["upscale", "hd", "enhance"],
    version: "2.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 10,
    role: 0,
    description: "Enhance a replied image with Gemini at 4K output resolution.",
    category: "image",
    guide: { en: "{pn} — reply to an image, or {pn} https://image-url" }
  },

  onStart: async function ({ args = [], message, event }) {
    const apiKey = getKey("GEMINI");
    if (!apiKey) {
      return message.reply("🔑 GEMINI_API_KEY পাওয়া যায়নি। Render → Environment-এ GEMINI_API_KEY যোগ করো।");
    }

    let outputPath;
    let waiting;
    try {
      waiting = await message.reply("✨ Gemini দিয়ে ছবিটি 4K Ultra HD-তে enhance করছি...");
      const { buffer, mimeType } = await loadInputImage(args, event);
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

      const response = await axios.post(endpoint, {
        contents: [{
          role: "user",
          parts: [
            { text: "Enhance and upscale the provided original photograph to the highest faithful quality. Preserve the exact identity, face, people, objects, composition, colors, text and all important details. Do not invent, replace, beautify, or alter the subject. Restore fine natural detail, reduce compression artifacts and noise, improve sharpness naturally, and output one faithful 4K Ultra HD version of the same image." },
            { inlineData: { mimeType, data: buffer.toString("base64") } }
          ]
        }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { imageSize: "4K" }
        }
      }, {
        headers: { "Content-Type": "application/json", "X-goog-api-key": apiKey },
        timeout: 180000,
        maxBodyLength: 30 * 1024 * 1024,
        maxContentLength: 30 * 1024 * 1024
      });

      const parts = response.data?.candidates?.[0]?.content?.parts || [];
      const imagePart = parts.find(part => part.inlineData?.data || part.inline_data?.data);
      const imageData = imagePart?.inlineData || imagePart?.inline_data;
      if (!imageData?.data) {
        const reason = response.data?.promptFeedback?.blockReason ||
          response.data?.candidates?.[0]?.finishReason || "No image returned";
        throw new Error(`Gemini image response পাওয়া যায়নি: ${reason}`);
      }

      fs.ensureDirSync(CACHE_DIR);
      const ext = String(imageData.mimeType || imageData.mime_type || "image/png").includes("jpeg") ? "jpg" : "png";
      outputPath = path.join(CACHE_DIR, `gemini_4k_${Date.now()}.${ext}`);
      fs.writeFileSync(outputPath, Buffer.from(imageData.data, "base64"));

      await message.reply({
        body: "✅ Gemini 4K Ultra HD enhancement complete.",
        attachment: fs.createReadStream(outputPath)
      });
    } catch (error) {
      console.error("[4k]", error.response?.data || error);
      const detail = error.response?.data?.error?.message || error.message || "Unknown error";
      await message.reply(`❌ 4K conversion failed: ${String(detail).slice(0, 500)}`);
    } finally {
      if (outputPath) { try { fs.unlinkSync(outputPath); } catch (_) {} }
      if (waiting?.messageID) {
        try { await message.unsend(waiting.messageID); } catch (_) {}
      }
    }
  }
};
