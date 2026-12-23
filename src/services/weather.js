// Weather service using the OpenWeatherMap API.
//
// Set EXPO_PUBLIC_OPENWEATHER_API_KEY in your local .env / EAS environment to
// enable real weather. Weather is an optional feature: when no key is configured
// (or a request fails) these functions throw a descriptive error so the UI can
// show an honest "weather unavailable" state instead of fake data.

const WEATHER_API_KEY = process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY || '';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

const NOT_CONFIGURED_MESSAGE =
  'Weather needs an OpenWeatherMap API key. Add EXPO_PUBLIC_OPENWEATHER_API_KEY to enable it.';

export function isWeatherConfigured() {
  return Boolean(WEATHER_API_KEY);
}

const WEATHER_CONDITIONS = {
  Clear: { icon: 'sunny', color: '#DCA976' },
  Clouds: { icon: 'cloud', color: '#8A93A6' },
  Rain: { icon: 'rainy', color: '#7EA6D4' },
  Drizzle: { icon: 'rainy', color: '#8AAED6' },
  Thunderstorm: { icon: 'thunderstorm', color: '#A89AD6' },
  Snow: { icon: 'snow', color: '#A4C0DC' },
  Mist: { icon: 'cloud', color: '#9BA3B0' },
  Fog: { icon: 'cloud', color: '#9BA3B0' },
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

// ── Keyless live weather fallback via Open-Meteo (free, no API key required) ──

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

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset` +
    `&wind_speed_unit=ms&timezone=auto&forecast_days=5`;

  const raw = await fetchJson(url);
  const current = raw.current || {};
  const daily = raw.daily || {};
  const wmo = mapWmo(current.weather_code);
  const conditionInfo = getWeatherConditionInfo(wmo.condition);

  const weather = {
    temperature: Math.round(current.temperature_2m ?? 0),
    feelsLike: Math.round(current.apparent_temperature ?? current.temperature_2m ?? 0),
    condition: wmo.condition,
    description: wmo.description,
    icon: conditionInfo.icon,
    iconColor: conditionInfo.color,
    humidity: Math.round(current.relative_humidity_2m ?? 0),
    windSpeed: Math.round(current.wind_speed_10m ?? 0),
    pressure: current.surface_pressure != null ? Math.round(current.surface_pressure) : null,
    visibility: null,
    sunrise: daily.sunrise?.[0] ? new Date(daily.sunrise[0]).getTime() : null,
    sunset: daily.sunset?.[0] ? new Date(daily.sunset[0]).getTime() : null,
    city: cityLabel || 'Local Weather',
    country: countryLabel || '',
    timestamp: Date.now(),
  };

  const forecast = (daily.time || []).slice(0, 5).map((isoDate, i) => {
    const dayWmo = mapWmo(daily.weather_code?.[i]);
    return {
      date: new Date(`${isoDate}T12:00:00`).toDateString(),
      minTemp: Math.round(daily.temperature_2m_min?.[i] ?? 0),
      maxTemp: Math.round(daily.temperature_2m_max?.[i] ?? 0),
      condition: dayWmo.condition,
      icon: dayWmo.icon,
    };
  });

  const bundle = { weather, forecast };
  weatherCache.set(cacheKey, { data: bundle, timestamp: Date.now() });
  return bundle;
}

export async function getLiveWeatherByCoords(lat, lon, cityLabel = '', countryLabel = '') {
  if (WEATHER_API_KEY) {
    const [weather, forecast] = await Promise.all([
      getCurrentWeather(lat, lon),
      getForecast(lat, lon).catch(() => []),
    ]);
    return { weather, forecast };
  }
  return fetchOpenMeteoBundle(lat, lon, cityLabel, countryLabel);
}

export async function getLiveWeatherByCity(city) {
  if (WEATHER_API_KEY) {
    const weather = await getWeatherByCity(city);
    return { weather, forecast: [] };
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
