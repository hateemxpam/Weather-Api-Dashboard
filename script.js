// Configuration
const CONFIG = {
    API_KEY: '9f274cb0b895a4d5172392c81ead9a4b',
    BASE_URL: 'https://api.openweathermap.org/data/2.5',
    UNITS: {
        metric: { temp: '°C', speed: 'm/s', pressure: 'hPa' },
        imperial: { temp: '°F', speed: 'mph', pressure: 'hPa' }
    }
};

// State management
let currentUnit = 'metric';
let currentCharts = {};

// DOM Elements
const elements = {
    time: document.getElementById('time'),
    date: document.getElementById('date'),
    citySearch: document.getElementById('citySearch'),
    searchButton: document.getElementById('searchButton'),
    locationButton: document.getElementById('locationButton'),
    celsiusBtn: document.getElementById('celsiusBtn'),
    fahrenheitBtn: document.getElementById('fahrenheitBtn'),
    loadingSpinner: document.getElementById('loadingSpinner'),
    errorMessage: document.getElementById('errorMessage'),
    errorText: document.getElementById('errorText'),
    mainContent: document.getElementById('mainContent'),
    cityName: document.getElementById('cityName'),
    temperature: document.getElementById('temperature'),
    tempUnit: document.getElementById('tempUnit'),
    feelsLike: document.getElementById('feelsLike'),
    weatherDescription: document.getElementById('weatherDescription'),
    weatherIcon: document.getElementById('weatherIcon'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('windSpeed'),
    visibility: document.getElementById('visibility'),
    cloudiness: document.getElementById('cloudiness'),
    pressure: document.getElementById('pressure'),
    tempRange: document.getElementById('tempRange'),
    sunrise: document.getElementById('sunrise'),
    sunset: document.getElementById('sunset'),
    forecastGrid: document.getElementById('forecastGrid'),
    aiAssistantButton: document.getElementById('aiAssistantButton'),
    aiAssistantModal: document.getElementById('aiAssistantModal'),
    chatInput: document.getElementById('chatInput'),
    sendButton: document.getElementById('sendButton'),
    chatOutput: document.getElementById('chat-output')
};

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    updateDateTime();
    setInterval(updateDateTime, 1000);
});

function initializeApp() {
    // Check for saved city preference
    const savedCity = localStorage.getItem('lastCity');
    if (savedCity) {
        elements.citySearch.value = savedCity;
        getWeatherData();
    }
}

function setupEventListeners() {
    // Search functionality
    elements.searchButton.addEventListener('click', getWeatherData);
    elements.citySearch.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') getWeatherData();
    });

    // Location button
    elements.locationButton.addEventListener('click', getCurrentLocation);

    // Unit toggle
    elements.celsiusBtn.addEventListener('click', () => changeUnit('metric'));
    elements.fahrenheitBtn.addEventListener('click', () => changeUnit('imperial'));

    // AI Assistant
    elements.aiAssistantButton.addEventListener('click', openAIAssistant);
    document.querySelector('.close').addEventListener('click', closeAIAssistant);
    elements.sendButton.addEventListener('click', handleChatQuery);
    elements.chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleChatQuery();
    });

    // Close modal on outside click
    window.addEventListener('click', (event) => {
        if (event.target === elements.aiAssistantModal) {
            closeAIAssistant();
        }
    });
}

function updateDateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', {
        hour12: true,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    const dateString = now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    elements.time.textContent = timeString;
    elements.date.textContent = dateString;
    
    // Add subtle animation to time updates
    elements.time.style.transform = 'scale(1.05)';
    setTimeout(() => {
        elements.time.style.transform = 'scale(1)';
    }, 200);
}

function showLoading() {
    elements.loadingSpinner.style.display = 'block';
    elements.mainContent.style.display = 'none';
    hideError();
}

function hideLoading() {
    elements.loadingSpinner.style.display = 'none';
    elements.mainContent.style.display = 'block';
}

