import Forms from "./form";
import {useTranslation} from "react-i18next";

const getErrorTranslationKey = error => {
    if (error && error.code === 1) return 'Location permission denied';
    if (error && error.code === 2) return 'Location unavailable';
    if (error && error.code === 3) return 'Location timeout';
    if (error && error.message === 'Geolocation is not supported by this browser') {
        return 'Geolocation unsupported';
    }

    return 'Weather request failed';
};

const Error = ({error, onRetry}) => {
    const {t} = useTranslation();
    const errorKey = getErrorTranslationKey(error);
    const isLocationError = errorKey !== 'Weather request failed';
    const canRetry = errorKey !== 'Location permission denied' && errorKey !== 'Geolocation unsupported';
    const hintKey = errorKey === 'Location permission denied'
        ? 'Location denied settings hint'
        : errorKey === 'Geolocation unsupported'
            ? 'Geolocation unsupported hint'
            : isLocationError
                ? 'Location fallback hint'
                : 'Weather fallback hint';

    return (
        <div className='error'>
            <h2 className='text-center'>{t('error')}</h2>
            <h3>{t(errorKey)}</h3>
            <p>{t(hintKey)}</p>
            <h3>{t('title')}</h3>
            <Forms/>
            {canRetry && <button type="button" onClick={onRetry}>{t('Try again')}</button>}
        </div>
    );
};

export default Error;