'use strict';

const axios = require('axios');

async function getAvatarBuffer(api, uid) {
  const id = String(uid || '').trim();
  if (!/^\\d{6,}$/.test(id)) throw new Error('Invalid Facebook user ID');

  const urls = [];
  try {
    const info = await api.getUserInfo(id);
    const user = info?.[id] || info?.[Number(id)];
    if (user?.thumbSrc) urls.push(user.thumbSrc);
    if (user?.profileUrl) urls.push(user.profileUrl);
  } catch (_) {}

  urls.push(
    `https://graph.facebook.com/${id}/picture?width=720&height=720`,
    `https://graph.facebook.com/${id}/picture?type=large`
  );

  let lastError;
  for (const url of [...new Set(urls)]) {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 15000,
        maxRedirects: 5,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const type = String(response.headers?.['content-type'] || '').toLowerCase();
      const buffer = Buffer.from(response.data);
      if (type.startsWith('image/') && buffer.length > 1000) return buffer;
      throw new Error('Facebook did not return an image');
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`Could not load Facebook profile photo: ${lastError?.message || 'No image URL available'}`);
}

module.exports = { getAvatarBuffer };
