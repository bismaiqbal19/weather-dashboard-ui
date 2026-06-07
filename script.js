   const API_KEY = 'f9177f3b4687d89ab28741a12a367624'; 
   const BASE    = 'https://api.openweathermap.org/data/2.5';
   const GEO     = 'https://api.openweathermap.org/geo/1.0';
   
   // ── DOM REFS ──────────────────────────────────
   const cityInput     = document.getElementById('cityInput');
   const searchBtn     = document.getElementById('searchBtn');
   const loadingOverlay = document.getElementById('loadingOverlay');
   
   // ── DEMO DATA (used when no API key provided) ──
   const DEMO = {
     city: 'Karachi', country: 'PK',
     temp: 37, feels: 41, condition: 'Sunny & Clear',
     humidity: 48, wind: 22, visibility: 10, pressure: 1010,
     uv: 8,
     sunrise: '6:12 AM', sunset: '7:45 PM',
     icon: 'sun',
     hourly: [
       { time: 'Now',   icon: 'sun',                temp: 37 },
       { time: '1 PM',  icon: 'sun',                temp: 38 },
       { time: '2 PM',  icon: 'cloud-sun',          temp: 38 },
       { time: '3 PM',  icon: 'cloud-sun',          temp: 37 },
       { time: '4 PM',  icon: 'cloud',              temp: 35 },
       { time: '5 PM',  icon: 'cloud',              temp: 34 },
       { time: '6 PM',  icon: 'cloud-moon',         temp: 33 },
       { time: '7 PM',  icon: 'cloud-moon',         temp: 32 },
       { time: '8 PM',  icon: 'moon',               temp: 31 },
       { time: '9 PM',  icon: 'moon',               temp: 30 },
     ],
     forecast: [
       { day: 'Today',    icon: 'sun',         lo: 28, hi: 38 },
       { day: 'Tomorrow', icon: 'cloud-sun',   lo: 27, hi: 36 },
       { day: 'Wed',      icon: 'cloud',       lo: 26, hi: 33 },
       { day: 'Thu',      icon: 'cloud-rain',  lo: 25, hi: 30 },
       { day: 'Fri',      icon: 'sun',         lo: 26, hi: 35 },
     ],
     aqi: 62, pm25: '18.4', pm10: '32.1', o3: '54.0', no2: '12.3'
   };
   
   // ── WEATHER ICON MAP ──────────────────────────
   function getIconClass(owmIconCode) {
     const map = {
       '01d': 'sun',
       '01n': 'moon',
       '02d': 'cloud-sun',
       '02n': 'cloud-moon',
       '03d': 'cloud', '03n': 'cloud',
       '04d': 'cloud', '04n': 'cloud',
       '09d': 'cloud-showers-heavy', '09n': 'cloud-showers-heavy',
       '10d': 'cloud-rain', '10n': 'cloud-rain',
       '11d': 'cloud-bolt', '11n': 'cloud-bolt',
       '13d': 'snowflake',  '13n': 'snowflake',
       '50d': 'smog',       '50n': 'smog',
     };
     return map[owmIconCode] || 'cloud';
   }
   
   function getIconColor(iconName) {
     const colors = {
       'sun': '#facc15', 'moon': '#818cf8',
       'cloud-sun': '#f97316', 'cloud-moon': '#818cf8',
       'cloud': '#94a3b8',
       'cloud-showers-heavy': '#60a5fa', 'cloud-rain': '#60a5fa',
       'cloud-bolt': '#facc15', 'snowflake': '#bae6fd',
       'smog': '#94a3b8'
     };
     return colors[iconName] || '#94a3b8';
   }
   
   // ── RENDER FUNCTIONS ──────────────────────────
   
   function renderHero(d) {
     document.getElementById('cityName').textContent    = d.city;
     document.getElementById('countryName').textContent = d.country;
     document.getElementById('tempMain').textContent    = Math.round(d.temp);
     document.getElementById('conditionText').textContent = d.condition;
     document.getElementById('humidity').textContent    = d.humidity + '%';
     document.getElementById('windSpeed').textContent   = d.wind + ' km/h';
     document.getElementById('visibility').textContent  = d.visibility + ' km';
     document.getElementById('pressure').textContent    = d.pressure + ' hPa';
   
     const icon = document.getElementById('weatherBigIcon');
     icon.className = `fa-solid fa-${d.icon} weather-big-icon`;
     icon.style.color = getIconColor(d.icon);
   }
   
   function renderFeels(d) {
     const fl = document.getElementById('feelsLike');
     fl.textContent = Math.round(d.feels) + '°C';
     const diff = d.feels - d.temp;
     document.getElementById('feelsDesc').textContent =
       diff > 3  ? 'Feels hotter than actual' :
       diff < -3 ? 'Feels cooler than actual' :
                   'Similar to actual temperature';
   }
   
   function renderUV(uv) {
     document.getElementById('uvVal').textContent = uv;
     const pct = Math.min((uv / 11) * 100, 100);
     document.getElementById('uvFill').style.width = pct + '%';
     const level =
       uv <= 2  ? 'Low' :
       uv <= 5  ? 'Moderate' :
       uv <= 7  ? 'High' :
       uv <= 10 ? 'Very High' : 'Extreme';
     document.getElementById('uvLevel').textContent = level;
   }
   
   function renderSun(d) {
     document.getElementById('sunriseTime').textContent = d.sunrise;
     document.getElementById('sunsetTime').textContent  = d.sunset;
   
     // Animate arc progress based on current time of day
     const now     = new Date();
     const hFrac   = (now.getHours() + now.getMinutes() / 60) / 24;
     const dayFrac = Math.min(Math.max((hFrac - 0.25) / 0.5, 0), 1); // 6am–6pm range
     const totalLen = 280;
     const offset   = totalLen - dayFrac * totalLen;
     requestAnimationFrame(() => {
       document.getElementById('arcProgress').style.strokeDashoffset = offset;
       // Move sun dot along arc
       const angle = Math.PI - dayFrac * Math.PI; // 180° to 0°
       const cx = 10 + 180 * dayFrac;
       const cy = 100 - 120 * Math.sin(dayFrac * Math.PI);
       const dot = document.getElementById('sunDot');
       dot.setAttribute('cx', cx.toFixed(1));
       dot.setAttribute('cy', cy.toFixed(1));
     });
   }
   
   function renderHourly(hourly) {
     const wrap = document.getElementById('hourlyScroll');
     wrap.innerHTML = '';
     hourly.forEach((h, i) => {
       const div = document.createElement('div');
       div.className = 'hour-item' + (i === 0 ? ' active' : '');
       div.innerHTML = `
         <span class="h-time">${h.time}</span>
         <i class="fa-solid fa-${h.icon}" style="color:${getIconColor(h.icon)}"></i>
         <span class="h-temp">${Math.round(h.temp)}°</span>`;
       wrap.appendChild(div);
     });
   }
   
   function renderForecast(forecast) {
     const list = document.getElementById('forecastList');
     list.innerHTML = '';
     const allTemps = forecast.flatMap(f => [f.lo, f.hi]);
     const minT = Math.min(...allTemps);
     const maxT = Math.max(...allTemps);
   
     forecast.forEach(f => {
       const row = document.createElement('div');
       row.className = 'forecast-row';
       const loFrac = (f.lo - minT) / (maxT - minT) * 100;
       const hiFrac = (f.hi - minT) / (maxT - minT) * 100;
       const barLeft  = loFrac;
       const barWidth = hiFrac - loFrac;
   
       row.innerHTML = `
         <span class="forecast-day">${f.day}</span>
         <i class="fa-solid fa-${f.icon} forecast-icon" style="color:${getIconColor(f.icon)}"></i>
         <div class="forecast-bar-wrap">
           <span class="forecast-lo">${f.lo}°</span>
           <div class="forecast-bar">
             <div class="forecast-fill" style="margin-left:${barLeft}%;width:${barWidth}%"></div>
           </div>
           <span class="forecast-hi">${f.hi}°</span>
         </div>`;
       list.appendChild(row);
     });
   }
   
   function renderAQI(d) {
     document.getElementById('aqiNum').textContent = d.aqi;
     document.getElementById('pm25').textContent   = d.pm25;
     document.getElementById('pm10').textContent   = d.pm10;
     document.getElementById('o3').textContent     = d.o3;
     document.getElementById('no2').textContent    = d.no2;
   
     const circle = document.getElementById('aqiCircle');
     const status = document.getElementById('aqiStatus');
     let color, text;
     if      (d.aqi <= 50)  { color = '#22c55e'; text = 'Good — Air quality is satisfactory'; }
     else if (d.aqi <= 100) { color = '#facc15'; text = 'Moderate — Acceptable air quality'; }
     else if (d.aqi <= 150) { color = '#f97316'; text = 'Unhealthy for sensitive groups'; }
     else if (d.aqi <= 200) { color = '#ef4444'; text = 'Unhealthy — Reduce outdoor activity'; }
     else                   { color = '#a855f7'; text = 'Hazardous — Stay indoors!'; }
   
     circle.style.borderColor = color;
     circle.style.boxShadow   = `0 0 24px ${color}55`;
     status.style.color       = color;
     status.textContent       = text;
   }
   
   // ── HEADER DATE ───────────────────────────────
   function renderDate() {
     const now = new Date();
     const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
     document.getElementById('headerDate').textContent = now.toLocaleDateString('en-US', opts);
   }
   
   // ── FULL RENDER ───────────────────────────────
   function renderAll(d) {
     renderHero(d);
     renderFeels(d);
     renderUV(d.uv);
     renderSun(d);
     renderHourly(d.hourly);
     renderForecast(d.forecast);
     renderAQI(d);
   }
   
   // ── LOADING STATE ─────────────────────────────
   function setLoading(active) {
     loadingOverlay.classList.toggle('active', active);
   }
   
   // ── FORMAT UNIX TIMESTAMP ─────────────────────
   function fmtTime(unix) {
     const d = new Date(unix * 1000);
     return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
   }
   function fmtHour(unix) {
     const d = new Date(unix * 1000);
     const h = d.getHours();
     if (h === new Date().getHours()) return 'Now';
     return d.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
   }
   function fmtDay(unix, i) {
     if (i === 0) return 'Today';
     if (i === 1) return 'Tomorrow';
     return new Date(unix * 1000).toLocaleDateString('en-US', { weekday: 'short' });
   }
   
   // ── FETCH FROM API ────────────────────────────
   async function fetchWeather(city) {
     setLoading(true);
     try {
       // Geocode city → lat/lon
       const geoRes = await fetch(`${GEO}/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`);
       const geoData = await geoRes.json();
       if (!geoData.length) throw new Error('City not found');
   
       const { lat, lon, name, country } = geoData[0];
   
       // Current weather
       const cwRes = await fetch(`${BASE}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);
       const cw    = await cwRes.json();
   
       // Forecast (5-day / 3hr)
       const fcRes = await fetch(`${BASE}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);
       const fc    = await fcRes.json();
   
       // UV index (One Call — needs subscription; use demo value as fallback)
       let uvIndex = 5;
       try {
         const uvRes  = await fetch(`https://api.openweathermap.org/data/3.0/onecall?lat=${lat}&lon=${lon}&exclude=minutely,alerts&units=metric&appid=${API_KEY}`);
         const uvData = await uvRes.json();
         uvIndex = uvData.current?.uvi ?? 5;
       } catch(_) {}
   
       // Build hourly (next 10 × 3hr slots)
       const hourly = fc.list.slice(0, 10).map(h => ({
         time: fmtHour(h.dt),
         icon: getIconClass(h.weather[0].icon),
         temp: h.main.temp
       }));
   
       // Build 5-day (one entry per day)
       const days = {};
       fc.list.forEach(h => {
         const d = new Date(h.dt * 1000).toDateString();
         if (!days[d]) days[d] = { lo: h.main.temp_min, hi: h.main.temp_max, icon: getIconClass(h.weather[0].icon), dt: h.dt };
         else {
           days[d].lo = Math.min(days[d].lo, h.main.temp_min);
           days[d].hi = Math.max(days[d].hi, h.main.temp_max);
         }
       });
       const forecast = Object.values(days).slice(0, 5).map((d, i) => ({
         day: fmtDay(d.dt, i), icon: d.icon,
         lo: Math.round(d.lo), hi: Math.round(d.hi)
       }));
   
       // AQI
       let aqiData = { aqi: '--', pm25: '--', pm10: '--', o3: '--', no2: '--' };
       try {
         const aqiRes = await fetch(`${BASE}/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`);
         const aqiJson = await aqiRes.json();
         const comp = aqiJson.list[0].components;
         aqiData = {
           aqi: aqiJson.list[0].main.aqi * 20, // scale to 0-100
           pm25: comp.pm2_5.toFixed(1),
           pm10: comp.pm10.toFixed(1),
           o3:   comp.o3.toFixed(1),
           no2:  comp.no2.toFixed(1)
         };
       } catch(_) {}
   
       const data = {
         city: name, country,
         temp: cw.main.temp,
         feels: cw.main.feels_like,
         condition: cw.weather[0].description,
         humidity: cw.main.humidity,
         wind: Math.round(cw.wind.speed * 3.6), // m/s → km/h
         visibility: (cw.visibility / 1000).toFixed(1),
         pressure: cw.main.pressure,
         uv: Math.round(uvIndex),
         sunrise: fmtTime(cw.sys.sunrise),
         sunset:  fmtTime(cw.sys.sunset),
         icon: getIconClass(cw.weather[0].icon),
         hourly,
         forecast,
         ...aqiData
       };
   
       renderAll(data);
     } catch(err) {
       console.warn('API error, using demo data:', err.message);
       renderAll(DEMO);
       if (err.message === 'City not found') {
         alert('City not found. Showing demo data.');
       }
     } finally {
       setLoading(false);
     }
   }
   
   // ── USE DEMO DATA WHEN NO KEY ─────────────────
   function initApp() {
     renderDate();
     if (API_KEY === 'YOUR_API_KEY_HERE') {
       // No key? Show beautiful demo immediately
       renderAll(DEMO);
     } else {
       fetchWeather('Karachi');
     }
   }
   
   // ── SEARCH ───────────────────────────────────
   searchBtn.addEventListener('click', () => {
     const city = cityInput.value.trim();
     if (!city) return;
     if (API_KEY === 'YOUR_API_KEY_HERE') {
       alert('Add your OpenWeatherMap API key in script.js to enable live search.\n\nGet a free key at: openweathermap.org/api');
       return;
     }
     fetchWeather(city);
   });
   
   cityInput.addEventListener('keydown', e => {
     if (e.key === 'Enter') searchBtn.click();
   });
   
   // ── START ─────────────────────────────────────
   initApp();
   