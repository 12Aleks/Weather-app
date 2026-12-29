import  {useCallback, useContext, useEffect, useRef, useState} from 'react';
import {Col, Container, Row, Spinner} from "react-bootstrap";
import 'bootstrap/dist/css/bootstrap.min.css';
import {observer} from "mobx-react-lite";
import {runInAction} from "mobx";
import Current from "./components/current";
import Forms from "./components/form";
import ListDays from "./components/listDays";
import Future from "./components/future";
import {useTranslation} from "react-i18next";

import Background from './assets/background/spring.jpg'

import {convert, formatTime, getLanguage, getLocation} from "./location";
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

    useEffect(() => {
        getLocationsWeather(activeTemp.current, data.city);
    }, [data.city, getLocationsWeather]);

    const updateSelected = value => {
        data.setSelectedDay(value);
        data.setDay({
            data: {
                weekday: value.dayDate.weekday,
                day: value.dayDate.long
            },
        })
    };

    const currentDay = () => {
        data.setSelectedDay(null);
        data.setActive(null);
        data.setDay({
            data: convert(data.today.lang, undefined, data.today.timezoneOffset),
        });
    };
    return (
        <Container fluid style={{backgroundImage: `url(${Background})`}} className={error && 'error'}>
            <Row>
                <Col md={12}>
                    <div className={loading ? 'wrapper loading' : 'wrapper'}>
                        {loading  ? <Spinner animation="border" variant="dark"/> : error? <div className='main_wrapper'><Error error={error} /></div> : <div className='main_wrapper'>
                            <h1>{t('Weather forecast')}</h1>
                            <p className="weather-date">{data.day.data.weekday}, {data.day.data.day}</p>
                            <div className="main">
                                <div className='data'>
                                    <p>{!data.city ? `${t('Locality')}` : `${t('City')}`}: {data.today.city}, {data.today.country}</p>
                                    {data.city && error ? <button type="button" className='hover' onClick={() => {
                                        data.setActive(null);
                                        data.setCity('');
                                    }}>{t('Current')}</button> : !data.selectedDay && !error && <Forms />
                                    }
                                    {data.selectedDay && <button type="button" className='hover' onClick={currentDay}>{t('more')}</button>}
                                </div>
                                {data.selectedDay ?
                                    <Future/> :
                                    <div>
                                        <div onClick={updateTemp} className="ToggleSwitch">
                                            <div
                                                className={data.temp !== 'metric' ? 'knob active' : 'knob'}>
                                                {data.temp !== 'metric' ? `\u2109` : '\u2103'}
                                            </div>
                                        </div>
                                        <Current/>
                                    </div>
                                }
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
