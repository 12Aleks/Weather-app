import  {useCallback, useContext, useEffect, useRef, useState} from 'react';
import {Col, Container, Row} from "react-bootstrap";
import 'bootstrap/dist/css/bootstrap.min.css';
import {observer} from "mobx-react-lite";
import {runInAction} from "mobx";
import Current from "./components/current";
import Forms from "./components/form";
import ListDays from "./components/listDays";
import Future from "./components/future";
import SunLoader from "./components/SunLoader";
import {useTranslation} from "react-i18next";

import {convert, formatTime, getLanguage, getLocation} from "./location";
import {getSeasonalBackground} from "./season";
import {loadSavedCity, saveCityPreference} from "./cityPreference";
import {Context} from "./index";
import Error from "./components/error";


const KEY = process.env.REACT_APP_KEY;
const KEY_S = process.env.REACT_APP_KEY_SECOND;

const App = observer(() => {
    const {data} = useContext(Context);
    const {t} = useTranslation();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const lang = getLanguage();
    const requestId = useRef(0);
    const activeTemp = useRef(data.temp);
    const restoredCity = useRef(false);

    const getLocationsWeather = useCallback(async (temp, city) => {
        const currentRequestId = ++requestId.current;
        const isUnitRefresh = data.today && temp !== data.temp;
        if (!isUnitRefresh) setLoading(true);
        setError(null);

        try {
            const {coords} = await getLocation(city);
            const {latitude, longitude} = coords;

            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
                throw new Error('Unable to determine valid coordinates');
            }

            const urls = [
                `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&lang=${lang}&units=${temp}&appid=${KEY}`,
                `https://api.openweathermap.org/data/3.0/onecall?lat=${latitude}&lon=${longitude}&lang=${lang}&units=${temp}&appid=${KEY_S}`,
                `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&lang=${lang}&units=${temp}&appid=${KEY}`,
            ];
            const responses = await Promise.all(urls.map(url => fetch(url)));
            const results = await Promise.all(responses.map(async response => {
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.message || 'Weather service request failed');
                }
                return result;
            }));

            if (currentRequestId !== requestId.current) return;

            const [currentData, futureData, forecastData] = results;
            if (!currentData.main || !currentData.sys || !currentData.weather ||
                !futureData.daily || !forecastData.list) {
                throw new Error('Weather service returned incomplete data');
            }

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

    useEffect(() => {
        if (!restoredCity.current) {
            restoredCity.current = true;
            const savedCity = data.city ? '' : loadSavedCity();
            if (savedCity) {
                data.setCity(savedCity);
                return;
            }
        }

        getLocationsWeather(activeTemp.current, data.city);
    }, [data, data.city, getLocationsWeather]);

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
            <Row>
                <Col md={12} className="px-md-0">
                    <div className={loading ? 'wrapper loading' : 'wrapper'}>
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
