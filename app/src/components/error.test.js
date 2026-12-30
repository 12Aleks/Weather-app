import React from 'react';
import '@testing-library/jest-dom';
import {fireEvent, render, screen} from '@testing-library/react';
import ErrorScreen from './error';
import {Context} from '../index';

jest.mock('../index', () => {
    const React = require('react');
    return {Context: React.createContext(null)};
});

jest.mock('react-i18next', () => ({
    useTranslation: () => ({t: key => key}),
}));

const renderError = (error, onRetry = jest.fn()) => {
    const data = {city: '', setCity: jest.fn()};
    render(
        <Context.Provider value={{data}}>
            <ErrorScreen error={error} onRetry={onRetry}/>
        </Context.Provider>
    );

    return {data, onRetry};
};

describe('location error screen', () => {
    it('shows browser settings guidance and city search after location permission is denied', () => {
        renderError({code: 1});

        expect(screen.getByText('Location permission denied')).toBeInTheDocument();
        expect(screen.getByText('Location denied settings hint')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('enter')).toBeInTheDocument();
        expect(screen.queryByRole('button', {name: 'Try again'})).not.toBeInTheDocument();
    });

    it('offers a retry after a geolocation timeout', () => {
        const onRetry = jest.fn();
        renderError({code: 3}, onRetry);

        fireEvent.click(screen.getByRole('button', {name: 'Try again'}));

        expect(screen.getByText('Location timeout')).toBeInTheDocument();
        expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it('keeps city search available after a weather request error', () => {
        const onRetry = jest.fn();
        const {data} = renderError(new Error('city not found'), onRetry);
        const input = screen.getByPlaceholderText('enter');

        fireEvent.change(input, {target: {value: '  Paris  '}});
        fireEvent.submit(input.closest('form'));
        fireEvent.click(screen.getByRole('button', {name: 'Try again'}));

        expect(screen.getByText('Weather request failed')).toBeInTheDocument();
        expect(data.setCity).toHaveBeenCalledWith('Paris');
        expect(onRetry).toHaveBeenCalledTimes(1);
    });
});
