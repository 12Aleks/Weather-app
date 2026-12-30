import React from 'react';
import '@testing-library/jest-dom';
import {render, screen, waitFor} from '@testing-library/react';
import Future from './future';
import {Context} from '../index';

jest.mock('../index', () => {
    const React = require('react');
    return {Context: React.createContext(null)};
});

jest.mock('../icons', () => ({}));

jest.mock('react-chartjs-2', () => {
    const React = require('react');
    return {
        Line: ({data, id}) => React.createElement('canvas', {
            id,
            'data-label-count': data.labels.length,
        }),
    };
});

describe('Future chart', () => {
    beforeEach(() => {
        jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            createLinearGradient: () => ({addColorStop: jest.fn()}),
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('renders valid empty chart data before loading the selected day values', async () => {
        const data = {
            temp: 'metric',
            selectedDay: {
                rez: {
                    temps: [12, 15],
                    images: [],
                    descriptions: [],
                    time: ['12:00', '15:00'],
                },
            },
        };

        render(
            <Context.Provider value={{data}}>
                <Future/>
            </Context.Provider>
        );

        await waitFor(() => {
            expect(document.getElementById('canvas')).toHaveAttribute('data-label-count', '2');
        });
    });
});
