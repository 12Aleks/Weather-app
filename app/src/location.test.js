import {convert, formatTime, getLanguage, getLocation, saveLanguagePreference, weekWeather} from './location';

describe('getLanguage', () => {
    afterEach(() => {
        localStorage.removeItem('weather-language');
    });

    it('uses a supported language from the browser locale', () => {
        Object.defineProperty(navigator, 'language', {
            configurable: true,
            value: 'ru-RU',
        });

        expect(getLanguage()).toBe('ru');
    });

    it('falls back to English for unsupported languages', () => {
        Object.defineProperty(navigator, 'language', {
            configurable: true,
            value: 'de-DE',
        });

        expect(getLanguage()).toBe('en');
    });

    it('uses and persists the manually selected language', () => {
        Object.defineProperty(navigator, 'language', {
            configurable: true,
            value: 'en-US',
        });

        saveLanguagePreference('pl');

        expect(getLanguage()).toBe('pl');
        expect(localStorage.getItem('weather-language')).toBe('pl');
    });

    it('rejects unsupported language preferences', () => {
        expect(() => saveLanguagePreference('de')).toThrow('Unsupported language: de');
    });
});

describe('getLocation', () => {
    const originalFetch = global.fetch;

    afterEach(() => {
        if (originalFetch) {
            global.fetch = originalFetch;
        } else {
            delete global.fetch;
        }
    });

    it('encodes the city name and returns its coordinates', async () => {
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({coord: {lat: 51.5, lon: -0.1}}),
        });

        await expect(getLocation('New York')).resolves.toEqual({
            coords: {latitude: 51.5, longitude: -0.1},
        });
        expect(fetch).toHaveBeenCalledWith(expect.stringContaining('q=New%20York'));
    });

    it('reports an API error for an unknown city', async () => {
        global.fetch = jest.fn().mockResolvedValue({
            ok: false,
            json: async () => ({message: 'city not found'}),
        });

        await expect(getLocation('Unknown')).rejects.toThrow('city not found');
    });
});

describe('localized weather times', () => {
    it('formats dates and times using the location UTC offset', () => {
        expect(convert('en-GB', 0, 3600)).toMatchObject({
            weekday: 'Thursday',
            long: '01 January',
            day: '01 January',
        });
        expect(formatTime('en-GB', 0, 3600)).toBe('01:00');
    });
});

describe('weekWeather', () => {
    const forecast = [
        {
            dt_txt: '2025-01-01 00:00:00',
            main: {temp: 1.2},
            weather: [{icon: '01d', description: 'clear sky'}],
        },
        {
            dt_txt: '2025-01-01 03:00:00',
            main: {temp: -1.1},
            weather: [{icon: '02d', description: 'few clouds'}],
        },
        {
            dt_txt: '2025-01-02 00:00:00',
            main: {temp: 4},
            weather: [{icon: '03d', description: 'scattered clouds'}],
        },
    ];

    it('transforms only the selected day into chart data', () => {
        expect(weekWeather(forecast, 0)).toEqual({
            temps: [2, -1],
            images: ['01d', '02d'],
            descriptions: ['clear sky', 'few clouds'],
            index: 0,
            time: ['00:00', '03:00'],
        });
    });

    it('reports when the requested day is not in the forecast', () => {
        expect(() => weekWeather(forecast, 2)).toThrow('Forecast is not available for the selected day');
    });
});
