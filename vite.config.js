import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';

// For machines, on the dev server: the same answers vercel.json gives after upload
// (markdown types, Accept: text/markdown on the human pages, the no-JS mirror, noindex everywhere)
function forMachines() {
  const pub = resolve(__dirname, 'public');
  const send = (res, file, type) => {
    res.setHeader('Content-Type', type);
    res.setHeader('Vary', 'Accept');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.end(readFileSync(file));
  };
  return {
    name: 'for-machines',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url || '/').split('?')[0];
        res.setHeader('X-Robots-Tag', 'noindex');
        const human = url === '/' || url === '/a/' || url === '/b/' || url === '/a' || url === '/b';
        if (human && /text\/markdown/.test(req.headers.accept || '')) return send(res, resolve(pub, 'index.md'), 'text/markdown; charset=utf-8');
        if (human) { res.setHeader('Vary', 'Accept'); res.setHeader('Link', '</index.md>; rel="alternate"; type="text/markdown"'); }
        if (url === '/llms.txt') return send(res, resolve(pub, 'llms.txt'), 'text/plain; charset=utf-8');
        if (url.endsWith('.md') && existsSync(resolve(pub, '.' + url))) return send(res, resolve(pub, '.' + url), 'text/markdown; charset=utf-8');
        if (url === '/for-llms' || url === '/for-llms/') return send(res, resolve(pub, 'for-llms/index.html'), 'text/html; charset=utf-8');
        next();
      });
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [forMachines()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        a: resolve(__dirname, 'a/index.html'),
        b: resolve(__dirname, 'b/index.html'),
      },
    },
  },
});
