import {useCallback, useContext, useEffect, useState} from 'react';
import {Line} from "react-chartjs-2";
import {Chart} from 'chart.js';
import ChartDataLabels from "chartjs-plugin-datalabels";
import icons from "../icons";
import {Image} from "react-bootstrap";
import {observer} from 'mobx-react-lite';
import {Context} from "../index";


Chart.register(ChartDataLabels);

const Future = observer(() => {

    const {data} = useContext(Context);

    const [weather, setWeather] = useState(() => ({labels: [], datasets: []}));
    const [options, setOptions] = useState(() => ({responsive: true}));
    const {temps, images, descriptions, time} = data.selectedDay.rez;

    const chart = useCallback((temps, gradient, time) => {
        setWeather({
            labels: time,
            datasets: [
                {
                    label: '# of Votes',
                    data: temps,
                    fill: true,
                    scaleBeginAtZero: true,
                    radius: 1,
                    backgroundColor: gradient,
                    borderSize: .5,
                    borderColor: 'rgba(12,22,98, 0.1)',
                },
            ]
        });

        setOptions({
            animation: false,
            responsive: true,
            elements: {
                line: {
                    tension: .4
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    display: false,
                },
                x: {
                    grid: {
                        display: false,
                    }
                }
            },
            layout: {
                padding: {
                    top: 20,
                    right: 20,
                    bottom: 20,
                    left: 20,
                }
            },

            plugins: {
                legend: {
                    display: false
                },
                datalabels: {
                    display: context => {
                        const isNarrowChart = context.chart.width < 400;
                        const hasManyPoints = context.dataset.data.length > 5;

                        if (isNarrowChart && hasManyPoints && context.dataIndex % 2 !== 0) {
                            return false;
                        }

                        return 'auto';
                    },
                    color: '#343E3D',
                    backgroundColor: 'rgba(245, 245, 245, 0.96)',
                    borderRadius: 2,
                    padding: 2,
                    font: context => ({
                        weight: '500',
                        size: context.chart.width < 400 ? 10 : 12,
                    }),
                    formatter: (val) => {
                        return val + ` ${data.temp !== 'metric' ? `\u2109` : '\u2103'}`
                    },
                },
            },
        })
    }, [data.temp]);


    useEffect(() => {
        let ctx = document.getElementById('canvas').getContext("2d")
        let gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(26,70,183, .2)');
        gradient.addColorStop(.6, 'rgba(12,22,98,.6)');
        gradient.addColorStop(1, 'rgba(12,22,98, 1)');
        chart(temps, gradient, time)
    }, [chart, temps, time]);

    return (
        <div>
            <div className="weather_icons">
                {
                    images.map((img, index) => {
                        return <Image src={icons[`${img}`]} alt={descriptions[index]} key={index}/>

                    })
                }
            </div>
            <div className='futureDay'>
                <Line id='canvas' data={weather} options={options}/>
            </div>
        </div>
    );
});

export default Future;
