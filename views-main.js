// ===== زاد - views: home, quran list, reader =====

function viewHome() {
    setTab('home');
    const v = verseOfToday();
    h(`
    <div class="hero">
        <div class="hero-art" role="img" aria-label="مسجد تحت سماء ليلية خضراء مع هلال ذهبي"></div>
        <div class="hero-over">
            <img class="hero-icon" src="icons/icon.svg" alt="أيقونة تطبيق زاد">
            <div><div class="hero-name">زاد</div><div class="hero-tag">زادك من الذكر والقرآن كل يوم</div></div>
        </div>
    </div>
    <button class="btn gold" id="install-btn" style="display:none; width:100%; margin-top:12px;">⬇ ثبّت التطبيق على موبايلك</button>
    <div class="sadaqa">
        <span class="star">✦</span>
        <span class="line">هذا التطبيق</span>
        <span class="name">صدقة جارية عن محمد علوان إن توفاه الله</span>
        <span class="dua">جعلها الله في ميزان حسناته</span>
    </div>
    <div class="section-title">آية اليوم</div>
    <div class="emerald-card"><p class="verse-text">﴿${esc(v.t)}﴾</p><div class="verse-src">${esc(v.s)}</div></div>
    <div class="section-title">الصلاة القادمة</div>
    <div class="emerald-card" id="home-prayer"><div class="muted" style="color:#cfe3d8">جاري تحديد موقعك ومواقيت الصلاة…</div></div>
    <div class="section-title">أقسام زاد</div>
    <div class="tiles">
        <a class="tile" href="#/quran"><span class="tile-ic">📖</span><span class="tile-t">المصحف</span><span class="tile-d">كل السور بالتلاوة والتفسير</span></a>
        <a class="tile" href="#/azkar"><span class="tile-ic">📿</span><span class="tile-t">الأذكار</span><span class="tile-d">الصباح والمساء بعداد</span></a>
        <a class="tile" href="#/prayer"><span class="tile-ic">🕌</span><span class="tile-t">المواقيت والأذان</span><span class="tile-d">على حسب مكانك</span></a>
        <a class="tile" href="#/qibla"><span class="tile-ic">🧭</span><span class="tile-t">القبلة</span><span class="tile-d">الاتجاه من مكانك</span></a>
        <a class="tile" href="#/stories"><span class="tile-ic">🌟</span><span class="tile-t">قصص الأنبياء</span><span class="tile-d">خمس قصص كاملة</span></a>
        <a class="tile" href="#/sira"><span class="tile-ic">📜</span><span class="tile-t">السيرة</span><span class="tile-d">حياة النبي ﷺ</span></a>
        <a class="tile" href="#/sahaba"><span class="tile-ic">⭐</span><span class="tile-t">الصحابة</span><span class="tile-d">قصص ونماذج</span></a>
        <a class="tile" href="#/dua"><span class="tile-ic">🤲</span><span class="tile-t">دعاء للشهداء</span><span class="tile-d">أدعية وإهداءات</span></a>
    </div>
    <div class="notice">بعد أول تحميل، الصفحات والسور اللي فتحتها بتشتغل <b>من غير إنترنت</b>.</div>
    `);
    const ib = document.getElementById('install-btn');
    if (ib) ib.onclick = async () => { if (deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; ib.style.display = 'none'; } };
    getPrayerTimes().then(({ times, loc }) => {
        const np = nextPrayer(times);
        const box = document.getElementById('home-prayer');
        if (box) box.innerHTML = `<div class="next-prayer"><span class="np-name">${np.name}</span><span class="np-time">${to12(np.time)}</span></div><div class="countdown" id="np-cd"></div><div class="loc-line" style="color:#9dbfaf">${esc(loc.label)}</div>`;
        const tick = () => { const cd = document.getElementById('np-cd'); if (cd) cd.textContent = 'متبقي ' + fmtDiff(np.at - new Date()); };
        tick(); setInterval(tick, 30000);
    }).catch(() => {
        const box = document.getElementById('home-prayer');
        if (box) box.innerHTML = '<div style="color:#cfe3d8">تعذر تحميل المواقيت. افتح صفحة الصلاة عند توفر الإنترنت.</div>';
    });
}

