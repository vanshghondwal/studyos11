import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function studyosOfflinePwaPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'studyos-offline-pwa',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const distPath = path.resolve(process.cwd(), outDir);
      if (!fs.existsSync(distPath)) return;

      const assets: string[] = ['./', './index.html'];
      const walk = (dir: string, prefix = '.') => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const rel = `${prefix}/${entry.name}`;
          if (entry.isDirectory()) {
            walk(path.join(dir, entry.name), rel);
          } else if (entry.name !== 'sw.js') {
            assets.push(rel);
          }
        }
      };
      walk(distPath);

      const cacheVersion = `studyos-cache-${Date.now()}`;
      const uniqueAssets = Array.from(new Set(assets));
      const swCode = `const CACHE_NAME = ${JSON.stringify(cacheVersion)};
const PRECACHE_URLS = ${JSON.stringify(uniqueAssets, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html', { ignoreSearch: true }).then((cached) =>
        cached || fetch(request).catch(() => caches.match('./index.html', { ignoreSearch: true }))
      )
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match('./index.html', { ignoreSearch: true }));
    })
  );
});
`;
      fs.writeFileSync(path.join(distPath, 'sw.js'), swCode, 'utf-8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), studyosOfflinePwaPlugin()],
});
