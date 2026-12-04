import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, Plugin } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const radarProxyPlugin = (): Plugin => ({
  name: 'radar-proxy-plugin',
  configureServer(server) {
    server.middlewares.use('/api/radar', async (_req, res) => {
      try {
        const response = await fetch('https://api.rainviewer.com/public/weather-maps.json', {
          headers: { 'User-Agent': 'WeatherSpectrumApp/1.0' }
        });
        if (response.ok) {
          const data = await response.text();
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(data);
          return;
        }
      } catch (e) {
        console.warn('Server radar proxy fallback:', e);
      }
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.end(JSON.stringify({
        radar: { past: [{ path: '/v2/radar/nowcast_sample', time: Math.floor(Date.now() / 1000) }] }
      }));
    });
  }
});

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), radarProxyPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/leaflet')) {
              return 'vendor-leaflet';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'vendor-react';
            }
          }
        }
      }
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
