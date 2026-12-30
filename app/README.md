# Weather App

A responsive weather forecast built with React, MobX, Chart.js, and OpenWeather. It supports city search, browser geolocation, daily forecasts, temperature-unit switching, and English, Polish, Russian, Ukrainian, and French UI languages.

## Requirements

- Node.js 20
- npm
- OpenWeather API keys with access to Current Weather, 5 day / 3 hour forecast, and One Call API 3.0

## Run locally

1. Install dependencies with `npm ci`.
2. Create an `.env` file in this directory:

   ```dotenv
   REACT_APP_KEY=your_openweathermap_api_key
   REACT_APP_KEY_SECOND=your_openweathermap_one_call_api_key
   ```

3. Start the development server with `npm start`.

The app runs at `http://localhost:3000`. Geolocation requires browser permission and a secure context (localhost is allowed).

The interface initially follows the browser language. Use the language selector to switch languages; the selected language is saved in the browser.

## Checks

- `npm test -- --watchAll=false --runInBand` runs the automated test suite once.
- `npm run build` creates the production build in `build/`.

GitHub Actions runs both checks on pushes to `main`/`master` and on pull requests.

## Project structure

- `src/App.js` coordinates loading, current conditions, and selected-day state.
- `src/weatherApi.js` builds OpenWeather requests and validates API responses.
- `src/location.js` handles geolocation and forecast/date transformations.
- `src/components/` contains the weather views and reusable UI.
- `src/store/` contains the MobX state store.

## Deployment

Firebase Hosting is configured in `firebase.json` to serve the `build/` directory. After authenticating with Firebase CLI and setting the required environment variables, run:

```sh
npm run build
npx firebase deploy --only hosting
```

## API key security

Create React App embeds `REACT_APP_*` values in the browser bundle. These keys are public and must not be treated as secrets. Restrict their usage and quotas in OpenWeather, and use a server-side proxy with abuse protection before relying on this app for public production traffic.
