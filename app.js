const state = { weather: null, washTimer: null, dryTimer: null, watchingLaundry: false };
const $ = (id) => document.getElementById(id);
const labels = { light: '輕薄衣物', normal: '一般衣物', heavy: '厚重衣物', bedding: '寢具' };

function weatherText(code) {
  if ([0, 1].includes(code)) return ['晴朗', '☀'];
  if ([2, 3].includes(code)) return ['多雲', '⛅'];
  if ([45, 48].includes(code)) return ['有霧', '〰'];
  if (code >= 51 && code <= 67) return ['有雨', '☂'];
  if (code >= 80 && code <= 82) return ['陣雨', '☔'];
  if (code >= 95) return ['雷雨', '⚡'];
  return ['陰天', '☁'];
}

function computeEstimate() {
  if (!state.weather) return null;
  const fabric = document.querySelector('input[name="fabric"]:checked').value;
  const place = $('location').value;
  const spin = $('spin').value;
  const base = { light: 2.2, normal: 4, heavy: 7, bedding: 8.5 }[fabric];
  const placement = { outdoor: 1, 'indoor-ventilated': 1.45, indoor: 2.05 }[place];
  const spinning = { strong: .82, normal: 1, weak: 1.32 }[spin];
  const { temperature, humidity, wind, rainChance } = state.weather;
  const humidityFactor = humidity >= 88 ? 1.85 : humidity >= 78 ? 1.45 : humidity >= 68 ? 1.2 : .95;
  const tempFactor = temperature < 16 ? 1.35 : temperature < 22 ? 1.15 : temperature > 30 ? .85 : 1;
  const windFactor = wind >= 18 ? .78 : wind >= 9 ? .9 : wind < 4 ? 1.2 : 1;
  const rainFactor = rainChance >= 60 && place === 'outdoor' ? 1.3 : 1;
  const hours = Math.max(1, base * placement * spinning * humidityFactor * tempFactor * windFactor * rainFactor);
  return { hours, fabric, rainChance };
}

function updateEstimate() {
  const estimate = computeEstimate();
  if (!estimate) return;
  const low = Math.max(.5, estimate.hours * .85), high = estimate.hours * 1.15;
  $('dryTime').textContent = `${formatHours(low)}–${formatHours(high)}`;
  const place = $('location').value === 'outdoor' ? '戶外晾曬' : '室內晾曬';
  $('dryDetail').textContent = `${labels[estimate.fabric]}・${place}・依目前天候估算`;
}
function formatHours(value) { const h = Math.floor(value), m = Math.round((value - h) * 60); return h ? `${h} 小時${m ? ` ${m} 分` : ''}` : `${m} 分`; }
function showToast(message) { $('toast').textContent = message; $('toast').classList.add('show'); setTimeout(() => $('toast').classList.remove('show'), 3600); }
function notify(title, body) { showToast(body); if (Notification.permission === 'granted') new Notification(title, { body }); }
async function requestNotifications() { if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); }

async function registerApp() {
  if (!('serviceWorker' in navigator)) return;
  try { await navigator.serviceWorker.register('./service-worker.js'); }
  catch (error) { console.warn('Service worker registration failed.', error); }
}

function updateAdvice() {
  const { humidity, rainChance, wind, weatherCode } = state.weather;
  const banner = $('adviceBanner'); let level = 'good', message = '天氣穩定，現在洗衣很合適。';
  if (rainChance >= 60) { level = 'bad'; message = `未來 6 小時降雨機率 ${rainChance}%，建議延後洗衣，或改為室內通風晾曬。`; }
  else if (humidity >= 82 || wind < 4 || weatherCode >= 51) { level = 'warning'; message = '可以洗，但空氣較潮濕或風勢偏弱，衣物乾燥時間可能拉長。'; }
  banner.className = `advice-banner ${level}`; banner.innerHTML = `<span>${level === 'good' ? '✓' : level === 'warning' ? '!' : '!'}</span><p>${message}</p>`;
}

