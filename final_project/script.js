// --- Utilities: DOM helpers ---
const $ = (sel) => document.querySelector(sel);
const setText = (sel, value) => ($(sel).textContent = value);

// --- Elements ---
//document.querySelector('#search-form');

const form = $('#search-form');
const input = $('#city-input');
const alertBox = $('#alert');
const weatherDisplay = $('#weather-display');
const forecastSection = $('#forecast');
const forecastGrid = $('#forecast-grid');
const datetimeCard = $('#datetime');

// --- Submit handler ---
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = input.value.trim();
  if (!query) return;

  hideAlert();
  showLoadingState(true);

  try {
    // 1) Geocode city -> lat/lon
    const place = await geocodeCity(query); // throws if not found
    const { latitude, longitude, timezone, name, country, admin1 } = place;

    // 2) Fetch current + 5 days (we'll display next 4)
    const wx = await getWeather(latitude, longitude, timezone);
    console.log('weather data', wx)

    // 3) Update current card
    $('#city-name').textContent = name;
    $('#region').textContent = [admin1, country].filter(Boolean).join(', ');

    setText('#temperature', `${Math.round(wx.current.temperature_2m)}°C`);
    setText('#humidity', `${wx.current.relative_humidity_2m}%`);
    setText('#wind', `${Math.round(wx.current.wind_speed_10m)} km/h`);
    setText('#condition', codeToLabel(wx.current.weather_code));

    // Icon for current
    $('#current-icon').innerHTML = iconForCode(wx.current.weather_code, true);

    // 4) Date/time in location TZ
    updateDateTime(timezone);

    // 5) Forecast (skip index 0 = today)
    const days = wx.daily.time.map((iso, i) => ({
      iso,
      tmax: Math.round(wx.daily.temperature_2m_max[i]),
      tmin: Math.round(wx.daily.temperature_2m_min[i]),
      code: wx.daily.weather_code[i]
    })).slice(1, 5);

    renderForecast(days, timezone);

    // Show sections
    weatherDisplay.classList.remove('hidden');
    datetimeCard.classList.remove('hidden');
    forecastSection.classList.remove('hidden');
  } catch (err) {
    showAlert(err.message || 'Something went wrong. Please try again.');
  } finally {
    showLoadingState(false);
  }
});

// --- Open-Meteo: Geocoding ---
async function geocodeCity(query){
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Could not look up the location.');
  const data = await res.json();
  if(!data.results || !data.results.length) throw new Error('City not found. Try a more specific name.');
  return data.results[0];
}

// --- Open-Meteo: Forecast ---
async function getWeather(lat, lon, tz){
  const params = new URLSearchParams({
    latitude: lat, longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    forecast_days: '5',
    timezone: tz
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Failed to fetch weather for that location.');
  return res.json();
}

// --- Date/Time in target timezone ---
function updateDateTime(ianaTz){
  const now = new Date();
  const date = now.toLocaleDateString(undefined, {
    timeZone: ianaTz, year:'numeric', month:'short', day:'numeric', weekday:'short'
  });
  const time = now.toLocaleTimeString(undefined, { timeZone: ianaTz });
  setText('#current-date', date);
  setText('#current-time', time);
}

// --- Forecast renderer ---
function renderForecast(days, tz){
  forecastGrid.innerHTML = '';
  days.forEach(d => {
    const label = formatISODate(d.iso, tz);
    const icon = iconForCode(d.code);
    const html = `
      <div class="day" role="group" aria-label="${label} forecast">
        <p class="label">${label}</p>
        <div class="small-icon" aria-hidden="true">${icon}</div>
        <p class="range">${d.tmax}° / ${d.tmin}°C</p>
        <p>${codeToLabel(d.code)}</p>
      </div>`;
    const el = document.createElement('div');
    el.innerHTML = html;
    // inner wrapper has .day; unwrap to avoid extra div
    forecastGrid.appendChild(el.firstElementChild);
  });
}

// --- Helpers ---
function formatISODate(iso, ianaTz){
  // noon to avoid DST edge cases
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString(undefined, { timeZone: ianaTz, weekday:'short', month:'short', day:'numeric' });
}

function showAlert(msg){
  alertBox.textContent = msg;
  alertBox.classList.remove('hidden');
}
function hideAlert(){ alertBox.classList.add('hidden'); alertBox.textContent=''; }

function showLoadingState(on){
  weatherDisplay.classList.toggle('loading', on);
  $('#city-name').textContent = on ? 'Loading…' : $('#city-name').textContent;
}

// --- Weather code → label (WMO) ---
function codeToLabel(code){
  const map = {
    0:'Clear sky',
    1:'Mainly clear', 2:'Partly cloudy', 3:'Overcast',
    45:'Fog', 48:'Depositing rime fog',
    51:'Light drizzle', 53:'Moderate drizzle', 55:'Dense drizzle',
    56:'Light freezing drizzle', 57:'Dense freezing drizzle',
    61:'Light rain', 63:'Moderate rain', 65:'Heavy rain',
    66:'Light freezing rain', 67:'Heavy freezing rain',
    71:'Light snow', 73:'Moderate snow', 75:'Heavy snow',
    77:'Snow grains',
    80:'Light rain showers', 81:'Moderate rain showers', 82:'Violent rain showers',
    85:'Light snow showers', 86:'Heavy snow showers',
    95:'Thunderstorm',
    96:'Thunderstorm w/ light hail', 99:'Thunderstorm w/ heavy hail'
  };
  return map[code] ?? `Code ${code}`;
}

// --- Weather code → inline SVG icon ---
function iconForCode(code, big=false){
  // minimalist, accessible, no external assets
  const size = big ? 80 : 42;
  const sun = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor"/><g stroke="currentColor" stroke-linecap="round"><path d="M12 1v3M12 20v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M1 12h3M20 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"/></g></svg>`;
  const cloud = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M7 18h8a5 5 0 0 0 0-10 6 6 0 0 0-11.54 2.17A4.5 4.5 0 0 0 7 18Z" fill="currentColor"/></svg>`;
  const rain = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M7 16h8a5 5 0 0 0 0-10 6 6 0 0 0-11.54 2.17A4.5 4.5 0 0 0 7 16Z" fill="currentColor"/><g stroke="currentColor" stroke-linecap="round"><path d="M8 18v3"/><path d="M12 18v3"/><path d="M16 18v3"/></g></svg>`;
  const snow = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M7 16h8a5 5 0 0 0 0-10 6 6 0 0 0-11.54 2.17A4.5 4.5 0 0 0 7 16Z" fill="currentColor"/><g stroke="currentColor" stroke-linecap="round"><path d="M8 19l1 2"/><path d="M12 19l1 2"/><path d="M16 19l1 2"/></g></svg>`;
  const storm = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M7 15h8a5 5 0 0 0 0-10 6 6 0 0 0-11.54 2.17A4.5 4.5 0 0 0 7 15Z" fill="currentColor"/><path d="M10 15l-2 4h3l-1 4 4-6h-3l1-2z" fill="#000" opacity=".3"/></svg>`;
  const drizzle = rain;
  const fog = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M5 10h14M3 13h18M5 16h14" stroke="currentColor" stroke-linecap="round" stroke-width="2"/></svg>`;

  if ([0].includes(code)) return sun;
  if ([1,2,3].includes(code)) return cloud;
  if ([51,53,55,56,57].includes(code)) return drizzle;
  if ([61,63,65,66,67,80,81,82].includes(code)) return rain;
  if ([71,73,75,77,85,86].includes(code)) return snow;
  if ([95,96,99].includes(code)) return storm;
  if ([45,48].includes(code)) return fog;
  return cloud;
}