function viewQuran() {
    setTab('quran');
    h(`
    <div class="section-title" style="margin-top:4px">المصحف الكريم</div>
    <input class="search-box" id="surah-search" type="search" placeholder="ابحث باسم السورة…" aria-label="بحث في السور">
    <div id="surah-list"></div>
    `);
    const list = document.getElementById('surah-list');
    const render = (items) => {
        list.innerHTML = items.map((s) => `
        <a class="surah-row" href="#/quran/${s.n}">
            <span class="surah-num">${AR(s.n)}</span>
            <span><span class="surah-name">${esc(s.name)}</span><br><span class="surah-meta">${s.type} · ${AR(s.ayahs)} آية</span></span>
        </a>`).join('') || '<div class="loading-line">لا توجد سورة بهذا الاسم</div>';
    };
    render(SURAHS);
    const strip = (s) => s.replace(/[ً-ْٰ‌ۖ-ۜ]/g, '').replace(/سُورَةُ\s*/g, '').replace(/[أإآ]/g, 'ا');
    document.getElementById('surah-search').addEventListener('input', (e) => {
        const q = strip(e.target.value.trim());
        render(q ? SURAHS.filter((s) => strip(s.name).includes(q)) : SURAHS);
    });
}

const reader = { surah: null, ayahs: null, tafsir: null, reciter: store.get('zad-reciter', 'alafasy'), current: null, playAll: false, openTafsir: new Set() };

async function viewReader(n) {
    setTab('quran');
    const meta = SURAHS.find((s) => s.n === n);
    if (!meta) { location.hash = '#/quran'; return; }
    if (reader.surah !== n) { reader.ayahs = null; reader.tafsir = null; reader.current = null; reader.playAll = false; reader.openTafsir = new Set(); }
    reader.surah = n;
    h(`
    <a class="back-link" href="#/quran">→ كل السور</a>
    <div class="reader-head"><div class="reader-name">﴾ ${esc(meta.name)} ﴿</div><div class="muted">${meta.type} · ${AR(meta.ayahs)} آية</div></div>
    <div class="chips" id="reciters">${RECITERS.map((r) => `<button class="chip${r.id === reader.reciter ? ' is-on' : ''}" data-r="${r.id}">${esc(r.name)}</button>`).join('')}</div>
    <div class="player-bar">
        <button class="btn" id="play-all">تشغيل السورة كاملة</button>
        <span class="player-status" id="player-status">اختار القارئ وشغّل، أو شغّل أي آية لوحدها</span>
    </div>
    <div id="reader-body"><div class="loading-line">جاري تحميل السورة…</div></div>
    `);
    document.querySelectorAll('#reciters .chip').forEach((b) => b.onclick = () => { reader.reciter = b.dataset.r; store.set('zad-reciter', reader.reciter); stopPlayback(); document.querySelectorAll('#reciters .chip').forEach((x) => x.classList.toggle('is-on', x === b)); });
    document.getElementById('play-all').onclick = () => reader.current ? stopPlayback() : playAyah(n, 1, true);
    try {
        if (!reader.ayahs) {
            const res = await fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`);
            const json = await res.json();
            reader.ayahs = json.data.ayahs.map((a) => ({ n: a.numberInSurah, text: a.text.replace(/^\uFEFF/, '').trim() }));
        }
        renderReaderBody();
        if (!reader.tafsir) {
            fetch(`https://api.alquran.cloud/v1/surah/${n}/ar.muyassar`).then((r) => r.json()).then((json) => {
                reader.tafsir = {};
                json.data.ayahs.forEach((a) => { reader.tafsir[a.numberInSurah] = a.text.trim(); });
            }).catch(() => { reader.tafsir = {}; });
        }
    } catch {
        document.getElementById('reader-body').innerHTML = '<div class="error-note">تعذر تحميل السورة. لو فتحتها قبل كده هتفتح من غير إنترنت؛ غير كده تأكد من الاتصال وحاول تاني.</div>';
    }
}

