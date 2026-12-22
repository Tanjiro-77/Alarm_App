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

  test('falls back to keyless Open-Meteo for coords and upgrades cached label', async () => {
    const weather = loadModule(undefined);
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 28.4,
          relative_humidity_2m: 62,
          apparent_temperature: 30.1,
          weather_code: 2,
          surface_pressure: 1009.6,
          wind_speed_10m: 3.4,
        },
        daily: {
          time: ['2026-12-22', '2026-12-23'],
          weather_code: [2, 61],
          temperature_2m_max: [30.2, 27.8],
          temperature_2m_min: [22.1, 21.3],
          sunrise: ['2026-12-22T06:58', '2026-12-23T06:59'],
          sunset: ['2026-12-22T18:05', '2026-12-23T18:05'],
        },
      }),
    });
    global.fetch = fetchMock;

    const first = await weather.getLiveWeatherByCoords(19.07, 72.87);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('api.open-meteo.com');
    expect(first.weather).toMatchObject({
      temperature: 28,
      feelsLike: 30,
      condition: 'Clouds',
      description: 'partly cloudy',
      humidity: 62,
      windSpeed: 3,
      pressure: 1010,
      visibility: null,
      city: 'Local Weather',
    });
    expect(first.forecast).toHaveLength(2);
    expect(first.forecast[1]).toMatchObject({ condition: 'Rain', minTemp: 21, maxTemp: 28 });

    const labeled = await weather.getLiveWeatherByCoords(19.07, 72.87, 'Mumbai', 'IN');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(labeled.weather.city).toBe('Mumbai');
    expect(labeled.weather.country).toBe('IN');
  });

  test('geocodes cities via Open-Meteo and rejects unknown cities', async () => {
    const weather = loadModule(undefined);
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: 'Tokyo', country_code: 'JP', latitude: 35.68, longitude: 139.65 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current: { temperature_2m: 9.2, weather_code: 0 },
          daily: { time: ['2026-12-22'], weather_code: [0], temperature_2m_max: [12], temperature_2m_min: [4] },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [] }),
      });
    global.fetch = fetchMock;

    const tokyo = await weather.getLiveWeatherByCity('Tokyo');
    expect(tokyo.weather).toMatchObject({ city: 'Tokyo', country: 'JP', temperature: 9, condition: 'Clear' });

    await expect(weather.getLiveWeatherByCity('NoSuchCityXYZ')).rejects.toThrow(/City not found/i);
  });
});
