export async function onRequest(context) {
  const { env, params } = context;
  const rawPath = Array.isArray(params.path) ? params.path.join('/') : (params.path || '');
  const key = rawPath.replace(/^\/+/, '');

  const allowed =
    key === 'radar.png' ||
    key === 'layers.png' ||
    key === 'cape.png' ||
    key === 'manifest.json' ||
    /^v1\/tiles\/-?\d+_-?\d+\.json$/.test(key);

  if (!allowed) {
    return new Response(JSON.stringify({ error: 'Invalid R2 key' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  if (!env.RADAR_BUCKET) {
    return new Response(JSON.stringify({ error: 'R2 bucket binding RADAR_BUCKET not configured' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  const obj = await env.RADAR_BUCKET.get(key);
  if (!obj) {
    return new Response(JSON.stringify({ error: 'Object not found in R2', key }), {
      status: 404,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
    });
  }

  const contentType = key.endsWith('.png')
    ? 'image/png'
    : 'application/json; charset=utf-8';

  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=900, s-maxage=3600, stale-while-revalidate=7200',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
