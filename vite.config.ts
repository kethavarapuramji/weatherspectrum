import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { defineConfig, Plugin } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOCAL_CF_ENDPOINTS: Record<string, string> = {
  '/api/weather': 'weather.js',
  '/api/cyclones': 'cyclones.js',
  '/api/aqi': 'aqi.js',
  '/api/radar': 'radar.js',
};

function attachLocalApiMiddlewares(server: any) {
  server.middlewares.use(async (req: any, res: any, next: any) => {
    const urlPath = (req.url || '').split('?')[0];
    const fnFile = LOCAL_CF_ENDPOINTS[urlPath];
    if (!fnFile) return next();

    try {
      const fnUrl = pathToFileURL(path.resolve(__dirname, 'functions/api', fnFile)).href;
      const mod = await import(`${fnUrl}?t=${Date.now()}`);
      const fullUrl = `http://${req.headers?.host || 'localhost:3000'}${req.url}`;
      const request = new Request(fullUrl, { method: req.method || 'GET' });
      const response: Response = await mod.onRequest({ request, env: process.env });
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(await response.text());
    } catch (err: any) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err?.message || 'Local API handler error', unavailable: true }));
    }
  });
}

const radarProxyPlugin = (): Plugin => ({
  name: 'radar-proxy-plugin',
  configureServer(server) {
    attachLocalApiMiddlewares(server);
  },
  configurePreviewServer(server) {
    attachLocalApiMiddlewares(server);
  },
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
