'use strict';

const axios = require('axios');
const { Jimp } = require('jimp');

function getUserRecord(info, id) {
  if (!info) return null;
  if (Array.isArray(info)) return info.find(item => String(item?.id || item?.userID || item?.uid || '') === id) || info[0] || null;
  return info[id] || info[Number(id)] || info.user || null;
}

function addImageUrl(urls, value) {
  if (typeof value === 'string' && /^https?:\/\//i.test(value.trim())) urls.push(value.trim());
}

async function getAvatarBuffer(api, uid) {
  const id = String(uid || '').trim();
  if (!/^[0-9]{6,}$/.test(id)) throw new Error('Invalid Facebook user ID');

  const urls = [];
  if (api && typeof api.getUserInfo === 'function') {
    try {
      const user = getUserRecord(await api.getUserInfo([id]), id);
      addImageUrl(urls, user?.thumbSrc);
      addImageUrl(urls, user?.profileUrl);
      addImageUrl(urls, user?.photoUrl);
      addImageUrl(urls, user?.profilePic);
      addImageUrl(urls, user?.avatar);
    } catch (error) {
      console.warn('[FacebookMedia] getUserInfo failed:', error.message);
    }
  }

  urls.push(
    'https://graph.facebook.com/' + id + '/picture?width=720&height=720',
    'https://graph.facebook.com/' + id + '/picture?type=large'
  );

  let lastError;
  for (const url of [...new Set(urls)]) {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 15000,
        maxRedirects: 8,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const source = Buffer.from(response.data || []);
      if (source.length < 1000) throw new Error('Image response is empty or too small');
      const image = await Jimp.read(source);
      const png = await image.getBuffer('image/png');
      if (!png || png.length < 1000) throw new Error('Could not convert profile photo to PNG');
      return png;
    } catch (error) {
      lastError = error;
      console.warn('[FacebookMedia] Avatar source failed:', error.message);
    }
  }
  throw new Error('Could not load profile photo for UID ' + id + ': ' + (lastError?.message || 'No usable photo URL'));
}

module.exports = { getAvatarBuffer };
