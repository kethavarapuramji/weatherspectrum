const fs = require('fs');
const files = [
  'ramji-weather/cyclone-tracker.html',
  'ramji-weather/map.html',
  'ramji-weather/world.html',
  'ramji-weather/public/cyclone-tracker.html',
  'ramji-weather/public/map.html',
  'ramji-weather/public/world.html'
];

files.forEach(f => {
  if (fs.existsSync(f)) {
    let content = fs.readFileSync(f, 'utf8');
    content = content.replaceAll(
      'class="ticker-badge">🚨 LIVE CYCLONE INTEL</span>',
      'class="ticker-badge">🚨 LIVE CYCLONE INTEL </span> <span class="ticker-separator"> • </span>'
    );
    content = content.replaceAll(
      'class="ticker-badge">?? LIVE CYCLONE INTEL</span>',
      'class="ticker-badge">🚨 LIVE CYCLONE INTEL </span> <span class="ticker-separator"> • </span>'
    );
    fs.writeFileSync(f, content, 'utf8');
    console.log('Patched ticker spacing in', f);
  }
});

