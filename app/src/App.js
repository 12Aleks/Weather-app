import  {useCallback, useContext, useEffect, useRef, useState} from 'react';
import {Col, Container, Dropdown, Row} from "react-bootstrap";
import 'bootstrap/dist/css/bootstrap.min.css';
import {observer} from "mobx-react-lite";
import {runInAction} from "mobx";
import Current from "./components/current";
import Forms from "./components/form";
import ListDays from "./components/listDays";
import Future from "./components/future";
import SunLoader from "./components/SunLoader";
import {useTranslation} from "react-i18next";

import {convert, formatTime, getLanguage, getLocation, LANGUAGE_OPTIONS, saveLanguagePreference} from "./location";
import {getSeasonalBackground} from "./season";
import {loadSavedCity, saveCityPreference} from "./cityPreference";
import {Context} from "./index";
import Error from "./components/error";
import {getWeatherData} from "./weatherApi";

const App = observer(() => {
    const {data} = useContext(Context);
    const {t, i18n} = useTranslation();
    const lang = (i18n.resolvedLanguage || i18n.language || getLanguage()).slice(0, 2).toLowerCase();
    const weatherIcon = data.today && data.today.icon;
    const isDarkTime = Boolean(weatherIcon && weatherIcon.endsWith('n'));
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const requestId = useRef(0);
    const activeTemp = useRef(data.temp);
    const restoredCity = useRef(false);
    const previousLanguage = useRef(lang);

    const getLocationsWeather = useCallback(async (temp, city, {silent = false} = {}) => {
        const currentRequestId = ++requestId.current;
        const isUnitRefresh = data.today && temp !== data.temp;
        if (!isUnitRefresh && !silent) setLoading(true);
        setError(null);

        try {
            const {coords} = await getLocation(city);
            const {latitude, longitude} = coords;

            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
                throw new Error('Unable to determine valid coordinates');
            }

            if (currentRequestId !== requestId.current) return;

            const {currentData, futureData, forecastData} = await getWeatherData({
                latitude,
                longitude,
                lang,
                units: temp,
            });

            if (currentRequestId !== requestId.current) return;

            if (city) {
                saveCityPreference(city);
            }

            const timezoneOffset = currentData.timezone || 0;
            runInAction(() => {
                activeTemp.current = temp;
                data.setTemp(temp);
                data.setToday({
                    city: currentData.name,
                    country: currentData.sys.country,
                    lang,
                    curTemp: Math.ceil(currentData.main.temp),
                    icon: currentData.weather[0].icon,
                    description: currentData.weather[0].description,
                    sunrise: formatTime(lang, currentData.sys.sunrise, timezoneOffset),
                    sunset: formatTime(lang, currentData.sys.sunset, timezoneOffset),
                    wind: currentData.wind,
                    latitude,
                    longitude,
                    timezoneOffset,
                });
                data.setDay({
                    data: convert(lang, undefined, timezoneOffset),
                });
                data.setListDays({
                    week: futureData.daily.slice(0, 5),
                    current: futureData.daily.slice(0, 1),
                });
                data.setWeek(forecastData);
                data.setSelectedDay(null);
            });
        } catch (error) {
            if (currentRequestId === requestId.current) {
                setError(error);
            }
        } finally {
            if (currentRequestId === requestId.current) {
                setLoading(false);
            }
        }
    }, [data, lang]);

    const updateTemp = () => {
        const temp = data.temp === 'metric' ? 'imperial' : 'metric';
        getLocationsWeather(temp, data.city);
    };

    const retryWeather = () => getLocationsWeather(activeTemp.current, data.city);

    const updateLanguage = nextLanguage => {
        saveLanguagePreference(nextLanguage);
        i18n.changeLanguage(nextLanguage);
    };

    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    useEffect(() => {
        const languageChanged = previousLanguage.current !== lang;
        previousLanguage.current = lang;

        if (!restoredCity.current) {
            restoredCity.current = true;
            const savedCity = data.city ? '' : loadSavedCity();
            if (savedCity) {
                data.setCity(savedCity);
                return;
            }
        }

        getLocationsWeather(activeTemp.current, data.city, {
            silent: languageChanged && Boolean(data.today),
        });
    }, [data, data.city, getLocationsWeather, lang]);

    const updateSelected = value => {
        data.setSelectedDay(value);
        data.setDay({
            data: {
                weekday: value.dayDate.weekday,
                day: value.dayDate.long
            },
        })
    };

    const currentDay = useCallback(() => {
        data.setSelectedDay(null);
        data.setActive(null);
        data.setDay({
            data: convert(data.today.lang, undefined, data.today.timezoneOffset),
        });
    }, [data]);

    useEffect(() => {
        const resetSelectedDayOnSmallScreen = () => {
            if (window.innerWidth <= 576 && data.selectedDay) {
                currentDay();
            }
        };

        window.addEventListener('resize', resetSelectedDayOnSmallScreen);
        resetSelectedDayOnSmallScreen();
        return () => window.removeEventListener('resize', resetSelectedDayOnSmallScreen);
    }, [currentDay, data.selectedDay]);

    return (
        <Container fluid style={{backgroundImage: `url(${getSeasonalBackground(new Date(), data.today && data.today.latitude)})`}} className={error && 'error'}>
            {isDarkTime && <div className="night-overlay" aria-hidden="true" />}
            <Row>
                <Col md={12} className="px-md-0">
                    <div className={loading ? 'wrapper loading' : 'wrapper'}>
                        {!loading && <div className="language-control">
                            <Dropdown alignRight onSelect={updateLanguage}>
                                <Dropdown.Toggle
                                    id="language-picker"
                                    aria-label={t('Language')}
                                    className="language-toggle"
                                    variant="light">
                                    {lang.toUpperCase()}
                                </Dropdown.Toggle>
                                <Dropdown.Menu className="language-menu">
                                    {LANGUAGE_OPTIONS.map(({code, label}) => (
                                        <Dropdown.Item key={code} eventKey={code} active={code === lang}>
                                            {label}
                                        </Dropdown.Item>
                                    ))}
                                </Dropdown.Menu>
                            </Dropdown>
                        </div>}
                        {loading  ? <SunLoader size={96} text={t('Loading weather')} /> : error? <div className='main_wrapper'><Error error={error} onRetry={retryWeather} /></div> : <div className='main_wrapper'>
                            <h1>{t('Weather forecast')}</h1>
                            <p className={data.selectedDay ? 'weather-date forecast-date' : 'weather-date'}>{data.day.data.weekday}, {data.day.data.day}</p>
                            <div className={data.selectedDay ? 'main forecast-selected' : 'main'}>
                                <div className='data'>
                                    <p>{!data.city ? `${t('Locality')}` : `${t('City')}`}: {data.today.city}, {data.today.country}</p>
                                    {data.city && error ? <button type="button" className='hover' onClick={() => {
                                        data.setActive(null);
                                        data.setCity('');
                                    }}>{t('Current')}</button> : !error && <div className="city-search"><Forms /></div>
                                    }
                                    {data.selectedDay && <button type="button" className='hover return-current' onClick={currentDay}>{t('more')}</button>}
                                </div>
                                <div className="current-view">
                                    <button
                                        type="button"
                                        onClick={updateTemp}
                                        className="ToggleSwitch"
                                        aria-label={t('Temperature unit')}
                                        aria-pressed={data.temp !== 'metric'}>
                                        <div
                                            className={data.temp !== 'metric' ? 'knob active' : 'knob'}>
                                            {data.temp !== 'metric' ? `\u2109` : '\u2103'}
                                        </div>
                                    </button>
                                    <Current/>
                                </div>
                                {data.selectedDay && <div className="forecast-view"><Future/></div>}
                            </div>
                            <div className="future_wrapper">
                                {
                                    data.listDays.week.map((el, index) => {
                                        return <ListDays key={el.dt}
                                                         day={el}
                                                         index={index}
                                                         setSelected={updateSelected}/>
                                    })
                                }
                            </div>
                        </div>}
                    </div>
                </Col>
            </Row>
        </Container>
    );
});

export default App;
