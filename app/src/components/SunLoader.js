import './SunLoader.scss';

const rayAngles = Array.from({length: 12}, (_, index) => index * 30);

const SunLoader = ({size = 96, showText = true, text = 'Загружаем погоду…'}) => (
    <div className="sun-loader" role="status" aria-label={showText ? undefined : text}>
        <div className="sun-loader__visual" style={{width: size, height: size}} aria-hidden="true">
            <svg className="sun-loader__rays" viewBox="0 0 96 96">
                {rayAngles.map(angle => (
                    <path
                        key={angle}
                        d="M48 3 L54 24 L42 24 Z"
                        transform={`rotate(${angle} 48 48)`}
                    />
                ))}
            </svg>
            <span className="sun-loader__disc" />
        </div>
        {showText && <span className="sun-loader__text">{text}</span>}
    </div>
);

export default SunLoader;