function showError(message) {
    elements.errorText.textContent = message;
    elements.errorMessage.style.display = 'flex';
    hideLoading();
}

function hideError() {
    elements.errorMessage.style.display = 'none';
}

async function getWeatherData() {
    const city = elements.citySearch.value.trim();
    if (!city) {
        showError('Please enter a city name.');
        return;
    }

    showLoading();
    try {
        const currentWeatherResponse = await fetch(
            `${CONFIG.BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${CONFIG.API_KEY}&units=${currentUnit}`
        );
        const currentWeatherData = await currentWeatherResponse.json();

        if (currentWeatherResponse.ok) {
            localStorage.setItem('lastCity', city);
            displayCurrentWeather(currentWeatherData);
            await get5DayForecast(currentWeatherData.coord.lat, currentWeatherData.coord.lon);
            hideLoading();
        } else {
            throw new Error(currentWeatherData.message || 'City not found');
        }
    } catch (error) {
        showError(`Error: ${error.message}`);
    }
}

async function getCurrentLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser.');
        return;
    }

    showLoading();
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const { latitude, longitude } = position.coords;
                const response = await fetch(
                    `${CONFIG.BASE_URL}/weather?lat=${latitude}&lon=${longitude}&appid=${CONFIG.API_KEY}&units=${currentUnit}`
                );
                const data = await response.json();

                if (response.ok) {
                    elements.citySearch.value = data.name;
                    localStorage.setItem('lastCity', data.name);
                    displayCurrentWeather(data);
                    await get5DayForecast(latitude, longitude);
                    hideLoading();
                } else {
                    throw new Error(data.message || 'Location not found');
                }
            } catch (error) {
                showError(`Error: ${error.message}`);
            }
        },
        (error) => {
            showError(`Location error: ${error.message}`);
        }
    );
}

function displayCurrentWeather(data) {
    // Add entrance animation
    const weatherCards = document.querySelectorAll('.temperature-weather, .details, .sunrise-sunset');
    weatherCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        setTimeout(() => {
            card.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 200);
    });

    // Update basic weather info with animations
    animateValue(elements.temperature, 0, Math.round(data.main.temp), 1000);
    elements.cityName.textContent = `${data.name}, ${data.sys.country}`;
    elements.tempUnit.textContent = CONFIG.UNITS[currentUnit].temp;
    animateValue(elements.feelsLike, 0, Math.round(data.main.feels_like), 800);
    elements.weatherDescription.textContent = data.weather[0].description;
    
    // Update weather icon with fade effect
    elements.weatherIcon.style.opacity = '0';
    elements.weatherIcon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
    elements.weatherIcon.style.display = 'block';
    setTimeout(() => {
        elements.weatherIcon.style.transition = 'opacity 0.5s ease';
        elements.weatherIcon.style.opacity = '1';
    }, 100);

    // Update detailed weather info with staggered animations
    const detailElements = [
        { element: elements.humidity, value: data.main.humidity },
        { element: elements.windSpeed, value: data.wind.speed },
        { element: elements.visibility, value: (data.visibility / 1000).toFixed(1) },
        { element: elements.cloudiness, value: data.clouds.all },
        { element: elements.pressure, value: data.main.pressure }
    ];

    detailElements.forEach((item, index) => {
        setTimeout(() => {
            animateValue(item.element, 0, item.value, 600);
        }, index * 150);
    });

    // Update temperature range
    setTimeout(() => {
        elements.tempRange.textContent = `${Math.round(data.main.temp_min)}/${Math.round(data.main.temp_max)}`;
    }, 800);

    // Update sun times with fade effect
    const sunriseTime = new Date(data.sys.sunrise * 1000).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    const sunsetTime = new Date(data.sys.sunset * 1000).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    setTimeout(() => {
        elements.sunrise.style.opacity = '0';
        elements.sunrise.textContent = sunriseTime;
        setTimeout(() => {
            elements.sunrise.style.transition = 'opacity 0.5s ease';
            elements.sunrise.style.opacity = '1';
        }, 50);
    }, 1000);

    setTimeout(() => {
        elements.sunset.style.opacity = '0';
        elements.sunset.textContent = sunsetTime;
        setTimeout(() => {
            elements.sunset.style.transition = 'opacity 0.5s ease';
            elements.sunset.style.opacity = '1';
        }, 50);
    }, 1200);
}