async function fetchWeather(lat, lon, placeName = '目前位置') {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=precipitation_probability,relative_humidity_2m,temperature_2m&timezone=auto&forecast_days=1`;
    const res = await fetch(url); if (!res.ok) throw new Error('weather request failed'); const data = await res.json();
    const c = data.current; const hour = new Date().getHours(); const rainWindow = data.hourly.precipitation_probability.slice(hour, hour + 6).filter(Number.isFinite);
    const [condition, icon] = weatherText(c.weather_code);
    state.weather = { temperature: Math.round(c.temperature_2m), apparent: Math.round(c.apparent_temperature), humidity: c.relative_humidity_2m, wind: Math.round(c.wind_speed_10m), weatherCode: c.weather_code, rainChance: Math.max(...rainWindow, 0) };
    $('weatherTitle').textContent = `${placeName}・${condition}`; $('weatherDetail').textContent = `未來 6 小時最高降雨機率 ${state.weather.rainChance}%`;
    $('weatherIcon').textContent = icon; $('temperature').textContent = `${state.weather.apparent}°`; $('humidity').textContent = `${state.weather.humidity}%`; $('wind').textContent = `${state.weather.wind} km/h`; $('locationButton').textContent = '更新天氣';
    updateAdvice(); updateEstimate();
  } catch { $('weatherTitle').textContent = '暫時無法取得天氣'; $('weatherDetail').textContent = '請檢查網路連線後點選右上角重新整理。'; $('locationButton').textContent = '重新整理'; showToast('天氣資料暫時無法載入'); }
}

function loadWeather() { $('locationButton').textContent = '更新中…'; if (!navigator.geolocation) return fetchWeather(25.033, 121.5654, '台北市'); navigator.geolocation.getCurrentPosition((p) => fetchWeather(p.coords.latitude, p.coords.longitude, '目前位置'), () => fetchWeather(25.033, 121.5654, '台北市'), { enableHighAccuracy: false, timeout: 8000 }); }
function startWash() { $('timerControls').classList.remove('hidden'); $('statusTitle').textContent = '設定洗衣完成提醒'; $('statusDescription').textContent = '選擇洗程時間後，會在洗衣完成時提醒你晾衣。'; }
function confirmWash() { const minutes = Number($('washMinutes').value); clearTimeout(state.washTimer); requestNotifications(); state.washTimer = setTimeout(() => { $('statusTitle').textContent = '洗衣完成，請記得晾衣'; $('statusDescription').textContent = '趁現在晾起來，乾燥效果最好。'; notify('晾晾好提醒', '衣服洗好了，現在適合晾衣。'); }, minutes * 60 * 1000); $('timerControls').classList.add('hidden'); $('statusTitle').textContent = '洗衣進行中'; $('statusDescription').textContent = `已設定 ${minutes} 分鐘後提醒你晾衣。`; showToast(`已設定 ${minutes} 分鐘後的洗衣完成提醒`); }
function setHung() { const estimate = computeEstimate(); if (!estimate) return showToast('先等待天氣資料載入完成'); requestNotifications(); clearTimeout(state.dryTimer); const dryAt = new Date(Date.now() + estimate.hours * 3600 * 1000); state.dryTimer = setTimeout(() => { $('statusTitle').textContent = '衣物預計已乾'; $('statusDescription').textContent = '可以檢查並收衣囉。'; notify('晾晾好提醒', '衣物預計已乾，可以收衣囉。'); }, estimate.hours * 3600 * 1000); state.watchingLaundry = true; $('statusTitle').textContent = '衣物正在晾曬'; $('statusDescription').textContent = `預計約 ${dryAt.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })} 可收衣。`; showToast('已建立收衣提醒，我們也會檢查天氣變化'); }
document.querySelectorAll('input[name="fabric"]').forEach((el) => el.addEventListener('change', updateEstimate)); $('location').addEventListener('change', updateEstimate); $('spin').addEventListener('change', updateEstimate); $('locationButton').addEventListener('click', loadWeather); $('startButton').addEventListener('click', startWash); $('confirmWashButton').addEventListener('click', confirmWash); $('hungButton').addEventListener('click', setHung);
setInterval(() => { if (state.watchingLaundry) loadWeather(); }, 30 * 60 * 1000);
registerApp();
loadWeather();
