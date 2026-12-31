'use strict';

const axios = require('axios');

function isImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 1000) return false;
  return (buffer[0] === 0xFF && buffer[1] === 0xD8) ||
    (buffer[0] === 0x89 && buffer.toString('ascii', 1, 4) === 'PNG') ||
    (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') ||
    buffer.toString('ascii', 0, 3) === 'GIF';
}

async function getAvatarBuffer(api, uid) {
  const id = String(uid || '').trim();
  if (!/^\\d{6,}$/.test(id)) throw new Error('Invalid Facebook user ID');
  const urls = [];
  if (api && typeof api.getUserInfo === 'function') {
    for (const arg of [id, [id]]) {
      try {
        const info = await api.getUserInfo(arg);
        const user = info?.[id] || info?.[Number(id)];
        if (user?.thumbSrc) urls.push(user.thumbSrc);
        if (user?.profileUrl) urls.push(user.profileUrl);
      } catch (_) {}
    }
  }
  urls.push(
    `https://graph.facebook.com/${id}/picture?width=720&height=720&type=large`,
    `https://graph.facebook.com/${id}/picture?type=large`
  );
  let lastError;
  for (const url of [...new Set(urls.filter(Boolean))]) {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer', timeout: 18000, maxRedirects: 8,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8' }
      });
      const buffer = Buffer.from(response.data);
      if (isImage(buffer)) return buffer;
      throw new Error('Response was not a valid image');
    } catch (error) { lastError = error; }
  }
  throw new Error(`Could not load Facebook profile photo: ${lastError?.message || 'No image URL available'}`);
}

module.exports = { getAvatarBuffer };
