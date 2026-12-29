const KEY = process.env.REACT_APP_KEY;

export async function getLocation(value) {
    if (value) {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(value)}&appid=${KEY}`);
        const result = await response.json();

        if (!response.ok || !result.coord) {
            throw new Error(result.message || 'Unable to find the requested city');
        }

        return {
            coords: {
                latitude: result.coord.lat,
                longitude: result.coord.lon,
            },
        };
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
    const language = typeof navigator !== 'undefined' && navigator.language
        ? navigator.language.slice(0, 2).toLowerCase()
        : 'en';
    const supportedLanguages = ['en', 'ru', 'pl', 'uk', 'fr'];

    return supportedLanguages.includes(language) ? language : 'en';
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