function renderReaderBody() {
    const body = document.getElementById('reader-body');
    if (!body || !reader.ayahs) return;
    const showBasmala = reader.surah !== 1 && reader.surah !== 9;
    body.innerHTML = (showBasmala ? '<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '') + reader.ayahs.map((a) => `
    <div class="ayah${reader.current === a.n ? ' is-playing' : ''}" id="ayah-${a.n}">
        <p class="ayah-text">${esc(a.text)} <span class="ayah-num">${AR(a.n)}</span></p>
        <div class="ayah-actions">
            <button class="mini-btn${reader.current === a.n ? ' is-on' : ''}" data-play="${a.n}">${reader.current === a.n ? 'إيقاف' : '▶ استماع'}</button>
            <button class="mini-btn${reader.openTafsir.has(a.n) ? ' is-on' : ''}" data-tafsir="${a.n}">التفسير الميسر</button>
        </div>
        ${reader.openTafsir.has(a.n) ? `<div class="tafsir"><div class="tafsir-label">التفسير الميسر · مجمع الملك فهد</div><div class="tafsir-text">${esc((reader.tafsir && reader.tafsir[a.n]) || 'جاري تحميل التفسير…')}</div></div>` : ''}
    </div>`).join('');
    body.querySelectorAll('[data-play]').forEach((b) => b.onclick = () => { const a = +b.dataset.play; reader.current === a ? stopPlayback() : playAyah(reader.surah, a, false); });
    body.querySelectorAll('[data-tafsir]').forEach((b) => b.onclick = () => {
        const a = +b.dataset.tafsir;
        reader.openTafsir.has(a) ? reader.openTafsir.delete(a) : reader.openTafsir.add(a);
        const y = window.scrollY; renderReaderBody(); window.scrollTo(0, y);
    });
}

function audioUrl(surah, ayah) {
    const r = RECITERS.find((x) => x.id === reader.reciter) || RECITERS[0];
    const p = (x) => String(x).padStart(3, '0');
    return `${r.base}${p(surah)}${p(ayah)}.mp3`;
}

function stopPlayback() {
    reader.playAll = false; reader.current = null;
    AudioEngine.stop(false);
    const st = document.getElementById('player-status');
    if (st) st.textContent = 'اختار القارئ وشغّل، أو شغّل أي آية لوحدها';
    const pa = document.getElementById('play-all');
    if (pa) pa.textContent = 'تشغيل السورة كاملة';
    document.querySelectorAll('.ayah.is-playing').forEach((d) => d.classList.remove('is-playing'));
}

async function playAyah(surah, ayah, all) {
    const st = document.getElementById('player-status');
    const pa = document.getElementById('play-all');
    reader.current = ayah; reader.playAll = all;
    if (st) st.textContent = 'جاري تحميل التلاوة…';
    document.querySelectorAll('.ayah.is-playing').forEach((d) => d.classList.remove('is-playing'));
    const card = document.getElementById('ayah-' + ayah);
    if (card) { card.classList.add('is-playing'); }
    try {
        await AudioEngine.play(audioUrl(surah, ayah), () => {
            const meta = SURAHS.find((s) => s.n === surah);
            if (reader.playAll && meta && ayah < meta.ayahs) playAyah(surah, ayah + 1, true);
            else stopPlayback();
        });
        if (st) st.textContent = `يتم تشغيل الآية ${AR(ayah)}`;
        if (pa) pa.textContent = 'إيقاف التلاوة';
    } catch {
        if (st) st.textContent = 'تعذر تحميل التلاوة. تأكد من الإنترنت وحاول تاني.';
        stopPlayback();
    }
}
