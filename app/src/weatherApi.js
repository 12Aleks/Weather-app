const WEATHER_API_KEY = process.env.REACT_APP_KEY;
const ONE_CALL_API_KEY = process.env.REACT_APP_KEY_SECOND;
const WEATHER_API_BASE = 'https://api.openweathermap.org/data/2.5';
const ONE_CALL_API_BASE = 'https://api.openweathermap.org/data/3.0';

function createWeatherUrl(endpoint, params, apiKey, apiBase = WEATHER_API_BASE) {
    const query = Object.entries({...params, appid: apiKey})
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join('&');

    return `${apiBase}/${endpoint}?${query}`;
}

async function fetchWeatherJson(endpoint, params, apiKey, apiBase) {
    const response = await fetch(createWeatherUrl(endpoint, params, apiKey, apiBase));
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'Weather service request failed');
    }

    return result;
}

export async function getCityCoordinates(city) {
    const result = await fetchWeatherJson('weather', {q: city}, WEATHER_API_KEY);

    if (!result.coord) {
        throw new Error('Unable to find the requested city');
    }

    return {
        coords: {
            latitude: result.coord.lat,
            longitude: result.coord.lon,
        },
    };
}

export async function getWeatherData({latitude, longitude, lang, units}) {
    const params = {lat: latitude, lon: longitude, lang, units};
    const [currentData, futureData, forecastData] = await Promise.all([
        fetchWeatherJson('weather', params, WEATHER_API_KEY),
        fetchWeatherJson('onecall', params, ONE_CALL_API_KEY, ONE_CALL_API_BASE),
        fetchWeatherJson('forecast', params, WEATHER_API_KEY),
    ]);

    if (!currentData.main || !currentData.sys || !currentData.weather ||
        !futureData.daily || !forecastData.list) {
        throw new Error('Weather service returned incomplete data');
    }

    return {currentData, futureData, forecastData};
}
