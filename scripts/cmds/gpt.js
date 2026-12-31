'use strict';
const { chat } = require('../../system/AIProvider');
const history = new Map();
const MAX_HISTORY = 12;
module.exports = {
  config: {
    name: 'gpt',
    aliases: ['askgpt', 'ai'],
    version: '2.0',
    author: 'SHAKIL-HOSSEN',
    countDown: 5,
    role: 0,
    shortDescription: { en: 'Chat with AI' },
    longDescription: { en: 'Ask a question using configured AI providers.' },
    category: 'ai',
    guide: { en: '{pn} <your question>' }
  },
  onStart: async function ({ args, event, message }) {
    const prompt = (args || []).join(' ').trim();
    if (!prompt) return message.reply('একটি প্রশ্ন লিখুন। উদাহরণ: -gpt What is AI?');
    const key = String(event.threadID) + ':' + String(event.senderID);
    const messages = history.get(key) || [];
    messages.push({ role: 'user', content: prompt });
    try {
      const result = await chat(messages, { maxTokens: 700, timeout: 20000 });
      messages.push({ role: 'assistant', content: result.text });
      history.set(key, messages.slice(-MAX_HISTORY));
      return message.reply(result.text);
    } catch (error) {
      console.error('[gpt]', error);
      return message.reply('❌ AI উত্তর দিতে পারেনি। API key ও provider status পরীক্ষা করুন।');
    }
  }
};
