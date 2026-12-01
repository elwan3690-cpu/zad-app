// ===== أذان تلقائي عند كل صلاة (PWA) =====
const Adhan = {
    audio: null, unlocked: false, blobs: new Map(), times: null, day: null, loading: false, banner: null,
    isOn() { return store.get('zad-adhan-on', false); },
    voice() { return ADHANS.find((x) => x.id === store.get('zad-adhan', 'makkah')) || ADHANS[0]; },
    triggersSupported() { return 'Notification' in window && 'showTrigger' in Notification.prototype && typeof window.TimestampTrigger === 'function'; },

    _silent() {
        const n = 800, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
        const s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
        s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true);
        v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true);
        v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
        return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
    },
    // Must run inside a user tap: lets the browser allow sound later without another tap.
    unlock() {
        if (!this.audio) this.audio = new Audio();
        if (this.unlocked) return;
        const a = this.audio; a.src = this._silent();
        a.play().then(() => { a.pause(); this.unlocked = true; }).catch(() => {});
    },
    async prefetch() {
        const v = this.voice();
        if (this.blobs.has(v.url)) return;
        try { const r = await fetch(v.url); if (r.ok) this.blobs.set(v.url, URL.createObjectURL(await r.blob())); } catch {}
    },
    async play() {
        if (!this.audio) this.audio = new Audio();
        const v = this.voice();
        await this.prefetch();
        this.audio.src = this.blobs.get(v.url) || v.url;
        this.audio.onended = () => this.hideBanner();
        await this.audio.play();
    },
    stop() { if (this.audio) this.audio.pause(); this.hideBanner(); },

    showBanner(name, needTap) {
        this.hideBanner();
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;z-index:99;background:#072e21;color:#e7c65c;border:1px solid #c9a24b;border-radius:14px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 6px 24px rgba(0,0,0,.35);font-weight:700';
        d.innerHTML = `<span>🕌 حان وقت أذان ${esc(name)}</span><button class="btn gold" style="padding:8px 14px">${needTap ? 'تشغيل الأذان' : 'إيقاف'}</button>`;
        d.querySelector('button').onclick = async () => {
            if (needTap) { try { await this.play(); this.showBanner(name, false); } catch {} } else this.stop();
        };
        document.body.appendChild(d); this.banner = d;
    },
    hideBanner() { if (this.banner) { this.banner.remove(); this.banner = null; } },

    async notify(name) {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        const opts = { body: 'حان الآن موعد الأذان', icon: 'icons/icon.svg', tag: 'zad-adhan-' + name, lang: 'ar', dir: 'rtl' };
        try { const reg = await navigator.serviceWorker.ready; await reg.showNotification('حان وقت صلاة ' + name, opts); }
        catch { try { new Notification('حان وقت صلاة ' + name, opts); } catch {} }
    },
    async fire(name) {
        this.notify(name);
        try { await this.play(); this.showBanner(name, false); }
        catch { this.showBanner(name, true); }
    },

    // Chrome-only experimental feature; most phones don't have it. Used only if present.
    async scheduleTriggers() {
        if (!this.triggersSupported() || Notification.permission !== 'granted' || !this.times) return;
        try {
            const reg = await navigator.serviceWorker.ready;
            const now = Date.now();
            for (const p of this.times) {
                if (p.name === 'الشروق') continue;
                const [hh, mm] = p.time.split(':').map(Number);
                const d = new Date(); d.setHours(hh, mm, 0, 0);
                if (d.getTime() <= now) continue;
                await reg.showNotification('حان وقت صلاة ' + p.name, { body: 'حان الآن موعد الأذان', icon: 'icons/icon.svg', tag: 'zad-adhan-' + p.name, lang: 'ar', dir: 'rtl', showTrigger: new TimestampTrigger(d.getTime()) });
            }
        } catch {}
    },

    async loadTimes() {
        const today = new Date().toDateString();
        if (this.day === today && this.times) return;
        if (this.loading) return;
        this.loading = true;
        try { const r = await getPrayerTimes(); this.times = r.times; this.day = today; this.scheduleTriggers(); } catch {}
        this.loading = false;
    },
    async tick() {
        if (!this.isOn()) return;
        await this.loadTimes();
        if (!this.times) return;
        const dayKey = new Date().toISOString().slice(0, 10);
        const fired = store.get('zad-adhan-fired', { day: '', names: [] });
        if (fired.day !== dayKey) { fired.day = dayKey; fired.names = []; }
        const now = Date.now();
        for (const p of this.times) {
            if (p.name === 'الشروق' || fired.names.includes(p.name)) continue;
            const [hh, mm] = p.time.split(':').map(Number);
            const d = new Date(); d.setHours(hh, mm, 0, 0);
            const diff = now - d.getTime();
            if (diff >= 0 && diff < 180000) { fired.names.push(p.name); store.set('zad-adhan-fired', fired); this.fire(p.name); return; }
        }
        store.set('zad-adhan-fired', fired);
    },
    start() {
        setInterval(() => this.tick(), 5000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) this.tick(); });
        if (this.isOn()) { this.prefetch(); this.tick(); }
        // first tap anywhere re-unlocks sound after the app is reopened
        document.addEventListener('pointerdown', () => { if (this.isOn()) this.unlock(); }, { once: true });
    },
    test(sec) { setTimeout(() => this.fire('تجريبي'), (sec || 10) * 1000); },

    permText() {
        if (!('Notification' in window)) return 'الإشعارات مش مدعومة على المتصفح ده.';
        if (Notification.permission === 'granted') return 'الإشعارات: مفعّلة ✓';
        if (Notification.permission === 'denied') return 'الإشعارات: مرفوضة. فعّلها من إعدادات الموقع في كروم.';
        return 'الإشعارات: لسه مش مفعّلة.';
    },
    renderSettings(el) {
        const on = this.isOn();
        el.innerHTML = `
        <div class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
                <div><div style="font-weight:800">الأذان التلقائي</div><div class="muted" style="font-size:.85rem" id="ad-state">${on ? 'شغّال: هيتشغل الأذان عند كل صلاة' : 'مقفول'}</div></div>
                <button class="btn${on ? '' : ' gold'}" id="ad-toggle">${on ? 'إيقاف' : 'تفعيل'}</button>
            </div>
            <div class="muted" style="font-size:.85rem;margin-top:8px" id="ad-perm">${this.permText()}</div>
            <button class="btn" id="ad-test" style="margin-top:10px;width:100%">جرّب بعد ١٠ ثواني</button>
        </div>
        <div class="notice"><b>مهم تعرفه:</b> الأذان بيشتغل بصوته طول ما التطبيق مفتوح أو في الخلفية. لو قفلت التطبيق خالص، كروم بيوقف الصفحة وبيمنع أي صوت. ${this.triggersSupported() ? 'جهازك بيدعم الإشعارات المجدولة، فهيوصلك إشعار حتى والتطبيق مقفول (من غير صوت الأذان).' : 'جهازك مش بيدعم الإشعارات المجدولة، فمفيش إشعار والتطبيق مقفول. الأذان بصوته وهو مقفول محتاج نسخة أندرويد (APK).'}</div>`;
        el.querySelector('#ad-toggle').onclick = async () => {
            const now = !this.isOn();
            if (now) {
                this.unlock();
                if ('Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} }
                this.prefetch();
            } else this.stop();
            store.set('zad-adhan-on', now);
            if (now) { this.day = null; this.tick(); }
            this.renderSettings(el);
        };
        el.querySelector('#ad-test').onclick = () => {
            this.unlock();
            const b = el.querySelector('#ad-test'); b.textContent = 'هيشتغل بعد ١٠ ثواني…';
            this.test(10);
            setTimeout(() => { b.textContent = 'جرّب بعد ١٠ ثواني'; }, 11000);
        };
    },
};
Adhan.start();
