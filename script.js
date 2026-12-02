(() => {
  "use strict";

  const STORAGE_KEY = "atmos_recent_cities_v1";
  const MAX_RECENT = 5;
  const DEFAULT_CITY = "London";

  const state = {
    unit: "C",
    currentLocation: null,
    weatherData: null,
    matchingLocations: [],
    recentSearches: [],
    isLoading: false,
    lastAttemptedAction: null,
    requestSeq: 0,
    activeController: null
  };

  // DOM References
  const searchForm = document.getElementById("search-form");
  const cityInput = document.getElementById("city-input");
  const searchBtn = document.getElementById("search-btn");
  const searchBtnLabel = document.getElementById("search-btn-label");
  const searchFeedback = document.getElementById("search-feedback");
  const unitCBtn = document.getElementById("unit-c-btn");
  const unitFBtn = document.getElementById("unit-f-btn");
  const recentWrap = document.getElementById("recent-searches-wrap");
  const recentList = document.getElementById("recent-searches-list");
  const disambiguationBar = document.getElementById("disambiguation-bar");
  const disambiguationList = document.getElementById("disambiguation-list");
  const errorBanner = document.getElementById("error-banner");
  const errorMessageEl = document.getElementById("error-message");
  const retryBtn = document.getElementById("retry-btn");
  const loadingSkeleton = document.getElementById("loading-skeleton");
  const weatherDashboard = document.getElementById("weather-dashboard");
  const cityHeadingEl = document.getElementById("city-heading");
  const locationSubtitleEl = document.getElementById("location-subtitle");
  const currentIconEl = document.getElementById("current-icon");
  const currentTempEl = document.getElementById("current-temp");
  const currentConditionEl = document.getElementById("current-condition");
  const feelsLikeEl = document.getElementById("feels-like");
  const tempRangeEl = document.getElementById("temp-range");
  const detailsGridEl = document.getElementById("weather-details-grid");
  const forecastGridEl = document.getElementById("forecast-grid");
  const srAnnouncer = document.getElementById("sr-announcer");

  // --- Weather Code Mappings & Icons ---

  const WMO_DESCRIPTIONS = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Light freezing drizzle",
    57: "Dense freezing drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    77: "Snow grains",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail"
  };

  function getWeatherDescription(code) {
    return WMO_DESCRIPTIONS[code] || "Variable conditions";
  }

  function getWeatherIcon(code) {
    if (code === 0 || code === 1) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="#F59E0B" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
    }
    if (code === 2) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41" stroke="#F59E0B"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128" stroke="#F59E0B"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z" stroke="#F1F5F9"/></svg>`;
    }
    if (code === 3) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="#94A3B8" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`;
    }
    if (code === 45 || code === 48) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="#94A3B8" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 17H7M17 21H9"/></svg>`;
    }
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" stroke="#CBD5E1"/><path d="M8 19v2M12 17v2M16 19v2"/></svg>`;
    }
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="#E2E8F0" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01"/></svg>`;
    }
    if (code >= 95) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="#F59E0B" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973" stroke="#CBD5E1"/><path d="m13 12-3 5h4l-3 5"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="#94A3B8" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`;
  }

  // --- Utilities ---

  function announce(message) {
    if (!srAnnouncer) return;
    srAnnouncer.textContent = "";
    window.requestAnimationFrame(() => {
      srAnnouncer.textContent = message;
    });
  }

  function convertTemperature(celsius, unit) {
    if (typeof celsius !== "number" || Number.isNaN(celsius)) return null;
    if (unit === "F") {
      return Math.round((celsius * 9) / 5 + 32);
    }
    return Math.round(celsius);
  }

  function formatTemp(celsius) {
    const val = convertTemperature(celsius, state.unit);
    return val === null ? "--" : `${val}°${state.unit}`;
  }

  function formatCompassDirection(degrees) {
    if (typeof degrees !== "number" || Number.isNaN(degrees)) return "";
    const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    return dirs[Math.round(degrees / 22.5) % 16];
  }

  function formatClockTime(isoString) {
    if (!isoString || typeof isoString !== "string") return "--";
    const timePart = isoString.split("T")[1];
    return timePart ? timePart.slice(0, 5) : "--";
  }

  function formatForecastDate(dateStr, index) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    const dayName =
      index === 0
        ? "Today"
        : new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(date);
    const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
    return { dayName, shortDate };
  }

  function getUvLabel(uv) {
    if (typeof uv !== "number" || Number.isNaN(uv)) return "";
    if (uv <= 2) return "Low";
    if (uv <= 5) return "Moderate";
    if (uv <= 7) return "High";
    if (uv <= 10) return "Very high";
    return "Extreme";
  }

  // --- LocalStorage (Recent Searches) ---

  function loadRecentSearches() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item) =>
            item &&
            typeof item.name === "string" &&
            typeof item.latitude === "number" &&
            typeof item.longitude === "number"
        )
        .slice(0, MAX_RECENT);
    } catch (_err) {
      return [];
    }
  }

  function saveRecentSearch(location) {
    const filtered = state.recentSearches.filter(
      (item) =>
        !(
          item.name.toLowerCase() === location.name.toLowerCase() &&
          (item.country || "").toLowerCase() === (location.country || "").toLowerCase()
        )
    );
    state.recentSearches = [location, ...filtered].slice(0, MAX_RECENT);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.recentSearches));
    } catch (_err) {
      // Ignore storage quota / privacy mode errors gracefully
    }
    renderRecentSearches();
  }

  // --- UI State Helpers ---

  function showLoading(isInitial) {
    state.isLoading = true;
    searchBtn.disabled = true;
    searchBtnLabel.textContent = "Searching...";
    if (isInitial) {
      loadingSkeleton.hidden = false;
      weatherDashboard.hidden = true;
    }
  }

  function hideLoading() {
    state.isLoading = false;
    searchBtn.disabled = false;
    searchBtnLabel.textContent = "Search";
    loadingSkeleton.hidden = true;
  }

  function showError(message, canRetry = false) {
    errorMessageEl.textContent = message;
    retryBtn.hidden = !canRetry;
    errorBanner.hidden = false;
    announce(message);
  }

  function hideError() {
    errorBanner.hidden = true;
    errorMessageEl.textContent = "";
    retryBtn.hidden = true;
  }

  function setSearchFeedback(message) {
    searchFeedback.textContent = message;
    if (message) {
      cityInput.setAttribute("aria-invalid", "true");
    } else {
      cityInput.removeAttribute("aria-invalid");
    }
  }

  // --- API Layer ---

  async function searchCity(query, signal) {
    const endpoint = new URL("https://geocoding-api.open-meteo.com/v1/search");
    endpoint.searchParams.set("name", query);
    endpoint.searchParams.set("count", "5");
    endpoint.searchParams.set("language", "en");
    endpoint.searchParams.set("format", "json");

    const response = await fetch(endpoint.toString(), { signal });
    if (!response.ok) {
      throw new Error(`Geocoding service returned HTTP ${response.status}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.results) || data.results.length === 0) {
      return [];
    }

    return data.results.map((item) => ({
      id: item.id,
      name: item.name,
      country: item.country || "",
      admin1: item.admin1 || "",
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone || "auto"
    }));
  }

  async function fetchWeather(latitude, longitude, timezone, signal) {
    const endpoint = new URL("https://api.open-meteo.com/v1/forecast");
    endpoint.searchParams.set("latitude", String(latitude));
    endpoint.searchParams.set("longitude", String(longitude));
    endpoint.searchParams.set(
      "current",
      "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,visibility,uv_index"
    );
    endpoint.searchParams.set(
      "daily",
      "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max"
    );
    endpoint.searchParams.set("timezone", timezone || "auto");
    endpoint.searchParams.set("forecast_days", "5");

    const response = await fetch(endpoint.toString(), { signal });
    if (!response.ok) {
      throw new Error(`Weather service returned HTTP ${response.status}`);
    }
    const data = await response.json();
    if (!data || !data.current || !data.daily || !Array.isArray(data.daily.time)) {
      throw new Error("Incomplete weather data received from API");
    }
    return data;
  }

  // --- Rendering ---

  function renderCurrentWeather() {
    const loc = state.currentLocation;
    const data = state.weatherData;
    if (!loc || !data) return;

    const current = data.current;
    const daily = data.daily;
    const conditionText = getWeatherDescription(current.weather_code);

    cityHeadingEl.textContent = loc.country ? `${loc.name}, ${loc.country}` : loc.name;
    const regionParts = [loc.admin1, data.timezone ? data.timezone.replace(/_/g, " ") : ""].filter(Boolean);
    locationSubtitleEl.textContent = regionParts.join(" · ");

    currentIconEl.innerHTML = getWeatherIcon(current.weather_code);
    currentTempEl.textContent = formatTemp(current.temperature_2m);
    currentConditionEl.textContent = conditionText;
    feelsLikeEl.textContent = formatTemp(current.apparent_temperature);

    const todayMax = daily.temperature_2m_max?.[0];
    const todayMin = daily.temperature_2m_min?.[0];
    tempRangeEl.textContent = `${formatTemp(todayMax)} / ${formatTemp(todayMin)}`;
  }

  function renderWeatherDetails() {
    const data = state.weatherData;
    if (!data) return;
    const current = data.current;
    const daily = data.daily;

    const visibilityKm =
      typeof current.visibility === "number" ? `${(current.visibility / 1000).toFixed(1)} km` : "--";
    const pressureVal =
      typeof current.surface_pressure === "number" ? `${Math.round(current.surface_pressure)} hPa` : "--";
    const humidityVal =
      typeof current.relative_humidity_2m === "number" ? `${Math.round(current.relative_humidity_2m)}%` : "--";
    const windSpeedVal =
      typeof current.wind_speed_10m === "number" ? `${Math.round(current.wind_speed_10m)} km/h` : "--";
    const windDirVal = formatCompassDirection(current.wind_direction_10m);
    const uvVal = typeof current.uv_index === "number" ? current.uv_index.toFixed(1) : "--";
    const uvSub = typeof current.uv_index === "number" ? getUvLabel(current.uv_index) : "";
    const sunrise = formatClockTime(daily.sunrise?.[0]);
    const sunset = formatClockTime(daily.sunset?.[0]);

    const cards = [
      {
        label: "Sunrise & Sunset",
        value: `${sunrise} / ${sunset}`,
        sub: "Local daylight window",
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v8"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m8 6 4-4 4 4"/><path d="M16 18a4 4 0 0 0-8 0"/></svg>`
      },
      {
        label: "Wind",
        value: windSpeedVal,
        sub: windDirVal ? `Direction: ${windDirVal} (${Math.round(current.wind_direction_10m)}°)` : "Surface wind",
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>`
      },
      {
        label: "Humidity",
        value: humidityVal,
        sub: "Relative humidity",
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`
      },
      {
        label: "Pressure",
        value: pressureVal,
        sub: "Surface atmospheric",
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>`
      },
      {
        label: "Visibility",
        value: visibilityKm,
        sub: "Horizontal sight range",
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`
      },
      {
        label: "UV Index",
        value: uvVal,
        sub: uvSub || "Solar irradiance",
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"/></svg>`
      }
    ];

    detailsGridEl.innerHTML = "";
    const fragment = document.createDocumentFragment();
    cards.forEach((card) => {
      const el = document.createElement("article");
      el.className = "detail-card";
      el.innerHTML = `
        <div class="detail-header">${card.icon}<span>${card.label}</span></div>
        <div class="detail-value">${card.value}</div>
        <div class="detail-sub">${card.sub}</div>
      `;
      fragment.appendChild(el);
    });
    detailsGridEl.appendChild(fragment);
  }

  function renderForecast() {
    const daily = state.weatherData?.daily;
    if (!daily || !Array.isArray(daily.time)) return;

    forecastGridEl.innerHTML = "";
    const fragment = document.createDocumentFragment();

    daily.time.slice(0, 5).forEach((dateStr, idx) => {
      const { dayName, shortDate } = formatForecastDate(dateStr, idx);
      const code = daily.weather_code?.[idx];
      const maxTemp = formatTemp(daily.temperature_2m_max?.[idx]);
      const minTemp = formatTemp(daily.temperature_2m_min?.[idx]);
      const condition = getWeatherDescription(code);

      const card = document.createElement("article");
      card.className = "forecast-card";
      card.innerHTML = `
        <div>
          <div class="forecast-day">${dayName}</div>
          <div class="forecast-date">${shortDate}</div>
        </div>
        <div class="forecast-icon">${getWeatherIcon(code)}</div>
        <div class="forecast-condition">${condition}</div>
        <div class="forecast-temps">
          <span class="forecast-max">${maxTemp}</span>
          <span class="forecast-min">${minTemp}</span>
        </div>
      `;
      fragment.appendChild(card);
    });

    forecastGridEl.appendChild(fragment);
  }

  function renderRecentSearches() {
    recentList.innerHTML = "";
    if (state.recentSearches.length === 0) {
      recentWrap.hidden = true;
      return;
    }

    recentWrap.hidden = false;
    const fragment = document.createDocumentFragment();
    state.recentSearches.forEach((loc) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.textContent = loc.country ? `${loc.name}, ${loc.country}` : loc.name;
      btn.addEventListener("click", () => {
        loadWeatherForLocation(loc);
      });
      li.appendChild(btn);
      fragment.appendChild(li);
    });
    recentList.appendChild(fragment);
  }

  function renderDisambiguation() {
    disambiguationList.innerHTML = "";
    const others = state.matchingLocations.slice(1);
    if (others.length === 0) {
      disambiguationBar.hidden = true;
      return;
    }

    disambiguationBar.hidden = false;
    const fragment = document.createDocumentFragment();
    others.forEach((loc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      const labelParts = [loc.name, loc.admin1, loc.country].filter(Boolean);
      btn.textContent = labelParts.join(", ");
      btn.addEventListener("click", () => {
        state.matchingLocations = [];
        renderDisambiguation();
        loadWeatherForLocation(loc);
      });
      fragment.appendChild(btn);
    });
    disambiguationList.appendChild(fragment);
  }

  function renderAllWeather() {
    weatherDashboard.hidden = false;
    renderCurrentWeather();
    renderWeatherDetails();
    renderForecast();
  }

  // --- Orchestration ---

  async function loadWeatherForLocation(location, isInitial = false) {
    if (state.activeController) {
      state.activeController.abort();
    }
    const controller = new AbortController();
    state.activeController = controller;
    const mySeq = ++state.requestSeq;

    state.lastAttemptedAction = () => loadWeatherForLocation(location, isInitial);
    hideError();
    showLoading(isInitial);

    try {
      const weatherData = await fetchWeather(
        location.latitude,
        location.longitude,
        location.timezone,
        controller.signal
      );
      if (mySeq !== state.requestSeq) return;

      state.currentLocation = location;
      state.weatherData = weatherData;
      saveRecentSearch(location);
      renderAllWeather();
      announce(`Loaded weather for ${location.name}`);
    } catch (err) {
      if (err.name === "AbortError" || mySeq !== state.requestSeq) return;
      const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
      showError(
        isOffline
          ? "You appear to be offline. Check your internet connection and try again."
          : "Unable to fetch weather data right now. Please try again.",
        true
      );
    } finally {
      if (mySeq === state.requestSeq) {
        hideLoading();
      }
    }
  }

  async function handleCitySearch(rawQuery) {
    const query = rawQuery.trim();
    if (!query) {
      setSearchFeedback("Please enter a city name.");
      cityInput.focus();
      return;
    }

    if (query.length < 2 || /^[^a-zA-Z\u00C0-\u024F]+$/.test(query)) {
      setSearchFeedback("Please enter a valid city name.");
      cityInput.focus();
      return;
    }

    if (state.isLoading) {
      return;
    }

    setSearchFeedback("");
    hideError();

    if (state.activeController) {
      state.activeController.abort();
    }
    const controller = new AbortController();
    state.activeController = controller;
    const mySeq = ++state.requestSeq;

    state.lastAttemptedAction = () => handleCitySearch(query);
    showLoading(state.weatherData === null);

    try {
      const matches = await searchCity(query, controller.signal);
      if (mySeq !== state.requestSeq) return;

      if (matches.length === 0) {
        state.matchingLocations = [];
        renderDisambiguation();
        hideLoading();
        showError(`No matching city found for "${query}". Try another spelling.`, false);
        return;
      }

      const primary = matches[0];
      state.matchingLocations = matches;
      renderDisambiguation();

      const weatherData = await fetchWeather(
        primary.latitude,
        primary.longitude,
        primary.timezone,
        controller.signal
      );
      if (mySeq !== state.requestSeq) return;

      state.currentLocation = primary;
      state.weatherData = weatherData;
      saveRecentSearch(primary);
      renderAllWeather();
      cityInput.value = "";
      announce(`Showing weather for ${primary.name}, ${primary.country}`);
    } catch (err) {
      if (err.name === "AbortError" || mySeq !== state.requestSeq) return;
      showError("Could not reach the weather service. Please check your connection and retry.", true);
    } finally {
      if (mySeq === state.requestSeq) {
        hideLoading();
      }
    }
  }

  function setUnit(nextUnit) {
    if (nextUnit !== "C" && nextUnit !== "F") return;
    if (state.unit === nextUnit) return;
    state.unit = nextUnit;

    unitCBtn.classList.toggle("is-active", nextUnit === "C");
    unitCBtn.setAttribute("aria-pressed", String(nextUnit === "C"));
    unitFBtn.classList.toggle("is-active", nextUnit === "F");
    unitFBtn.setAttribute("aria-pressed", String(nextUnit === "F"));

    if (state.weatherData) {
      renderAllWeather();
    }
    announce(`Switched temperature unit to ${nextUnit === "C" ? "Celsius" : "Fahrenheit"}`);
  }

  // --- Initialization ---

  function init() {
    state.recentSearches = loadRecentSearches();
    renderRecentSearches();

    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      handleCitySearch(cityInput.value);
    });

    cityInput.addEventListener("input", () => {
      if (searchFeedback.textContent) {
        setSearchFeedback("");
      }
    });

    unitCBtn.addEventListener("click", () => setUnit("C"));
    unitFBtn.addEventListener("click", () => setUnit("F"));

    retryBtn.addEventListener("click", () => {
      if (typeof state.lastAttemptedAction === "function") {
        state.lastAttemptedAction();
      }
    });

    if (state.recentSearches.length > 0) {
      loadWeatherForLocation(state.recentSearches[0], true);
    } else {
      showLoading(true);
      searchCity(DEFAULT_CITY)
        .then((matches) => {
          if (matches.length > 0) {
            return loadWeatherForLocation(matches[0], true);
          }
          hideLoading();
          showError("Unable to load default city weather.", true);
          return null;
        })
        .catch(() => {
          hideLoading();
          state.lastAttemptedAction = () => init();
          showError("Unable to load initial weather data. Please retry.", true);
        });
    }
  }

  init();
})();
