
    // ==================================================================
    //  خيارات المناسبة وعبارة الكيك (للكيك والتورتات في متاجر الحلويات)
    //  الكشف: متجر تصنيفه «حلويات» + اسم المنتج فيه كيك/كيكة/تورتة/كعكة — أو تفعيل يدوي من التاجر
    //  (مجموعة خيارات خاصة id=g-occasion داخل options الموجودة: مفعّلة=إجبار الظهور، معطّلة=إخفاء). لا تغيير في قاعدة البيانات.
    // ==================================================================
    const OCC_LIST = ['عيد ميلاد', 'تخرج', 'زواج', 'خطوبة', 'مولود جديد', 'عيد', 'رمضان', 'نجاح', 'ترقية', 'يوم التأسيس / اليوم الوطني', 'شكر وتقدير', 'أخرى'];
    const OCC_PHRASES = {
      'عيد ميلاد': ['عيد ميلاد سعيد يا {n}', 'كل عام وأنت بخير يا {n}', 'سنة حلوة يا {n}'],
      'تخرج': ['مبروك التخرج', 'مبروك التخرج يا {n}', 'ألف مبروك، وإلى القمة'],
      'زواج': ['ألف مبروك الزواج', 'بارك الله لكما وبارك عليكما', 'مبروك يا {n}، بالرفاء والبنين'],
      'خطوبة': ['ألف مبروك الخطوبة', 'مبروك الخطوبة يا {n}', 'الله يتمم لكم على خير'],
      'مولود جديد': ['مبروك المولود الجديد', 'بارك الله لكم في الموهوب', 'مبروك الأميرة الصغيرة'],
      'عيد': ['عيدكم مبارك', 'كل عام وأنتم بخير', 'عيد سعيد يا {n}'],
      'رمضان': ['رمضان كريم', 'رمضان مبارك علينا وعليكم', 'تقبّل الله طاعتكم'],
      'نجاح': ['ألف مبروك النجاح', 'مبروك النجاح يا {n}', 'نجاح يتبعه نجاح'],
      'ترقية': ['ألف مبروك الترقية', 'مبروك الترقية يا {n}', 'ترقية مستحقة، ألف مبروك'],
      'يوم التأسيس / اليوم الوطني': ['كل عام والوطن بخير', 'يوم التأسيس المجيد', 'عز لنا وفخر'],
      'شكر وتقدير': ['شكراً لك يا {n}', 'شكراً من القلب', 'ألف شكر وتقدير'],
      'أخرى': ['ألف مبروك', 'حمدالله على السلامة', 'كل عام وأنتم بخير']
    };
    const CAKE_RE = /كيك|تورت|كعكة|كعكه/;
    const occMarker = (p) => normOptions(p && p.options).find((g) => g.id === OCC_GID);
    const isCakeProduct = (fam, p) => !!(fam && p && fam.category === 'sweets' && CAKE_RE.test(p.name || ''));
    function occasionEnabled(fam, p) { const m = occMarker(p); return m ? m.enabled : isCakeProduct(fam, p); }
    function occClean(o) {
      if (!o) return null;
      const occ = OCC_LIST.includes(o.occ) ? o.occ : '', phrase = String(o.phrase || '').replace(/\s+/g, ' ').trim().slice(0, 40), name = String(o.name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
      return occ || phrase || name ? { occ, phrase, name } : null;
    }
    const occSig = (o) => (o ? [o.occ, o.phrase, o.name].join('~') : '');
    // أسطر العرض: [أيقونة، عنوان، قيمة]
    function occRows(o) {
      o = occClean(o); if (!o) return [];
      const r = [];
      if (o.occ) r.push(['🎂', 'المناسبة', o.occ]);
      if (o.name) r.push(['👤', 'الاسم', o.name]);
      if (o.phrase) r.push(['✍️', 'العبارة على الكيك', '«' + o.phrase + '»']);
      return r;
    }
    const occInline = (o) => occRows(o).map((r) => r[0] + ' ' + r[1] + ': ' + r[2]).join(' · ');
    const occMsgLines = (o) => occRows(o).map((r) => '   ' + r[0] + ' ' + r[1] + ': ' + r[2]).join('\n');
    const occTpl = () => OCC_PHRASES[prodModal.occ.occ] || OCC_PHRASES['أخرى'];
    // النص الذي يُكتب في الحقل: بالاسم إن وُجد، وإلا نترك «يا » ليكمل المشتري
    const occSugText = (t) => t.replace('{n}', (prodModal.occ.name || '').trim());
    const occSugLabel = (t) => t.replace('{n}', (prodModal.occ.name || '').trim() || '…');
    function occSugsHtml() {
      return occTpl().map((t, i) => `<button type="button" class="occ-sug" onclick="occPickSug(${i})">${esc(occSugLabel(t))}</button>`).join('');
    }
    function occBoxInner() {
      const o = prodModal.occ;
      return `
        <div class="op-title">🎂 المناسبة <small>(اختياري)</small></div>
        <div class="occ-chips" role="radiogroup" aria-label="المناسبة">${OCC_LIST.map((l, i) => `<button type="button" class="occ-chip ${o.occ === l ? 'on' : ''}" role="radio" aria-checked="${o.occ === l}" onclick="occPick(${i})">${esc(l)}</button>`).join('')}</div>
        <div class="occ-field"><label for="occ-name">الاسم <small>(اختياري — الاسم المراد كتابته)</small></label>
          <input id="occ-name" class="d1-input" type="text" maxlength="24" placeholder="مثال: سارة" value="${esc(o.name)}" oninput="occName(this.value)"></div>
        <div class="occ-field"><label for="occ-phrase">العبارة على الكيك <small>(اختياري)</small><span class="occ-count" id="occ-count">${(o.phrase || '').length}/40</span></label>
          <input id="occ-phrase" class="d1-input" type="text" maxlength="40" placeholder="مثال: عيد ميلاد سعيد يا سارة" value="${esc(o.phrase)}" oninput="occPhrase(this.value)"></div>
        <div class="occ-sug-title">${o.occ ? 'عبارات جاهزة لـ «' + esc(o.occ) + '» — اضغط لإضافتها' : 'عبارات جاهزة — اختر المناسبة لتظهر لك عبارات أنسب'}</div>
        <div class="occ-sugs" id="occ-sugs">${occSugsHtml()}</div>`;
    }
    const occasionBoxHtml = () => `<div class="occ-box" id="occ-box">${occBoxInner()}</div>`;
    function occRerender() { const b = $('occ-box'); if (b) b.innerHTML = occBoxInner(); }
    function occPick(i) { const l = OCC_LIST[i]; prodModal.occ.occ = prodModal.occ.occ === l ? '' : l; occRerender(); }
    function occName(v) { prodModal.occ.name = v; const s = $('occ-sugs'); if (s) s.innerHTML = occSugsHtml(); }
    function occPhrase(v) { prodModal.occ.phrase = v.slice(0, 40); const c = $('occ-count'); if (c) c.textContent = prodModal.occ.phrase.length + '/40'; }
    function occPickSug(i) {
      const t = occTpl()[i]; if (t === undefined) return;
      prodModal.occ.phrase = occSugText(t).slice(0, 40);
      const inp = $('occ-phrase'); if (inp) { inp.value = prodModal.occ.phrase; inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} }
      const c = $('occ-count'); if (c) c.textContent = prodModal.occ.phrase.length + '/40';
    }
    // ---------- تاجر: تفعيل/تعطيل الميزة لكل منتج ----------
    function peOccEffective() {
      const m = peOpts.find((g) => g.id === OCC_GID);
      return m ? m.enabled : !!(currentAccount && currentAccount.category === 'sweets' && CAKE_RE.test($('pe-name') ? $('pe-name').value : ''));
    }
    const occMarkerGroup = (on) => ({ id: OCC_GID, name: 'المناسبة', type: 'single', priceMode: 'add', enabled: on, required: false, items: [{ id: OCC_GID + '-1', label: 'مناسبة', price: 0, enabled: true }] });
    function peOccToggle() {
      const eff = peOccEffective(), m = peOpts.find((g) => g.id === OCC_GID);
      if (m) m.enabled = !eff;
      else {
        if (peOpts.length >= 8) { showToast('الحد الأقصى 8 مجموعات خيارات', 'err'); return; }
        peOpts.push(occMarkerGroup(!eff));
      }
      renderPeOptions();
    }
    function peOccRefresh() { const b = $('peo-occ-sw'); if (b && !peOpts.some((g) => g.id === OCC_GID)) b.setAttribute('aria-checked', String(peOccEffective())); }
    function quickToggleOcc(pid) {
      const p = currentAccount?.products.find((x) => x.id === pid); if (!p) return;
      const fam = getFam(currentAccount.familyId), eff = occasionEnabled(fam, p);
      p.options = normOptions(p.options);
      const m = p.options.find((g) => g.id === OCC_GID);
      if (m) m.enabled = !eff; else p.options.push(occMarkerGroup(!eff));
      persistAccount(); syncRegisteredFamilyToMap(); refreshAllViews();
      showToast(`خيارات المناسبة ${!eff ? 'مفعّلة' : 'معطّلة'} لـ «${p.name}»`);
    }

    // ==================================================================
    //  الموقع الفعلي للمستخدم (GPS + عكس الترميز بالعربية عبر Nominatim)
    // ==================================================================
    const KEY_LOC = 'osar_user_loc_v1';
    const KEY_LOC_ASKED = 'osar_loc_prompt_v1';
    const KEY_GEO_CACHE = 'osar_geocode_cache_v1';
    const USER_LOC = { lat: HOME_LAT, lng: HOME_LNG, label: 'النرجس', city: 'الرياض', source: 'default', acc: null, ts: 0 };
    function userLatLng() { return [USER_LOC.lat, USER_LOC.lng]; }
    function haversineKm(a, b, c, d) {
      const R = 6371, r = Math.PI / 180;
      const dLat = (c - a) * r, dLng = (d - b) * r;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dLng / 2) ** 2;
      return 2 * R * Math.asin(Math.sqrt(h));
    }
    function recomputeDistances() {
      familiesData.forEach((f) => {
        try {
          const [la, ln] = famLatLng(f);
          if (Number.isFinite(la) && Number.isFinite(ln)) f.distanceKm = Math.round(haversineKm(USER_LOC.lat, USER_LOC.lng, la, ln) * 10) / 10;
        } catch (e) { /* أسرة بلا إحداثيات */ }
      });
    }
    function renderLocLabel() {
      const ll = $('loc-label');
      if (ll) {
        ll.dataset.full = USER_LOC.label;
        let lab = String(USER_LOC.label || 'موقعي');
        const city = String(USER_LOC.city || '').trim();
        if (document.body.dataset.tab !== 'map' && !/^(حي|موقعي)/.test(lab) && !lab.includes('،')) lab = 'حي ' + lab;
        if (document.body.dataset.tab !== 'map' && city && city !== USER_LOC.label && !lab.includes(city)) lab += '، ' + city;
        ll.textContent = lab;
      }
      const lr = $('loc-radius'); if (lr) lr.textContent = `${searchRadiusKm} كم`;
    }
    const _refreshAllViewsLoc = refreshAllViews;
    refreshAllViews = function () { recomputeDistances(); _refreshAllViewsLoc(); renderLocLabel(); };
    function applyUserLocation(refresh = true) {
      recomputeDistances();
      renderLocLabel();
      if (MAPX && MAPX.me) MAPX.me.setLatLng(userLatLng());
      if (refresh) {
        refreshAllViews();
        if (MAPX && MAPX.on && document.body.dataset.tab === 'map') MAPX.map.setView(userLatLng(), MAPX.map.getZoom());
      }
    }
    function saveUserLocation() {
      lsSet(KEY_LOC, { lat: USER_LOC.lat, lng: USER_LOC.lng, label: USER_LOC.label, city: USER_LOC.city, source: USER_LOC.source, acc: USER_LOC.acc, ts: USER_LOC.ts });
    }
    function loadSavedLocation() {
      const s = lsGet(KEY_LOC, null);
      if (s && Number.isFinite(+s.lat) && Number.isFinite(+s.lng)) {
        Object.assign(USER_LOC, { lat: +s.lat, lng: +s.lng, label: s.label || 'موقعي', city: s.city || '', source: s.source || 'gps', acc: s.acc ?? null, ts: s.ts || 0 });
      }
    }
    // عكس الترميز: اسم الحي والمدينة بالعربية، مع تخزين مؤقت (خانة ~100 م)
    async function reverseGeocodeAr(lat, lng) {
      const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
      const cache = lsGet(KEY_GEO_CACHE, {}) || {};
      if (cache[key]) return cache[key];
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}&accept-language=ar&zoom=16&addressdetails=1`;
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
      try {
        const res = await fetch(url, { headers: { 'Accept': 'application/json' }, signal: ctl.signal });
        if (!res.ok) return null;
        const j = await res.json();
        const a = j.address || {};
        let hood = a.neighbourhood || a.quarter || a.suburb || a.city_district || a.district || a.residential || a.village || '';
        const city = a.city || a.town || a.municipality || a.state || '';
        hood = String(hood).replace(/^حي\s+/, '').trim();
        const out = { label: hood || city || 'موقعي', city: String(city).replace(/^منطقة\s+/, '') };
        cache[key] = out;
        const keys = Object.keys(cache); if (keys.length > 40) delete cache[keys[0]];
        lsSet(KEY_GEO_CACHE, cache);
        return out;
      } catch (e) { return null; }
      finally { clearTimeout(t); }
    }
    let locBusy = false;
    function locateMe({ silent = false } = {}) {
      if (locBusy) return Promise.resolve(false);
      if (!navigator.geolocation) {
        setLocSheetState('unsupported');
        if (!silent) showToast('متصفحك لا يدعم تحديد الموقع — نعرض الموقع الافتراضي', 'err');
        return Promise.resolve(false);
      }
      locBusy = true;
      setLocSheetState('locating');
      return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(async (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          Object.assign(USER_LOC, { lat: latitude, lng: longitude, acc: accuracy ?? null, source: 'gps', ts: Date.now() });
          if (!USER_LOC.label || USER_LOC.source !== 'gps') USER_LOC.label = 'موقعي';
          const g = await reverseGeocodeAr(latitude, longitude);
          if (g) { USER_LOC.label = g.label; USER_LOC.city = g.city; }
          else if (USER_LOC.label === 'النرجس') USER_LOC.label = 'موقعي';
          saveUserLocation();
          applyUserLocation();
          locBusy = false;
          setLocSheetState('ok');
          if (!silent) showToast(`تم تحديد موقعك: ${USER_LOC.label}${USER_LOC.city && USER_LOC.city !== USER_LOC.label ? '، ' + USER_LOC.city : ''}`);
          resolve(true);
        }, (err) => {
          locBusy = false;
          const denied = err && err.code === 1;
          setLocSheetState(denied ? 'denied' : 'failed');
          if (!silent || denied) showToast(denied ? 'لم تسمح بالوصول للموقع — نعرض الموقع الافتراضي، ويمكنك المحاولة من «حدد موقعي»' : 'تعذّر تحديد موقعك الآن — نعرض الموقع الحالي، حاول مرة أخرى', 'err');
          resolve(false);
        }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
      });
    }

    // ---------- نافذة الموقع ----------
    let locSheetState = '';
    function ensureLocationSheet() {
      if ($('loc-sheet')) return;
      const el = document.createElement('div');
      el.id = 'loc-sheet'; el.className = 'loc-sheet'; el.hidden = true;
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'loc-sheet-title');
      el.innerHTML = `<div class="loc-card">
        <div class="loc-ic" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
        <h3 id="loc-sheet-title">موقعك</h3>
        <p id="loc-sheet-text"></p>
        <div class="loc-actions"><button id="loc-detect-btn" class="d1-btn navy" onclick="locateFromSheet()">حدد موقعي</button><button id="loc-later-btn" class="d1-btn light" onclick="closeLocationSheet()">لاحقاً</button></div>
      </div>`;
      el.addEventListener('click', (e) => { if (e.target === el) closeLocationSheet(); });
      document.body.appendChild(el);
    }
    function setLocSheetState(st) {
      locSheetState = st;
      const txt = $('loc-sheet-text'), btn = $('loc-detect-btn'), later = $('loc-later-btn');
      if (!txt) return;
      const here = `${USER_LOC.label}${USER_LOC.city && USER_LOC.city !== USER_LOC.label ? '، ' + USER_LOC.city : ''}`;
      const src = USER_LOC.source === 'gps' ? 'موقعك الفعلي' : 'الموقع الافتراضي';
      const msgs = {
        ask: 'اسمح لأسر شات بمعرفة موقعك لنعرض لك الأسر وقصصها القريبة منك والمسافات الحقيقية. يُستخدم موقعك على جهازك فقط.',
        locating: 'جارٍ تحديد موقعك…',
        ok: `موقعك الآن: ${here} (${src}).`,
        denied: `لم يتم السماح بالوصول إلى الموقع، لذلك نعرض ${here} (${src}). يمكنك السماح من إعدادات المتصفح ثم الضغط على «حدد موقعي».`,
        failed: `تعذّر تحديد موقعك الآن، لذلك نعرض ${here} (${src}). حاول مرة أخرى.`,
        unsupported: `متصفحك لا يدعم تحديد الموقع، لذلك نعرض ${here} (${src}).`,
        info: `موقعك الحالي: ${here} (${src}). اضغط «حدد موقعي» لتحديثه من جهازك.`
      };
      txt.textContent = msgs[st] || msgs.info;
      btn.disabled = st === 'locating';
      btn.textContent = st === 'locating' ? 'جارٍ التحديد…' : (st === 'ok' ? 'تحديث موقعي' : 'حدد موقعي');
      later.textContent = (st === 'ok' || st === 'info') ? 'تم' : 'لاحقاً';
    }
    function openLocationSheet(st) {
      ensureLocationSheet();
      setLocSheetState(st || (USER_LOC.source === 'gps' ? 'info' : 'ask'));
      $('loc-sheet').hidden = false;
    }
    function closeLocationSheet() { const el = $('loc-sheet'); if (el) el.hidden = true; lsSet(KEY_LOC_ASKED, true); }
    async function locateFromSheet() {
      lsSet(KEY_LOC_ASKED, true);
      await locateMe();
    }
    function initUserLocation() {
      loadSavedLocation();
      applyUserLocation(false);
      const asked = lsGet(KEY_LOC_ASKED, false);
      if (USER_LOC.source === 'gps') {
        // حدّث الموقع المحفوظ بصمت إذا كان الإذن ممنوحاً مسبقاً
        if (navigator.permissions && navigator.permissions.query) {
          navigator.permissions.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted') locateMe({ silent: true }); }).catch(() => {});
        }
      } else if (!asked && !navigator.webdriver) {
        setTimeout(() => { if (!lsGet(KEY_LOC_ASKED, false)) openLocationSheet('ask'); }, 3200);
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(initUserLocation, 0));
    else setTimeout(initUserLocation, 0);
