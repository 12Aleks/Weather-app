import {getCityCoordinates, getWeatherData} from './weatherApi';

describe('weather API client', () => {
    const originalFetch = global.fetch;

    afterEach(() => {
        if (originalFetch) {
            global.fetch = originalFetch;
        } else {
            delete global.fetch;
        }
    });

    it('requests current conditions, daily forecast, and 5-day forecast together', async () => {
        const payloads = [
            {main: {}, sys: {}, weather: [{}]},
            {daily: []},
            {list: []},
        ];
        global.fetch = jest.fn()
            .mockImplementation(() => Promise.resolve({
                ok: true,
                json: () => Promise.resolve(payloads.shift()),
            }));

        const result = await getWeatherData({
            latitude: 51.5,
            longitude: -0.1,
            lang: 'en',
            units: 'metric',
        });

        expect(result.currentData).toMatchObject({main: {}, sys: {}, weather: [{}]});
        expect(result.futureData).toEqual({daily: []});
        expect(result.forecastData).toEqual({list: []});
        expect(global.fetch).toHaveBeenCalledTimes(3);
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('lat=51.5'));
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('units=metric'));
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/data/3.0/onecall?'));
    });

    it('surfaces API errors and rejects incomplete weather payloads', async () => {
        global.fetch = jest.fn()
            .mockResolvedValueOnce({
                ok: false,
                json: async () => ({message: 'city not found'}),
            });

        await expect(getCityCoordinates('Unknown')).rejects.toThrow('city not found');

        global.fetch = jest.fn()
            .mockResolvedValueOnce({ok: true, json: async () => ({main: {}, sys: {}, weather: [{}]})})
            .mockResolvedValueOnce({ok: true, json: async () => ({daily: []})})
            .mockResolvedValueOnce({ok: true, json: async () => ({})});

        await expect(getWeatherData({
            latitude: 0,
            longitude: 0,
            lang: 'en',
            units: 'metric',
        })).rejects.toThrow('Weather service returned incomplete data');
    });
});
