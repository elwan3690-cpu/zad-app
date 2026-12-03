// ===== زاد - views: stories, dua, more =====

function viewStories() {
    setTab('more');
    h(`
    <a class="back-link" href="#/more">→ المزيد</a>
    <div class="section-title">قصص الأنبياء</div>
    ${STORIES.map((s) => !s.available ? `
        <div class="list-row"><span class="list-ic">🌙</span><span class="list-txt"><div class="list-title">${esc(s.name)}</div><div class="list-sub">${esc(s.summary)}</div></span><span class="badge">قريبًا</span></div>`
    : `<a class="list-row" href="#/story/${s.id}"><span class="list-ic">🌟</span><span class="list-txt"><div class="list-title">${esc(s.name)}</div><div class="list-sub">${esc(s.summary)} · ${AR(s.parts.length)} فصول</div></span><span class="chev">‹</span></a>`).join('')}
    <div class="notice">قصص باقي الأنبياء هتتضاف تباعًا في التحديثات القادمة إن شاء الله. وسيرة نبينا محمد ﷺ لها قسم خاص في صفحة المزيد.</div>
    `);
}

function viewStory(id) {
    setTab('more');
    const s = STORIES.find((x) => x.id === id);
    if (!s || !s.available) { location.hash = '#/stories'; return; }
    h(`
    <a class="back-link" href="#/stories">→ قصص الأنبياء</a>
    <div class="emerald-card" style="text-align:center; margin-top:12px">
        <div class="quran-font" style="font-size:1.5rem; color:#f2dfae">${esc(s.name)}</div>
        <div style="color:#cfe3d8; font-size:.92rem; margin-top:6px">${esc(s.summary)}</div>
        <div class="muted" style="color:#9dbfaf; margin-top:6px">${AR(s.parts.length)} فصول</div>
    </div>
    ${s.parts.map((c, i) => `
    <div class="story-part">
        <span class="story-h">${AR(i + 1)} · ${esc(c.h)}</span>
        <p class="story-t">${esc(c.t)}</p>
    </div>`).join('')}
    `);
}

function viewSira() {
    setTab('more');
    h(`
    <a class="back-link" href="#/more">→ المزيد</a>
    <div class="emerald-card" style="text-align:center; margin-top:12px">
        <div class="quran-font" style="font-size:1.5rem; color:#f2dfae">${esc(SIRA.name)}</div>
        <div style="color:#cfe3d8; font-size:.92rem; margin-top:6px">${esc(SIRA.summary)}</div>
        <div style="color:#f2dfae; margin-top:8px; font-size:1rem">اللهم صل وسلم وبارك على سيدنا محمد</div>
    </div>
    ${SIRA.parts.map((c, i) => `
    <div class="story-part">
        <span class="story-h">${AR(i + 1)} · ${esc(c.h)}</span>
        <p class="story-t">${esc(c.t)}</p>
    </div>`).join('')}
    `);
}

function viewSahaba() {
    setTab('more');
    h(`
    <a class="back-link" href="#/more">→ المزيد</a>
    <div class="section-title">قصص الصحابة</div>
    <div class="notice">رضي الله عنهم أجمعين. نماذج من حياة أصحاب رسول الله ﷺ، وهيضاف المزيد في التحديثات القادمة.</div>
    ${SAHABA.map((s) => `
    <div class="story-part">
        <span class="story-h">${esc(s.name)}</span>
        <div class="muted" style="font-size:.85rem; margin-bottom:6px">${esc(s.sub)}</div>
        <p class="story-t" style="font-size:17px">${esc(s.text)}</p>
    </div>`).join('')}
    `);
}

