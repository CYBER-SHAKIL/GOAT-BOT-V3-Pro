'use strict';

function normalizeUID(value) {
  if (value == null) return '';
  if (typeof value === 'object') {
    return normalizeUID(value.id || value.userID || value.uid || value.senderID);
  }
  const uid = String(value).trim();
  return /^\d{6,}$/.test(uid) ? uid : '';
}

// Explicit mentions take priority over a quoted/replied-to message.
// If there is no mention, use reply, then a numeric UID argument.
function getTargetUID(event = {}, args = [], options = {}) {
  const mentions = event.mentions && typeof event.mentions === 'object'
    ? Object.keys(event.mentions) : [];
  // Some FCA versions expose mention metadata under different event fields.
  const extraMentionIDs = [event.mentions, event.mentionedUsers, event.mentionIDs];
  for (const collection of extraMentionIDs) {
    if (Array.isArray(collection)) mentions.push(...collection);
    else if (collection && typeof collection === 'object') mentions.push(...Object.keys(collection));
  }
  for (const id of mentions) {
    const uid = normalizeUID(id);
    if (uid) return uid;
  }

  const replyUID = normalizeUID(event.messageReply?.senderID);
  if (replyUID) return replyUID;

  for (const arg of args || []) {
    const matches = String(arg).match(/\b\d{6,}\b/g) || [];
    for (const match of matches) {
      const uid = normalizeUID(match);
      if (uid) return uid;
    }
  }

  return options.allowSelf ? normalizeUID(event.senderID) : '';
}

module.exports = { getTargetUID, normalizeUID };
