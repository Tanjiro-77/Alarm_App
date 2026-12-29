describe('weather service', () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY;

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY;
    else process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY = originalKey;
    jest.restoreAllMocks();
  });

  function loadModule(key) {
    if (key === undefined) delete process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY;
    else process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY = key;
    jest.resetModules();
    return require('../weather');
  }

  test('exposes icon and condition helpers', () => {
    const weather = loadModule(undefined);
    expect(weather.getWeatherIcon('01d')).toBe('sunny');
    expect(weather.getWeatherIcon('unknown')).toBe('sunny');
    expect(weather.getWeatherConditionInfo('Rain')).toMatchObject({ icon: 'rainy' });
    expect(weather.getWeatherConditionInfo('Nope')).toMatchObject({ icon: 'sunny' });
  });

  test('reports configuration state', () => {
    expect(loadModule(undefined).isWeatherConfigured()).toBe(false);
    expect(loadModule('test-key').isWeatherConfigured()).toBe(true);
  });

  test('throws a descriptive error without an API key (no fake data)', async () => {
    const weather = loadModule(undefined);
    await expect(weather.getCurrentWeather(12.34, 56.78)).rejects.toThrow(/API key/i);
    await expect(weather.getWeatherByCity('London')).rejects.toThrow(/API key/i);
    await expect(weather.getForecast(12.34, 56.78)).rejects.toThrow(/API key/i);
  });

  test('fetches and processes live weather, with caching', async () => {
    const weather = loadModule('test-key');
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        weather: [{ main: 'Clear', description: 'clear sky', icon: '01d' }],
        main: { temp: 21.6, feels_like: 20.2, humidity: 44, pressure: 1015 },
        wind: { speed: 4.2 },
        visibility: 10000,
        sys: { country: 'GB', sunrise: 1000, sunset: 2000 },
        name: 'London',
      }),
    });
    global.fetch = fetchMock;

    const first = await weather.getCurrentWeather(51.51, -0.13);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('appid=test-key');
    expect(first).toMatchObject({
      temperature: 22,
      feelsLike: 20,
      condition: 'Clear',
      description: 'clear sky',
      icon: 'sunny',
      humidity: 44,
      windSpeed: 4,
      pressure: 1015,
      visibility: 10,
      city: 'London',
      country: 'GB',
    });

    // Second call within cache duration does not hit the network.
    const second = await weather.getCurrentWeather(51.51, -0.13);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);
  });

  test('processes forecast data and maps icons', async () => {
    const weather = loadModule('test-key');
    const now = new Date();
    const iso = (offsetHours) =>
      new Date(now.getTime() + offsetHours * 3600 * 1000).toISOString();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        list: [
          {
            dt: Math.floor(Date.parse(iso(1)) / 1000),
            dt_txt: iso(1).replace('T', ' ').slice(0, 19),
            main: { temp: 10.2 },
            weather: [{ main: 'Rain', icon: '10d' }],
          },
          {
            dt: Math.floor(Date.parse(iso(25)) / 1000),
            dt_txt: iso(25).replace('T', ' ').slice(0, 19),
            main: { temp: 14.8 },
            weather: [{ main: 'Clear', icon: '01d' }],
          },
        ],
      }),
    });

    const forecast = await weather.getForecast(10, 20);
    expect(forecast.length).toBeGreaterThanOrEqual(1);
    expect(forecast[0]).toMatchObject({ minTemp: 10, maxTemp: 10, condition: 'Rain', icon: 'rainy' });
  });

  test('propagates request failures instead of returning fake data', async () => {
    const weather = loadModule('test-key');
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });

    await expect(weather.getWeatherByCity('Paris')).rejects.toThrow(/Weather API error/i);
    await expect(weather.getForecast(1, 2)).rejects.toThrow(/Weather API error/i);
  });

  test('falls back to keyless Open-Meteo with enriched metrics & upgrades cached label', async () => {
    const weather = loadModule(undefined);
    const fetchMock = jest.fn().mockImplementation(async (url) => {
      if (String(url).includes('air-quality-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({
            current: {
              us_aqi: 42,
              european_aqi: 24,
              pm2_5: 10.4,
              pm10: 18.2,
              ozone: 68.4,
              nitrogen_dioxide: 14.26,
              carbon_monoxide: 230.7,
            },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          current: {
            temperature_2m: 28.4,
            relative_humidity_2m: 62,
            apparent_temperature: 30.1,
            weather_code: 2,
            surface_pressure: 1009.6,
            wind_speed_10m: 3.4,
            wind_direction_10m: 180,
            time: '2026-12-22T09:00',
          },
          hourly: {
            time: ['2026-12-22T09:00', '2026-12-22T10:00'],
            temperature_2m: [28.4, 29.1],
            weather_code: [2, 0],
            precipitation_probability: [10, 5],
            wind_speed_10m: [3.2, 4.7],
            is_day: [1, 1],
          },
          daily: {
            time: ['2026-12-22', '2026-12-23'],
            weather_code: [2, 61],
            temperature_2m_max: [30.2, 27.8],
            temperature_2m_min: [22.1, 21.3],
            precipitation_probability_max: [20, 75],
            precipitation_sum: [0.4, 6.8],
            wind_speed_10m_max: [7.6, 9.2],
            wind_gusts_10m_max: [12.3, 15.1],
            uv_index_max: [6.4, 4.2],
            sunrise: ['2026-12-22T06:58', '2026-12-23T06:59'],
            sunset: ['2026-12-22T18:05', '2026-12-23T18:05'],
          },
        }),
      };
    });
    global.fetch = fetchMock;

    const first = await weather.getLiveWeatherByCoords(19.07, 72.87);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('api.open-meteo.com');
    expect(fetchMock.mock.calls[0][0]).toContain('precipitation_sum');
    expect(fetchMock.mock.calls[0][0]).toContain('wind_speed_10m_max');
    expect(fetchMock.mock.calls[0][0]).toContain('wind_gusts_10m_max');
    expect(fetchMock.mock.calls[1][0]).toContain('air-quality-api.open-meteo.com');
    expect(fetchMock.mock.calls[1][0]).toContain('european_aqi');
    expect(fetchMock.mock.calls[1][0]).toContain('ozone');
    expect(fetchMock.mock.calls[1][0]).toContain('nitrogen_dioxide');
    expect(fetchMock.mock.calls[1][0]).toContain('carbon_monoxide');

    expect(first.weather).toMatchObject({
      temperature: 28,
      feelsLike: 30,
      condition: 'Clouds',
      description: 'partly cloudy',
      humidity: 62,
      windSpeed: 3,
      windDirection: 'S',
      pressure: 1010,
      visibility: null,
      rainTotal: 0.4,
      maxWind: 8,
      maxWindGusts: 12,
      aqi: 42,
      europeanAqi: 24,
      pm25: 10.4,
      pm10: 18.2,
      ozone: 68,
      no2: 14.3,
      co: 231,
      city: 'Local Weather',
    });
    expect(first.hourly).toHaveLength(2);
    expect(first.hourly[0]).toMatchObject({ label: 'Now', temp: 28, windSpeed: 3 });
    expect(first.hourly[1]).toMatchObject({ label: '10a', temp: 29, windSpeed: 5 });
    expect(first.forecast).toHaveLength(2);
    expect(first.forecast[1]).toMatchObject({
      condition: 'Rain',
      minTemp: 21,
      maxTemp: 28,
      rainTotal: 6.8,
      maxWind: 9,
      uvMax: 4,
    });

    const labeled = await weather.getLiveWeatherByCoords(19.07, 72.87, 'Mumbai', 'IN');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(labeled.weather.city).toBe('Mumbai');
    expect(labeled.weather.country).toBe('IN');
  });

  test('slices Open-Meteo hourly forecast to 24 hours', async () => {
    const weather = loadModule(undefined);
    const times = Array.from({ length: 30 }, (_, i) => {
      const day = 22 + Math.floor(i / 24);
      const hr = String(i % 24).padStart(2, '0');
      return `2026-12-${day}T${hr}:00`;
    });

    global.fetch = jest.fn().mockImplementation(async (url) => {
      if (String(url).includes('air-quality-api.open-meteo.com')) {
        return { ok: true, json: async () => ({ current: {} }) };
      }
      return {
        ok: true,
        json: async () => ({
          current: { time: '2026-12-22T02:00', temperature_2m: 20, weather_code: 0 },
          hourly: {
            time: times,
            temperature_2m: times.map((_, i) => 15 + i),
            weather_code: times.map(() => 0),
            precipitation_probability: times.map(() => 0),
            wind_speed_10m: times.map(() => 2.1),
            is_day: times.map(() => 1),
          },
          daily: { time: ['2026-12-22'], weather_code: [0], temperature_2m_max: [26], temperature_2m_min: [15] },
        }),
      };
    });

    const bundle = await weather.getLiveWeatherByCoords(28.61, 77.21);
    expect(bundle.hourly).toHaveLength(24);
    expect(bundle.hourly[0].label).toBe('Now');
    expect(bundle.hourly[0].time).toBe('2026-12-22T02:00');
    expect(bundle.hourly[23].time).toBe('2026-12-23T01:00');
  });

  test('falls back gracefully when air quality endpoint fails', async () => {
    const weather = loadModule(undefined);
    global.fetch = jest.fn().mockImplementation(async (url) => {
      if (String(url).includes('air-quality-api.open-meteo.com')) {
        return { ok: false, status: 503 };
      }
      return {
        ok: true,
        json: async () => ({
          current: { temperature_2m: 18.2, weather_code: 1, relative_humidity_2m: 45 },
          daily: { time: ['2026-12-22'], weather_code: [1], temperature_2m_max: [22], temperature_2m_min: [12] },
        }),
      };
    });

    const result = await weather.getLiveWeatherByCoords(40.71, -74.01);
    expect(result.weather).toMatchObject({
      temperature: 18,
      humidity: 45,
      aqi: null,
      europeanAqi: null,
      pm25: null,
      pm10: null,
      ozone: null,
      no2: null,
      co: null,
    });
  });

  test('geocodes cities via Open-Meteo and rejects unknown cities', async () => {
    const weather = loadModule(undefined);
    const fetchMock = jest.fn().mockImplementation(async (url) => {
      const s = String(url);
      if (s.includes('geocoding-api.open-meteo.com') && s.includes('Tokyo')) {
        return {
          ok: true,
          json: async () => ({
            results: [{ name: 'Tokyo', country_code: 'JP', latitude: 35.68, longitude: 139.65 }],
          }),
        };
      }
      if (s.includes('geocoding-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({ results: [] }),
        };
      }
      if (s.includes('air-quality-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({ current: { us_aqi: 25, pm2_5: 6.1, pm10: 11.0 } }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          current: { temperature_2m: 9.2, weather_code: 0 },
          daily: { time: ['2026-12-22'], weather_code: [0], temperature_2m_max: [12], temperature_2m_min: [4] },
        }),
      };
    });
    global.fetch = fetchMock;

    const tokyo = await weather.getLiveWeatherByCity('Tokyo');
    expect(tokyo.weather).toMatchObject({ city: 'Tokyo', country: 'JP', temperature: 9, condition: 'Clear' });

    await expect(weather.getLiveWeatherByCity('NoSuchCityXYZ')).rejects.toThrow(/City not found/i);
  });

  test('provides accurate human-readable weather intelligence helpers', () => {
    const w = loadModule(undefined);

    // Pressure hints
    expect(w.getPressureHint(null).label).toBe('--');
    expect(w.getPressureHint(995).label).toBe('Low');
    expect(w.getPressureHint(1005).label).toBe('Dipping');
    expect(w.getPressureHint(1016).label).toBe('Steady');
    expect(w.getPressureHint(1028).label).toBe('High');

    // Humidity hints
    expect(w.getHumidityHint(null).label).toBe('--');
    expect(w.getHumidityHint(20).label).toBe('Dry');
    expect(w.getHumidityHint(42).label).toBe('Comfortable');
    expect(w.getHumidityHint(65).label).toBe('Humid');
    expect(w.getHumidityHint(82).label).toBe('Sticky');

    // UV & EU AQI hints
    expect(w.getUvInfo(7)).toMatchObject({ label: 'High', advice: 'Sunscreen' });
    expect(w.getEuropeanAqiInfo(18)).toMatchObject({ label: 'Good' });
    expect(w.getEuropeanAqiInfo(52)).toMatchObject({ label: 'Moderate' });
    expect(w.getEuropeanAqiInfo(null)).toMatchObject({ label: 'N/A' });

    // Clothing advice
    expect(w.getClothingAdvice(4, 0, 2)).toBe('Heavy coat · Scarf');
    expect(w.getClothingAdvice(16, 65, 3)).toBe('Light jacket · Umbrella');
    expect(w.getClothingAdvice(20, 10, 10)).toBe('Light layers · Windbreaker');
    expect(w.getClothingAdvice(29, 0, 2)).toBe('T-shirt · Hydrate');
    expect(w.getClothingAdvice(34, 0, 2)).toBe('Light & airy · Hydrate');

    // Golden hour
    const sr = Date.UTC(2026, 11, 22, 6, 30, 0);
    const ss = Date.UTC(2026, 11, 22, 17, 30, 0);
    expect(w.getGoldenHour(null, ss)).toBeNull();
    expect(w.getGoldenHour(ss, sr)).toBeNull();
    expect(w.getGoldenHour(sr, ss)).toEqual({
      morningStart: sr,
      morningEnd: sr + 3600000,
      eveningStart: ss - 3600000,
      eveningEnd: ss,
    });

    // Moon phase (pure math anchored to Jan 6, 2000 new moon)
    const newMoon = w.getMoonPhase(new Date(Date.UTC(2000, 0, 6, 18, 14, 0)));
    expect(newMoon.name).toBe('New Moon');
    expect(newMoon.illumination).toBe(0);
    expect(newMoon.emoji).toBe('🌑');

    const fullMoon = w.getMoonPhase(
      new Date(Date.UTC(2000, 0, 6, 18, 14, 0) + 14.765 * 86400000)
    );
    expect(fullMoon.name).toBe('Full Moon');
    expect(fullMoon.illumination).toBeGreaterThanOrEqual(99);
    expect(fullMoon.emoji).toBe('🌕');

    // Next rain label
    expect(w.getNextRainLabel([])).toBe('No rain data');
    expect(
      w.getNextRainLabel([
        { time: '2026-12-22T09:00', label: 'Now', rainChance: 60 },
      ])
    ).toBe('Rain likely now (60%)');
    expect(
      w.getNextRainLabel([
        { time: '2026-12-22T09:00', label: 'Now', rainChance: 10 },
        { time: '2026-12-22T16:00', label: '4p', rainChance: 70 },
      ])
    ).toBe('Rain likely around 4 PM (70%)');
    expect(
      w.getNextRainLabel([
        { time: '2026-12-22T09:00', label: 'Now', rainChance: 5 },
        { time: '2026-12-22T12:00', label: '12p', rainChance: 30 },
      ])
    ).toBe('Light chance around 12 PM (30%)');
    expect(
      w.getNextRainLabel(
        Array.from({ length: 24 }, (_, i) => ({
          time: `2026-12-22T${String(i).padStart(2, '0')}:00`,
          label: i === 0 ? 'Now' : `${i}h`,
          rainChance: 10,
        }))
      )
    ).toBe('Dry for the next 24h');
  });
});
