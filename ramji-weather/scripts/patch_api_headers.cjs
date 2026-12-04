const fs = require('fs');

// 1. Update cyclones.js
let c = fs.readFileSync('ramji-weather/functions/api/cyclones.js', 'utf8');
if (!c.includes('X-Robots-Tag')) {
  c = c.replace(
    "'X-Content-Type-Options': 'nosniff',",
    "'X-Content-Type-Options': 'nosniff',\r\n    'X-Robots-Tag': 'noindex, nofollow',"
  );
  fs.writeFileSync('ramji-weather/functions/api/cyclones.js', c, 'utf8');
}

// 2. Update weather.js
let w = fs.readFileSync('ramji-weather/functions/api/weather.js', 'utf8');
if (!w.includes('X-Robots-Tag')) {
  w = w.replaceAll(
    "headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }",
    "headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'X-Robots-Tag': 'noindex, nofollow' }"
  );
  w = w.replace(
    "'X-Content-Type-Options': 'nosniff'",
    "'X-Content-Type-Options': 'nosniff',\r\n        'X-Robots-Tag': 'noindex, nofollow'"
  );
  w = w.replace(
    "'Cache-Control': 'public, max-age=60',",
    "'Cache-Control': 'public, max-age=60',\r\n        'X-Robots-Tag': 'noindex, nofollow',"
  );
  w = w.replace(
    "'Cache-Control': 'public, max-age=180, s-maxage=300',",
    "'Cache-Control': 'public, max-age=180, s-maxage=300',\r\n            'X-Robots-Tag': 'noindex, nofollow',"
  );
  fs.writeFileSync('ramji-weather/functions/api/weather.js', w, 'utf8');
}

// 3. Create views.js for /functions/api/views
const viewsContent = `export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  
  return new Response(JSON.stringify({
    status: 'ok',
    endpoint: '/functions/api/views',
    message: 'Internal telemetry view counter endpoint',
    timestamp: new Date().toISOString()
  }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'X-Robots-Tag': 'noindex, nofollow',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store, max-age=0'
    }
  });
}
`;
fs.writeFileSync('ramji-weather/functions/api/views.js', viewsContent, 'utf8');
console.log('Successfully injected X-Robots-Tag to API functions and created views.js');

