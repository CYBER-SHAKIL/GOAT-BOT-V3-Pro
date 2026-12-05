'use strict';

const axios = require('axios');
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const GEMINI_MODELS = ['gemini-2.5-flash-lite', 'gemini-2.5-flash'];
const OPENROUTER_MODELS = ['openai/gpt-4o-mini'];

const getOpenRouterKey = () => (process.env.OPENROUTER_API_KEY || '').trim();
const getGeminiKey = () => (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();

function toGeminiContents(messages) {
  const system = messages.find(m => m.role === 'system')?.content || '';
  const contents = messages.filter(m => m.role !== 'system').map(m => ({
    role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
    parts: [{ text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content) }]
  }));
  return { system, contents };
}
function detail(error) {
  return { status: error.response?.status, message: String(error.response?.data?.error?.message || error.message || 'Unknown error').replace(/\s+/g, ' ').slice(0, 200) };
}
async function askGemini(messages, key, options, errors) {
  if (!key) return null;
  const { system, contents } = toGeminiContents(messages);
  for (const model of (options.geminiModels || GEMINI_MODELS)) {
    try {
      const generationConfig = { maxOutputTokens: options.maxTokens || 180 };
      if (!model.startsWith('gemini-3.')) generationConfig.temperature = options.temperature ?? 0.7;
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        { ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}), contents, generationConfig },
        { headers: { 'Content-Type': 'application/json', 'X-goog-api-key': key }, timeout: options.timeout || 10000 }
      );
      const text = response.data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
      if (text) return { text, provider: 'Gemini', model };
      errors.push(`Gemini ${model}: empty response`);
    } catch (error) {
      const e = detail(error);
      errors.push(`Gemini ${model}${e.status ? ` (${e.status})` : ''}: ${e.message}`);
      if ([401, 403].includes(e.status)) break;
    }
  }
  return null;
}
async function askOpenRouter(messages, key, options, errors) {
  if (!key) return null;
  for (const model of (options.openRouterModels || OPENROUTER_MODELS)) {
    try {
      const response = await axios.post(OPENROUTER_URL, {
        model, messages, max_tokens: options.maxTokens || 180,
        temperature: options.temperature ?? 0.7
      }, {
        headers: {
          Authorization: `Bearer ${key}`, 'Content-Type': 'application/json',
          'HTTP-Referer': 'https://github.com/CYBER-SHAKIL/GOAT-BOT-V3-Pro',
          'X-Title': 'GOAT BOT V3 PRO'
        },
        timeout: options.timeout || 9000
      });
      const text = response.data?.choices?.[0]?.message?.content;
      if (typeof text === 'string' && text.trim()) return { text: text.trim(), provider: 'OpenRouter', model };
      errors.push(`OpenRouter ${model}: empty response`);
    } catch (error) {
      const e = detail(error);
      errors.push(`OpenRouter ${model}${e.status ? ` (${e.status})` : ''}: ${e.message}`);
    }
  }
  return null;
}
async function chat(messages, options = {}) {
  if (!Array.isArray(messages) || !messages.length) throw new Error('AI messages are required.');
  const orKey = getOpenRouterKey();
  const geminiKey = getGeminiKey();
  if (!orKey && !geminiKey) {
    throw new Error('AI_API_KEYS_MISSING: Runtime-এ OPENROUTER_API_KEY বা GEMINI_API_KEY পাওয়া যায়নি। Render Environment Variables save করে service redeploy করো।');
  }
  const errors = [];
  // Chat-style Bot/Baby requests prefer the fast Gemini Flash-Lite model.
  const first = options.preferGemini
    ? await askGemini(messages, geminiKey, options, errors)
    : await askOpenRouter(messages, orKey, options, errors);
  if (first) return first;
  const second = options.preferGemini
    ? await askOpenRouter(messages, orKey, options, errors)
    : await askGemini(messages, geminiKey, options, errors);
  if (second) return second;
  throw new Error(errors.slice(-4).join(' | ') || 'Configured AI providers did not return a response.');
}
module.exports = { chat, getOpenRouterKey, getGeminiKey };
