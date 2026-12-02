# Atmos — Weather Dashboard

A live, responsive weather dashboard built with **HTML5**, **CSS3**, **Vanilla JavaScript (ES6+)**, **Fetch API**, and **Open-Meteo** for InternCircle Project 04.

## Features

- **City search with geocoding**: Search any city via button click or `Enter`, with whitespace trimming, invalid-input validation, loading states, race-condition protection (`AbortController`), and multi-match city disambiguation.
- **Current weather**: Real-time temperature, condition description, custom inline SVG weather icon, feels-like temperature, and daily high/low.
- **5-day forecast**: Daily forecast cards with day name, date, condition icon, description, and max/min temperatures.
- **Atmospheric details**: Sunrise & sunset times, wind speed & compass direction, relative humidity, surface pressure (`hPa`), visibility (`km`), and UV index.
- **Celsius / Fahrenheit toggle**: Instant local temperature conversion across all values without extra API calls.
- **Recent searches**: Persisted in `localStorage` (`atmos_recent_cities_v1`), deduplicated, and capped at 5 cities.
- **Resilient error handling**: Clear user-facing error banners with retry support for network failures, API errors, and unknown cities.

## Technologies

- HTML5 (semantic landmarks, accessible form controls, ARIA live regions)
- CSS3 (CSS custom properties, Grid, Flexbox, responsive media queries, `prefers-reduced-motion`)
- Vanilla JavaScript (ES6+, `fetch()`, `async/await`, `AbortController`, `localStorage`)

## APIs Used

- **Open-Meteo Geocoding API**: `https://geocoding-api.open-meteo.com/v1/search`
- **Open-Meteo Weather Forecast API**: `https://api.open-meteo.com/v1/forecast`

## Project Structure

```text
project-04/
├── index.html
├── styles.css
├── script.js
├── README.md
└── .gitignore
```

## Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/mrprince6299/weather-dashboard.git
   cd weather-dashboard
   ```
2. Serve the directory with any static HTTP server:
   ```bash
   python -m http.server 4175
   ```
3. Open `http://localhost:4175` in your browser.

## Testing

The application is verified with `node --check script.js` and an automated Playwright Chromium QA suite covering real Open-Meteo API calls, mocked network/HTTP error states, unit conversion, `localStorage` recent searches, keyboard accessibility, and 6 responsive viewports (`320px`–`1440px`).

## Live Demo

- GitHub: `https://github.com/mrprince6299/weather-dashboard`
- Live Website: `https://weather-dashboard.vercel.app` *(updated after Vercel deployment)*
