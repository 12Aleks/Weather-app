import autumnBackground from './assets/background/autumn.jpg';
import springBackground from './assets/background/spring.jpg';
import summerBackground from './assets/background/summer.jpg';
import winterBackground from './assets/background/winter.jpg';

const northernSeasons = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
const southernSeasons = ['summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter', 'winter', 'spring', 'spring', 'spring', 'summer'];
const seasonalBackgrounds = {
    autumn: autumnBackground,
    spring: springBackground,
    summer: summerBackground,
    winter: winterBackground,
};

export function getSeasonalBackground(date, latitude = 0) {
    const seasons = latitude < 0 ? southernSeasons : northernSeasons;
    return seasonalBackgrounds[seasons[date.getMonth()]];
}
