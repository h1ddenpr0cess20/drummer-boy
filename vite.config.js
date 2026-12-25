import { defineConfig } from 'vite';

/** One plain script and a plain stylesheet: they load anywhere the page does, a sandboxed frame or a folder on disk included. */
const plain = {
  name: 'plain-tags',
  enforce: 'post',
  transformIndexHtml: { order: 'post', handler: (html, { bundle }) => (bundle ? html.replace('<script type="module" crossorigin', '<script defer').replace('rel="stylesheet" crossorigin', 'rel="stylesheet"') : html) },
};

export default defineConfig({
  base: './',
  plugins: [plain],
  server: { host: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 6000, modulePreload: false, rollupOptions: { output: { format: 'iife', entryFileNames: 'assets/app.js', assetFileNames: 'assets/app[extname]' } } },
});
