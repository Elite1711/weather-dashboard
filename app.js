// Configuration des API
const CONFIG = {
    WEATHER_API_KEY: '5dbd4132f93ed95298da7254d83c3425',
    NEWS_API_KEY: 'aebdeae043144f3c8e70bfb9f96bd683', 
    WEATHER_BASE_URL: 'https://api.openweathermap.org/data/2.5',
    NEWS_BASE_URL: 'https://newsapi.org/v2'
};

// État global
let currentCity = 'Paris';
let currentUnit = 'metric'; // metric = Celsius, imperial = Fahrenheit
let currentNewsPage = 1;
let currentNewsQuery = '';
let currentNewsCategory = 'technology';
let newsTotalResults = 0;

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initClock();
    initGeolocation();
    loadWeather(currentCity);
    loadNews();
    setupEventListeners();
    checkNotificationPermission();
});

// ==================== THÈME ====================
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function updateThemeIcon(theme) {
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) {
        themeBtn.innerHTML = theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

// ==================== HORLOGE ====================
function initClock() {
    updateClock();
    setInterval(updateClock, 1000);
}

function updateClock() {
    const now = new Date();
    
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    
    document.getElementById('hours').textContent = hours;
    document.getElementById('minutes').textContent = minutes;
    document.getElementById('seconds').textContent = seconds;
    
    const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    
    document.getElementById('dayName').textContent = days[now.getDay()];
    document.getElementById('fullDate').textContent = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

// ==================== MÉTÉO ====================
async function loadWeather(city) {
    try {
        showLoading('weatherContent');
        
        const currentWeatherUrl = `${CONFIG.WEATHER_BASE_URL}/weather?q=${city}&units=${currentUnit}&lang=fr&appid=${CONFIG.WEATHER_API_KEY}`;
        const forecastUrl = `${CONFIG.WEATHER_BASE_URL}/forecast?q=${city}&units=${currentUnit}&lang=fr&appid=${CONFIG.WEATHER_API_KEY}`;
        
        const [currentResponse, forecastResponse] = await Promise.all([
            fetch(currentWeatherUrl),
            fetch(forecastUrl)
        ]);
        
        if (!currentResponse.ok) throw new Error('Ville non trouvée');
        
        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();
        
        displayWeather(currentData);
        displayForecast(forecastData);
        generateAITip(currentData);
        
        // Changer le fond selon la météo
        changeBackgroundByWeather(currentData.weather[0].main);
        
        currentCity = city;
    } catch (error) {
        console.error('Erreur météo:', error);
        displayWeatherError(error.message);
    }
}

function displayWeather(data) {
    const weatherContent = document.getElementById('weatherContent');
    const temp = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const weatherIcon = getWeatherIcon(data.weather[0].main);
    
    weatherContent.innerHTML = `
        <div class="weather-main">
            <div class="weather-temp-section">
                <div class="weather-icon">${weatherIcon}</div>
                <div class="temperature">${temp}°${currentUnit === 'metric' ? 'C' : 'F'}</div>
                <div class="weather-description">${data.weather[0].description}</div>
                <div class="feels-like">Ressenti: ${feelsLike}°${currentUnit === 'metric' ? 'C' : 'F'}</div>
            </div>
            <div class="weather-details">
                <div class="detail-item">
                    <i class="fas fa-tint"></i>
                    <div><span>Humidité</span><br>${data.main.humidity}%</div>
                </div>
                <div class="detail-item">
                    <i class="fas fa-wind"></i>
                    <div><span>Vent</span><br>${Math.round(data.wind.speed * 3.6)} km/h</div>
                </div>
                <div class="detail-item">
                    <i class="fas fa-compress-alt"></i>
                    <div><span>Pression</span><br>${data.main.pressure} hPa</div>
                </div>
                <div class="detail-item">
                    <i class="fas fa-map-marker-alt"></i>
                    <div><span>Localisation</span><br>${data.name}, ${data.sys.country}</div>
                </div>
            </div>
        </div>
    `;
}

function displayForecast(data) {
    const forecastContent = document.getElementById('forecastContent');
    const dailyForecasts = {};
    
    // Grouper les prévisions par jour
    data.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
        
        if (!dailyForecasts[day] && Object.keys(dailyForecasts).length < 5) {
            dailyForecasts[day] = {
                temp: Math.round(item.main.temp),
                icon: item.weather[0].main,
                description: item.weather[0].description
            };
        }
    });
    
    forecastContent.innerHTML = Object.entries(dailyForecasts).map(([day, forecast]) => `
        <div class="forecast-card">
            <div class="forecast-day">${day}</div>
            <div class="forecast-icon">${getWeatherIcon(forecast.icon)}</div>
            <div class="forecast-temp">${forecast.temp}°${currentUnit === 'metric' ? 'C' : 'F'}</div>
            <div class="forecast-desc">${forecast.description}</div>
        </div>
    `).join('');
}

