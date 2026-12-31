'use strict';

function normalizeUID(value) {
  if (value == null) return '';
  if (Array.isArray(value)) {
    for (const item of value) {
      const id = normalizeUID(item);
      if (id) return id;
    }
    return '';
  }
  if (typeof value === 'object') {
    for (const key of ['id', 'userID', 'userId', 'uid', 'senderID', 'senderId', 'participantID']) {
      const id = normalizeUID(value[key]);
      if (id) return id;
    }
    return '';
  }
  const uid = String(value).trim();
  return /^\d{6,}$/.test(uid) ? uid : '';
}

function getMentionUIDs(event = {}) {
  const found = new Set();
  const add = value => {
    const id = normalizeUID(value);
    if (id) found.add(id);
  };

  for (const collection of [event.mentions, event.mentionedUsers, event.mentionIDs, event.mentionIds]) {
    if (Array.isArray(collection)) {
      for (const item of collection) add(item);
    } else if (collection && typeof collection === 'object') {
      for (const [key, value] of Object.entries(collection)) {
        add(key);
        add(value);
      }
    } else {
      add(collection);
    }
  }
  return [...found];
}

function getTargetUID(event = {}, args = [], options = {}) {
  const mentions = getMentionUIDs(event);
  if (mentions.length) return mentions[0];

  const replyCandidates = [
    event.messageReply?.senderID,
    event.messageReply?.senderId,
    event.messageReply?.authorID,
    event.messageReply?.authorId,
    event.replyTo?.senderID,
    event.replyTo?.senderId,
    event.replyTo?.authorID,
    event.replyTo?.authorId,
    event.repliedMessage?.senderID,
    event.repliedMessage?.senderId
  ];
  for (const candidate of replyCandidates) {
    const uid = normalizeUID(candidate);
    if (uid) return uid;
  }

  for (const arg of args || []) {
    const matches = String(arg).match(/\b\d{6,}\b/g) || [];
    for (const match of matches) {
      const uid = normalizeUID(match);
      if (uid) return uid;
    }
  }
  return options.allowSelf ? normalizeUID(event.senderID) : '';
}

module.exports = { getTargetUID, getMentionUIDs, normalizeUID };
