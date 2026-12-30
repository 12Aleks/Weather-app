import {useContext} from 'react';
import Image from 'react-bootstrap/Image';
import MinMax from "./minMax";
import icons from "../icons";
import {convert, weekWeather} from "../location";
import {useTranslation} from "react-i18next";

import {observer} from "mobx-react-lite";
import {Context} from "../index";

const ListDays = observer(({day, index, setSelected}) => {
    const {data} = useContext(Context);
    const {t} = useTranslation();

    const {long, weekday} = convert(data.today.lang, day.dt, data.today.timezoneOffset);

    const getDay = (select, long, weekday) => {
        data.setActive(select)
        setSelected({
            rez: weekWeather(data.week.list, select),
            dayDate: {long, weekday}
        });
    };
    const handleKeyDown = event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            getDay(index, long, weekday);
        }
    };

    return (
        <div
            style={{width: 20 + '%'}}
            className={data.active === index? 'day active': 'day'}
            onClick={() => getDay(index, long, weekday)}
            onKeyDown={handleKeyDown}
            role="button"
            tabIndex={0}
            aria-pressed={data.active === index}
        >
            {index ? <div><p>{weekday}</p>
                    <p>{long}</p></div>:
                <div><p className='today'>{t('Today')}</p></div>
            }
            <Image src={icons[`${day.weather[0].icon}`]} alt={day.weather[0].description}/>
            <MinMax  state={day}/>
        </div>
    );
});

export default ListDays;