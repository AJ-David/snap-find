import { resolve } from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const geminiKey = env.VITE_GEMINI_API_KEY || env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';

  return {
    root: '.',
    publicDir: 'public',
    define: {
      'import.meta.env.VITE_GEMINI_API_KEY': JSON.stringify(geminiKey)
    },
    server: {
      port: 3000,
      open: false
    },
    build: {
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          results: resolve(__dirname, 'results.html'),
          product: resolve(__dirname, 'product.html'),
          order: resolve(__dirname, 'order.html')
        }
      }
    }
  };
});