function getWeatherIcon(weatherMain) {
    const icons = {
        'Clear': '<i class="fas fa-sun"></i>',
        'Clouds': '<i class="fas fa-cloud"></i>',
        'Rain': '<i class="fas fa-cloud-rain"></i>',
        'Snow': '<i class="fas fa-snowflake"></i>',
        'Thunderstorm': '<i class="fas fa-bolt"></i>',
        'Drizzle': '<i class="fas fa-cloud-rain"></i>',
        'Mist': '<i class="fas fa-smog"></i>',
        'Smoke': '<i class="fas fa-smog"></i>',
        'Haze': '<i class="fas fa-smog"></i>',
        'Dust': '<i class="fas fa-tachometer-alt"></i>',
        'Fog': '<i class="fas fa-smog"></i>'
    };
    return icons[weatherMain] || '<i class="fas fa-cloud-sun"></i>';
}

function changeBackgroundByWeather(weather) {
    const body = document.body;
    const gradient = {
        'Clear': 'linear-gradient(135deg, #f59e0b, #fcd34d)',
        'Clouds': 'linear-gradient(135deg, #64748b, #94a3b8)',
        'Rain': 'linear-gradient(135deg, #1e293b, #0f172a)',
        'Snow': 'linear-gradient(135deg, #e2e8f0, #cbd5e1)',
        'Thunderstorm': 'linear-gradient(135deg, #1e1b4b, #0f172a)'
    };
    
    if (gradient[weather]) {
        body.style.background = gradient[weather];
    }
}

function generateAITip(weatherData) {
    const temp = weatherData.main.temp;
    const condition = weatherData.weather[0].main;
    const humidity = weatherData.main.humidity;
    
    let tip = '';
    
    if (condition === 'Rain') {
        tip = '🌧️ N\'oubliez pas votre parapluie aujourd\'hui ! Les routes peuvent être glissantes.';
    } else if (condition === 'Clear' && temp > 25) {
        tip = '☀️ Il fait chaud ! Pensez à vous hydrater et à porter de la crème solaire.';
    } else if (condition === 'Clear' && temp < 10) {
        tip = '❄️ Il fait froid mais le ciel est dégagé. Parfait pour une promenade bien emmitouflé !';
    } else if (humidity > 80) {
        tip = '💧 L\'humidité est élevée aujourd\'hui. L\'air peut sembler lourd, restez dans des endroits aérés.';
    } else if (condition === 'Snow') {
        tip = '⛄ La neige est au rendez-vous ! Attention sur les routes et habillez-vous chaudement.';
    } else {
        tip = '🌈 Profitez bien de cette journée ! La météo est idéale pour vos activités extérieures.';
    }
    
    document.getElementById('aiTipContent').innerHTML = `<p class="ai-tip-text">🤖 Conseil IA : ${tip}</p>`;
}

function toggleTempUnit() {
    currentUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
    const btn = document.getElementById('tempUnitToggle');
    btn.textContent = currentUnit === 'metric' ? '°C' : '°F';
    loadWeather(currentCity);
}

// ==================== GÉOLOCALISATION ====================
function initGeolocation() {
    if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await getCityFromCoords(latitude, longitude);
                displayLocation(latitude, longitude);
            },
            (error) => {
                console.error('Erreur géolocalisation:', error);
                displayLocationError(error.message);
            }
        );
    } else {
        displayLocationError('Géolocalisation non supportée');
    }
}

async function getCityFromCoords(lat, lon) {
    try {
        const url = `${CONFIG.WEATHER_BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${CONFIG.WEATHER_API_KEY}`;
        const response = await fetch(url);
        const data = await response.json();
        currentCity = data.name;
        await loadWeather(currentCity);
    } catch (error) {
        console.error('Erreur récupération ville:', error);
    }
}

function displayLocation(lat, lon) {
    const locationContent = document.getElementById('locationContent');
    locationContent.innerHTML = `
        <div style="text-align: center;">
            <i class="fas fa-map-pin" style="font-size: 48px; color: var(--accent-primary);"></i>
            <p><strong>Latitude:</strong> ${lat.toFixed(4)}</p>
            <p><strong>Longitude:</strong> ${lon.toFixed(4)}</p>
            <p><strong>Ville actuelle:</strong> ${currentCity}</p>
            <div style="margin-top: 15px; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 12px;">
                <i class="fas fa-map"></i> Position détectée automatiquement
            </div>
        </div>
    `;
}