// Helper function to animate numeric values
function animateValue(element, start, end, duration) {
    const startTime = performance.now();
    const startValue = start;
    const change = end - start;
    
    function updateValue(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function for smooth animation
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const currentValue = startValue + (change * easeOutQuart);
        
        element.textContent = Math.round(currentValue);
        
        if (progress < 1) {
            requestAnimationFrame(updateValue);
        }
    }
    
    requestAnimationFrame(updateValue);
}

async function get5DayForecast(lat, lon) {
    try {
        const response = await fetch(
            `${CONFIG.BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}&units=${currentUnit}`
        );
        const data = await response.json();

        if (response.ok) {
            displayForecast(data);
            displayCharts(data);
        } else {
            throw new Error(data.message || 'Forecast not available');
        }
    } catch (error) {
        console.error('Forecast error:', error);
    }
}

function displayForecast(data) {
    // Get daily forecasts (every 24 hours)
    const dailyForecasts = data.list.filter((item, index) => index % 8 === 0).slice(0, 5);
    
    elements.forecastGrid.innerHTML = '';
    
    dailyForecasts.forEach((forecast, index) => {
        const date = new Date(forecast.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dayDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const forecastDay = document.createElement('div');
        forecastDay.className = 'forecast-day';
        forecastDay.style.opacity = '0';
        forecastDay.style.transform = 'translateY(30px)';
        forecastDay.innerHTML = `
            <h4>${dayName}</h4>
            <p class="forecast-date">${dayDate}</p>
            <img src="https://openweathermap.org/img/wn/${forecast.weather[0].icon}.png" alt="Weather icon">
            <p class="forecast-temp">${Math.round(forecast.main.temp)}${CONFIG.UNITS[currentUnit].temp}</p>
            <p class="forecast-desc">${forecast.weather[0].description}</p>
            <div class="forecast-details">
                <span>H: ${Math.round(forecast.main.temp_max)}°</span>
                <span>L: ${Math.round(forecast.main.temp_min)}°</span>
            </div>
        `;
        
        elements.forecastGrid.appendChild(forecastDay);
        
        // Staggered entrance animation
        setTimeout(() => {
            forecastDay.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
            forecastDay.style.opacity = '1';
            forecastDay.style.transform = 'translateY(0)';
        }, index * 200);
    });
}

function displayCharts(data) {
    // Destroy existing charts
    Object.values(currentCharts).forEach(chart => {
        if (chart) chart.destroy();
    });
    currentCharts = {};

    const temperatures = data.list.map(item => item.main.temp);
    const weatherConditions = data.list.map(item => item.weather[0].main);
    const labels = data.list.map(item => new Date(item.dt * 1000).toLocaleDateString());

    // Enhanced color palette for dark theme
    const chartColors = {
        primary: '#4c9fd5',
        secondary: '#377297',
        accent: '#f6ad55',
        success: '#48bb78',
        warning: '#ed8936',
        danger: '#f56565',
        info: '#4299e1',
        purple: '#9f7aea',
        pink: '#ed64a6',
        teal: '#38b2ac'
    };

    // Doughnut Chart - Weather Conditions Distribution
    const conditionCounts = {};
    weatherConditions.forEach(condition => {
        conditionCounts[condition] = (conditionCounts[condition] || 0) + 1;
    });

    const doughnutCtx = document.getElementById('doughnutChart').getContext('2d');
    currentCharts.doughnut = new Chart(doughnutCtx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(conditionCounts),
            datasets: [{
                data: Object.values(conditionCounts),
                backgroundColor: [
                    chartColors.primary,
                    chartColors.secondary,
                    chartColors.accent,
                    chartColors.success,
                    chartColors.warning,
                    chartColors.danger,
                    chartColors.info,
                    chartColors.purple
                ],
                borderWidth: 0,
                hoverBorderWidth: 2,
                hoverBorderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true,
                        font: {
                            size: 12,
                            color: '#fff'
                        },
                        generateLabels: function(chart) {
                            const data = chart.data;
                            if (data.labels.length && data.datasets.length) {
                                return data.labels.map((label, i) => {
                                    const dataset = data.datasets[0];
                                    const value = dataset.data[i];
                                    const total = dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100).toFixed(1);
                                    return {
                                        text: `${label} (${percentage}%)`,
                                        fillStyle: dataset.backgroundColor[i],
                                        strokeStyle: dataset.backgroundColor[i],
                                        lineWidth: 0,
                                        pointStyle: 'circle',
                                        hidden: false,
                                        index: i
                                    };
                                });
                            }
                            return [];
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(43, 43, 53, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#cfcfcf',
                    borderColor: chartColors.primary,
                    borderWidth: 1,
                    cornerRadius: 8,
                    displayColors: true
                }
            },
            animation: {
                animateRotate: true,
                animateScale: true
            }
        }
    });

    // Line Chart - Temperature Trend
    const lineCtx = document.getElementById('lineChart').getContext('2d');
    currentCharts.line = new Chart(lineCtx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: `Temperature (${CONFIG.UNITS[currentUnit].temp})`,
                data: temperatures,
                borderColor: chartColors.primary,
                backgroundColor: `rgba(76, 159, 213, 0.1)`,
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: chartColors.primary,
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 6,
                pointHoverRadius: 8,
                pointHoverBackgroundColor: chartColors.accent,
                pointHoverBorderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(43, 43, 53, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#cfcfcf',
                    borderColor: chartColors.primary,
                    borderWidth: 1,
                    cornerRadius: 8,
                    displayColors: false
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false
                    },
                    ticks: {
                        font: { 
                            size: 12,
                            color: '#cfcfcf'
                        },
                        color: '#cfcfcf'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: { 
                            size: 10,
                            color: '#cfcfcf'
                        },
                        color: '#cfcfcf',
                        maxTicksLimit: 8
                    }
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeInOutQuart'
            }
        }
    });

    // Bar Chart - Temperature Comparison
    const barCtx = document.getElementById('barChart').getContext('2d');
    currentCharts.bar = new Chart(barCtx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: `Temperature (${CONFIG.UNITS[currentUnit].temp})`,
                data: temperatures,
                backgroundColor: temperatures.map(temp => {
                    if (temp > 25) return chartColors.danger;
                    if (temp > 15) return chartColors.warning;
                    if (temp > 5) return chartColors.info;
                    return chartColors.primary;
                }),
                borderColor: temperatures.map(temp => {
                    if (temp > 25) return chartColors.danger;
                    if (temp > 15) return chartColors.warning;
                    if (temp > 5) return chartColors.info;
                    return chartColors.primary;
                }),
                borderWidth: 1,
                borderRadius: 8,
                borderSkipped: false,
                hoverBackgroundColor: chartColors.accent,
                hoverBorderColor: '#fff',
                hoverBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(43, 43, 53, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#cfcfcf',
                    borderColor: chartColors.primary,
                    borderWidth: 1,
                    cornerRadius: 8,
                    displayColors: false
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false
                    },
                    ticks: {
                        font: { 
                            size: 12,
                            color: '#cfcfcf'
                        },
                        color: '#cfcfcf'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: { 
                            size: 10,
                            color: '#cfcfcf'
                        },
                        color: '#cfcfcf',
                        maxTicksLimit: 8
                    }
                }
            },
            animation: {
                duration: 1500,
                easing: 'easeInOutQuart'
            }
        }
    });
}

