'use strict';

const axios = require('axios');

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const OPENROUTER_MODELS = ['openai/gpt-4o-mini'];

const getOpenRouterKey = () => (process.env.OPENROUTER_API_KEY || '').trim();
const getGeminiKey = () => (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();

function toGeminiContents(messages) {
  const system = messages.find(m => m.role === 'system')?.content || '';
  const contents = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
      parts: [{ text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content) }]
    }));
  return { system, contents };
}

async function chat(messages, options = {}) {
  if (!Array.isArray(messages) || !messages.length) {
    throw new Error('AI messages are required.');
  }

  const errors = [];
  const orKey = getOpenRouterKey();
  if (orKey) {
    for (const model of (options.openRouterModels || OPENROUTER_MODELS)) {
      try {
        const response = await axios.post(OPENROUTER_URL, {
          model,
          messages,
          max_tokens: options.maxTokens || 1000,
          temperature: options.temperature ?? 0.7
        }, {
          headers: {
            Authorization: `Bearer ${orKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://github.com/CYBER-SHAKIL/GOAT-BOT-V3-Pro',
            'X-Title': 'GOAT BOT V3 PRO'
          },
          timeout: options.timeout || 15000
        });
        const text = response.data?.choices?.[0]?.message?.content;
        if (typeof text === 'string' && text.trim()) {
          return { text: text.trim(), provider: 'OpenRouter', model };
        }
        errors.push(`OpenRouter ${model}: empty response`);
      } catch (error) {
        const status = error.response?.status;
        const detail = error.response?.data?.error?.message || error.message;
        errors.push(`OpenRouter ${model}${status ? ` (${status})` : ''}: ${String(detail).slice(0, 180)}`);
        // Authentication failures affect the key/account, not the model.
        // Stop trying other OpenRouter models and continue with Gemini.
        if ([401, 402, 403].includes(status)) break;
      }
    }
  }

  const geminiKey = getGeminiKey();
  if (geminiKey) {
    const { system, contents } = toGeminiContents(messages);
    for (const model of (options.geminiModels || GEMINI_MODELS)) {
      try {
        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
            contents,
            generationConfig: {
              maxOutputTokens: options.maxTokens || 1000,
              temperature: options.temperature ?? 0.7
            }
          },
          {
            headers: { 'Content-Type': 'application/json', 'X-goog-api-key': geminiKey },
            timeout: options.timeout || 15000
          }
        );
        const text = response.data?.candidates?.[0]?.content?.parts
          ?.map(part => part.text || '').join('').trim();
        if (text) return { text, provider: 'Gemini', model };
        errors.push(`Gemini ${model}: empty response`);
      } catch (error) {
        const status = error.response?.status;
        const detail = error.response?.data?.error?.message || error.message;
        errors.push(`Gemini ${model}${status ? ` (${status})` : ''}: ${String(detail).slice(0, 180)}`);
        // Only try the secondary Gemini model when the primary model ID is unavailable.
        if (status !== 404) break;
      }
    }
  }

  if (!orKey && !geminiKey) {
    throw new Error('AI_API_KEYS_MISSING: Set OPENROUTER_API_KEY or GEMINI_API_KEY in the hosting environment.');
  }
  const authHint = errors.some(e => /OpenRouter .*\(401\)|OpenRouter .*\(403\)/.test(e))
    ? ' OpenRouter key/account authentication failed; create or replace OPENROUTER_API_KEY in the host environment.'
    : '';
  throw new Error(errors.slice(-4).join(' | ') + authHint || 'All configured AI providers failed.');
}

module.exports = { chat, getOpenRouterKey, getGeminiKey };