// ==================== ACTUALITÉS ====================
async function loadNews() {
    try {
        showLoading('newsContent');
        
        let url = `${CONFIG.NEWS_BASE_URL}/everything?q=${currentNewsQuery || currentNewsCategory}&language=fr&pageSize=12&page=${currentNewsPage}&apiKey=${CONFIG.NEWS_API_KEY}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            // Fallback pour NewsAPI qui peut avoir des restrictions
            displayMockNews();
            return;
        }
        
        const data = await response.json();
        newsTotalResults = Math.min(data.totalResults, 100);
        displayNews(data.articles);
        updatePagination();
    } catch (error) {
        console.error('Erreur actualités:', error);
        displayMockNews();
    }
}

function displayNews(articles) {
    const newsContent = document.getElementById('newsContent');
    
    if (!articles || articles.length === 0) {
        newsContent.innerHTML = '<p style="text-align: center;">Aucune actualité trouvée</p>';
        return;
    }
    
    newsContent.innerHTML = articles.map(article => `
        <div class="news-card" onclick="window.open('${article.url}', '_blank')">
            <img src="${article.urlToImage || 'https://via.placeholder.com/300x180?text=No+Image'}" alt="${article.title}" class="news-image" onerror="this.src='https://via.placeholder.com/300x180?text=Image+non+disponible'">
            <div class="news-content">
                <h3 class="news-title">${article.title || 'Sans titre'}</h3>
                <p class="news-description">${article.description || 'Description non disponible'}</p>
                <div class="news-meta">
                    <span><i class="fas fa-building"></i> ${article.source.name || 'Source inconnue'}</span>
                    <span><i class="fas fa-calendar"></i> ${new Date(article.publishedAt).toLocaleDateString('fr-FR')}</span>
                </div>
                <a href="${article.url}" target="_blank" class="read-more">Lire plus <i class="fas fa-arrow-right"></i></a>
            </div>
        </div>
    `).join('');
}

function displayMockNews() {
    const mockNews = [
        {
            title: "L'IA générative révolutionne le développement web en 2024",
            description: "Découvrez comment l'intelligence artificielle transforme les pratiques des développeurs...",
            url: "#",
            urlToImage: "https://images.unsplash.com/photo-1677442136019-21780ecad995",
            source: { name: "TechCrunch France" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "Nouveau framework JavaScript : performance et simplicité",
            description: "Un acteur majeur du web dévoile sa solution pour des applications plus rapides...",
            url: "#",
            urlToImage: "https://images.unsplash.com/photo-1555066931-4365d14bab8c",
            source: { name: "Dev Blog" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "Cybersécurité : les tendances à surveiller en 2024",
            description: "Analyse des menaces émergentes et des solutions de protection innovantes...",
            url: "#",
            urlToImage: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b",
            source: { name: "Security Mag" },
            publishedAt: new Date().toISOString()
        }
    ];
    displayNews(mockNews);
}

function updatePagination() {
    const totalPages = Math.ceil(newsTotalResults / 12);
    document.getElementById('pageInfo').textContent = `Page ${currentNewsPage} / ${totalPages || 1}`;
    document.getElementById('prevPage').disabled = currentNewsPage === 1;
    document.getElementById('nextPage').disabled = currentNewsPage === totalPages;
}

// ==================== UTILITAIRES ====================
function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i><p>Chargement...</p></div>';
    }
}

function displayWeatherError(message) {
    const weatherContent = document.getElementById('weatherContent');
    weatherContent.innerHTML = `
        <div style="text-align: center; color: #ef4444;">
            <i class="fas fa-exclamation-triangle" style="font-size: 48px;"></i>
            <p>Erreur: ${message}</p>
            <button onclick="loadWeather('Paris')" style="margin-top: 10px; padding: 8px 16px; background: var(--accent-primary); border: none; border-radius: 8px; cursor: pointer;">Réessayer</button>
        </div>
    `;
}

function displayLocationError(message) {
    const locationContent = document.getElementById('locationContent');
    locationContent.innerHTML = `
        <div style="text-align: center; color: #f59e0b;">
            <i class="fas fa-map-marker-alt" style="font-size: 48px;"></i>
            <p>${message}</p>
            <p>Veuillez autoriser la géolocalisation</p>
        </div>
    `;
}

function checkNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        setTimeout(() => {
            const toast = document.getElementById('notificationToast');
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 5000);
        }, 3000);
    }
}

function enableNotifications() {
    if ('Notification' in window) {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                new Notification('Smart Dashboard', {
                    body: 'Les notifications sont maintenant activées !',
                    icon: 'https://via.placeholder.com/64'
                });
                document.getElementById('notificationToast').classList.remove('show');
            }
        });
    }
}

// ==================== ÉVÉNEMENTS ====================
function setupEventListeners() {
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    document.getElementById('searchBtn').addEventListener('click', () => {
        const city = document.getElementById('citySearch').value.trim();
        if (city) loadWeather(city);
    });
    document.getElementById('citySearch').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const city = document.getElementById('citySearch').value.trim();
            if (city) loadWeather(city);
        }
    });
    document.getElementById('refreshWeatherBtn').addEventListener('click', () => loadWeather(currentCity));
    document.getElementById('tempUnitToggle').addEventListener('click', toggleTempUnit);
    document.getElementById('newsCategory').addEventListener('change', (e) => {
        currentNewsCategory = e.target.value;
        currentNewsQuery = '';
        currentNewsPage = 1;
        loadNews();
    });
    document.getElementById('searchNewsBtn').addEventListener('click', () => {
        currentNewsQuery = document.getElementById('newsSearch').value.trim();
        currentNewsPage = 1;
        loadNews();
    });
    document.getElementById('prevPage').addEventListener('click', () => {
        if (currentNewsPage > 1) {
            currentNewsPage--;
            loadNews();
        }
    });
    document.getElementById('nextPage').addEventListener('click', () => {
        currentNewsPage++;
        loadNews();
    });
    document.getElementById('enableNotifications').addEventListener('click', enableNotifications);
}