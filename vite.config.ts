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
    // 1. Radar proxy - RainViewer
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

    // 2. METAR proxy - AviationWeather (bypasses CORS)
    server.middlewares.use('/api/metar', async (req, res) => {
      try {
        const url = new URL(req.url || '', 'http://localhost');
        const ids = url.searchParams.get('ids') || '';
        const response = await fetch(`https://aviationweather.gov/api/data/metar?ids=${ids}&format=json`, {
          headers: { 'Accept': 'application/json', 'User-Agent': 'WeatherSpectrumApp/1.0' }
        });
        if (response.ok) {
          const data = await response.text();
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(data);
          return;
        }
      } catch (e) {
        console.warn('METAR proxy fetch failed:', e);
      }
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.end(JSON.stringify({ stations: [] }));
    });

    // 3. Cyclones proxy - can use a public source or fallback
    server.middlewares.use('/api/cyclones', async (_req, res) => {
      try {
        // Try multiple cyclone data sources
        // Source 1: NOAA NHC active storms (JSON)
        const response = await fetch('https://www.nhc.noaa.gov/CurrentStorms.json', {
          headers: { 'Accept': 'application/json', 'User-Agent': 'WeatherSpectrumApp/1.0' }
        });
        if (response.ok) {
          const data = await response.json();
          // Transform NHC format to our expected format
          const cyclones = transformNHCData(data);
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(JSON.stringify({ cyclones }));
          return;
        }
      } catch (e) {
        console.warn('Cyclone NHC fetch failed, trying backup:', e);
      }

      try {
        // Source 2: Alternative - GDACS API
        const response = await fetch('https://www.gdacs.org/gdacsapi/api/events/geteventlist/TC?profile=list', {
          headers: { 'Accept': 'application/json', 'User-Agent': 'WeatherSpectrumApp/1.0' }
        });
        if (response.ok) {
          const data = await response.json();
          const cyclones = transformGDACSData(data);
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(JSON.stringify({ cyclones }));
          return;
        }
      } catch (e) {
        console.warn('Cyclone GDACS fetch failed:', e);
      }

      // Fallback: empty array
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.end(JSON.stringify({ cyclones: [] }));
    });
  }
});

function transformNHCData(data: any): any[] {
  const cyclones: any[] = [];
  if (data && data.activeStorms) {
    for (const basin of ['atlantic', 'easternPacific', 'centralPacific', 'westernPacific', 'indianOcean', 'southernPacific']) {
      const storms = data.activeStorms[basin];
      if (Array.isArray(storms)) {
        for (const storm of storms) {
          if (storm.lat && storm.lon) {
            cyclones.push({
              id: storm.id || storm.name,
              name: storm.name || 'Unnamed',
              basin: basin === 'indianOcean' ? 'Indian Ocean' : basin,
              currentLat: storm.lat,
              currentLon: storm.lon,
              centralPressure: storm.pressure ? `${storm.pressure} hPa` : 'N/A',
              sustainedWind: storm.wind ? `${storm.wind} kt` : 'N/A',
              category: storm.category || 'Tropical Storm',
              movement: storm.movement || 'Stationary'
            });
          }
        }
      }
    }
  }
  return cyclones;
}

function transformGDACSData(data: any): any[] {
  const cyclones: any[] = [];
  if (data && data.features && Array.isArray(data.features)) {
    for (const feature of data.features) {
      const props = feature.properties;
      const geom = feature.geometry;
      if (geom && geom.coordinates && props) {
        cyclones.push({
          id: props.eventid || props.name,
          name: props.name || 'Unnamed',
          basin: 'Indian Ocean',
          currentLat: geom.coordinates[1],
          currentLon: geom.coordinates[0],
          centralPressure: props.pressure ? `${props.pressure} hPa` : 'N/A',
          sustainedWind: props.wind ? `${props.wind} kt` : 'N/A',
          category: props.category || 'Tropical Storm',
          movement: 'Tracking'
        });
      }
    }
  }
  return cyclones;
}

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
