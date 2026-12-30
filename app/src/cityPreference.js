const STORAGE_KEY = 'weather-selected-city';
const CITY_EXPIRATION_MS = 30 * 24 * 60 * 60 * 1000;

export function loadSavedCity(now = Date.now()) {
    try {
        const storedValue = localStorage.getItem(STORAGE_KEY);
        if (!storedValue) return '';

        let preference;
        try {
            preference = JSON.parse(storedValue);
        } catch (error) {
            console.warn('Could not parse the saved city preference.', error);
            localStorage.removeItem(STORAGE_KEY);
            return '';
        }

        if (!preference ||
            typeof preference !== 'object' ||
            typeof preference.city !== 'string' ||
            !preference.city.trim() ||
            !Number.isFinite(preference.expiresAt) ||
            preference.expiresAt <= now) {
            localStorage.removeItem(STORAGE_KEY);
            return '';
        }

        return preference.city;
    } catch (error) {
        console.warn('Could not access the saved city preference.', error);
        return '';
    }
}

export function saveCityPreference(city, now = Date.now()) {
    const normalizedCity = city.trim();
    if (!normalizedCity) return;

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            city: normalizedCity,
            expiresAt: now + CITY_EXPIRATION_MS,
        }));
    } catch (error) {
        console.warn('Could not save the city preference.', error);
    }
}
