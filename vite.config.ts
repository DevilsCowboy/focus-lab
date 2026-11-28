import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? listFiles(full) : [full]
  })
}

/** Precache the built app so a home-screen install opens with no network. */
function offlineShell(): Plugin {
  let base = '/focus-lab/'
  let outDir = 'dist'
  let root = process.cwd()
  return {
    name: 'focus-lab-offline-shell',
    apply: 'build',
    configResolved(config) {
      base = config.base
      outDir = config.build.outDir
      root = config.root
    },
    closeBundle() {
      const dist = resolve(root, outDir)
      const urls = listFiles(dist)
        .filter((file) => !file.endsWith(`${join('dist', 'sw.js')}`) && !file.endsWith('sw.js'))
        .map((file) => base + relative(dist, file).split('\\').join('/'))
      const version = Date.now().toString(36)
      const source = `const CACHE = 'focus-lab-${version}'
const ASSETS = ${JSON.stringify(urls)}
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached
      return fetch(event.request).then((response) => {
        const copy = response.clone()
        caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {})
        return response
      }).catch(() => caches.match(${JSON.stringify(base + 'index.html')}))
    }),
  )
})
`
      writeFileSync(join(dist, 'sw.js'), source)
    },
  }
}

export default defineConfig({
  base: '/focus-lab/',
  plugins: [offlineShell()],
  server: {
    host: '0.0.0.0',
    port: 4178,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4189,
    strictPort: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
