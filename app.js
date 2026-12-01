// ===== زاد - core =====
const APP_VERSION = '1.0.0';
const $app = document.getElementById('app');
const AR = (n) => Number(n).toLocaleString('ar-EG');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function h(html) { $app.innerHTML = html; window.scrollTo(0, 0); }
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }

function setTab(name) {
    document.querySelectorAll('#tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === name));
}

// ---- shared audio engine (fetch -> blob -> play) ----
const AudioEngine = {
    audio: null, url: null, onended: null,
    async play(url, onended) {
        this.stop(false);
        let blobUrl = this._cache.get(url);
        if (!blobUrl) {
            const res = await fetch(url);
            if (!res.ok) throw new Error('audio ' + res.status);
            blobUrl = URL.createObjectURL(await res.blob());
            this._cache.set(url, blobUrl);
        }
        if (!this.audio) this.audio = new Audio();
        this.url = url;
        this.onended = onended || null;
        this.audio.src = blobUrl;
        this.audio.onended = () => { const cb = this.onended; this.onended = null; if (cb) cb(); };
        await this.audio.play();
    },
    stop(callEnd) {
        if (this.audio) this.audio.pause();
        if (callEnd && this.onended) { const cb = this.onended; this.onended = null; cb(); }
        this.onended = null;
    },
    _cache: new Map(),
};

// ---- local storage helpers ----
const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ---- verse of the day ----
function verseOfToday() {
    const day = Math.floor(Date.now() / 86400000);
    return VERSES[day % VERSES.length];
}

// ---- geolocation (cached 6h) ----
function getLocation() {
    const cached = store.get('zad-loc', null);
    if (cached && Date.now() - cached.at < 6 * 3600 * 1000) return Promise.resolve(cached);
    return new Promise((resolve) => {
        if (!navigator.geolocation) return resolve({ lat: 30.7865, lng: 31.0004, label: 'طنطا (افتراضي)' });
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const loc = { lat: +pos.coords.latitude.toFixed(4), lng: +pos.coords.longitude.toFixed(4), label: 'موقعك الحالي', at: Date.now() };
                store.set('zad-loc', loc);
                resolve(loc);
            },
            () => resolve({ lat: 30.7865, lng: 31.0004, label: 'طنطا (افتراضي)' }),
            { timeout: 8000, maximumAge: 3600000 }
        );
    });
}

// ---- prayer times (Aladhan, Egyptian method 5) ----
async function getPrayerTimes() {
    const loc = await getLocation();
    const today = new Date();
    const key = 'zad-pt-' + today.toISOString().slice(0, 10) + '-' + loc.lat + '-' + loc.lng;
    const cached = store.get(key, null);
    if (cached) return { ...cached, loc };
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const res = await fetch(`https://api.aladhan.com/v1/timings/${dd}-${mm}-${today.getFullYear()}?latitude=${loc.lat}&longitude=${loc.lng}&method=5`);
    const json = await res.json();
    const t = json.data.timings;
    const times = [
        { name: 'الفجر', time: t.Fajr }, { name: 'الشروق', time: t.Sunrise }, { name: 'الظهر', time: t.Dhuhr },
        { name: 'العصر', time: t.Asr }, { name: 'المغرب', time: t.Maghrib }, { name: 'العشاء', time: t.Isha },
    ].map((p) => ({ ...p, time: p.time.replace(/[^\d:]/g, '') }));
    store.set(key, { times });
    return { times, loc };
}

function to12(t24) {
    let [hh, mm] = t24.split(':').map(Number);
    const period = hh >= 12 ? 'م' : 'ص';
    hh = hh % 12 || 12;
    return `${AR(hh)}:${AR(String(mm).padStart(2, '0'))} <small>${period}</small>`;
}

function nextPrayer(times) {
    const now = new Date();
    for (const p of times) {
        if (p.name === 'الشروق') continue;
        const [hh, mm] = p.time.split(':').map(Number);
        const d = new Date(); d.setHours(hh, mm, 0, 0);
        if (d > now) return { ...p, at: d };
    }
    const [hh, mm] = times[0].time.split(':').map(Number);
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(hh, mm, 0, 0);
    return { ...times[0], at: d };
}

function fmtDiff(ms) {
    const mins = Math.max(0, Math.round(ms / 60000));
    const hh = Math.floor(mins / 60), mm = mins % 60;
    if (hh === 0) return `${AR(mm)} دقيقة`;
    return `${AR(hh)} ساعة و${AR(mm)} دقيقة`;
}

// ===== router =====
function route() {
    const hash = location.hash || '#/';
    const [_, page, arg] = hash.split('/');
    AudioEngine.stop(false);
    if (page === 'quran' && arg) return viewReader(+arg);
    if (page === 'quran') return viewQuran();
    if (page === 'azkar') return viewAzkar();
    if (page === 'prayer') return viewPrayer();
    if (page === 'qibla') return viewQibla();
    if (page === 'sira') return viewSira();
    if (page === 'sahaba') return viewSahaba();
    if (page === 'stories') return viewStories();
    if (page === 'story') return viewStory(arg);
    if (page === 'dua') return viewDua();
    if (page === 'more') return viewMore();
    return viewHome();
}
window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', route);

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; const b = document.getElementById('install-btn'); if (b) b.style.display = ''; });
