'use strict';

const axios = require('axios');

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
// Fast, low-latency models first; the second model is a fallback.
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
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

function errorDetail(error) {
  const status = error.response?.status;
  const detail = error.response?.data?.error?.message || error.message || 'Unknown provider error';
  return { status, detail: String(detail).replace(/\s+/g, ' ').slice(0, 220) };
}

async function chat(messages, options = {}) {
  if (!Array.isArray(messages) || !messages.length) throw new Error('AI messages are required.');

  const errors = [];
  const timeout = options.timeout || 9000;
  const orKey = getOpenRouterKey();

  if (orKey) {
    for (const model of (options.openRouterModels || OPENROUTER_MODELS)) {
      try {
        const response = await axios.post(OPENROUTER_URL, {
          model, messages,
          max_tokens: options.maxTokens || 220,
          temperature: options.temperature ?? 0.7
        }, {
          headers: {
            Authorization: `Bearer ${orKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://github.com/CYBER-SHAKIL/GOAT-BOT-V3-Pro',
            'X-Title': 'GOAT BOT V3 PRO'
          },
          timeout
        });
        const text = response.data?.choices?.[0]?.message?.content;
        if (typeof text === 'string' && text.trim()) return { text: text.trim(), provider: 'OpenRouter', model };
        errors.push(`OpenRouter ${model}: empty response`);
      } catch (error) {
        const { status, detail } = errorDetail(error);
        errors.push(`OpenRouter ${model}${status ? ` (${status})` : ''}: ${detail}`);
        // Do not stop here: a valid Gemini key can still answer if OpenRouter is
        // out of credit, rate-limited, or the selected model is unavailable.
      }
    }
  }

  const geminiKey = getGeminiKey();
  if (geminiKey) {
    const { system, contents } = toGeminiContents(messages);
    for (const model of (options.geminiModels || GEMINI_MODELS)) {
      try {
        const generationConfig = { maxOutputTokens: options.maxTokens || 220 };
        // Gemini 3.x Flash models use their default sampling settings.
        if (!model.startsWith('gemini-3.')) generationConfig.temperature = options.temperature ?? 0.7;
        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
            contents,
            generationConfig
          },
          {
            headers: { 'Content-Type': 'application/json', 'X-goog-api-key': geminiKey },
            timeout
          }
        );
        const text = response.data?.candidates?.[0]?.content?.parts
          ?.map(part => part.text || '').join('').trim();
        if (text) return { text, provider: 'Gemini', model };
        errors.push(`Gemini ${model}: empty response`);
      } catch (error) {
        const { status, detail } = errorDetail(error);
        errors.push(`Gemini ${model}${status ? ` (${status})` : ''}: ${detail}`);
        // Try the backup model for model-specific, quota, or transient failures.
        if ([401, 403].includes(status)) break;
      }
    }
  }

  if (!orKey && !geminiKey) {
    throw new Error('AI_API_KEYS_MISSING: Runtime-এ OPENROUTER_API_KEY বা GEMINI_API_KEY পাওয়া যায়নি। Render-এর Environment Variables save করে service redeploy করো।');
  }
  throw new Error(errors.slice(-4).join(' | ') || 'Configured AI providers did not return a response.');
}

module.exports = { chat, getOpenRouterKey, getGeminiKey };
