// Weather service using OpenWeatherMap (optional, when API key is configured)
// with a rich keyless fallback via Open-Meteo (forecast + air quality, zero API key required).
//
// Set EXPO_PUBLIC_OPENWEATHER_API_KEY in your local .env / EAS environment to
// enable OpenWeatherMap. Without a key, getCurrentWeather/getWeatherByCity/getForecast
// still throw a descriptive error, while getLiveWeatherByCoords/getLiveWeatherByCity
// seamlessly use Open-Meteo with graceful fallbacks if any field or endpoint fails.

const WEATHER_API_KEY = process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY || '';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

const NOT_CONFIGURED_MESSAGE =
  'Weather needs an OpenWeatherMap API key. Add EXPO_PUBLIC_OPENWEATHER_API_KEY to enable it.';

export function isWeatherConfigured() {
  return Boolean(WEATHER_API_KEY);
}

const WEATHER_CONDITIONS = {
  Clear: { icon: 'sunny', color: '#F59E0B' },
  Clouds: { icon: 'cloud', color: '#64748B' },
  Rain: { icon: 'rainy', color: '#3B82F6' },
  Drizzle: { icon: 'rainy', color: '#3B82F6' },
  Thunderstorm: { icon: 'thunderstorm', color: '#8B5CF6' },
  Snow: { icon: 'snow', color: '#60A5FA' },
  Mist: { icon: 'cloud', color: '#94A3B8' },
  Fog: { icon: 'cloud', color: '#94A3B8' },
};

const WEATHER_ICONS = {
  '01d': 'sunny',
  '01n': 'moon',
  '02d': 'partly-cloudy',
  '02n': 'partly-cloudy-night',
  '03d': 'cloud',
  '03n': 'cloud',
  '04d': 'cloud',
  '04n': 'cloud',
  '09d': 'rainy',
  '09n': 'rainy',
  '10d': 'rainy',
  '10n': 'rainy',
  '11d': 'thunderstorm',
  '11n': 'thunderstorm',
  '13d': 'snow',
  '13n': 'snow',
  '50d': 'cloud',
  '50n': 'cloud',
};

let weatherCache = new Map();
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

