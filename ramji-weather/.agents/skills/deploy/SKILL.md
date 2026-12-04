TRIGGER: deploy, pages, wrangler
CHECK: cleaned/ folder exists
RUN: npx wrangler pages deploy cleaned --project-name=ramji-weather-station
VERIFY: curl -I https://ramji-weather-station.pages.dev/ => 200
