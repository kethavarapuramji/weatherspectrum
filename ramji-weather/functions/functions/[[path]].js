export async function onRequest() {
  return new Response(JSON.stringify({
    error: 'Functions internal route not found',
    status: 404,
    timestamp: new Date().toISOString()
  }), {
    status: 404,
    headers: {
      'Content-Type': 'application/json',
      'X-Robots-Tag': 'noindex, nofollow',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store, max-age=0'
    }
  });
}

