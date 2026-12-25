import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** One plain script, and the styles in the page itself: it loads in a sandboxed frame or off a disk, and is black from the first moment. */
const plain = {
  name: 'plain-tags',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) => (bundle ? html.replace('<script type="module" crossorigin', '<script defer') : html)
      .replace('<!-- styles -->', () => `<style>\n${readFileSync(new URL('./src/style.css', import.meta.url), 'utf8')}</style>`),
  },
};

export default defineConfig({
  base: './',
  plugins: [plain],
  server: { host: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 6000, modulePreload: false, rollupOptions: { output: { format: 'iife', entryFileNames: 'assets/app.js', assetFileNames: 'assets/app[extname]' } } },
});
