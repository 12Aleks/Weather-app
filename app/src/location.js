import {getCityCoordinates} from './weatherApi';

export const LANGUAGE_OPTIONS = [
    {code: 'en', label: 'EN'},
    {code: 'pl', label: 'PL'},
    {code: 'ru', label: 'RU'},
    {code: 'uk', label: 'UK'},
    {code: 'fr', label: 'FR'},
];

const LANGUAGE_PREFERENCE_KEY = 'weather-language';

export async function getLocation(value) {
    if (value) {
        return getCityCoordinates(value);
    } else {
        if (!navigator.geolocation) {
            throw new Error('Geolocation is not supported by this browser');
        }

        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject)
        });
    }
}

export function getLanguage() {
    if (typeof localStorage !== 'undefined') {
        try {
            const preferredLanguage = localStorage.getItem(LANGUAGE_PREFERENCE_KEY);
            if (LANGUAGE_OPTIONS.some(option => option.code === preferredLanguage)) {
                return preferredLanguage;
            }
        } catch (error) {
            console.warn('Could not access the language preference.', error);
        }
    }

    const language = typeof navigator !== 'undefined' && navigator.language
        ? navigator.language.slice(0, 2).toLowerCase()
        : 'en';

    return LANGUAGE_OPTIONS.some(option => option.code === language) ? language : 'en';
}

export function saveLanguagePreference(language) {
    if (!LANGUAGE_OPTIONS.some(option => option.code === language)) {
        throw new Error(`Unsupported language: ${language}`);
    }

    try {
        localStorage.setItem(LANGUAGE_PREFERENCE_KEY, language);
    } catch (error) {
        console.warn('Could not save the language preference.', error);
    }
}

export function weekWeather(forecast, index) {
    const groupedByDate = forecast.reduce((days, item) => {
        const date = item.dt_txt.split(' ')[0];
        days[date] = days[date] || [];
        days[date].push(item);
        return days;
    }, {});
    const selectedDay = Object.values(groupedByDate)[index];

    if (!selectedDay) {
        throw new Error('Forecast is not available for the selected day');
    }

    const time = selectedDay.map(item => item.dt_txt.split(' ')[1].match(/^\d\d[-:]\d\d/)[0]);
    const temps = selectedDay.map(item => Math.ceil(item.main.temp));
    const images = selectedDay.map(item => item.weather[0].icon);
    const descriptions = selectedDay.map(item => item.weather[0].description);

    return {temps, images, descriptions, index, time};
}

function getLocalDate(timestampSeconds, timezoneOffsetSeconds) {
    const timestamp = timestampSeconds === undefined ? Date.now() / 1000 : timestampSeconds;
    return new Date((timestamp + timezoneOffsetSeconds) * 1000);
}

export function convert(locales, timestampSeconds, timezoneOffsetSeconds = 0) {
    const date = getLocalDate(timestampSeconds, timezoneOffsetSeconds);
    const options = {timeZone: 'UTC'};
    const weekday = new Intl.DateTimeFormat(locales, {...options, weekday: 'long'}).format(date);
    const day = new Intl.DateTimeFormat(locales, {...options, day: '2-digit', month: 'long'}).format(date);

    return {long: day, weekday, day};
}

export function formatTime(locales, timestampSeconds, timezoneOffsetSeconds = 0) {
    const date = getLocalDate(timestampSeconds, timezoneOffsetSeconds);
    return new Intl.DateTimeFormat(locales, {
        timeZone: 'UTC',
        minute: 'numeric',
        hour: 'numeric',
    }).format(date);
}