const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const ytSearch = require("yt-search");


/**
 * SnapYT fallback adapter.
 * The supplied worker source uses SnapYT's public AJAX flow (nonce -> process_video_url -> preview formats).
 * No API key is required by that flow.
 */
async function getSnapYTVideoUrl(videoID) {
  const site = "https://www.snapyt.app/";
  const ajax = site + "wp-admin/admin-ajax.php";
  const headers = {
    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    "X-Requested-With": "XMLHttpRequest",
    "Referer": site,
    "User-Agent": "Mozilla/5.0"
  };

  const nonceRes = await axios.post(ajax, "action=vd_fresh_nonce", { headers, timeout: 20000 });
  const nonce = nonceRes.data?.data?.nonce;
  if (!nonceRes.data?.success || !nonce) throw new Error("SnapYT nonce unavailable");

  const body = new URLSearchParams({
    action: "process_video_url",
    video_url: "https://www.youtube.com/watch?v=" + videoID,
    security: nonce
  });
  const submitRes = await axios.post(ajax, body.toString(), { headers, timeout: 30000 });
  const previewUrl = submitRes.data?.data?.redirect;
  if (!submitRes.data?.success || !previewUrl) throw new Error("SnapYT rejected video URL");

  const previewRes = await axios.get(previewUrl, {
    headers: { "User-Agent": headers["User-Agent"] },
    timeout: 30000
  });
  const html = typeof previewRes.data === "string" ? previewRes.data : "";
  const formats = [];
  const optionRe = /<option\b[^>]*>/gi;
  let match;
  while ((match = optionRe.exec(html))) {
    const tag = match[0];
    const kind = /data-kind=["']([^"']*)["']/i.exec(tag)?.[1] || "video+audio";
    const force = /data-force=["']([^"']*)["']/i.exec(tag)?.[1];
    if (!force) continue;
    const decoded = force.replace(/&amp;/g, "&").replace(/&#038;/g, "&").replace(/&quot;/g, '"');
    formats.push({ url: decoded, kind });
  }

  const selected = formats.find(f => /video\s*\+\s*audio/i.test(f.kind))
    || formats.find(f => /video/i.test(f.kind));
  if (!selected?.url) throw new Error("SnapYT returned no direct video format");
  return selected.url;
}

// Multi-API download attempt
const DOWNLOAD_APIS = [
  id => `https://api.vreden.my.id/api/ytmp4?url=https://www.youtube.com/watch?v=${id}`,
  id => `https://api.betabotz.eu.org/api/download/ytmp4?url=https://www.youtube.com/watch?v=${id}&apikey=${process.env.BETABOTZ_API_KEY || "lalilulelo"}`,
  id => `https://api.nexoracle.com/downloader/ytmp4?apikey=free_key&url=https://www.youtube.com/watch?v=${id}`,
];

async function downloadVideoUrl(videoId) {
  // Try the newly supplied SnapYT source first; keep every previous source as fallback.
  try {
    const snapUrl = await getSnapYTVideoUrl(videoId);
    if (snapUrl) return snapUrl;
  } catch (_) {}

  for (const getUrl of DOWNLOAD_APIS) {
    try {
      const res = await axios.get(getUrl(videoId), { timeout: 20000 });
      const dl = res.data?.result?.download?.url
        || res.data?.result?.url
        || res.data?.data?.url
        || res.data?.url
        || res.data?.download_url;
      if (dl) return dl;
    } catch (_) { continue; }
  }

  // Fallback: pipedapi
  try {
    const r = await axios.get(`https://pipedapi.kavin.rocks/streams/${videoId}`, { timeout: 15000 });
    const streams = r.data?.videoStreams || [];
    const best = streams.find(s => s.quality === "360p") || streams[0];
    if (best?.url) return best.url;
  } catch (_) {}

  throw new Error("All download sources failed. Try the song command instead.");
}

module.exports = {
  config: {
    name: "video",
    aliases: ["ytv", "ytvideo"],
    version: "3.0",
    author: "𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 15,
    role: 0,
    shortDescription: { en: "Search & download YouTube videos" },
    longDescription: { en: "Search YouTube by name and download the video. Uses multiple fallback APIs." },
    category: "media",
    guide: { en: "{pn} <video name>\n\nExample: -video Despacito" }
  },

  onStart: async function ({ api, event, args, message }) {
    const { threadID, messageID } = event;

    const query = args.join(" ").trim();
    if (!query) {
      return message.reply(
        `❌ Please provide a video name!\n\n📌 Example: -video Despacito`
      );
    }

    let tempMsg = null;
    try {
      tempMsg = await api.sendMessage(
        `🔍 Searching for: ${query}\n⏳ Please wait...`,
        threadID
      );

      // Search YouTube
      const results = await ytSearch(query);
      const videos = results?.videos || [];
      if (!videos.length) throw new Error("No results found for: " + query);

      const video = videos[0];
      const videoId = video.videoId;

      await api.unsendMessage(tempMsg.messageID).catch(() => {});
      tempMsg = await api.sendMessage(
        `🎬 Found: ${video.title}\n⏱ Duration: ${video.timestamp || "N/A"}\n⬇️ Downloading...`,
        threadID
      );

      const dlUrl = await downloadVideoUrl(videoId);
      const cacheDir = path.join(process.cwd(), "cache");
      await fs.ensureDir(cacheDir);
      const filePath = path.join(cacheDir, `video_${Date.now()}.mp4`);

      const videoStream = await axios.get(dlUrl, {
        responseType: "arraybuffer",
        timeout: 120000,
        headers: { "User-Agent": "Mozilla/5.0" }
      });
      await fs.writeFile(filePath, Buffer.from(videoStream.data));

      if (tempMsg) await api.unsendMessage(tempMsg.messageID).catch(() => {});

      await api.sendMessage(
        {
          body: `━━━━━━━━━━━━━━━━━━\n🎬 VIDEO READY\n━━━━━━━━━━━━━━━━━━\n📖 ${video.title}\n⏱ ${video.timestamp || "N/A"}\n👁 ${video.views?.toLocaleString() || "N/A"} views\n━━━━━━━━━━━━━━━━━━`,
          attachment: fs.createReadStream(filePath)
        },
        threadID,
        async () => { try { await fs.unlink(filePath); } catch (_) {} },
        messageID
      );
    } catch (err) {
      if (tempMsg) await api.unsendMessage(tempMsg.messageID).catch(() => {});
      api.sendMessage(
        `❌ Video download failed!\n━━━━━━━━━━━━━━━\n${err.message}\n\n💡 Try: -song <name> for audio`,
        threadID,
        messageID
      );
    }
  }
};