function changeUnit(newUnit) {
    if (newUnit === currentUnit) return;
    
    currentUnit = newUnit;
    
    // Update button states
    elements.celsiusBtn.classList.toggle('active', newUnit === 'metric');
    elements.fahrenheitBtn.classList.toggle('active', newUnit === 'imperial');
    
    // Refresh weather data with new unit
    if (elements.citySearch.value.trim()) {
        getWeatherData();
    }
}

// AI Assistant Functions
function openAIAssistant() {
    elements.aiAssistantModal.style.display = 'block';
    elements.chatInput.focus();
}

function closeAIAssistant() {
    elements.aiAssistantModal.style.display = 'none';
    elements.chatInput.value = '';
}

async function handleChatQuery() {
    const query = elements.chatInput.value.trim();
    if (!query) return;

    // Add user message
    addChatMessage('user', query);
    elements.chatInput.value = '';

    // Show typing indicator
    const typingIndicator = addChatMessage('bot', 'Thinking...', true);

    try {
        const response = await getAIResponse(query);
        
        // Remove typing indicator and add real response
        typingIndicator.remove();
        addChatMessage('bot', response);
    } catch (error) {
        typingIndicator.remove();
        addChatMessage('bot', 'Sorry, I encountered an error. Please try again.');
    }
}

