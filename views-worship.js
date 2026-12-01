// ===== زاد - views: azkar, prayer, qibla, stories, dua, more =====

function viewAzkar() {
    setTab('azkar');
    const tab = store.get('zad-azkar-tab', 'sabah');
    h(`
    <div class="section-title" style="margin-top:4px">الأذكار</div>
    <div class="chips">
        <button class="chip${tab === 'sabah' ? ' is-on' : ''}" id="az-sabah">أذكار الصباح</button>
        <button class="chip${tab === 'masaa' ? ' is-on' : ''}" id="az-masaa">أذكار المساء</button>
    </div>
    <div id="azkar-body"></div>
    `);
    document.getElementById('az-sabah').onclick = () => { store.set('zad-azkar-tab', 'sabah'); viewAzkar(); };
    document.getElementById('az-masaa').onclick = () => { store.set('zad-azkar-tab', 'masaa'); viewAzkar(); };
    renderAzkar(tab);
}

function renderAzkar(tab) {
    const list = tab === 'sabah' ? AZKAR_SABAH : AZKAR_MASAA;
    const key = 'zad-azkar-' + tab + '-' + new Date().toDateString();
    const state = store.get(key, {});
    const body = document.getElementById('azkar-body');
    const total = list.reduce((s, z) => s + z.count, 0);
    const left = (z) => (state[z.id] === undefined ? z.count : state[z.id]);
    const doneCount = list.reduce((s, z) => s + (z.count - left(z)), 0);
    const finished = list.filter((z) => left(z) === 0).length;
    body.innerHTML = `
    <div class="progress">
        <div class="progress-line"><span>أنجزت ${AR(doneCount)} من ${AR(total)}</span><span>${AR(finished)} / ${AR(list.length)} ذكر</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${(doneCount / total) * 100}%"></div></div>
    </div>
    <div id="dhikr-list">
    ${list.map((z) => {
        const l = left(z), done = l === 0;
        return `<button class="dhikr${done ? ' is-done' : ''}" data-id="${z.id}">
            <span class="dhikr-head"><span class="dhikr-name">${esc(z.name)}</span><span class="dhikr-count">${done ? '✓' : AR(l)}</span></span>
            <p class="dhikr-text">${esc(z.text)}</p>
            ${z.note ? `<span class="dhikr-note">${esc(z.note)}</span>` : ''}
        </button>`;
    }).join('')}
    </div>
    ${finished === list.length ? '<div class="done-all">تقبّل الله منك 🌿<br>أتممت الأذكار كاملة</div>' : '<div class="notice">اضغط على أي ذكر مع كل مرة تقوله فيها، والعداد هيعدّ تنازلي معاك. العداد بيتحفظ على موبايلك لليوم ده.</div>'}
    <button class="btn ghost" id="azkar-reset" style="width:100%; margin-top:12px;">إعادة العداد من الأول</button>
    `;
    body.querySelectorAll('.dhikr').forEach((b) => b.onclick = () => {
        const id = +b.dataset.id;
        const z = list.find((x) => x.id === id);
        const cur = state[id] === undefined ? z.count : state[id];
        if (cur > 0) { state[id] = cur - 1; store.set(key, state); renderAzkar(tab); }
    });
    document.getElementById('azkar-reset').onclick = () => { store.set(key, {}); renderAzkar(tab); };
}

