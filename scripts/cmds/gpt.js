'use strict';
const { chat: askProvider, getOpenRouterKey, getGeminiKey } = require('../../system/AIProvider');

const conversationCache = new Map();
const MAX_HISTORY = 14;
const OPENROUTER_KEY = getOpenRouterKey;
async function chatWithAI(messages) {
  return askProvider(messages, { maxTokens: 900, temperature: 0.75 });
}

