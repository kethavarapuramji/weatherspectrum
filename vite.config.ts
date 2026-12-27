import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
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
  '/api/metar': 'metar.js',
  '/api/verification': 'verification.js',
};

function attachLocalApiMiddlewares(server: any) {
  server.middlewares.use(async (req: any, res: any, next: any) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath.startsWith('/assets/')) {
      const assetPath = path.resolve(__dirname, 'dist', urlPath.replace(/^\/+/, ''));
      if (fs.existsSync(assetPath) && fs.statSync(assetPath).isFile()) {
        const ext = path.extname(assetPath).toLowerCase();
        const mime = ext === '.css' ? 'text/css; charset=utf-8' : ext === '.js' ? 'application/javascript; charset=utf-8' : 'application/octet-stream';
        res.statusCode = 200;
        res.setHeader('Content-Type', mime);
        res.end(fs.readFileSync(assetPath));
        return;
      }
    }
    const cleanPath = urlPath.replace(/\/+$/, '');
    const staticPrefixes = [
      '/weathermap',
      '/insights',
      '/about',
      '/contact',
      '/methodology',
      '/data-sources',
      '/editorial-policy',
      '/privacy',
      '/terms',
      '/bay-of-bengal-cyclone-tracker',
      '/delhi-fog',
      '/waterlogging-risk',
      '/radar-status',
      '/verification',
      '/b2b-api',
    ];
    if (staticPrefixes.some((p) => cleanPath === p || cleanPath.startsWith(`${p}/`))) {
      const rel = cleanPath.replace(/^\/+/, '');
      const distHtml = path.resolve(__dirname, 'dist', rel, 'index.html');
      const publicHtml = path.resolve(__dirname, 'public', rel, 'index.html');
      const staticHtml = fs.existsSync(distHtml) ? distHtml : publicHtml;
      if (fs.existsSync(staticHtml)) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(fs.readFileSync(staticHtml, 'utf-8'));
        return;
      }
    }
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