function ensureConfigured() {
  if (!WEATHER_API_KEY) {
    throw new Error(NOT_CONFIGURED_MESSAGE);
  }
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather API error (${response.status})`);
  }
  return response.json();
}

export async function getCurrentWeather(lat, lon) {
  ensureConfigured();
  const cacheKey = `coords:${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  const data = await fetchJson(
    `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API_KEY}`
  );
  const processed = processWeatherData(data);
  weatherCache.set(cacheKey, { data: processed, timestamp: Date.now() });
  return processed;
}

export async function getWeatherByCity(city) {
  ensureConfigured();
  const cacheKey = `city:${String(city).toLowerCase()}`;
  const cached = weatherCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  const data = await fetchJson(
    `${BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${WEATHER_API_KEY}`
  );
  const processed = processWeatherData(data);
  weatherCache.set(cacheKey, { data: processed, timestamp: Date.now() });
  return processed;
}

export async function getForecast(lat, lon) {
  ensureConfigured();
  const data = await fetchJson(
    `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API_KEY}`
  );
  return processForecastData(data);
}

function processWeatherData(data) {
  const condition = data.weather[0].main;
  const conditionInfo = WEATHER_CONDITIONS[condition] || WEATHER_CONDITIONS.Clear;

  return {
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    condition,
    description: data.weather[0].description,
    icon: conditionInfo.icon,
    iconColor: conditionInfo.color,
    humidity: data.main.humidity,
    windSpeed: Math.round(data.wind.speed),
    pressure: data.main.pressure,
    visibility: data.visibility ? Math.round(data.visibility / 1000) : null,
    sunrise: data.sys.sunrise * 1000,
    sunset: data.sys.sunset * 1000,
    city: data.name,
    country: data.sys.country,
    timestamp: Date.now(),
  };
}

function processForecastData(data) {
  const daily = {};

  data.list.forEach((item) => {
    const date = new Date(item.dt * 1000).toDateString();
    if (!daily[date]) {
      daily[date] = {
        date,
        temps: [],
        conditions: [],
        icons: [],
      };
    }
    daily[date].temps.push(item.main.temp);
    daily[date].conditions.push(item.weather[0].main);
    daily[date].icons.push(item.weather[0].icon);
  });

  return Object.values(daily).slice(0, 5).map((day) => ({
    date: day.date,
    minTemp: Math.round(Math.min(...day.temps)),
    maxTemp: Math.round(Math.max(...day.temps)),
    condition: day.conditions[0],
    icon: WEATHER_ICONS[day.icons[0]] || 'sunny',
  }));
}

export function getWeatherIcon(condition) {
  return WEATHER_ICONS[condition] || 'sunny';
}

export function getWeatherConditionInfo(condition) {
  return WEATHER_CONDITIONS[condition] || WEATHER_CONDITIONS.Clear;
}

// ── Keyless live weather via Open-Meteo (free, no API key required) ──

const WMO_MAP = {
  0: { condition: 'Clear', description: 'clear sky', icon: 'sunny' },
  1: { condition: 'Clear', description: 'mainly clear', icon: 'partly-cloudy' },
  2: { condition: 'Clouds', description: 'partly cloudy', icon: 'partly-cloudy' },
  3: { condition: 'Clouds', description: 'overcast', icon: 'cloud' },
  45: { condition: 'Fog', description: 'fog', icon: 'cloud' },
  48: { condition: 'Fog', description: 'rime fog', icon: 'cloud' },
  51: { condition: 'Drizzle', description: 'light drizzle', icon: 'rainy' },
  53: { condition: 'Drizzle', description: 'drizzle', icon: 'rainy' },
  55: { condition: 'Drizzle', description: 'dense drizzle', icon: 'rainy' },
  61: { condition: 'Rain', description: 'light rain', icon: 'rainy' },
  63: { condition: 'Rain', description: 'rain', icon: 'rainy' },
  65: { condition: 'Rain', description: 'heavy rain', icon: 'rainy' },
  71: { condition: 'Snow', description: 'light snow', icon: 'snow' },
  73: { condition: 'Snow', description: 'snow', icon: 'snow' },
  75: { condition: 'Snow', description: 'heavy snow', icon: 'snow' },
  80: { condition: 'Rain', description: 'rain showers', icon: 'rainy' },
  81: { condition: 'Rain', description: 'moderate showers', icon: 'rainy' },
  82: { condition: 'Rain', description: 'heavy showers', icon: 'rainy' },
  95: { condition: 'Thunderstorm', description: 'thunderstorm', icon: 'thunderstorm' },
  96: { condition: 'Thunderstorm', description: 'thunderstorm with hail', icon: 'thunderstorm' },
  99: { condition: 'Thunderstorm', description: 'severe thunderstorm', icon: 'thunderstorm' },
};

function mapWmo(code) {
  return WMO_MAP[Number(code)] || { condition: 'Clear', description: 'clear sky', icon: 'sunny' };
}

function getCompassDirection(degrees) {
  if (degrees == null || Number.isNaN(Number(degrees))) return '';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((Number(degrees) % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

function toFixedNumber(value, digits = 1) {
  if (value == null || Number.isNaN(Number(value))) return null;
  return Number(Number(value).toFixed(digits));
}

function toRounded(value) {
  if (value == null || Number.isNaN(Number(value))) return null;
  return Math.round(Number(value));
}

// ── Human-Readable Weather Intelligence Helpers ──

export function getAqiInfo(aqi) {
  if (aqi == null || Number.isNaN(Number(aqi))) {
    return { label: 'N/A', color: '#64748B', advice: '' };
  }
  const v = Number(aqi);
  if (v <= 50) return { label: 'Good', color: '#10B981', advice: 'Fresh air — great for morning walk' };
  if (v <= 100) return { label: 'Moderate', color: '#F59E0B', advice: 'Acceptable air quality' };
  if (v <= 150) return { label: 'Sensitive', color: '#F97316', advice: 'Limit prolonged outdoor effort' };
  if (v <= 200) return { label: 'Unhealthy', color: '#EF4444', advice: 'Consider a mask outdoors' };
  if (v <= 300) return { label: 'Very Poor', color: '#A855F7', advice: 'Avoid heavy outdoor exercise' };
  return { label: 'Hazardous', color: '#DC2626', advice: 'Stay indoors if possible' };
}

export function getEuropeanAqiInfo(aqi) {
  if (aqi == null || Number.isNaN(Number(aqi))) {
    return { label: 'N/A', color: '#64748B' };
  }
  const v = Number(aqi);
  if (v <= 20) return { label: 'Good', color: '#10B981' };
  if (v <= 40) return { label: 'Fair', color: '#22C55E' };
  if (v <= 60) return { label: 'Moderate', color: '#F59E0B' };
  if (v <= 80) return { label: 'Poor', color: '#F97316' };
  if (v <= 100) return { label: 'Very Poor', color: '#EF4444' };
  return { label: 'Extreme', color: '#A855F7' };
}

export function getUvInfo(uv) {
  if (uv == null || Number.isNaN(Number(uv))) {
    return { label: '--', color: '#64748B', advice: '' };
  }
  const v = Number(uv);
  if (v <= 2) return { label: 'Low', color: '#10B981', advice: 'Safe outdoors' };
  if (v <= 5) return { label: 'Moderate', color: '#F59E0B', advice: 'Sunglasses handy' };
  if (v <= 7) return { label: 'High', color: '#F97316', advice: 'Sunscreen' };
  if (v <= 10) return { label: 'Very High', color: '#EF4444', advice: 'Shade & SPF 30+' };
  return { label: 'Extreme', color: '#A855F7', advice: 'Avoid midday sun' };
}

export function getPressureHint(pressure) {
  if (pressure == null || Number.isNaN(Number(pressure))) {
    return { label: '--', hint: 'Unavailable', color: '#64748B' };
  }
  const p = Number(pressure);
  if (p < 1000) return { label: 'Low', hint: 'Stormy', color: '#EF4444' };
  if (p < 1010) return { label: 'Dipping', hint: 'Changing skies', color: '#F59E0B' };
  if (p <= 1022) return { label: 'Steady', hint: 'Fair & clear', color: '#10B981' };
  return { label: 'High', hint: 'Crisp & dry', color: '#38BDF8' };
}

export function getHumidityHint(humidity) {
  if (humidity == null || Number.isNaN(Number(humidity))) {
    return { label: '--', hint: 'Unavailable', color: '#64748B' };
  }
  const h = Number(humidity);
  if (h < 30) return { label: 'Dry', hint: 'Hydrate & balm', color: '#F59E0B' };
  if (h <= 55) return { label: 'Comfortable', hint: 'Ideal moisture', color: '#10B981' };
  if (h <= 70) return { label: 'Humid', hint: 'Slightly muggy', color: '#38BDF8' };
  return { label: 'Sticky', hint: 'Heavy, damp air', color: '#818CF8' };
}

export function getClothingAdvice(temp, rainChance = 0, windSpeed = 0) {
  if (temp == null || Number.isNaN(Number(temp))) {
    return 'Dress comfortably';
  }
  const t = Number(temp);
  const rain = Number(rainChance) || 0;
  const wind = Number(windSpeed) || 0;

  let base;
  if (t <= 5) base = 'Heavy coat';
  else if (t <= 12) base = 'Warm jacket';
  else if (t <= 18) base = 'Light jacket';
  else if (t <= 24) base = 'Light layers';
  else if (t <= 30) base = 'T-shirt';
  else base = 'Light & airy';

  const extras = [];
  if (rain >= 40) extras.push('Umbrella');
  else if (wind >= 8) extras.push('Windbreaker');

  if (t >= 27 && extras.length === 0) extras.push('Hydrate');
  else if (t <= 5 && extras.length === 0) extras.push('Scarf');

  return [base, ...extras].join(' · ');
}

export function getGoldenHour(sunrise, sunset) {
  const sr = sunrise != null ? new Date(sunrise).getTime() : NaN;
  const ss = sunset != null ? new Date(sunset).getTime() : NaN;
  if (Number.isNaN(sr) || Number.isNaN(ss) || ss <= sr) {
    return null;
  }
  const hourMs = 60 * 60 * 1000;
  return {
    morningStart: sr,
    morningEnd: sr + hourMs,
    eveningStart: ss - hourMs,
    eveningEnd: ss,
  };
}

const SYNODIC_MONTH_DAYS = 29.53058867;
const REFERENCE_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

export function getMoonPhase(date = new Date()) {
  const ts = date instanceof Date ? date.getTime() : new Date(date).getTime();
  const safeTs = Number.isNaN(ts) ? Date.now() : ts;
  const daysSinceRef = (safeTs - REFERENCE_NEW_MOON_MS) / (1000 * 60 * 60 * 24);
  const ageDays = ((daysSinceRef % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;
  const phase = ageDays / SYNODIC_MONTH_DAYS;
  const illumination = Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100);

  let name;
  let emoji;
  if (ageDays < 1.84566 || ageDays >= 27.68493) {
    name = 'New Moon';
    emoji = '🌑';
  } else if (ageDays < 5.53699) {
    name = 'Waxing Crescent';
    emoji = '🌒';
  } else if (ageDays < 9.22831) {
    name = 'First Quarter';
    emoji = '🌓';
  } else if (ageDays < 12.91963) {
    name = 'Waxing Gibbous';
    emoji = '🌔';
  } else if (ageDays < 16.61096) {
    name = 'Full Moon';
    emoji = '🌕';
  } else if (ageDays < 20.30228) {
    name = 'Waning Gibbous';
    emoji = '🌖';
  } else if (ageDays < 23.99361) {
    name = 'Last Quarter';
    emoji = '🌗';
  } else {
    name = 'Waning Crescent';
    emoji = '🌘';
  }

  return {
    name,
    emoji,
    icon: illumination >= 75 ? 'moon' : 'moon-outline',
    illumination,
    ageDays: Number(ageDays.toFixed(1)),
    phase: Number(phase.toFixed(3)),
  };
}

function formatHourlyTimeText(item) {
  const iso = String(item?.time || '');
  const hourStr = iso.slice(11, 13);
  const hourNum = hourStr !== '' ? Number(hourStr) : NaN;
  if (!Number.isNaN(hourNum) && hourNum >= 0 && hourNum <= 23) {
    const h12 = hourNum % 12 === 0 ? 12 : hourNum % 12;
    const suffix = hourNum >= 12 ? 'PM' : 'AM';
    return `${h12} ${suffix}`;
  }
  return item?.label || 'soon';
}

export function getNextRainLabel(hourly) {
  if (!Array.isArray(hourly) || hourly.length === 0) {
    return 'No rain data';
  }

  const likelyIdx = hourly.findIndex((h) => Number(h?.rainChance) >= 40);
  if (likelyIdx >= 0) {
    const item = hourly[likelyIdx];
    const pct = Math.round(Number(item.rainChance));
    if (likelyIdx === 0 || item.label === 'Now') {
      return `Rain likely now (${pct}%)`;
    }
    return `Rain likely around ${formatHourlyTimeText(item)} (${pct}%)`;
  }

  const slightIdx = hourly.findIndex((h) => Number(h?.rainChance) >= 25);
  if (slightIdx >= 0) {
    const item = hourly[slightIdx];
    const pct = Math.round(Number(item.rainChance));
    if (slightIdx === 0 || item.label === 'Now') {
      return `Slight rain chance now (${pct}%)`;
    }
    return `Light chance around ${formatHourlyTimeText(item)} (${pct}%)`;
  }

  return hourly.length >= 20 ? 'Dry for the next 24h' : `Dry for the next ${hourly.length}h`;
}

// ── Open-Meteo Bundle Fetch ──

async function fetchOpenMeteoBundle(lat, lon, cityLabel = '', countryLabel = '') {
  const cacheKey = `om:${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    if (cityLabel && cached.data.weather.city === 'Local Weather') {
      return {
        ...cached.data,
        weather: {
          ...cached.data.weather,
          city: cityLabel,
          country: countryLabel || cached.data.weather.country,
        },
      };
    }
    return cached.data;
  }

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,dew_point_2m,uv_index,visibility` +
    `&hourly=temperature_2m,weather_code,precipitation_probability,is_day,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,daylight_duration,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max` +
    `&wind_speed_unit=ms&timezone=auto&forecast_days=7`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
    `&current=us_aqi,european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,carbon_monoxide`;

  const [raw, aqiRaw] = await Promise.all([
    fetchJson(forecastUrl),
    fetchJson(aqiUrl).catch(() => null),
  ]);

  const current = raw.current || {};
  const hourlyRaw = raw.hourly || {};
  const daily = raw.daily || {};
  const aqiCurrent = aqiRaw?.current || null;
  const wmo = mapWmo(current.weather_code);
  const conditionInfo = getWeatherConditionInfo(wmo.condition);
  const windDir = getCompassDirection(current.wind_direction_10m);

  const weather = {
    temperature: Math.round(current.temperature_2m ?? 0),
    feelsLike: Math.round(current.apparent_temperature ?? current.temperature_2m ?? 0),
    condition: wmo.condition,
    description: wmo.description,
    icon: conditionInfo.icon,
    iconColor: conditionInfo.color,
    isDay: current.is_day !== 0,
    humidity: Math.round(current.relative_humidity_2m ?? 0),
    dewPoint: toRounded(current.dew_point_2m),
    cloudCover: toRounded(current.cloud_cover),
    precipitation: current.precipitation != null ? Number(current.precipitation) : 0,
    windSpeed: Math.round(current.wind_speed_10m ?? 0),
    windGusts: toRounded(current.wind_gusts_10m),
    windDirection: windDir,
    pressure: toRounded(current.surface_pressure),
    visibility:
      current.visibility != null ? Math.max(0, Math.round(current.visibility / 1000)) : null,
    uvIndex: toFixedNumber(current.uv_index, 1),
    highTemp: toRounded(daily.temperature_2m_max?.[0]),
    lowTemp: toRounded(daily.temperature_2m_min?.[0]),
    rainChance: toRounded(daily.precipitation_probability_max?.[0]),
    rainTotal: toFixedNumber(daily.precipitation_sum?.[0], 1),
    maxWind: toRounded(daily.wind_speed_10m_max?.[0]),
    maxWindGusts: toRounded(daily.wind_gusts_10m_max?.[0]),
    sunrise: daily.sunrise?.[0] ? new Date(daily.sunrise[0]).getTime() : null,
    sunset: daily.sunset?.[0] ? new Date(daily.sunset[0]).getTime() : null,
    daylightSeconds: daily.daylight_duration?.[0] ?? null,
    aqi: toRounded(aqiCurrent?.us_aqi),
    europeanAqi: toRounded(aqiCurrent?.european_aqi),
    pm25: toFixedNumber(aqiCurrent?.pm2_5, 1),
    pm10: toFixedNumber(aqiCurrent?.pm10, 1),
    ozone: toRounded(aqiCurrent?.ozone),
    no2: toFixedNumber(aqiCurrent?.nitrogen_dioxide, 1),
    co: toRounded(aqiCurrent?.carbon_monoxide),
    city: cityLabel || 'Local Weather',
    country: countryLabel || '',
    timestamp: Date.now(),
  };

  // Next 24 hours starting from the current local hour
  const hourlyTimes = hourlyRaw.time || [];
  const nowIsoPrefix = String(current.time || '').slice(0, 13);
  let startIdx = hourlyTimes.findIndex((t) => String(t).slice(0, 13) >= nowIsoPrefix);
  if (startIdx < 0) startIdx = 0;

  const hourly = hourlyTimes.slice(startIdx, startIdx + 24).map((iso, offset) => {
    const idx = startIdx + offset;
    const hWmo = mapWmo(hourlyRaw.weather_code?.[idx]);
    const hourNum = Number(String(iso).slice(11, 13));
    const hourLabel =
      offset === 0
        ? 'Now'
        : Number.isNaN(hourNum)
        ? String(iso).slice(11, 16)
        : `${hourNum % 12 === 0 ? 12 : hourNum % 12}${hourNum >= 12 ? 'p' : 'a'}`;
    return {
      time: iso,
      label: hourLabel,
      temp: Math.round(hourlyRaw.temperature_2m?.[idx] ?? 0),
      condition: hWmo.condition,
      icon: hourlyRaw.is_day?.[idx] === 0 && hWmo.icon === 'sunny' ? 'moon' : hWmo.icon,
      rainChance:
        hourlyRaw.precipitation_probability?.[idx] != null
          ? Math.round(hourlyRaw.precipitation_probability[idx])
          : 0,
      windSpeed: toRounded(hourlyRaw.wind_speed_10m?.[idx]),
    };
  });

  const forecast = (daily.time || []).slice(0, 7).map((isoDate, i) => {
    const dayWmo = mapWmo(daily.weather_code?.[i]);
    return {
      date: new Date(`${isoDate}T12:00:00`).toDateString(),
      minTemp: Math.round(daily.temperature_2m_min?.[i] ?? 0),
      maxTemp: Math.round(daily.temperature_2m_max?.[i] ?? 0),
      condition: dayWmo.condition,
      icon: dayWmo.icon,
      rainChance:
        daily.precipitation_probability_max?.[i] != null
          ? Math.round(daily.precipitation_probability_max[i])
          : 0,
      rainTotal: toFixedNumber(daily.precipitation_sum?.[i], 1),
      maxWind: toRounded(daily.wind_speed_10m_max?.[i]),
      uvMax: toRounded(daily.uv_index_max?.[i]),
    };
  });

  const bundle = { weather, forecast, hourly };
  weatherCache.set(cacheKey, { data: bundle, timestamp: Date.now() });
  return bundle;
}

export async function getLiveWeatherByCoords(lat, lon, cityLabel = '', countryLabel = '') {
  if (WEATHER_API_KEY) {
    const [weather, forecast] = await Promise.all([
      getCurrentWeather(lat, lon),
      getForecast(lat, lon).catch(() => []),
    ]);
    return { weather, forecast, hourly: [] };
  }
  return fetchOpenMeteoBundle(lat, lon, cityLabel, countryLabel);
}

export async function getLiveWeatherByCity(city) {
  if (WEATHER_API_KEY) {
    const weather = await getWeatherByCity(city);
    return { weather, forecast: [], hourly: [] };
  }
  const geo = await fetchJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
  );
  const place = geo?.results?.[0];
  if (!place) {
    throw new Error(`City not found: ${city}`);
  }
  return fetchOpenMeteoBundle(place.latitude, place.longitude, place.name, place.country_code || '');
}
