'use strict';
const { chat: askProvider } = require('../../system/AIProvider');

// Groq models — fastest free AI available

const history = new Map();

async function askAI(userID, userMsg) {
  const result = await askProvider([
    { role: 'system', content: 'You are CYBER SHAKIL BOT V3, a fast and helpful AI assistant. Reply in the user\'s language.' },
    ...(history.get(userID) || []).slice(-12),
    { role: 'user', content: userMsg }
  ], { maxTokens: 1024, temperature: 0.7 });
  const userHistory = history.get(userID) || [];
  userHistory.push({ role: 'user', content: userMsg }, { role: 'assistant', content: result.text });
  if (userHistory.length > 20) userHistory.splice(0, userHistory.length - 20);
  history.set(userID, userHistory);
  return { text: result.text, label: result.model, provider: result.provider };
}

module.exports = {
  config: {
    name: 'groq',
    aliases: ['llama3', 'fastai', 'lama'],
    version: '1.0',
    author: '𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡',
    countDown: 3,
    role: 0,
    category: 'AI',
    shortDescription: { en: 'Ultra-fast AI (Groq — Llama3 70B)' },
    longDescription: { en: 'Powered by Groq — the fastest AI inference. Uses Llama3 70B. Remembers conversation context per user.' },
    guide: {
      en:
        '{pn} <message>  — chat (ultra-fast)\n' +
        '{pn} clear      — clear history\n\n' +
        'Example: -groq What is black hole?\n\n' +
        'Setup: Get free key at console.groq.com\n' +
        'Add OPENROUTER_API_KEY or GEMINI_API_KEY to your hosting environment'
    }
  },

  onStart: async function ({ message, event, args, commandName }) {
    if (!process.env.OPENROUTER_API_KEY && !process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY)
      return message.reply(
        '🔑 OPENROUTER_API_KEY or GEMINI_API_KEY not set!\n\n' +
        '1. Go to console.groq.com\n' +
        '2. Click "Create API Key"\n' +
        '3. Add OPENROUTER_API_KEY or GEMINI_API_KEY to your hosting environment\n\n' +
        '⚡ Groq is FREE and 10x faster than ChatGPT!'
      );

    if ((args[0] || '').toLowerCase() === 'clear') {
      history.delete(event.senderID);
      return message.reply('🗑️ Groq conversation cleared!');
    }

    const prompt = args.join(' ').trim();
    if (!prompt) return message.reply('⚡ Type a message!\nExample: -groq What is AI?');

    const waiting = await message.reply('⚡ Groq thinking...');

    try {
      const { text, label, provider } = await askAI(event.senderID, prompt);
      message.unsend(waiting.messageID).catch(() => {});
      message.reply(text + `\n\n──────────\n⚡ ${provider} · ${label}`, (err, info) => {
        if (!err && info?.messageID) {
          global.GoatBot.onReply.set(info.messageID, {
            commandName,
            messageID: info.messageID,
            author: event.senderID,
          });
        }
      });
    } catch (e) {
      message.unsend(waiting.messageID).catch(() => {});
      if (e.message === 'NO_KEY')
        return message.reply('❌ OPENROUTER_API_KEY or GEMINI_API_KEY missing! Add it to Replit Secrets.');
      message.reply(`❌ Groq Error: ${e.message.slice(0, 100)}`);
    }
  },

  onReply: async function ({ Reply, message, event, commandName }) {
    if (event.senderID !== Reply.author) return;
    if (!process.env.OPENROUTER_API_KEY && !process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) return message.reply('❌ OPENROUTER_API_KEY or GEMINI_API_KEY missing!');

    const prompt = event.body?.trim();
    if (!prompt) return;

    const waiting = await message.reply('⚡ Groq thinking...');
    try {
      const { text, label, provider } = await askAI(event.senderID, prompt);
      message.unsend(waiting.messageID).catch(() => {});
      message.reply(text + `\n\n──────────\n⚡ ${provider} · ${label}`, (err, info) => {
        if (!err && info?.messageID) {
          global.GoatBot.onReply.set(info.messageID, {
            commandName,
            messageID: info.messageID,
            author: event.senderID,
          });
        }
      });
    } catch (e) {
      message.unsend(waiting.messageID).catch(() => {});
      message.reply(`❌ Groq Error: ${e.message.slice(0, 100)}`);
    }
  }
};
