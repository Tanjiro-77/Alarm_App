// Weather service using OpenWeatherMap API
// Get a free API key from https://openweathermap.org/api

const WEATHER_API_KEY = '43629a5e4e382782013fa3e45724e5ea'; // Replace with your API key
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

const WEATHER_ICONS = {
  '01d': 'sunny',
  '01n': 'moon',
  '02d': 'partly-sunny',
  '02n': 'partly-sunny',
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

let weatherCache = new Map();
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

export async function getCurrentWeather(lat, lon) {
  const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  if (WEATHER_API_KEY === 'YOUR_OPENWEATHERMAP_API_KEY') {
    // Return mock data for demo
    return getMockWeather();
  }

  try {
    const response = await fetch(
      `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API_KEY}`
    );
    
    if (!response.ok) throw new Error('Weather API error');
    
    const data = await response.json();
    const processed = processWeatherData(data);
    
    weatherCache.set(cacheKey, { data: processed, timestamp: Date.now() });
    return processed;
  } catch (error) {
    console.warn('Weather fetch failed:', error);
    return getMockWeather();
  }
}

export async function getWeatherByCity(city) {
  const cacheKey = city.toLowerCase();
  const cached = weatherCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  if (WEATHER_API_KEY === 'YOUR_OPENWEATHERMAP_API_KEY') {
    return getMockWeather();
  }

  try {
    const response = await fetch(
      `${BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${WEATHER_API_KEY}`
    );
    
    if (!response.ok) throw new Error('Weather API error');
    
    const data = await response.json();
    const processed = processWeatherData(data);
    
    weatherCache.set(cacheKey, { data: processed, timestamp: Date.now() });
    return processed;
  } catch (error) {
    console.warn('Weather fetch failed:', error);
    return getMockWeather();
  }
}

export async function getForecast(lat, lon) {
  if (WEATHER_API_KEY === 'YOUR_OPENWEATHERMAP_API_KEY') {
    return getMockForecast();
  }

  try {
    const response = await fetch(
      `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API_KEY}`
    );
    
    if (!response.ok) throw new Error('Weather API error');
    
    const data = await response.json();
    return processForecastData(data);
  } catch (error) {
    console.warn('Forecast fetch failed:', error);
    return getMockForecast();
  }
}

function processWeatherData(data) {
  const condition = data.weather[0].main;
  const conditionInfo = WEATHER_CONDITIONS[condition] || WEATHER_CONDITIONS.Clear;
  const iconCode = data.weather[0].icon;
  
  return {
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    condition: condition,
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

function getMockWeather() {
  const conditions = ['Clear', 'Clouds', 'Rain', 'Drizzle'];
  const condition = conditions[Math.floor(Math.random() * conditions.length)];
  const conditionInfo = WEATHER_CONDITIONS[condition] || WEATHER_CONDITIONS.Clear;
  
  return {
    temperature: Math.floor(Math.random() * 20) + 10,
    feelsLike: Math.floor(Math.random() * 20) + 10,
    condition,
    description: condition.toLowerCase(),
    icon: conditionInfo.icon,
    iconColor: conditionInfo.color,
    humidity: Math.floor(Math.random() * 40) + 40,
    windSpeed: Math.floor(Math.random() * 15) + 5,
    pressure: 1013,
    visibility: 10,
    sunrise: Date.now() - 2 * 60 * 60 * 1000,
    sunset: Date.now() + 8 * 60 * 60 * 1000,
    city: 'Demo City',
    country: 'US',
    timestamp: Date.now(),
  };
}

function getMockForecast() {
  const conditions = ['Clear', 'Clouds', 'Rain'];
  return Array.from({ length: 5 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const condition = conditions[Math.floor(Math.random() * conditions.length)];
    return {
      date: date.toDateString(),
      minTemp: Math.floor(Math.random() * 10) + 5,
      maxTemp: Math.floor(Math.random() * 15) + 15,
      condition,
      icon: WEATHER_CONDITIONS[condition]?.icon || 'sunny',
    };
  });
}

export function getWeatherIcon(condition) {
  return WEATHER_ICONS[condition] || 'sunny';
}

export function getWeatherConditionInfo(condition) {
  return WEATHER_CONDITIONS[condition] || WEATHER_CONDITIONS.Clear;
}