/**
 * Social Marketing Pack Generator for Weather Spectrum (weatherspectrum.in)
 * 
 * Generates ready-to-publish social media alerts, influencer tagging templates,
 * and WhatsApp viral broadcast cards.
 */

interface WeatherAlertTemplate {
  region: string;
  influencerHandles: string[];
  xTweet: string;
  whatsAppText: string;
}

const templates: WeatherAlertTemplate[] = [
  {
    region: 'Chennai & Northern Coastal Tamil Nadu',
    influencerHandles: ['@ChennaiRains', '@praddy06', '@chennai_updates'],
    xTweet: `🌧️ #ChennaiRains Alert: Intense convective rain bands approaching Tambaram, Guindy & OMR over the next 30-45 mins.

Inspect high-resolution 20X WebGL Doppler radar scans & wind vectors live:
👉 https://weatherspectrum.in/radar/chennai/?utm_source=twitter&utm_medium=alert

cc: @ChennaiRains @praddy06 #TamilNaduWeather #ChennaiWeather`,
    whatsAppText: `🌧️ *Heavy Rain Approaching Chennai!*
Live Doppler radar shows active rain bands moving across the city right now. Check when it will rain in your street before commuting:
👉 https://weatherspectrum.in/radar/chennai/?utm_source=whatsapp_group`
  },
  {
    region: 'Visakhapatnam & Coastal Andhra Pradesh',
    influencerHandles: ['@APWeatherman96', '@vizagweatherman'],
    xTweet: `🌧️ #VizagWeather Alert: Coastal rain echoes and squally winds detected on Doppler Radar entering Anakapalle & Visakhapatnam belt.

Track live street-level reflectivity loop (calibrated by IAF Retd. Meteorologist):
👉 https://weatherspectrum.in/radar/vizag/?utm_source=twitter&utm_medium=alert

cc: @APWeatherman96 #APWeather #VizagRains`,
    whatsAppText: `🌧️ *Vizag & Coastal AP Rain Alert!*
Live Doppler radar echoes tracking incoming rain showers across Visakhapatnam & Anakapalle. Check live radar scanner:
👉 https://weatherspectrum.in/radar/vizag/?utm_source=whatsapp_group`
  },
  {
    region: 'Hyderabad & Telangana',
    influencerHandles: ['@balaji25_t', '@HyderabadRains'],
    xTweet: `⛈️ #HyderabadRains Alert: Convective thunderstorm clouds building over western & southern GHMC zones.

Track live Doppler rain radar nowcast and lightning risk zones:
👉 https://weatherspectrum.in/radar/hyderabad/?utm_source=twitter&utm_medium=alert

cc: @balaji25_t #TelanganaWeatherman #HyderabadWeather`,
    whatsAppText: `⛈️ *Hyderabad Thunderstorm Alert!*
Thunderstorm rain clouds detected over GHMC. Track live Doppler rain radar movement here:
👉 https://weatherspectrum.in/radar/hyderabad/?utm_source=whatsapp_group`
  },
  {
    region: 'Mumbai & Konkan Coast',
    influencerHandles: ['@mumbairains', '@rushab_mumbai'],
    xTweet: `🌧️ #MumbaiRains Update: Arabian Sea moisture surges bringing heavy spell across Mumbai, Thane & Navi Mumbai.

Live interactive Doppler radar with animated surface wind streamlines:
👉 https://weatherspectrum.in/radar/mumbai/?utm_source=twitter&utm_medium=alert

cc: @mumbairains #MumbaiWeather #KonkanWeather`,
    whatsAppText: `🌧️ *Mumbai Rain Update!*
Track live Doppler radar reflectivity and incoming cloud bursts across Mumbai & Thane:
👉 https://weatherspectrum.in/radar/mumbai/?utm_source=whatsapp_group`
  },
  {
    region: 'Delhi & NCR Air Quality & Smog Telemetry',
    influencerHandles: ['@DelhiPollution', '@AirQualityDelhi'],
    xTweet: `🌫️ #DelhiAQI Telemetry: Boundary layer inversion trapping PM2.5 in Severe category across Anand Vihar, Jahangirpuri & Noida.

Check real-time CPCB monitoring station sub-indices & health advisory:
👉 https://weatherspectrum.in/aqi/delhi/?utm_source=twitter&utm_medium=alert

#DelhiAirPollution #CPCB #AirQualityIndex`,
    whatsAppText: `🌫️ *Delhi Air Quality Warning!*
Live CPCB telemetry shows PM2.5 crossing hazardous thresholds today. Check real-time AQI readings for your neighborhood:
👉 https://weatherspectrum.in/aqi/delhi/?utm_source=whatsapp_group`
  },
  {
    region: 'Bay of Bengal Tropical Cyclone Reconnaissance',
    influencerHandles: ['@IndiaMetSky', '@ChennaiRains', '@APWeatherman96'],
    xTweet: `🌀 #CycloneAlert: Bay of Bengal depression intensifying. Track live central barometric pressure, gale-force wind vectors & forecast track cone.

Synoptic analysis by IAF Veteran Meteorologist Seetaramjee Kethavarapu:
👉 https://weatherspectrum.in/bay-of-bengal-cyclone-tracker/?utm_source=twitter&utm_medium=cyclone

#BayOfBengal #CycloneTracker #WeatherSpectrum`,
    whatsAppText: `🌀 *Bay of Bengal Cyclone Live Tracker!*
Live cyclone telemetry tracking wind speed, central pressure, and arrival cone:
👉 https://weatherspectrum.in/bay-of-bengal-cyclone-tracker/?utm_source=whatsapp_group`
  }
];

export function printMarketingPack() {
  console.log('═══════════════════════════════════════════════════════════════════');
  console.log('    WEATHER SPECTRUM VIRAL SOCIAL MEDIA & INFLUENCER PACK         ');
  console.log('═══════════════════════════════════════════════════════════════════\n');

  templates.forEach((t, i) => {
    console.log(`[${i + 1}] REGION: ${t.region}`);
    console.log(`    TAGS: ${t.influencerHandles.join(', ')}`);
    console.log('\n--- 🐦 READY-TO-POST TWEET (COPY & PASTE TO X) ---');
    console.log(t.xTweet);
    console.log('\n--- 💬 READY-TO-POST WHATSAPP BROADCAST ---');
    console.log(t.whatsAppText);
    console.log('\n' + '─'.repeat(67) + '\n');
  });
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes('generate_social_marketing_pack')) {
  printMarketingPack();
}
