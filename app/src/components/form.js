import {useContext, useState} from 'react';
import {Form, Button} from "react-bootstrap";
import {useTranslation} from "react-i18next";
import {Context} from "../index";
import {observer} from "mobx-react-lite";

const Forms = observer(() => {
    const {data} = useContext(Context);
    const {t} = useTranslation();
    const [value, setValue] = useState('');

    function submitForm(event) {
        event.preventDefault();
        const city = value.trim();
        if (!city) return;

        data.setCity(city);
        setValue('')
    }

    return (
        <Form className='form' onSubmit={submitForm}>
            <Form.Control
                type="text"
                value={value}
                placeholder={t('enter')}

                required
                onChange={event => setValue(event.target.value)}
            />
            <Button type="submit" variant="primary">
                {t('Submit')}
            </Button>
        </Form>
    );
});

export default Forms;
