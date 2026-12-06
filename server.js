const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;

app.disable('x-powered-by');

// Prevent serving server/project metadata files directly
app.use((req, res, next) => {
  const blocked = ['/server.js', '/package.json', '/package-lock.json', '/metadata.json'];
  if (blocked.includes(req.path)) {
    return res.status(404).send('Not found');
  }
  next();
});

// Canonicalize any uppercase/lowercase variation of /N-tropy or /ntropy to /N-tropy/
app.use((req, res, next) => {
  const match = req.path.match(/^\/(n-?tropy)(\/.*)?$/i);
  if (match && (match[1] !== 'N-tropy' || !match[2])) {
    const rest = match[2] || '/';
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    return res.redirect(301, `/N-tropy${rest}${qs}`);
  }
  const mazeMatch = req.path.match(/^\/mazevision(\/.*)?$/i);
  if (mazeMatch) {
    const rest = mazeMatch[1] || '/';
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    return res.redirect(302, `/cognivision/mazevision${rest}${qs}`);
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
