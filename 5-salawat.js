// ===== تذكير الصلاة على النبي ﷺ (PWA) =====
const Salawat = {
    audio: null, unlocked: false, chime: null, nextAt: 0, banner: null, hideT: null, timer: null,
    OPTIONS: [1, 5, 10, 15, 30, 60],
    isOn() { return store.get('zad-salawat-on', false); },
    mins() { const m = +store.get('zad-salawat-min', 5); return this.OPTIONS.includes(m) ? m : 5; },
    soundOn() { return store.get('zad-salawat-sound', true); },

    // soft bell tone generated in code (no download needed)
    _chimeUrl() {
        if (this.chime) return this.chime;
        const sr = 22050, secs = 2.4, n = Math.floor(sr * secs), b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
        const s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
        s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true);
        v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
        v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
        const notes = [[0, 659.25], [0.35, 783.99], [0.7, 987.77]];
        for (let i = 0; i < n; i++) {
            const t = i / sr; let x = 0;
            for (const [st, f] of notes) {
                if (t < st) continue;
                const d = t - st;
                x += Math.exp(-d * 2.2) * (Math.sin(2 * Math.PI * f * d) + 0.25 * Math.sin(2 * Math.PI * f * 2 * d));
            }
            const fade = Math.min(1, (secs - t) * 8);
            v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x * 0.22 * fade)) * 32767, true);
        }
        this.chime = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
        return this.chime;
    },
    // Must run inside a user tap so the browser allows sound later.
    unlock() {
        if (!this.audio) this.audio = new Audio();
        if (this.unlocked) return;
        const a = this.audio; a.src = this._chimeUrl(); a.volume = 0;
        a.play().then(() => { a.pause(); a.currentTime = 0; a.volume = 1; this.unlocked = true; }).catch(() => { a.volume = 1; });
    },
    async playChime() {
        if (!this.soundOn()) return;
        if (!this.audio) this.audio = new Audio();
        this.audio.src = this._chimeUrl(); this.audio.volume = 1;
        await this.audio.play();
    },

    showBanner() {
        this.hideBanner();
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;z-index:98;background:#072e21;color:#e7c65c;border:1px solid #c9a24b;border-radius:14px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 6px 24px rgba(0,0,0,.35);font-weight:700';
        d.innerHTML = '<span>﷽ اللهم صل وسلم على نبينا محمد ﷺ</span><span style="display:flex;gap:6px"><button class="btn" data-k="ok" style="padding:8px 12px">حاضر</button><button class="btn gold" data-k="off" style="padding:8px 12px">إيقاف التذكير</button></span>';
        d.querySelector('[data-k=ok]').onclick = () => this.hideBanner();
        d.querySelector('[data-k=off]').onclick = () => this.setOn(false);
        document.body.appendChild(d); this.banner = d;
        clearTimeout(this.hideT); this.hideT = setTimeout(() => this.hideBanner(), 12000);
    },
    hideBanner() { clearTimeout(this.hideT); if (this.banner) { this.banner.remove(); this.banner = null; } },

    async notify() {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        const opts = { body: 'اللهم صل وسلم على نبينا محمد ﷺ', icon: 'icons/icon.svg', tag: 'zad-salawat', renotify: true, lang: 'ar', dir: 'rtl', vibrate: [120, 60, 120] };
        try { const reg = await navigator.serviceWorker.ready; await reg.showNotification('صلِّ على النبي ﷺ', opts); }
        catch { try { new Notification('صلِّ على النبي ﷺ', opts); } catch {} }
    },
    async fire() {
        this.showBanner();
        this.notify();
        try { await this.playChime(); } catch {}
    },

    schedule() { this.nextAt = Date.now() + this.mins() * 60000; },
    tick() {
        if (!this.isOn()) return;
        if (!this.nextAt) this.schedule();
        if (Date.now() >= this.nextAt) { this.schedule(); this.fire(); }
    },
    setOn(on) {
        store.set('zad-salawat-on', on);
        if (on) this.schedule(); else { this.nextAt = 0; this.hideBanner(); if (this.audio) this.audio.pause(); }
        const box = document.getElementById('salawat-settings');
        if (box) this.renderSettings(box);
    },
    start() {
        this.timer = setInterval(() => this.tick(), 1000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) this.tick(); });
        document.addEventListener('pointerdown', () => { if (this.isOn()) this.unlock(); }, { once: true });
        if (this.isOn()) this.schedule();
    },

    permText() {
        if (!('Notification' in window)) return 'الإشعارات مش مدعومة على المتصفح ده.';
        if (Notification.permission === 'granted') return 'الإشعارات: مفعّلة ✓';
        if (Notification.permission === 'denied') return 'الإشعارات: مرفوضة. فعّلها من إعدادات الموقع في كروم.';
        return 'الإشعارات: لسه مش مفعّلة.';
    },
    renderSettings(el) {
        const on = this.isOn(), m = this.mins();
        el.innerHTML = `
        <div class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
                <div><div style="font-weight:800">🌙 الصلاة على النبي ﷺ</div><div class="muted" style="font-size:.85rem">${on ? 'شغّال: تذكير كل ' + AR(m) + (m === 1 ? ' دقيقة' : m <= 10 ? ' دقايق' : ' دقيقة') : 'مقفول'}</div></div>
                <button class="btn${on ? '' : ' gold'}" id="sl-toggle">${on ? 'إيقاف' : 'تفعيل'}</button>
            </div>
            <div class="muted" style="font-size:.85rem;margin-top:10px">كل قد إيه؟</div>
            <div class="chips">${this.OPTIONS.map((o) => `<button class="chip${o === m ? ' is-on' : ''}" data-m="${o}">${AR(o)} د</button>`).join('')}</div>
            <label style="display:flex;align-items:center;gap:8px;margin-top:10px"><input type="checkbox" id="sl-sound" ${this.soundOn() ? 'checked' : ''}> <span>صوت تنبيه هادي</span></label>
            <div class="muted" style="font-size:.85rem;margin-top:8px">${this.permText()}</div>
            <button class="btn" id="sl-test" style="margin-top:10px;width:100%">جرّب دلوقتي</button>
        </div>
        <div class="notice"><b>مهم تعرفه:</b> التذكير بيشتغل طول ما التطبيق مفتوح أو في الخلفية، لكن أندرويد ساعات بيبطّئ التطبيقات في الخلفية فممكن التذكير يتأخر. لو قفلت التطبيق خالص مش هيشتغل. تقدر توقفه في أي وقت من الزر ده أو من الشريط اللي بيظهر.</div>`;
        el.querySelector('#sl-toggle').onclick = async () => {
            const now = !this.isOn();
            if (now) {
                this.unlock();
                if ('Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} }
            }
            this.setOn(now);
        };
        el.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
            store.set('zad-salawat-min', +b.dataset.m);
            if (this.isOn()) this.schedule();
            this.renderSettings(el);
        });
        el.querySelector('#sl-sound').onchange = (e) => { store.set('zad-salawat-sound', e.target.checked); };
        el.querySelector('#sl-test').onclick = () => { this.unlock(); this.fire(); };
    },
};
Salawat.start();
