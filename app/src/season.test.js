import {getSeasonalBackground} from './season';
import autumnBackground from './assets/background/autumn.jpg';
import springBackground from './assets/background/spring.jpg';
import summerBackground from './assets/background/summer.jpg';
import winterBackground from './assets/background/winter.jpg';

describe('seasonal backgrounds', () => {
    it('selects the northern hemisphere background by month', () => {
        expect(getSeasonalBackground(new Date(2025, 0, 15), 45)).toBe(winterBackground);
        expect(getSeasonalBackground(new Date(2025, 3, 15), 45)).toBe(springBackground);
        expect(getSeasonalBackground(new Date(2025, 6, 15), 45)).toBe(summerBackground);
        expect(getSeasonalBackground(new Date(2025, 9, 15), 45)).toBe(autumnBackground);
    });

    it('uses the opposite seasons in the southern hemisphere', () => {
        expect(getSeasonalBackground(new Date(2025, 0, 15), -34)).toBe(summerBackground);
        expect(getSeasonalBackground(new Date(2025, 6, 15), -34)).toBe(winterBackground);
    });
});
