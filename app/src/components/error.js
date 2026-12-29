import Forms from "./form";
import {useTranslation} from "react-i18next";

const Error = () => {
    const {t} = useTranslation();
    return (
        <div className='error'>
            <h2 className='text-center'>{t('error')}</h2>
            <h3>{t('Geolocation')},</h3>
            <h3>{t('title')}</h3>
            <Forms/>
        </div>
    );
};

export default Error;