function addChatMessage(sender, message, isTyping = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `${sender}-message ${isTyping ? 'typing' : ''}`;
    
    if (sender === 'bot') {
        messageDiv.innerHTML = `
            <i class="fas fa-robot"></i>
            <p>${message}</p>
        `;
    } else {
        messageDiv.innerHTML = `
            <i class="fas fa-user"></i>
            <p>${message}</p>
        `;
    }
    
    elements.chatOutput.appendChild(messageDiv);
    elements.chatOutput.scrollTop = elements.chatOutput.scrollHeight;
    
    return messageDiv;
}

// Add weather mood detection
function getWeatherMood(weatherData) {
    const temp = weatherData.main.temp;
    const weather = weatherData.weather[0].main.toLowerCase();
    const humidity = weatherData.main.humidity;
    
    let mood = '';
    let emoji = '';
    
    if (weather.includes('clear')) {
        mood = 'Perfect weather for outdoor activities!';
        emoji = '☀️';
    } else if (weather.includes('clouds')) {
        mood = 'A bit cloudy but still pleasant.';
        emoji = '⛅';
    } else if (weather.includes('rain')) {
        mood = 'Perfect day to stay cozy indoors!';
        emoji = '🌧️';
    } else if (weather.includes('snow')) {
        mood = 'Winter wonderland vibes!';
        emoji = '❄️';
    } else if (weather.includes('thunderstorm')) {
        mood = 'Stormy weather - stay safe indoors!';
        emoji = '⛈️';
    } else if (weather.includes('drizzle')) {
        mood = 'Light rain - don\'t forget your umbrella!';
        emoji = '🌦️';
    } else if (weather.includes('mist') || weather.includes('fog')) {
        mood = 'Mysterious foggy atmosphere!';
        emoji = '🌫️';
    }
    
    // Temperature-based mood adjustments
    if (temp > 25) {
        mood += ' Hot weather - stay hydrated!';
    } else if (temp < 5) {
        mood += ' Bundle up, it\'s chilly!';
    }
    
    return { mood, emoji };
}

