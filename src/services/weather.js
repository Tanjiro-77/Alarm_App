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
  Clear: { icon: 'sunny', color: '#F59E0B', bg: 'linear-gradient(135deg, #F59E0B, #FBBF24)' },
  Clouds: { icon: 'cloud', color: '#64748B', bg: 'linear-gradient(135deg, #64748B, #94A3B8)' },
  Rain: { icon: 'rainy', color: '#3B82F6', bg: 'linear-gradient(135deg, #3B82F6, #60A5FA)' },
  Drizzle: { icon: 'rainy', color: '#3B82F6', bg: 'linear-gradient(135deg, #3B82F6, #60A5FA)' },
  Thunderstorm: { icon: 'thunderstorm', color: '#8B5CF6', bg: 'linear-gradient(135deg, #8B5CF6, #A78BFA)' },
  Snow: { icon: 'snow', color: '#60A5FA', bg: 'linear-gradient(135deg, #60A5FA, #93C5FD)' },
  Mist: { icon: 'cloud', color: '#94A3B8', bg: 'linear-gradient(135deg, #94A3B8, #CBD5E1)' },
  Fog: { icon: 'cloud', color: '#94A3B8', bg: 'linear-gradient(135deg, #94A3B8, #CBD5E1)' },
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
