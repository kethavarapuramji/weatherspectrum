import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

let initialized = false;

export function initMapLibreWorker(): void {
  if (!initialized && typeof window !== 'undefined') {
    maplibregl.setWorkerUrl(maplibreWorkerUrl);
    initialized = true;
  }
}
