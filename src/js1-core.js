    'use strict';
    // ==================================================================
    //  أسر شات v3 — ملف واحد مستقل (بدون بناء) — يعمل دون اتصال عبر file://
    // ==================================================================

    // ---------- أدوات عامة ----------
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const money = (n) => `${Number((Number(n) || 0).toFixed(2))} ر.س`;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const MIN = 60000;

    function normAr(s) {
      return String(s || '').toLowerCase()
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
        .trim();
    }

    function timeAgo(ts) {
      const m = Math.max(0, Math.round((Date.now() - ts) / MIN));
      if (m < 1) return 'الآن';
      if (m < 60) return `منذ ${m} د`;
      const h = Math.round(m / 60);
      if (h === 1) return 'منذ ساعة';
      if (h === 2) return 'منذ ساعتين';
      if (h < 24) return `منذ ${h} ساعات`;
      const d = Math.round(h / 24);
      return d === 1 ? 'منذ يوم' : `منذ ${d} أيام`;
    }

    function fmtClock(hhmm) {
      const [h, m] = String(hhmm || '00:00').split(':').map(Number);
      const suffix = h >= 12 && h < 24 ? 'م' : 'ص';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${h12}:${String(m || 0).padStart(2, '0')} ${suffix}`;
    }
    const toMin = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };

    function hashStr(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h >>> 0; }

    // ---------- صور بديلة (تعمل دون اتصال) ----------
    const CAT_EMOJI = { food: '🍲', sweets: '🍰', crafts: '🧵' };
    const CAT_LABEL = { food: 'أكلات بيتية', sweets: 'حلويات وقهوة', crafts: 'حِرف وتطريز' };

    const CAT_PHOTO = { food: 'images/cat-food.jpg', sweets: 'images/cat-sweets.jpg', crafts: 'images/cat-crafts.jpg' };
    const catPhoto = (c) => CAT_PHOTO[c] || CAT_PHOTO.food;
    // رسمة SVG محلية: احتياط أخير فقط إذا فشل تحميل الصورة
    function artUrl(emoji, seed, tall) {
      const hue = hashStr(String(seed || emoji)) % 360;
      const w = 300, h = tall ? 520 : 300, fs = tall ? 190 : 130;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},48%,30%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},55%,14%)"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * 0.82}" cy="${h * 0.16}" r="${w * 0.32}" fill="rgba(255,255,255,0.07)"/><circle cx="${w * 0.1}" cy="${h * 0.9}" r="${w * 0.26}" fill="rgba(255,255,255,0.05)"/><text x="${w / 2}" y="${h / 2 + fs * 0.34}" font-size="${fs}" text-anchor="middle">${emoji}</text></svg>`;
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    // أي صورة تفشل تتحول تلقائياً إلى رسمة محلية (دون أي طلب شبكة)
    document.addEventListener('error', (e) => {
      const el = e.target;
      if (!el || el.tagName !== 'IMG' || el.dataset.fbDone || !el.getAttribute('src')) return;
      el.dataset.fbDone = '1';
      el.src = artUrl(el.dataset.fb || '🍽️', el.dataset.fbseed || el.alt, el.dataset.tall === '1');
    }, true);

    const prodEmoji = (fam, p) => p.emoji || CAT_EMOJI[fam?.category] || '🍽️';
    function imgProd(fam, p, cls = '', alt) {
      const e = prodEmoji(fam, p);
      const src = p.image || catPhoto(fam?.category);
      return `<img class="${cls}" src="${esc(src)}" alt="${esc(alt ?? p.name)}" loading="lazy" data-fb="${e}" data-fbseed="${esc(p.id)}">`;
    }
    function imgAvatar(fam, cls = '', extra = '') {
      const e = fam.emoji || CAT_EMOJI[fam.category] || '🏠';
      return `<img class="${cls}" ${extra} src="${esc(fam.avatar || catPhoto(fam.category))}" alt="${esc(fam.name)}" data-fb="${e}" data-fbseed="${esc(fam.id)}">`;
    }
    function storyMedia(fam, st) { return st.media || (fam.products || []).find((p) => p.id === st.productId)?.image || catPhoto(fam.category); }

    // ---------- التخزين ----------
    const KEY_STATE = 'osar_v3_state';
    const KEY_ACCOUNTS = 'osar_v3_accounts';
    const LEGACY_ACCOUNT = 'osar_chat_verified_family_v2';
    let storageWarned = false;
    function lsGet(k, def) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : def; } catch (e) { return def; } }
    function lsSet(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) {
        if (!storageWarned) { storageWarned = true; setTimeout(() => { storageWarned = false; }, 4000); showToast('تعذّر الحفظ: مساحة التخزين ممتلئة. جرّب حذف صور كبيرة.', 'err'); }
        return false;
      }
    }

    const DEFAULT_STATE = () => ({
      cart: [], coupon: '', mode: 'delivery', famModes: {}, orderNote: '',
      customer: { name: '', address: '' },
      favorites: [], follows: ['fam-jouri'], reviews: {}, orders: [], notifs: null,
      theme: 'dark', sort: 'nearest', openOnly: false, homeSeg: 'families', seen: [], storyStats: {}, discoverCat: 'all', discoverSort: 'new', session: null, orderSeq: 0
    });
    let S = Object.assign(DEFAULT_STATE(), lsGet(KEY_STATE, {}));
    // تأكد من الأنواع بعد التحميل
    ['cart', 'favorites', 'follows', 'orders', 'seen'].forEach((k) => { if (!Array.isArray(S[k])) S[k] = DEFAULT_STATE()[k]; });
    if (!S.reviews || typeof S.reviews !== 'object') S.reviews = {};
    if (!S.customer || typeof S.customer !== 'object') S.customer = { name: '', address: '' };
    if (!S.storyStats || typeof S.storyStats !== 'object' || Array.isArray(S.storyStats)) S.storyStats = {};
    if (!S.famModes || typeof S.famModes !== 'object' || Array.isArray(S.famModes)) S.famModes = {};
    function saveState() { return lsSet(KEY_STATE, S); }

    // ---------- Toast ----------
    let toastTimer = null;
    function showToast(msg, kind) {
      const box = $('toast-box');
      $('toast-message').textContent = msg;
      box.classList.toggle('err', kind === 'err');
      box.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => box.classList.remove('show'), kind === 'err' ? 3400 : 2400);
    }

    // ---------- الثيم ----------
    function applyTheme(t) {
      S.theme = t === 'light' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', S.theme);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', S.theme === 'light' ? '#F4F6FA' : '#0D0F14');
      const btn = $('theme-btn');
      if (btn) { btn.textContent = S.theme === 'light' ? '☾' : '☀'; btn.title = S.theme === 'light' ? 'الوضع الليلي' : 'الوضع النهاري'; }
      if (typeof refreshMapPalette === 'function') { refreshMapPalette(); drawCityMap(); }
    }
    function toggleTheme() { applyTheme(S.theme === 'light' ? 'dark' : 'light'); saveState(); if ($('view-profile').classList.contains('active')) renderProfileView(); }

    // ---------- إدارة النوافذ (تركيز + Esc + حبس Tab) ----------
    const modalStack = [];
    function openModal(id, focusSel) {
      const el = $(id);
      if (!el) return;
      if (!el.classList.contains('open')) modalStack.push({ id, from: document.activeElement });
      el.classList.add('open');
      setTimeout(() => {
        const f = focusSel ? el.querySelector(focusSel) : el.querySelector('button, input, textarea, select, a[href]');
        if (f) f.focus({ preventScroll: true });
      }, 30);
    }
    function closeModalEl(id) {
      const el = $(id);
      if (!el) return;
      el.classList.remove('open');
      const i = modalStack.map((m) => m.id).lastIndexOf(id);
      if (i >= 0) {
        const { from } = modalStack.splice(i, 1)[0];
        if (from && document.contains(from) && typeof from.focus === 'function') { try { from.focus({ preventScroll: true }); } catch (e) {} }
      }
    }
    document.addEventListener('keydown', (e) => {
      const top = modalStack[modalStack.length - 1];
      if (e.key === 'Escape') {
        if (!$('search-suggest').hidden) { hideSuggest(); return; }
        if ($('stories-viewer').classList.contains('open')) { storyEscape(); return; }
        if ($('live-camera-modal').classList.contains('open')) { closeLiveCamera(); return; }
        if (top) {
          ({ 'confirm-modal': () => resolveConfirm(false), 'product-edit-modal': closeProductEdit, 'store-edit-modal': closeStoreEdit,
            'cart-modal': closeCartModal, 'filters-modal': closeFilters, 'chat-modal': closeChat, 'auth-modal': closeAuthSheet, 'product-modal': closeProduct, 'family-modal': closeFamily, 'order-done-modal': closeOrderDone }[top.id] || (() => closeModalEl(top.id)))();
        }
      }
      if (e.key === 'Tab' && top) {
        const root = $(top.id);
        const f = [...root.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea, select, a[href]')].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // نافذة تأكيد مخصصة
    let confirmResolver = null;
    function askConfirm(msg, okLabel = 'تأكيد', title = 'هل أنت متأكد؟') {
      $('confirm-title').textContent = title;
      $('confirm-msg').textContent = msg;
      $('confirm-ok').textContent = okLabel;
      openModal('confirm-modal', '#confirm-ok');
      return new Promise((res) => { confirmResolver = res; });
    }
    function resolveConfirm(v) { closeModalEl('confirm-modal'); if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(v); } }

    // ---------- معالجة الصور (ضغط قبل التخزين) ----------
    function fileToDataUrl(file, maxSide = 640, quality = 0.78) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('read'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('img'));
          img.onload = () => {
            const k = Math.min(1, maxSide / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', quality));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }
    function shrinkDataUrl(dataUrl, maxSide = 800, quality = 0.8) {
      return new Promise((resolve) => {
        if (!/^data:image/.test(dataUrl)) return resolve(dataUrl);
        const img = new Image();
        img.onerror = () => resolve(dataUrl);
        img.onload = () => {
          const k = Math.min(1, maxSide / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.src = dataUrl;
      });
    }

    // ---------- واتساب ----------
    const PLATFORM_WA = '966500000000';
    function waNumber(phone) {
      let d = String(phone || '').replace(/\D/g, '');
      if (d.startsWith('00')) d = d.slice(2);
      if (d.startsWith('966')) return d;
      if (d.startsWith('05') && d.length === 10) return '966' + d.slice(1);
      if (d.startsWith('5') && d.length === 9) return '966' + d;
      return d || PLATFORM_WA;
    }
    const validSaPhone = (p) => /^(05\d{8}|5\d{8}|9665\d{8}|009665\d{8})$/.test(String(p || '').replace(/[\s\-+]/g, ''));
    const waLink = (phone, text) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
