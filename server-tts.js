'use strict';

const { GoogleGenAI } = require('@google/genai');

const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const ALLOWED_VOICES = Object.freeze(['Kore', 'Zephyr', 'Charon', 'Puck']);
const DEFAULT_VOICE = 'Kore';
const MAX_TEXT_LENGTH = 220;
const MAX_CACHE_ENTRIES = 300;
const RATE_WINDOW_MS = 60_000;
const MAX_UNCACHED_PER_WINDOW = 60;

const VOICE_PROFILES = Object.freeze({
  Kore: {
    id: 'Kore',
    label: 'Kore — Warm & serene',
    styleBase: 'Warm, velvet-smooth meditation teacher speaking softly, calmly, and unhurriedly with gentle resonance and natural stillness'
  },
  Zephyr: {
    id: 'Zephyr',
    label: 'Zephyr — Soft & luminous',
    styleBase: 'Soft, airy, luminous meditation guide speaking gently and peacefully with delicate clarity and calm breath'
  },
  Charon: {
    id: 'Charon',
    label: 'Charon — Deep & grounded',
    styleBase: 'Deep, grounded, reassuring meditation teacher speaking warmly and unhurriedly with quiet steadiness'
  },
  Puck: {
    id: 'Puck',
    label: 'Puck — Gentle & tender',
    styleBase: 'Gentle, tender, soothing mindfulness voice speaking softly and intimately with calm presence'
  }
});

function sanitizeTtsText(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function validateTtsInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Invalid TTS request payload.' };
  }
  const text = sanitizeTtsText(body.text);
  if (!text) {
    return { ok: false, error: 'Text is required.' };
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return { ok: false, error: `Text must be ${MAX_TEXT_LENGTH} characters or fewer.` };
  }
  const voiceName = ALLOWED_VOICES.includes(body.voice) ? body.voice : DEFAULT_VOICE;
  const phase = body.phase === 'inhale' || body.phase === 'exhale' ? body.phase : 'neutral';
  return { ok: true, text, voiceName, phase };
}

function buildStylePrompt(voiceName, phase) {
  const profile = VOICE_PROFILES[voiceName] || VOICE_PROFILES[DEFAULT_VOICE];
  if (phase === 'inhale') {
    return `${profile.styleBase}, with a gently opening, spacious inhale cadence — never robotic or rushed.`;
  }
  if (phase === 'exhale') {
    return `${profile.styleBase}, with a softly settling, releasing exhale cadence — never robotic or rushed.`;
  }
  return `${profile.styleBase} — never robotic or rushed.`;
}

function createTtsService(options) {
  const cfg = options || {};
  const cache = new Map();
  const inflight = new Map();
  const rateBuckets = new Map();
  let client = cfg.client || null;

  function getApiKey() {
    if (typeof cfg.apiKey === 'string') return cfg.apiKey;
    return process.env.GEMINI_API_KEY || '';
  }

  function getClient() {
    if (client) return client;
    const apiKey = getApiKey();
    if (!apiKey) return null;
    // speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
    client = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
    return client;
  }

  function checkRateLimit(clientKey, nowMs) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const key = String(clientKey || 'local').slice(0, 80);
    const recent = (rateBuckets.get(key) || []).filter(ts => now - ts < RATE_WINDOW_MS);
    if (recent.length >= MAX_UNCACHED_PER_WINDOW) {
      rateBuckets.set(key, recent);
      return false;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    if (rateBuckets.size > 500) {
      for (const [k, list] of rateBuckets) {
        if (!list.some(ts => now - ts < RATE_WINDOW_MS)) rateBuckets.delete(k);
      }
    }
    return true;
  }

  function cacheGet(cacheKey) {
    if (!cache.has(cacheKey)) return null;
    const val = cache.get(cacheKey);
    cache.delete(cacheKey);
    cache.set(cacheKey, val);
    return val;
  }

  function cacheSet(cacheKey, buffer) {
    if (cache.has(cacheKey)) cache.delete(cacheKey);
    cache.set(cacheKey, buffer);
    while (cache.size > MAX_CACHE_ENTRIES) {
      const oldest = cache.keys().next().value;
      cache.delete(oldest);
    }
  }

  async function synthesize({ text, voiceName, phase, clientKey }) {
    const cacheKey = `${voiceName}|${phase}|${text}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      return { ok: true, buffer: cached, cached: true };
    }

    const ai = getClient();
    if (!ai) {
      return { ok: false, status: 503, error: 'Studio voice service is not configured.' };
    }

    if (inflight.has(cacheKey)) {
      const buffer = await inflight.get(cacheKey);
      return { ok: true, buffer, cached: true };
    }

    if (!checkRateLimit(clientKey)) {
      return { ok: false, status: 429, error: 'Too many voice requests; please pause a moment.' };
    }

    const style = buildStylePrompt(voiceName, phase);
    const promise = (async () => {
      const response = await ai.models.generateContent({
        model: TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: { style }
              }
            ]
          }
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName }
            }
          }
        }
      });

      const parts = response?.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find(p => p && p.inlineData && p.inlineData.data);
      const base64Audio = audioPart?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('Empty audio payload from Gemini TTS.');
      }
      const wavBuffer = Buffer.from(base64Audio, 'base64');
      cacheSet(cacheKey, wavBuffer);
      return wavBuffer;
    })();

    inflight.set(cacheKey, promise);
    try {
      const buffer = await promise;
      return { ok: true, buffer, cached: false };
    } finally {
      inflight.delete(cacheKey);
    }
  }

  function isAvailable() {
    return Boolean(client || getApiKey());
  }

  return {
    synthesize,
    isAvailable,
    voices: ALLOWED_VOICES.map(id => VOICE_PROFILES[id])
  };
}

module.exports = {
  TTS_MODEL,
  ALLOWED_VOICES,
  DEFAULT_VOICE,
  VOICE_PROFILES,
  sanitizeTtsText,
  validateTtsInput,
  buildStylePrompt,
  createTtsService
};
