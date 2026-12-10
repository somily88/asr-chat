
    // ==================================================================
    //  الخريطة (Leaflet + CARTO Positron) — دبابيس بصور الأسر، تجميع عند التصغير،
    //  نقطة موقعي النابضة، بطاقة تظهر فقط عند لمس دبوس (لا بطاقات افتراضياً)
    //  إن تعذّر تحميل Leaflet تبقى الخريطة القديمة (canvas) كبديل.
    // ==================================================================
    const LEAF = {
      js: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
      css: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css',
      // CARTO Positron صار يتطلب مفتاحاً مجانياً (منذ 25 سبتمبر 2026). عند توفره ضعه هنا فتُستخدم بلاطات Positron.
      cartoKey: '',
      carto: 'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png?key=',
      osm: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
    };
    const MAPX = { map: null, markers: new Map(), me: null, sel: null, loading: null, on: false, failed: false, lastSig: '' };
    const CAT_TINT = { food: '#E4572E', sweets: '#D6457A', crafts: '#6C5CE7' };
    const _canvasSync = syncMapPinsAndCards, _canvasDraw = drawCityMap, _canvasFocus = focusFamilyCard, _canvasReset = resetMapCamera, _canvasZoom = zoomMapBy;

    function famLatLng(f) {
      if (Number.isFinite(+f.lat) && Number.isFinite(+f.lng) && f.lat !== null && f.lng !== null) return [+f.lat, +f.lng];
      const dyKm = -(f.worldY || 0) / PX_PER_KM, dxKm = (f.worldX || 0) / PX_PER_KM;
      return [HOME_LAT + dyKm / 111.32, HOME_LNG + dxKm / (111.32 * Math.cos(HOME_LAT * Math.PI / 180))];
    }
    function loadLeaflet() {
      if (window.L && L.map) return Promise.resolve();
      if (MAPX.loading) return MAPX.loading;
      MAPX.loading = new Promise((res, rej) => {
        if (!document.querySelector('link[data-leaflet]')) {
          const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LEAF.css; l.dataset.leaflet = '1'; document.head.appendChild(l);
        }
        const s = document.createElement('script'); s.src = LEAF.js; s.async = true;
        const t = setTimeout(() => rej(new Error('timeout')), 12000);
        s.onload = () => { clearTimeout(t); window.L && L.map ? res() : rej(new Error('no L')); };
        s.onerror = () => { clearTimeout(t); rej(new Error('load')); };
        document.head.appendChild(s);
      }).catch((e) => { MAPX.failed = true; MAPX.loading = null; throw e; });
      return MAPX.loading;
    }
    function ensureLeafletMap() {
      if (MAPX.on) { MAPX.map.invalidateSize(); return Promise.resolve(true); }
      if (window.ASR_NO_LEAFLET) return Promise.resolve(false);
      return loadLeaflet().then(() => { initLeafletMap(); return true; }).catch(() => false);
    }
    function initLeafletMap() {
      if (MAPX.on) return;
      const vp = $('view-map');
      let el = $('lmap');
      if (!el) { el = document.createElement('div'); el.id = 'lmap'; el.setAttribute('aria-label', 'خريطة الأسر المنتجة القريبة'); vp.prepend(el); }
      const map = L.map(el, { zoomControl: false, attributionControl: true, center: [HOME_LAT, HOME_LNG], zoom: 13.5, minZoom: 10, maxZoom: 18, zoomSnap: 0.5, tapTolerance: 12, worldCopyJump: false });
      map.attributionControl.setPrefix(false);
      const osmA = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
      if (LEAF.cartoKey) L.tileLayer(LEAF.carto + encodeURIComponent(LEAF.cartoKey), { maxZoom: 20, attribution: osmA + ' · © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>' }).addTo(map);
      else { L.tileLayer(LEAF.osm, { maxZoom: 19, attribution: osmA, className: 'lf-soft' }).addTo(map); }
      MAPX.map = map; MAPX.on = true;
      vp.classList.add('lf-on');
      MAPX.me = L.marker([HOME_LAT, HOME_LNG], { icon: L.divIcon({ className: 'lf-me-wrap', html: '<span class="lf-me" aria-label="موقعك"><i></i></span>', iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false, keyboard: false, zIndexOffset: -500 }).addTo(map);
      map.on('click', () => { if (MAPX.sel) closeMapCard(); });
      map.on('zoomend', () => renderLeafletPins(true));
      map.on('movestart', hideSuggest);
      // بطاقة الأسرة + زر التوسيط
      if (!$('map-card')) {
        const c = document.createElement('div'); c.id = 'map-card'; c.className = 'map-card'; c.hidden = true; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'بطاقة الأسرة');
        vp.appendChild(c); bindCardSwipe(c);
        const b = document.createElement('button'); b.id = 'map-recenter'; b.className = 'map-recenter'; b.setAttribute('aria-label', 'توسيط الخريطة على موقعي'); b.title = 'موقعي';
        b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>';
        b.onclick = (e) => { e.stopPropagation(); resetMapCamera(); };
        vp.appendChild(b);
      }
      setTimeout(() => map.invalidateSize(), 60);
      renderLeafletPins(true);
    }
    function famIsFresh(f) {
      const now = Date.now();
      return liveStories(f).some((s) => (!isSeen(s.id) && now - (s.ts || 0) < 6 * 60 * MIN) || (batchOf(s) && storyReadyAt(s) <= now && now - storyReadyAt(s) < 3 * 60 * MIN && batchOf(s).left > 0));
    }
    function pinHtml(f) {
      const st = openStatus(f), sel = MAPX.sel === f.id, fresh = famIsFresh(f);
      const tint = CAT_TINT[f.category] || '#14213D';
      return `<div class="lf-pin ${sel ? 'sel' : ''} ${fresh ? 'fresh' : ''} ${st.open ? '' : 'closed'}" data-fam="${esc(f.id)}" style="--tint:${tint}" role="button" aria-label="${esc(f.name)}، ${f.distanceKm ?? ''} كم${fresh ? '، دفعة أو قصة جديدة' : ''}">
        <span class="lf-pin-body"><span class="lf-pin-ph">${imgAvatar(f, '')}</span></span>${fresh ? '<i class="lf-pin-dot"></i>' : ''}</div>`;
    }
    function clusterHtml(list) {
      const fresh = list.some(famIsFresh);
      const av = list.slice(0, 2).map((f) => `<span class="lf-cl-av">${imgAvatar(f, '')}</span>`).join('');
      return `<div class="lf-cluster ${fresh ? 'fresh' : ''}" role="button" aria-label="${list.length} أسر — قرّب للعرض">${av}<b>${list.length}</b></div>`;
    }
    // تجميع بسيط في مساحة البكسل عند المستوى الحالي
    function clusterFamilies(fams) {
      const map = MAPX.map, z = map.getZoom(), R = z >= 16 ? 0 : 54;
      const pts = fams.map((f) => ({ f, ll: famLatLng(f), p: map.project(famLatLng(f), z) }));
      const groups = [];
      pts.forEach((pt) => {
        if (pt.f.id === MAPX.sel) { groups.push({ items: [pt] }); return; }
        const g = R ? groups.find((x) => x.items[0].f.id !== MAPX.sel && x.items[0].p.distanceTo(pt.p) < R) : null;
        if (g) g.items.push(pt); else groups.push({ items: [pt] });
      });
      return groups;
    }
    function renderLeafletPins(force) {
      if (!MAPX.on) return;
      const map = MAPX.map;
      const fams = getFilteredFamilies({ noSort: true });
      const sig = map.getZoom() + '|' + MAPX.sel + '|' + fams.map((f) => f.id + (famIsFresh(f) ? '*' : '') + (openStatus(f).open ? '' : '-') + (f.avatar || '')).join(',');
      if (!force && sig === MAPX.lastSig) return;
      MAPX.lastSig = sig;
      MAPX.markers.forEach((m) => m.remove()); MAPX.markers.clear();
      clusterFamilies(fams).forEach((g, gi) => {
        if (g.items.length === 1) {
          const { f, ll } = g.items[0];
          const sel = MAPX.sel === f.id;
          const m = L.marker(ll, { icon: L.divIcon({ className: 'lf-pin-wrap', html: pinHtml(f), iconSize: sel ? [62, 74] : [50, 60], iconAnchor: sel ? [31, 74] : [25, 60] }), zIndexOffset: sel ? 1000 : (famIsFresh(f) ? 200 : 0), keyboard: true, title: f.name, riseOnHover: true }).addTo(map);
          m.on('click', (e) => { L.DomEvent.stop(e); selectMapFamily(f.id); });
          MAPX.markers.set(f.id, m);
        } else {
          const lat = g.items.reduce((s, x) => s + x.ll[0], 0) / g.items.length, lng = g.items.reduce((s, x) => s + x.ll[1], 0) / g.items.length;
          const m = L.marker([lat, lng], { icon: L.divIcon({ className: 'lf-cl-wrap', html: clusterHtml(g.items.map((x) => x.f)), iconSize: [64, 50], iconAnchor: [32, 25] }), zIndexOffset: 500 }).addTo(map);
          m.on('click', (e) => { L.DomEvent.stop(e); map.flyToBounds(L.latLngBounds(g.items.map((x) => x.ll)).pad(0.6), { duration: 0.55, maxZoom: 17 }); });
          MAPX.markers.set('cl-' + gi, m);
        }
      });
      const empty = $('map-empty');
      if (empty) {
        if (!fams.length) { empty.hidden = false; empty.innerHTML = `<b>لا توجد أسر مطابقة</b><small>غيّر التصنيف أو وسّع نطاق البحث</small><button class="d1-btn navy sm" onclick="resetFilters()">عرض كل الأسر</button>`; }
        else empty.hidden = true;
      }
      if (MAPX.sel && !fams.some((f) => f.id === MAPX.sel)) closeMapCard();
    }
    function selectMapFamily(id, opts = {}) {
      const fam = getFam(id);
      if (!fam || !MAPX.on) return;
      if (MAPX.sel !== id) { try { recordFamilyCardClick(id); } catch (e) {} }
      MAPX.sel = id;
      renderMapCard();
      renderLeafletPins(true);
      const map = MAPX.map, ll = famLatLng(fam);
      const z = Math.max(map.getZoom(), opts.zoom || 15);
      const card = $('map-card'), ch = card && !card.hidden ? card.offsetHeight : 240;
      const p = map.project(ll, z).add([0, ch / 2 - 10]);
      map.flyTo(map.unproject(p, z), z, { duration: opts.instant ? 0 : 0.6, easeLinearity: 0.3 });
    }
    function closeMapCard() {
      MAPX.sel = null;
      const c = $('map-card'); if (c) { c.classList.remove('show'); c.hidden = true; c.style.transform = ''; }
      $('view-map').classList.remove('card-open');
      renderLeafletPins(true);
    }
    function renderMapCard() {
      const c = $('map-card'), fam = getFam(MAPX.sel);
      if (!c || !fam) return;
      const st = openStatus(fam), r = famRating(fam), fol = isFollowed(fam.id);
      const mine = currentAccount && currentAccount.familyId === fam.id;
      const sts = liveStories(fam).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const latest = sts.find((s) => batchOf(s) && s.showInTimeline !== false) || sts[0];
      const up = sts.map(storyReadyAt).filter((t) => t > Date.now()).sort((a, b) => a - b)[0];
      const status = up ? `<span class="warn">● جاهز ${clockOf(up)}</span>` : st.open ? `<span class="ok">● مفتوح الآن</span>` : `<span class="warn">● ${esc(st.label || 'مغلق الآن')}</span>`;
      const lp = latest ? storyProduct(fam, latest) : null;
      const orderP = lp || availableProducts(fam)[0] || null;
      const ra = latest ? storyReadyAt(latest) : 0;
      c.innerHTML = `<i class="mc-grab" aria-hidden="true"></i>
        <div class="mc-top">
          <button class="mc-id" onclick="openFamily('${fam.id}')">${imgAvatar(fam, 'mc-av')}<span><b class="h">${esc(fam.name)} ${fam.verified ? IC('verified', 15) : ''}</b><small>${kmTxt(fam)} · ★ ${r.n ? r.avg.toFixed(1) : 'جديد'} · ${status}</small></span></button>
          ${mine ? '<span class="pd-mine">متجري</span>' : `<button class="mc-follow follow-btn ${fol ? 'following' : ''}" aria-pressed="${fol}" onclick="toggleFollowFamily('${fam.id}'); renderMapCard()">${fol ? IC('check', 14, 2.6) + ' متابَع' : IC('plus', 14, 2.6) + ' متابعة'}</button>`}
        </div>
        ${latest ? `<button class="mc-story" onclick="openStoryViewer('${fam.id}','${esc(latest.id)}')" aria-label="شاهد آخر قصة من ${esc(fam.name)}">
            <span class="mc-thumb"><img src="${esc(storyMedia(fam, latest))}" alt="" data-fb="${esc(latest.emoji || '🍽️')}" data-fbseed="${esc(latest.id)}">${PLAYB(28)}</span>
            <span class="mc-st-txt"><small>${ra > Date.now() ? '⏰ دفعة قادمة · ' + clockOf(ra) : '🔥 ' + (batchOf(latest) ? 'آخر دفعة · ' : 'آخر قصة · ') + agoLong(ra || latest.ts)}</small><b>${esc(latest.text || (lp && lp.name) || latest.caption || 'قصة جديدة')}</b>${batchHint(latest)}</span>
            ${lp ? `<span class="mc-price h">${moneyH(fromPrice(lp))}</span>` : ''}
          </button>` : (fam.bio ? `<p class="mc-bio">${esc(fam.bio)}</p>` : '')}
        <div class="mc-acts">
          <button class="d1-btn navy mc-visit" onclick="openFamily('${fam.id}')">${IC('store', 17)} زيارة المتجر</button>
          <button class="d1-wa mc-wa" ${!orderP || fam.paused ? 'disabled' : ''} onclick="${orderP ? `openProduct('${fam.id}','${orderP.id}')` : ''}">${IC('wa', 18)} اطلب عبر واتساب</button>
        </div>`;
      c.hidden = false;
      requestAnimationFrame(() => { c.classList.add('show'); $('view-map').style.setProperty('--mc-h', c.offsetHeight + 'px'); });
      $('view-map').classList.add('card-open');
    }
    function batchHint(s) {
      const b = batchOf(s);
      if (!b) return '';
      return `<span class="mc-bar"><i style="width:${Math.round(b.left / b.total * 100)}%"></i></span><small class="mc-left">${b.left ? `باقي ${b.left}${b.unit ? ' ' + esc(b.unit) : ''} من ${b.total}` : 'نفدت الكمية'}</small>`;
    }
    function bindCardSwipe(c) {
      let y0 = null, dy = 0;
      c.addEventListener('pointerdown', (e) => { if (e.target.closest('button') && !e.target.closest('.mc-grab')) { y0 = e.clientY; dy = 0; return; } y0 = e.clientY; dy = 0; });
      c.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); if (dy > 4) c.style.transform = `translateY(${dy}px)`; });
      const end = () => { if (y0 === null) return; y0 = null; if (dy > 70) closeMapCard(); else c.style.transform = ''; dy = 0; };
      c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
      ['click', 'dblclick', 'mousedown', 'touchstart', 'wheel'].forEach((ev) => c.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
    }

    // ---------- ربط الدوال القديمة بالخريطة الجديدة ----------
    syncMapPinsAndCards = function () {
      if (MAPX.on) { renderLeafletPins(false); if (MAPX.sel) renderMapCard(); return; }
      _canvasSync();
    };
    drawCityMap = function () {
      if (MAPX.on) { MAPX.map.invalidateSize(); return; }
      _canvasDraw();
      if (document.body.dataset.tab === 'map' && !MAPX.failed) ensureLeafletMap().then((ok) => { if (ok) renderLeafletPins(true); });
    };
    focusFamilyCard = function (id) {
      if (MAPX.on) { selectMapFamily(id); return; }
      if (!MAPX.failed && !window.ASR_NO_LEAFLET) { ensureLeafletMap().then((ok) => (ok ? setTimeout(() => selectMapFamily(id), 80) : _canvasFocus(id))); return; }
      _canvasFocus(id);
    };
    pinTap = function (id) { focusFamilyCard(id); };
    resetMapCamera = function () {
      if (MAPX.on) { MAPX.map.flyTo([HOME_LAT, HOME_LNG], 13.5, { duration: 0.6 }); return; }
      _canvasReset();
    };
    zoomMapBy = function (d) { if (MAPX.on) { MAPX.map.setZoom(MAPX.map.getZoom() + (d > 0 ? 1 : -1)); return; } _canvasZoom(d); };
    // تحميل مسبق هادئ بعد الإقلاع
    window.addEventListener('load', () => setTimeout(() => { if (!window.ASR_NO_LEAFLET && navigator.onLine !== false) loadLeaflet().catch(() => {}); }, 2500));
    // شرائح التصنيفات العائمة أعلى الخريطة (دائماً على تبويب الخريطة)
    const _updateFilterUI = updateFilterUI;
    updateFilterUI = function () {
      _updateFilterUI();
      const row = $('map-chips-row');
      if (!row || document.body.dataset.tab !== 'map') return;
      const cats = [['all', 'الكل', '#14213D'], ['food', 'أكلات بيتية', CAT_TINT.food], ['sweets', 'حلويات وقهوة', CAT_TINT.sweets], ['crafts', 'حِرف وتطريز', CAT_TINT.crafts]];
      row.innerHTML = `<div class="mchips" role="toolbar" aria-label="تصنيفات الخريطة">${cats.map(([k, l, c]) => `<button class="mchip ${activeCategory === k ? 'on' : ''}" data-cat="${k}" aria-pressed="${activeCategory === k}" onclick="setCategoryFilter('${k}')">${k === 'all' ? '' : `<i style="background:${c}"></i>`}${l}</button>`).join('')}
        <button class="mchip ${S.openOnly ? 'on' : ''}" aria-pressed="${!!S.openOnly}" onclick="toggleOpenOnly()">مفتوح الآن</button>
        ${searchRadiusKm !== DEFAULT_RADIUS ? `<button class="mchip on" onclick="openFilters()">ضمن ${searchRadiusKm} كم</button>` : ''}</div>`;
      row.hidden = false;
    };
    // عنوان الرأس حسب التبويب
    const _switchTabD1 = switchTab;
    switchTab = function (tab) { _switchTabD1(tab); try { updateHeaderD1(); } catch (e) {} };
