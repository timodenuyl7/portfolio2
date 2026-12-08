const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use((req, res, next) => {
  const groupieMatch = req.path.match(/^\/groupiecooked(\/.*)?$/i);
  if (groupieMatch && !req.path.startsWith('/GroupieCooked/')) {
    const rest = groupieMatch[1] || '/';
    const suffix = rest.startsWith('/') ? rest : `/${rest}`;
    const queryIndex = req.originalUrl.indexOf('?');
    const query = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : '';
    return res.redirect(301, `/GroupieCooked${suffix}${query}`);
  }

  const clickerMatch = req.path.match(/^\/astarte-?bier-?(?:clicker|kliker|klikker)(\/.*)?$/i);
  if (clickerMatch && !req.path.startsWith('/AstarteBierClicker/')) {
    const rest = clickerMatch[1] || '/';
    const suffix = rest.startsWith('/') ? rest : `/${rest}`;
    const queryIndex = req.originalUrl.indexOf('?');
    const query = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : '';
    return res.redirect(301, `/AstarteBierClicker${suffix}${query}`);
  }
  next();
});

app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Static server listening on http://${HOST}:${PORT}`);
});
