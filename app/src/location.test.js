import {convert, formatTime, getLanguage, getLocation} from './location';

describe('getLanguage', () => {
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