// Enhanced AI responses with weather mood
async function getAIResponse(query) {
    // Simple AI responses based on keywords
    const lowerQuery = query.toLowerCase();
    
    // Get current weather data for the searched city
    const city = elements.cityName.textContent;
    const temperature = elements.temperature.textContent;
    const tempUnit = elements.tempUnit.textContent;
    const weatherDescription = elements.weatherDescription.textContent;
    const humidity = elements.humidity.textContent;
    const windSpeed = elements.windSpeed.textContent;
    const feelsLike = elements.feelsLike.textContent;
    const visibility = elements.visibility.textContent;
    const pressure = elements.pressure.textContent;
    const tempRange = elements.tempRange.textContent;
    
    if (lowerQuery.includes('weather') || lowerQuery.includes('temperature')) {
        if (city && city !== '--') {
            return `The current weather in ${city} is ${weatherDescription} with a temperature of ${temperature}${tempUnit}. It feels like ${feelsLike}${tempUnit}.`;
        } else {
            return 'Please search for a city first to get weather information.';
        }
    }
    
    if (lowerQuery.includes('forecast') || lowerQuery.includes('tomorrow')) {
        if (city && city !== '--') {
            return `I can show you the 5-day forecast for ${city} above. The forecast displays temperature trends and weather conditions for the upcoming days.`;
        } else {
            return 'Please search for a city first to view the forecast.';
        }
    }
    
    if (lowerQuery.includes('humidity') || lowerQuery.includes('moisture')) {
        if (humidity && humidity !== '--') {
            const humidityNum = parseInt(humidity);
            let humidityComment = '';
            if (humidityNum > 70) humidityComment = 'It\'s quite humid today!';
            else if (humidityNum < 30) humidityComment = 'It\'s quite dry today.';
            else humidityComment = 'The humidity is moderate.';
            
            return `The current humidity in ${city || 'your location'} is ${humidity}%. ${humidityComment}`;
        } else {
            return 'Please search for a city first to get humidity information.';
        }
    }
    
    if (lowerQuery.includes('wind') || lowerQuery.includes('breeze')) {
        if (windSpeed && windSpeed !== '--') {
            const windSpeedNum = parseFloat(windSpeed);
            const windComment = windSpeedNum > 10 ? 'It\'s quite windy!' : 'The wind is calm.';
            
            return `The current wind speed in ${city || 'your location'} is ${windSpeed} ${CONFIG.UNITS[currentUnit].speed}. ${windComment}`;
        } else {
            return 'Please search for a city first to get wind information.';
        }
    }
    
    if (lowerQuery.includes('visibility')) {
        if (visibility && visibility !== '--') {
            return `The current visibility in ${city || 'your location'} is ${visibility} km.`;
        } else {
            return 'Please search for a city first to get visibility information.';
        }
    }
    
    if (lowerQuery.includes('pressure')) {
        if (pressure && pressure !== '--') {
            return `The current atmospheric pressure in ${city || 'your location'} is ${pressure} hPa.`;
        } else {
            return 'Please search for a city first to get pressure information.';
        }
    }
    
    if (lowerQuery.includes('temperature range') || lowerQuery.includes('min max')) {
        if (tempRange && tempRange !== '--') {
            return `The temperature range in ${city || 'your location'} is ${tempRange}${tempUnit}.`;
        } else {
            return 'Please search for a city first to get temperature range information.';
        }
    }
    
    if (lowerQuery.includes('mood') || lowerQuery.includes('how\'s the weather feeling')) {
        if (city && city !== '--') {
            // This would need to be implemented with actual weather data
            return `Based on the current conditions in ${city}, it's a great day! The weather is ${weatherDescription} with a temperature of ${temperature}${tempUnit}.`;
        } else {
            return 'Please search for a city first to get weather mood information.';
        }
    }
    
    if (lowerQuery.includes('help') || lowerQuery.includes('what can you do')) {
        return 'I can help you with weather information! Ask me about current conditions, forecasts, humidity, wind, visibility, pressure, temperature range, weather mood, or any weather-related questions. Just search for a city first!';
    }
    
    if (lowerQuery.includes('city') || lowerQuery.includes('location')) {
        if (city && city !== '--') {
            return `You are currently viewing weather data for ${city}.`;
        } else {
            return 'Please search for a city to view weather information.';
        }
    }
    
    return 'I\'m your weather assistant! Please search for a city first, then ask me about current weather conditions, forecasts, humidity, wind, or any weather-related questions.';
}
