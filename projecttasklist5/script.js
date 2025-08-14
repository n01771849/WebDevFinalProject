document.getElementById('search-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const city = document.getElementById('city-input').value;

  
  document.getElementById('city-name').textContent = city;
  document.getElementById('temperature').textContent = '27°C';
  document.getElementById('humidity').textContent = '65%';
  document.getElementById('wind').textContent = '12 km/h';
  document.getElementById('condition').textContent = 'Sunny';

  document.getElementById('weather-display').classList.remove('hidden');
});
