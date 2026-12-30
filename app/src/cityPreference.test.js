import {loadSavedCity, saveCityPreference} from './cityPreference';

describe('saved city preference', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('restores a saved city before its 30-day expiration', () => {
        const now = Date.UTC(2026, 0, 1);
        saveCityPreference('  London  ', now);

        expect(loadSavedCity(now + 29 * 24 * 60 * 60 * 1000)).toBe('London');
        expect(JSON.parse(localStorage.getItem('weather-selected-city'))).toEqual({
            city: 'London',
            expiresAt: now + 30 * 24 * 60 * 60 * 1000,
        });
    });

    it('removes an expired city preference', () => {
        const now = Date.UTC(2026, 0, 1);
        saveCityPreference('London', now);

        expect(loadSavedCity(now + 30 * 24 * 60 * 60 * 1000)).toBe('');
        expect(localStorage.getItem('weather-selected-city')).toBeNull();
    });
});
