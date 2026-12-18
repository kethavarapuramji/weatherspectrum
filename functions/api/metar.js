// Cloudflare Pages Function: /api/metar
// High-Reliability Edge Proxy & Cache for IMD Airport METARs via NOAA GTS Aviation Weather

const INDIAN_ICAO_IDS = [
  'VOVZ', // Visakhapatnam Airport (AP)
  'VIDP', // New Delhi - Indira Gandhi Intl (DL)
  'VOMM', // Chennai International (TN)
  'VABB', // Mumbai - Chhatrapati Shivaji Maharaj Intl (MH)
  'VOBL', // Bengaluru - Kempegowda Intl (KA)
  'VECC', // Kolkata - Netaji Subhash Chandra Bose Intl (WB)
  'VOHS', // Hyderabad - Rajiv Gandhi Intl (TS)
  'VAAH', // Ahmedabad - Sardar Vallabhbhai Patel Intl (GJ)
  'VAPO', // Pune Airport (MH)
  'VIJP', // Jaipur International (RJ)
  'VILK', // Lucknow - Chaudhary Charan Singh Intl (UP)
  'VOCI', // Kochi - Cochin Intl Airport (KL)
  'VEBS', // Bhubaneswar - Biju Patnaik Intl (OD)
  'VOCL', // Kozhikode - Calicut Intl (KL)
  'VOTV', // Thiruvananthapuram - Trivandrum Intl (KL)
  'VAGO', // Goa - Dabolim Airport (GA)
  'VIAR', // Amritsar - Sri Guru Ram Dass Jee Intl (PB)
  'VISR', // Srinagar - Sheikh ul-Alam Intl (JK)
  'VEPT', // Patna - Jay Prakash Narayan (BR)
  'VEGT', // Guwahati - Lokpriya Gopinath Bordoloi Intl (AS)
  'VOPB', // Port Blair - Veer Savarkar Intl (AN)
  'VOBZ', // Vijayawada Airport (AP)
  'VOTR', // Tirupati Airport (AP)
  'VARK', // Rajahmundry Airport (AP)
  'VOCB', // Coimbatore International (TN)
  'VAID', // Indore - Devi Ahilya Bai Holkar (MP)
  'VABP', // Bhopal - Raja Bhoj Airport (MP)
  'VANP', // Nagpur - Dr. Babasaheb Ambedkar Intl (MH)
  'VASU', // Surat Airport (GJ)
  'VOMD'  // Madurai Airport (TN)
];

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  // Optional custom station filter
  const requestedIds = url.searchParams.get('ids') || INDIAN_ICAO_IDS.join(',');

  const upstreamUrl = `https://aviationweather.gov/api/data/metar?ids=${requestedIds}&format=json`;

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'WeatherSpectrum/2.0 IMD-METAR-Ingestion'
      },
      cf: {
        cacheTtl: 300,
        cacheEverything: true
      }
    });

    if (!upstreamRes.ok) {
      throw new Error(`Upstream AviationWeather returned status: ${upstreamRes.status}`);
    }

    const data = await upstreamRes.json();

    return new Response(JSON.stringify({
      status: 'success',
      source: 'India Meteorological Department (IMD) AMOs/AMSs via WMO GTS / NOAA Aviation Weather',
      count: data.length,
      stations: data,
      cachedAt: new Date().toISOString()
    }), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600',
        'Access-Control-Allow-Origin': '*',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  } catch (err) {
    console.error('METAR Edge Proxy Error:', err);

    return new Response(JSON.stringify({
      status: 'error',
      message: 'Failed to fetch live METAR reports',
      error: err.message
    }), {
      status: 502,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }
}

