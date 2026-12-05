'use strict';
const { chat: askProvider, getOpenRouterKey, getGeminiKey } = require('../../system/AIProvider');

// Priority order: premium → free fallbacks

const conversations = new Map();

async function askAI(messages) {
  return askProvider(messages, { maxTokens: 1000, temperature: 0.7 });
}

module.exports = {
  config: {
    name:     'ai',
    aliases:  ['copilot', 'cyberai', 'ask', 'chat'],
    version:  '3.0',
    author:   '𝗦𝗛𝗔𝗞𝗜𝗟-𝗛𝗢𝗦𝗦𝗘𝗡',
    countDown: 5,
    role:     0,
    shortDescription: { en: 'Chat with AI (OpenRouter / Gemini)' },
    longDescription:  { en: 'Multi-model AI — GPT-4.1, Claude Sonnet, Llama3, Gemini. Remembers conversation context. Falls back through free models automatically.' },
    category: 'AI',
    guide: {
      en:
        '{pn} <message>   — chat with AI\n' +
        '{pn} clear       — clear conversation\n' +
        '{pn} history     — show last 5 messages\n\n' +
        'Example: -ai What is the capital of Bangladesh?'
    }
  },

  langs: {
    en: {
      noInput:   '💬 Type a message!\n\nExample: -ai What is Bangladesh?',
      thinking:  '💭 Thinking...',
      noKey:     '🔑 No AI key configured! Set OPENROUTER_API_KEY or GEMINI_API_KEY.',
      error:     '❌ AI Error: %1',
      cleared:   '🗑️ Conversation history cleared!',
      noHistory: 'No conversation history yet.',
    }
  },

  onStart: async function ({ message, args, getLang, event }) {
    if (!getOpenRouterKey() && !getGeminiKey())
      return message.reply(getLang('noKey'));

    const key = `${event.threadID}_${event.senderID}`;
    const sub = (args[0] || '').toLowerCase();

    if (sub === 'clear') {
      conversations.delete(key);
      return message.reply(getLang('cleared'));
    }

    if (sub === 'history') {
      const hist = conversations.get(key) || [];
      if (!hist.length) return message.reply(getLang('noHistory'));
      const preview = hist.slice(-10).map(m =>
        `${m.role === 'user' ? '👤' : '🤖'}: ${m.content.slice(0, 100)}${m.content.length > 100 ? '...' : ''}`
      ).join('\n\n');
      return message.reply(`📜 Conversation History:\n\n${preview}`);
    }

    const input = args.join(' ').trim();
    if (!input) return message.reply(getLang('noInput'));

    await message.reply(getLang('thinking'));

    const systemMsg = {
      role: 'system',
      content: 'You are CYBER SHAKIL BOT V3, a helpful and friendly AI assistant created by MD SHAKIL HOSSEN (CYBER SHAKIL) from Bangladesh. Answer concisely and helpfully.'
    };

    const hist = conversations.get(key) || [];
    hist.push({ role: 'user', content: input });
    if (hist.length > 20) hist.splice(0, hist.length - 20);

    try {
      const { text, model, provider } = await askAI([systemMsg, ...hist]);
      hist.push({ role: 'assistant', content: text });
      conversations.set(key, hist);

      const modelShort = model.split('/').pop().replace(/:free$/, ' ✦free');
      return message.reply(`${text}\n\n──────────\n🤖 ${provider} · ${modelShort}`);
    } catch (err) {
      return message.reply(getLang('error', err.message));
    }
  }
};
