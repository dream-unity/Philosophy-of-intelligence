const express = require('express');
const path = require('path');
const { createTtsService, validateTtsInput } = require('./server-tts.js');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;
const ttsService = createTtsService();

app.disable('x-powered-by');

// Prevent serving server/project metadata and env files directly
app.use((req, res, next) => {
  const blocked = [
    '/server.js',
    '/server-tts.js',
    '/package.json',
    '/package-lock.json',
    '/metadata.json',
    '/.env',
    '/.env.example'
  ];
  if (blocked.includes(req.path)) {
    return res.status(404).send('Not found');
  }
  next();
});

app.get('/api/tts/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    available: ttsService.isAvailable(),
    voices: ttsService.voices.map(v => ({ id: v.id, label: v.label }))
  });
});

app.post('/api/tts', express.json({ limit: '8kb' }), async (req, res) => {
  const validated = validateTtsInput(req.body);
  if (!validated.ok) {
    return res.status(400).json({ error: validated.error });
  }
  try {
    const result = await ttsService.synthesize({
      text: validated.text,
      voiceName: validated.voiceName,
      phase: validated.phase,
      clientKey: req.ip || 'local'
    });
    if (!result.ok) {
      return res.status(result.status || 503).json({ error: result.error });
    }
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('X-TTS-Cache', result.cached ? 'hit' : 'miss');
    return res.status(200).send(result.buffer);
  } catch (err) {
    const status = Number(err && err.status);
    if (status === 429) {
      return res.status(429).json({ error: 'Voice quota reached briefly; using device voice.' });
    }
    if (status === 400 || status === 403) {
      return res.status(502).json({ error: 'Studio voice could not authenticate; check Settings > Secrets.' });
    }
    return res.status(502).json({ error: 'Studio voice temporarily unavailable.' });
  }
});

// Canonicalize any uppercase/lowercase variation of /N-tropy or /ntropy to /N-tropy/
app.use((req, res, next) => {
  const match = req.path.match(/^\/(n-?tropy)(\/.*)?$/i);
  if (match && (match[1] !== 'N-tropy' || !match[2])) {
    const rest = match[2] || '/';
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    return res.redirect(301, `/N-tropy${rest}${qs}`);
  }
  next();
});

// Open the Self of Loci breath metronome directly at root (keep /index.html and all other apps reachable)
app.get('/', (req, res) => {
  res.redirect(302, '/self-of-loci/');
});

app.use(
  express.static(ROOT_DIR, {
    index: 'index.html',
    dotfiles: 'ignore',
    etag: true,
    setHeaders(res, filePath) {
      if (filePath.endsWith('manifest.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
      } else if (path.basename(filePath) === 'sw.js') {
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Service-Worker-Allowed', '/');
      } else if (/\.(?:html|js|mjs|css)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
