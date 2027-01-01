'use strict';
const axios = require('axios');
function collectUser(info, id) {
  if (!info) return null;
  if (Array.isArray(info)) return info.find(item => String(item?.id || item?.userID || item?.uid || '') === id) || info[0] || null;
  return info[id] || info[Number(id)] || info.user || info;
}
async function getAvatarBuffer(api, uid) {
  const id = String(uid || '').trim();
  if (!/^[0-9]{6,}$/.test(id)) throw new Error('Invalid Facebook user ID');
  const urls = [];
  if (api && typeof api.getUserInfo === 'function') {
    for (const arg of [[id], id]) {
      try {
        const user = collectUser(await api.getUserInfo(arg), id);
        for (const value of [user?.thumbSrc, user?.profileUrl, user?.photoUrl, user?.profilePic, user?.avatar]) {
          if (typeof value === 'string' && value.startsWith('http')) urls.push(value);
        }
        if (urls.length) break;
      } catch (_) {}
    }
  }
  urls.push('https://graph.facebook.com/' + id + '/picture?width=720&height=720', 'https://graph.facebook.com/' + id + '/picture?type=large');
  let lastError;
  for (const url of [...new Set(urls)]) {
    try {
      const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 15000, maxRedirects: 5, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*,*/*;q=0.8' } });
      const buffer = Buffer.from(response.data || []);
      const type = String(response.headers?.['content-type'] || '').toLowerCase();
      const signatureOK = buffer.length > 1000 && ((buffer[0] === 255 && buffer[1] === 216) || (buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71) || (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') || buffer.toString('ascii', 0, 3) === 'GIF');
      if (signatureOK && (!type || type.startsWith('image/'))) return buffer;
      throw new Error('Response was not a supported image');
    } catch (error) { lastError = error; }
  }
  throw new Error('Could not load Facebook profile photo: ' + (lastError?.message || 'No image URL available'));
}
module.exports = { getAvatarBuffer };