async function viewPrayer() {
    setTab('prayer');
    const adhan = store.get('zad-adhan', 'makkah');
    h(`
    <div class="section-title" style="margin-top:4px">مواقيت الصلاة</div>
    <div class="emerald-card" id="pt-summary"><div style="color:#cfe3d8">جاري تحديد موقعك…</div></div>
    <div class="card" id="pt-list"><div class="loading-line">جاري تحميل المواقيت…</div></div>
    <div class="section-title">الأذان</div>
    <div class="chips">${ADHANS.map((a) => `<button class="chip${a.id === adhan ? ' is-on' : ''}" data-a="${a.id}">${esc(a.name)}</button>`).join('')}</div>
    <div class="player-bar">
        <button class="btn" id="adhan-play">تشغيل الأذان</button>
        <span class="player-status" id="adhan-status">اختار الصوت واضغط تشغيل</span>
    </div>
    <div id="adhan-settings"></div>
    `);
    Adhan.renderSettings(document.getElementById('adhan-settings'));
    let adhanPlaying = false;
    document.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
        store.set('zad-adhan', b.dataset.a); if (Adhan.isOn()) Adhan.prefetch();
        AudioEngine.stop(false); adhanPlaying = false;
        document.getElementById('adhan-play').textContent = 'تشغيل الأذان';
        document.getElementById('adhan-status').textContent = 'اختار الصوت واضغط تشغيل';
        document.querySelectorAll('[data-a]').forEach((x) => x.classList.toggle('is-on', x === b));
    });
    document.getElementById('adhan-play').onclick = async () => {
        const st = document.getElementById('adhan-status');
        const btn = document.getElementById('adhan-play');
        if (adhanPlaying) { AudioEngine.stop(false); adhanPlaying = false; btn.textContent = 'تشغيل الأذان'; st.textContent = 'اختار الصوت واضغط تشغيل'; return; }
        const a = ADHANS.find((x) => x.id === store.get('zad-adhan', 'makkah')) || ADHANS[0];
        st.textContent = 'جاري تحميل الأذان…';
        try {
            adhanPlaying = true;
            await AudioEngine.play(a.url, () => { adhanPlaying = false; btn.textContent = 'تشغيل الأذان'; st.textContent = 'اختار الصوت واضغط تشغيل'; });
            btn.textContent = 'إيقاف'; st.textContent = 'الأذان يعمل الآن';
        } catch { adhanPlaying = false; st.textContent = 'تعذر تحميل الأذان. تأكد من الإنترنت.'; }
    };
    try {
        const { times, loc } = await getPrayerTimes();
        const np = nextPrayer(times);
        document.getElementById('pt-summary').innerHTML = `
            <div class="muted" style="color:#cfe3d8">الصلاة القادمة</div>
            <div class="next-prayer"><span class="np-name">${np.name}</span><span class="np-time">${to12(np.time)}</span></div>
            <div class="countdown" id="np-cd2"></div>
            <div class="loc-line" style="color:#9dbfaf">${esc(loc.label)} · التوقيت بالتوقيت المصري</div>`;
        const tick = () => { const cd = document.getElementById('np-cd2'); if (cd) cd.textContent = 'متبقي ' + fmtDiff(np.at - new Date()); };
        tick(); setInterval(tick, 30000);
        document.getElementById('pt-list').innerHTML = times.map((p) => `
            <div class="prayer-row${p.name === np.name ? ' is-next' : ''}"><span class="prayer-name">${p.name}</span><span class="prayer-time">${to12(p.time)}</span></div>`).join('');
    } catch {
        document.getElementById('pt-list').innerHTML = '<div class="error-note">تعذر تحميل المواقيت. تأكد من الإنترنت وحاول تاني.</div>';
        document.getElementById('pt-summary').innerHTML = '<div style="color:#cfe3d8">المواقيت تحتاج إنترنت أول مرة في اليوم.</div>';
    }
}

function viewQibla() {
    setTab('more');
    h(`
    <a class="back-link" href="#/more">→ المزيد</a>
    <div class="section-title">اتجاه القبلة</div>
    <div class="card" style="text-align:center" id="qibla-box"><div class="loading-line">جاري تحديد موقعك…</div></div>
    <div class="notice">وجّه موبايلك للشمال الأول، وبعدين لف لحد ما السهم الذهبي يبقى في اتجاه القبلة. على موبايلات أندرويد البوصلة بتشتغل بعد ما تدوس "تفعيل البوصلة".</div>
    `);
    getLocation().then((loc) => {
        const K = { lat: 21.4225, lng: 39.8262 };
        const toR = (d) => d * Math.PI / 180;
        const dLng = toR(K.lng - loc.lng);
        const y = Math.sin(dLng);
        const x = Math.cos(toR(loc.lat)) * Math.tan(toR(K.lat)) - Math.sin(toR(loc.lat)) * Math.cos(dLng);
        const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
        document.getElementById('qibla-box').innerHTML = `
            <div class="qibla-deg">القبلة على بُعد ${AR(Math.round(bearing))}° من الشمال</div>
            <div class="qibla-dial"><div class="qibla-needle" id="qibla-needle"></div></div>
            <button class="btn" id="qibla-compass">تفعيل البوصلة</button>`;
        const needle = document.getElementById('qibla-needle');
        needle.style.transform = `rotate(${bearing}deg)`;
        document.getElementById('qibla-compass').onclick = async () => {
            try {
                if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission();
                window.addEventListener('deviceorientationabsolute', (e) => rotate(e), true);
                window.addEventListener('deviceorientation', (e) => rotate(e), true);
                function rotate(e) {
                    const heading = e.webkitCompassHeading !== undefined ? e.webkitCompassHeading : (e.alpha !== null ? 360 - e.alpha : null);
                    if (heading === null) return;
                    needle.style.transform = `rotate(${bearing - heading}deg)`;
                }
            } catch {}
        };
    });
}
