'use strict';

// Single runtime source for provider credentials. Values stay in private environment variables.
const ENV = Object.freeze({
  GEMINI: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
  OPENROUTER: ['OPENROUTER_API_KEY'],
  OPENAI: ['OPENAI_API_KEY'],
  ANTHROPIC: ['ANTHROPIC_API_KEY'],
  GROQ: ['GROQ_API_KEY'],
  DEEPSEEK: ['DEEPSEEK_API_KEY'],
  GROK: ['GROK_API_KEY'],
  WEATHER: ['WEATHER_API_KEY']
});

function getKey(providerOrEnvName) {
  const requested = String(providerOrEnvName || '').trim().toUpperCase();
  const names = ENV[requested] || [requested];
  for (const name of names) {
    const value = String(process.env[name] || '').trim();
    if (value) return value;
  }
  return '';
}

function hasKey(provider) {
  return Boolean(getKey(provider));
}

module.exports = { getKey, hasKey, ENV };
