document.getElementById('search-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const city = document.getElementById('city-input').value;

  // Set dummy weather values
  document.getElementById('city-name').textContent = city;
  document.getElementById('temperature').textContent = '27°C';
  document.getElementById('humidity').textContent = '65%';
  document.getElementById('wind').textContent = '12 km/h';
  document.getElementById('condition').textContent = 'Sunny';

  // Show weather card
  document.getElementById('weather-display').classList.remove('hidden');

  // Show current date & time
  updateDateTime();

  // Show dummy 4-day forecast
  renderForecast(dummyForecast);
});

function updateDateTime() {
  const now = new Date();
  const date = now.toLocaleDateString();
  const time = now.toLocaleTimeString();

  document.getElementById('current-date').textContent = date;
  document.getElementById('current-time').textContent = time;
  document.getElementById('datetime').classList.remove('hidden');
}

function renderForecast(forecastData) {
  const forecastContainer = document.getElementById('forecast-grid');
  forecastContainer.innerHTML = '';

  forecastData.forEach(day => {
    const div = document.createElement('div');
    div.innerHTML = `
      <p class="label">${day.date}</p>
      <p>${day.temp}°C</p>
      <p>${day.condition}</p>
    `;
    forecastContainer.appendChild(div);
  });

  document.getElementById('forecast').classList.remove('hidden');
}

// Dummy forecast data (for now)
const dummyForecast = [
  { date: 'Tomorrow', temp: 24, condition: 'Partly Cloudy' },
  { date: 'Day 2', temp: 26, condition: 'Sunny' },
  { date: 'Day 3', temp: 23, condition: 'Rain' },
  { date: 'Day 4', temp: 25, condition: 'Clear' }
];
