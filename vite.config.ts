import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({command}) => {
  const isBuild = command === 'build';

  return {
    base: isBuild ? './' : '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Inlines compiled CSS and JS directly into dist/index.html (and docs/index.html)
      // so the app works even when double-clicked directly (file://) or served from GitHub Pages
      // without CORS module errors or white screens.
      {
        name: 'inline-standalone-html',
        apply: 'build',
        enforce: 'post',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const indexHtmlPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(indexHtmlPath)) {
            return;
          }

          let html = fs.readFileSync(indexHtmlPath, 'utf-8');

          // Inline all stylesheet <link rel="stylesheet" href="./assets/..."> tags
          html = html.replace(
            /<link\s+[^>]*rel=["']stylesheet["'][^>]*href=["'](?:\.\/|\/)?(assets\/[^"']+\.css)["'][^>]*>/gi,
            (match, relPath: string) => {
              const cssPath = path.resolve(distDir, relPath);
              if (!fs.existsSync(cssPath)) {
                return match;
              }
              const cssContent = fs.readFileSync(cssPath, 'utf-8').replace(/<\/style/gi, '<\\/style');
              return `<style>${cssContent}</style>`;
            },
          );

          // Inline compiled JS script as a classic IIFE script at the end of <body>
          let inlinedScript = '';
          html = html.replace(
            /<script\s+[^>]*src=["'](?:\.\/|\/)?(assets\/[^"']+\.js)["'][^>]*><\/script>/gi,
            (match, relPath: string) => {
              const jsPath = path.resolve(distDir, relPath);
              if (!fs.existsSync(jsPath)) {
                return match;
              }
              const jsContent = fs.readFileSync(jsPath, 'utf-8').replace(/<\/script/gi, '<\\/script');
              inlinedScript = `<script>${jsContent}</script>`;
              return '';
            },
          );

          if (inlinedScript) {
            html = html.replace('</body>', () => `${inlinedScript}\n</body>`);
          }

          fs.writeFileSync(indexHtmlPath, html, 'utf-8');

          // Mirror standalone HTML to docs/index.html for easy one-click GitHub Pages hosting
          const docsDir = path.resolve(__dirname, 'docs');
          fs.mkdirSync(docsDir, {recursive: true});
          fs.writeFileSync(path.resolve(docsDir, 'index.html'), html, 'utf-8');
        },
      },
    ],
    build: {
      assetsInlineLimit: 100000000,
      rollupOptions: {
        output: {
          format: 'iife',
          name: 'MuallimDefteriApp',
          inlineDynamicImports: true,
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
