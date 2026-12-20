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

  test('falls back to deterministic demo data without an API key', async () => {
    const weather = loadModule(undefined);
    const current = await weather.getCurrentWeather(12.34, 56.78);
    expect(current).toMatchObject({ city: 'Demo City', country: 'US', pressure: 1013 });
    expect(typeof current.temperature).toBe('number');
    expect(current.sunset).toBeGreaterThan(current.sunrise);

    const byCity = await weather.getWeatherByCity('London');
    expect(byCity.city).toBe('Demo City');

    const forecast = await weather.getForecast(12.34, 56.78);
    expect(forecast).toHaveLength(5);
    expect(forecast[0]).toHaveProperty('minTemp');
    expect(forecast[0]).toHaveProperty('maxTemp');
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

  test('falls back to demo data when requests fail', async () => {
    const weather = loadModule('test-key');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    global.fetch = jest.fn().mockRejectedValue(new Error('offline'));

    const current = await weather.getWeatherByCity('Paris');
    expect(current.city).toBe('Demo City');

    const forecast = await weather.getForecast(1, 2);
    expect(forecast).toHaveLength(5);
    expect(warn).toHaveBeenCalled();
  });
});