function viewDua() {
    setTab('more');
    h(`
    <a class="back-link" href="#/more">→ المزيد</a>
    <div class="section-title">دعاء للشهداء</div>
    <div class="emerald-card" style="text-align:center"><p class="quran-font" style="font-size:1.15rem; line-height:2.1; color:#f6ecd2; margin:0">﴿ وَلَا تَحْسَبَنَّ ٱلَّذِينَ قُتِلُوا۟ فِى سَبِيلِ ٱللَّهِ أَمْوَٰتًۢا بَلْ أَحْيَآءٌ عِندَ رَبِّهِمْ يُرْزَقُونَ ﴾</p><div class="muted" style="color:#cfe3d8; margin-top:8px">آل عمران ١٦٩</div></div>
    <div class="section-title">أدعية</div>
    ${DUAS.map((d) => `<div class="dua-card"><div class="dua-name">${esc(d.name)}</div><p class="dua-text">${esc(d.text)}</p></div>`).join('')}
    <div class="section-title">إهداء الدعاء</div>
    <div class="card">
        <div class="muted" style="margin-bottom:8px">ادعِ بهذه الأدعية بنية أن يصل ثوابها إلى:</div>
        ${DUA_PEOPLE.map((p) => `<div class="ded-row"><span class="ded-ic">🕊</span><span class="ded-name">${esc(p)}</span></div>`).join('')}
        ${DUA_GROUPS.map((g) => `<div class="ded-row"><span class="ded-ic">🌿</span><span class="ded-name">${esc(g)}</span></div>`).join('')}
    </div>
    <div class="notice">«إذا مات ابن آدم انقطع عمله إلا من ثلاث: صدقة جارية، أو علم يُنتفع به، أو ولد صالح يدعو له»</div>
    `);
}

function viewMore() {
    setTab('more');
    h(`
    <div class="section-title" style="margin-top:4px">المزيد</div>
    <a class="list-row" href="#/qibla"><span class="list-ic">🧭</span><span class="list-txt"><div class="list-title">اتجاه القبلة</div><div class="list-sub">من مكانك مباشرة</div></span><span class="chev">‹</span></a>
    <a class="list-row" href="#/stories"><span class="list-ic">🌟</span><span class="list-txt"><div class="list-title">قصص الأنبياء</div><div class="list-sub">قصة سيدنا يوسف عليه السلام كاملة</div></span><span class="chev">‹</span></a>
    <a class="list-row" href="#/dua"><span class="list-ic">🤲</span><span class="list-txt"><div class="list-title">دعاء للشهداء</div><div class="list-sub">أدعية وإهداءات</div></span><span class="chev">‹</span></a>
    <a class="list-row" href="#/sira"><span class="list-ic">📜</span><span class="list-txt"><div class="list-title">السيرة النبوية</div><div class="list-sub">حياة النبي ﷺ في سبع محطات</div></span><span class="chev">‹</span></a>
    <a class="list-row" href="#/sahaba"><span class="list-ic">⭐</span><span class="list-txt"><div class="list-title">قصص الصحابة</div><div class="list-sub">نماذج من حياة أصحابه رضي الله عنهم</div></span><span class="chev">‹</span></a>
    <div class="section-title">الصلاة على النبي ﷺ</div>
    <div id="salawat-settings"></div>
    <div class="section-title">قريبًا في التحديثات</div>
    <a class="list-row" href="#/prayer"><span class="list-ic">🔔</span><span class="list-txt"><div class="list-title">الأذان التلقائي مع كل صلاة</div><div class="list-sub">فعّله من صفحة الصلاة. وهو مقفول محتاج نسخة أندرويد</div></span><span class="chev">‹</span></a>
    <div class="list-row"><span class="list-ic">📿</span><span class="list-txt"><div class="list-title">السبحة الإلكترونية</div></span><span class="badge">قريبًا</span></div>
    <div class="list-row"><span class="list-ic">📅</span><span class="list-txt"><div class="list-title">التاريخ الهجري والمناسبات</div></span><span class="badge">قريبًا</span></div>
    <div class="section-title">عن التطبيق</div>
    <div class="card" style="text-align:center">
        <img src="icons/icon.svg" alt="زاد" style="width:64px; height:64px; border-radius:16px;">
        <div style="font-weight:800; font-size:1.1rem; margin-top:8px">زاد</div>
        <div class="muted">زادك من الذكر والقرآن كل يوم</div>
        <div class="sadaqa" style="margin-top:12px"><span class="star">✦</span><span class="line">هذا التطبيق</span><span class="name">صدقة جارية عن محمد علوان إن توفاه الله</span><span class="dua">جعلها الله في ميزان حسناته</span></div>
        <div class="muted" style="margin-top:10px">الإصدار ${esc(APP_VERSION)}</div>
    </div>
    `);
    Salawat.renderSettings(document.getElementById('salawat-settings'));
}
