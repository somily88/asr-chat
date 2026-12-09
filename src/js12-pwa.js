
    // ==================================================================
    //  تثبيت التطبيق (PWA): تسجيل Service Worker + زر «ثبّت التطبيق»
    //  - أندرويد/كروم: beforeinstallprompt → تثبيت بضغطة واحدة.
    //  - آيفون/سفاري: ورقة صغيرة بخطوات المشاركة ← «إضافة إلى الشاشة الرئيسية».
    //  - يختفي الزر إذا كان التطبيق يعمل مثبّتاً (standalone).
    // ==================================================================
    const PWA = { deferred: null, installed: false };

    function isStandaloneApp() {
      try {
        return (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: minimal-ui)').matches))
          || window.navigator.standalone === true || /[?&]standalone=1\b/.test(location.search);
      } catch (e) { return false; }
    }
    function isIosDevice() {
      const ua = navigator.userAgent || '';
      return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    }
    const installAvailable = () => !PWA.installed && !isStandaloneApp();

    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); PWA.deferred = e; refreshInstallUI(); });
    window.addEventListener('appinstalled', () => { PWA.installed = true; PWA.deferred = null; refreshInstallUI(); showToast('تم تثبيت أسر شات ✓'); });

    function registerServiceWorker() {
      if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || location.search.includes('nosw=1')) return;
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js', { scope: './' }).then((reg) => {
          document.body.dataset.sw = 'registered';
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (nw) nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) document.body.dataset.swUpdate = '1'; });
          });
        }).catch((e) => { document.body.dataset.sw = 'failed'; console.warn('sw register failed', e && e.message); });
      });
    }

    // ---------- الواجهة ----------
    const INSTALL_IC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
    const SHARE_IC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

    function installBannerHtml() {
      if (!installAvailable() || S.installDismissed) return '';
      return `<div class="install-banner" id="install-banner" role="region" aria-label="تثبيت التطبيق">
        <img class="ib-icon" src="icons/icon-192.png" alt="" width="40" height="40">
        <div class="ib-txt"><b>ثبّت أسر شات على جوالك</b><span>يفتح كتطبيق من الشاشة الرئيسية، أسرع وبدون متصفح</span></div>
        <button class="ib-btn" id="install-banner-btn" onclick="installApp()"><span>ثبّت التطبيق</span>${INSTALL_IC}</button>
        <button class="ib-x" onclick="dismissInstallBanner()" aria-label="إخفاء">✕</button>
      </div>`;
    }
    function installRowHtml() {
      if (!installAvailable()) return '';
      return `<div class="install-row" id="install-row">
        <img src="icons/icon-192.png" alt="" width="38" height="38">
        <div class="grow"><b>ثبّت التطبيق</b><div class="tiny muted">أضف أسر شات إلى الشاشة الرئيسية</div></div>
        <button class="btn btn-yellow sm" id="install-row-btn" onclick="installApp()"><span>تثبيت</span>${INSTALL_IC}</button>
      </div>`;
    }
    function refreshInstallUI() {
      const slot = $('install-slot');
      if (slot) slot.innerHTML = installBannerHtml();
      if ($('view-profile')?.classList.contains('active')) renderProfileView();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => refreshInstallUI()); else refreshInstallUI();
    function dismissInstallBanner() { S.installDismissed = true; saveState(); refreshInstallUI(); }

    async function installApp() {
      if (PWA.deferred) {
        const ev = PWA.deferred; PWA.deferred = null;
        try { await ev.prompt(); const r = await ev.userChoice; if (r && r.outcome === 'accepted') { PWA.installed = true; refreshInstallUI(); } }
        catch (e) { openIosInstallSheet(); }
        return;
      }
      openIosInstallSheet();
    }
    function openIosInstallSheet() {
      const ios = isIosDevice();
      $('ios-install-inner').innerHTML = `
        <div class="row between"><h3 class="h3">ثبّت أسر شات</h3><button class="x-btn" onclick="closeIosInstallSheet()" aria-label="إغلاق">✕</button></div>
        <div class="iis-app"><img src="icons/icon-192.png" alt="" width="52" height="52"><div><b>أسر شات</b><div class="tiny muted">${ios ? 'على الآيفون والآيباد عبر Safari' : 'من قائمة المتصفح'}</div></div></div>
        ${ios ? `
        <ol class="iis-steps">
          <li><span class="iis-n">1</span><span>اضغط زر <b>المشاركة</b> ${SHARE_IC} في أسفل Safari (أو أعلى الشاشة في الآيباد).</span></li>
          <li><span class="iis-n">2</span><span>مرّر للأسفل واختر <b>«إضافة إلى الشاشة الرئيسية»</b> <span class="iis-plus">＋</span></span></li>
          <li><span class="iis-n">3</span><span>اضغط <b>«إضافة»</b> — ستظهر أيقونة أسر شات بين تطبيقاتك.</span></li>
        </ol>` : `
        <ol class="iis-steps">
          <li><span class="iis-n">1</span><span>افتح قائمة المتصفح <b>⋮</b> (ثلاث نقاط).</span></li>
          <li><span class="iis-n">2</span><span>اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.</span></li>
          <li><span class="iis-n">3</span><span>أكّد <b>«تثبيت»</b> — ستظهر أيقونة أسر شات بين تطبيقاتك.</span></li>
        </ol>`}
        <button class="btn btn-yellow block" onclick="closeIosInstallSheet()">فهمت ✓</button>`;
      openModal('ios-install-modal');
    }
    function closeIosInstallSheet() { closeModalEl('ios-install-modal'); }

    registerServiceWorker();
