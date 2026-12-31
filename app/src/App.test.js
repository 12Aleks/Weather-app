import React from 'react';
import '@testing-library/jest-dom';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import App from './App';
import {Context} from './index';
import {getLocation} from './location';
import {getWeatherData} from './weatherApi';

jest.mock('./index', () => {
    const React = require('react');
    return {Context: React.createContext(null)};
});

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: key => key,
        i18n: global.weatherTestI18n,
    }),
}));

jest.mock('./location', () => ({
    LANGUAGE_OPTIONS: [
        {code: 'en', label: 'EN'},
        {code: 'pl', label: 'PL'},
        {code: 'ru', label: 'RU'},
        {code: 'uk', label: 'UK'},
        {code: 'fr', label: 'FR'},
    ],
    convert: () => ({weekday: 'Monday', day: '01 January'}),
    formatTime: () => '6:00 AM',
    getLanguage: () => 'en',
    getLocation: jest.fn(),
    saveLanguagePreference: jest.fn(),
}));

jest.mock('./weatherApi', () => ({
    getWeatherData: jest.fn(),
}));

jest.mock('./components/current', () => () => null);
jest.mock('./components/form', () => () => null);
jest.mock('./components/listDays', () => () => null);
jest.mock('./components/future', () => () => null);
jest.mock('./components/error', () => () => null);
jest.mock('./components/SunLoader', () => {
    const React = require('react');
    return ({text}) => React.createElement('div', {'data-testid': 'loader'}, text);
});

const weatherResponse = {
    currentData: {
        name: 'Warsaw',
        main: {temp: 10},
        sys: {country: 'PL', sunrise: 1, sunset: 2},
        weather: [{icon: '10d', main: 'Rain', description: 'light rain'}],
        wind: {speed: 2},
        timezone: 0,
    },
    futureData: {daily: []},
    forecastData: {list: []},
};

function createStore() {
    return {
        city: '',
        temp: 'metric',
        today: {lang: 'en', timezoneOffset: 0, latitude: 52},
        day: {data: {weekday: 'Monday', day: '01 January'}},
        listDays: {week: []},
        selectedDay: null,
        setTemp(value) { this.temp = value; },
        setToday(value) { this.today = value; },
        setDay(value) { this.day = value; },
        setListDays(value) { this.listDays = value; },
        setSelectedDay(value) { this.selectedDay = value; },
        setWeek() {},
        setActive() {},
        setCity(value) { this.city = value; },
    };
}

describe('App language switching', () => {
    beforeEach(() => {
        localStorage.clear();
        global.weatherTestI18n = {
            language: 'en',
            resolvedLanguage: 'en',
            changeLanguage: jest.fn(language => {
                global.weatherTestI18n.language = language;
                global.weatherTestI18n.resolvedLanguage = language;
            }),
        };
        getLocation.mockResolvedValue({coords: {latitude: 52, longitude: 21}});
        getWeatherData.mockReset().mockResolvedValue(weatherResponse);
    });

    afterEach(() => {
        delete global.weatherTestI18n;
    });

    it('hides the language selector while the initial weather is loading', async () => {
        const data = createStore();
        let finishLoad;
        getWeatherData.mockImplementation(() => new Promise(resolve => {
            finishLoad = resolve;
        }));

        const {container} = render(
            <Context.Provider value={{data}}>
                <App/>
            </Context.Provider>
        );

        expect(screen.getByTestId('loader')).toBeInTheDocument();
        expect(screen.queryByRole('button', {name: 'Language'})).not.toBeInTheDocument();
        await waitFor(() => expect(getWeatherData).toHaveBeenCalledTimes(1));

        await act(async () => {
            finishLoad(weatherResponse);
        });

        expect(await screen.findByRole('button', {name: 'Language'})).toBeInTheDocument();
        expect(container.querySelector('.night-overlay')).not.toBeInTheDocument();
    });

    it('darkens the background for nighttime weather', async () => {
        const data = createStore();
        const nightWeatherResponse = {
            ...weatherResponse,
            currentData: {
                ...weatherResponse.currentData,
                weather: weatherResponse.currentData.weather.map(weather => ({
                    ...weather,
                    icon: '10n',
                })),
            },
        };
        getWeatherData.mockResolvedValue(nightWeatherResponse);

        const {container} = render(
            <Context.Provider value={{data}}>
                <App/>
            </Context.Provider>
        );

        await screen.findByRole('heading', {name: 'Weather forecast'});
        expect(container.querySelector('.night-overlay')).toBeInTheDocument();
    });

    it('keeps the current weather visible while fetching the selected language', async () => {
        const data = createStore();
        const renderApp = () => (
            <Context.Provider value={{data}}>
                <App/>
            </Context.Provider>
        );
        const {rerender} = render(renderApp());

        await screen.findByRole('heading', {name: 'Weather forecast'});

        let finishRefresh;
        getWeatherData.mockImplementation(() => new Promise(resolve => {
            finishRefresh = resolve;
        }));
        fireEvent.click(screen.getByRole('button', {name: 'Language'}));
        fireEvent.click(await screen.findByRole('button', {name: 'PL'}));
        rerender(renderApp());

        await waitFor(() => {
            expect(getWeatherData).toHaveBeenCalledTimes(2);
        });
        expect(getWeatherData).toHaveBeenLastCalledWith(expect.objectContaining({lang: 'pl'}));
        expect(screen.queryByTestId('loader')).not.toBeInTheDocument();

        await act(async () => {
            finishRefresh(weatherResponse);
        });
    });
});
