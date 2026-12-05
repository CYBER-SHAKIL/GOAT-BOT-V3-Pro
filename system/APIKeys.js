'use strict';

// Centralized runtime API-key access. Never store real keys in source control.
const ENV = Object.freeze({
  GEMINI: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
  OPENROUTER: ['OPENROUTER_API_KEY'],
  OPENAI: ['OPENAI_API_KEY'],
  ANTHROPIC: ['ANTHROPIC_API_KEY'],
  GROQ: ['GROQ_API_KEY']
});

function getKey(provider) {
  const names = ENV[String(provider || '').toUpperCase()] || [];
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
