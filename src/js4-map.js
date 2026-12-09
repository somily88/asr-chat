
    // ==================================================================
    //  الخريطة التفاعلية (Canvas) + الدبابيس + البطاقات العائمة
    // ==================================================================
    const mapCam = { offsetX: 0, offsetY: 0, zoom: 1, isDragging: false, dragStartX: 0, dragStartY: 0, pinchStartDist: 0, pinchStartZoom: 1, pulsePhase: 0, w: 390, h: 520 };
    let showFloatingCards = true;
    let activeFloatingFamilyIds = ['fam-warda', 'fam-bait'];

    const CITY_PARKS = [
      { x: -240, y: -220, w: 150, h: 110, label: 'حديقة الياسمين' },
      { x: 140, y: 140, w: 170, h: 120, label: 'الحديقة المركزية' },
      { x: -260, y: 170, w: 140, h: 100, label: 'متنزه الربيع' },
      { x: 180, y: -270, w: 140, h: 95, label: 'واحة النخيل' }
    ];
    const CITY_BLOCKS = [
      { x: -160, y: -100, w: 110, h: 75 }, { x: 40, y: -170, w: 130, h: 85 }, { x: 35, y: 35, w: 125, h: 80 },
      { x: -155, y: 55, w: 115, h: 85 }, { x: 220, y: -55, w: 120, h: 95 }, { x: -310, y: -40, w: 110, h: 90 }
    ];
    const CITY_LABELS = [
      { x: 0, y: -18, text: 'طريق الملك فهد', major: true }, { x: 18, y: -135, text: 'شارع العليا', major: true },
      { x: -180, y: -155, text: 'حي الورود', major: false }, { x: 165, y: -145, text: 'حي النخيل', major: false },
      { x: 170, y: 105, text: 'حي الروضة', major: false }, { x: -175, y: 115, text: 'حي المروج', major: false }
    ];
    const MAP_PALETTES = {
      dark: { bg: '#0D0F14', grid: '#151924', block: '#121620', blockStroke: '#1A202E', park: '#0E1D1A', parkStroke: '#15322C', parkText: '#34D399', road: '#1E2433', dash: '#2E374D', label: '#94A3B8', labelMinor: '#64748B', ringText: '#10B981' },
      light: { bg: '#E6EBF2', grid: '#DCE3EC', block: '#F1F4F9', blockStroke: '#D2DAE6', park: '#D7EFE2', parkStroke: '#BFE3D0', parkText: '#047857', road: '#FFFFFF', dash: '#C3CCDA', label: '#475569', labelMinor: '#64748B', ringText: '#047857' }
    };
    let PAL = MAP_PALETTES.dark;
    function refreshMapPalette() { PAL = MAP_PALETTES[S.theme] || MAP_PALETTES.dark; }

    function initCanvasMap() {
      const viewport = $('view-map');
      const canvas = $('city-map-canvas');

      function resizeCanvas() {
        const rect = viewport.getBoundingClientRect();
        if (rect.width < 2) return; // الخريطة مخفية: نؤجل التحجيم
        mapCam.w = rect.width; mapCam.h = rect.height;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        drawCityMap();
        updatePinPositionsOnly();
      }
      window.resizeMapCanvas = resizeCanvas;
      resizeCanvas();
      if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(viewport);
      window.addEventListener('resize', resizeCanvas);

      viewport.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button') || e.target.closest('.glass-card') || e.target.closest('#map-empty')) return;
        mapCam.isDragging = true;
        mapCam.dragStartX = e.clientX - mapCam.offsetX;
        mapCam.dragStartY = e.clientY - mapCam.offsetY;
      });
      window.addEventListener('pointermove', (e) => {
        if (!mapCam.isDragging) return;
        mapCam.offsetX = clamp(e.clientX - mapCam.dragStartX, -420, 420);
        mapCam.offsetY = clamp(e.clientY - mapCam.dragStartY, -420, 420);
        drawCityMap(); updatePinPositionsOnly();
      });
      const endDrag = () => { mapCam.isDragging = false; };
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
      viewport.addEventListener('wheel', (e) => { e.preventDefault(); zoomMapBy(e.deltaY < 0 ? 0.14 : -0.14); }, { passive: false });
      viewport.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
          mapCam.isDragging = false;
          mapCam.pinchStartDist = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY);
          mapCam.pinchStartZoom = mapCam.zoom;
        }
      }, { passive: true });
      viewport.addEventListener('touchmove', (e) => {
        if (e.touches.length === 2 && mapCam.pinchStartDist > 0) {
          const dist = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY);
          mapCam.zoom = clamp(mapCam.pinchStartZoom * (dist / mapCam.pinchStartDist), 0.65, 2.1);
          drawCityMap(); updatePinPositionsOnly();
        }
      }, { passive: true });
      viewport.addEventListener('touchend', () => { mapCam.pinchStartDist = 0; }, { passive: true });
    }

    function worldToScreen(wx, wy) {
      return { x: mapCam.w / 2 + mapCam.offsetX + wx * mapCam.zoom, y: mapCam.h / 2 + mapCam.offsetY + wy * mapCam.zoom };
    }

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    }

    function drawCityMap() {
      const canvas = $('city-map-canvas');
      if (!canvas || canvas.width < 2) return;
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr, height = canvas.height / dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = PAL.bg; ctx.fillRect(0, 0, width, height);
      ctx.translate(width / 2 + mapCam.offsetX, height / 2 + mapCam.offsetY);
      ctx.scale(mapCam.zoom, mapCam.zoom);

      ctx.strokeStyle = PAL.grid; ctx.lineWidth = 2;
      for (let g = -650; g <= 650; g += 65) {
        ctx.beginPath(); ctx.moveTo(g, -650); ctx.lineTo(g, 650); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-650, g); ctx.lineTo(650, g); ctx.stroke();
      }
      CITY_BLOCKS.forEach((b) => { ctx.fillStyle = PAL.block; ctx.strokeStyle = PAL.blockStroke; ctx.lineWidth = 1.5; roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill(); ctx.stroke(); });
      CITY_PARKS.forEach((p) => {
        ctx.fillStyle = PAL.park; ctx.strokeStyle = PAL.parkStroke; ctx.lineWidth = 1.5; roundRect(ctx, p.x, p.y, p.w, p.h, 14); ctx.fill(); ctx.stroke();
        ctx.fillStyle = PAL.parkText; ctx.globalAlpha = 0.65; ctx.font = '700 11px system-ui, Tahoma, Arial'; ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x + p.w / 2, p.y + p.h / 2 + 4); ctx.globalAlpha = 1;
      });

      ctx.lineCap = 'round'; ctx.strokeStyle = PAL.road; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.moveTo(-650, 0); ctx.lineTo(650, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -650); ctx.lineTo(0, 650); ctx.stroke();
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(-550, 320); ctx.quadraticCurveTo(-50, 80, 520, -340); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-520, -240); ctx.quadraticCurveTo(40, -190, 560, 240); ctx.stroke();
      ctx.setLineDash([10, 10]); ctx.strokeStyle = PAL.dash; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-650, 0); ctx.lineTo(650, 0); ctx.moveTo(0, -650); ctx.lineTo(0, 650); ctx.stroke(); ctx.setLineDash([]);

      const radiusPx = searchRadiusKm * 46;
      const rg = ctx.createRadialGradient(0, 0, 10, 0, 0, radiusPx);
      rg.addColorStop(0, 'rgba(16,185,129,0.16)'); rg.addColorStop(0.75, 'rgba(16,185,129,0.06)'); rg.addColorStop(1, 'rgba(16,185,129,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, radiusPx, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(16,185,129,0.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(0, 0, radiusPx, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = PAL.ringText; ctx.font = '800 10px system-ui, Tahoma, Arial'; ctx.textAlign = 'center';
      ctx.fillText(`نطاق ${searchRadiusKm} كم`, 0, -radiusPx - 6);

      CITY_LABELS.forEach((l) => {
        ctx.fillStyle = l.major ? PAL.label : PAL.labelMinor;
        ctx.font = (l.major ? '800' : '700') + ' 11px system-ui, Tahoma, Arial'; ctx.textAlign = 'center';
        ctx.fillText(l.text, l.x, l.y);
      });

      const pr = 12 + Math.sin(mapCam.pulsePhase) * 7, pa = 0.38 - Math.sin(mapCam.pulsePhase) * 0.22;
      ctx.fillStyle = `rgba(56,189,248,${Math.max(0.08, pa)})`; ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38BDF8'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    function animateMapLoop() {
      mapCam.pulsePhase += 0.055;
      const mv = $('view-map');
      if (!document.hidden && mv && mv.style.display !== 'none') drawCityMap();
      requestAnimationFrame(animateMapLoop);
    }

    let camTween = 0;
    function tweenCamera(ox, oy, z) {
      cancelAnimationFrame(camTween);
      ox = clamp(ox, -420, 420); oy = clamp(oy, -420, 420);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { Object.assign(mapCam, { offsetX: ox, offsetY: oy, zoom: z }); drawCityMap(); updatePinPositionsOnly(); return; }
      const s = { x: mapCam.offsetX, y: mapCam.offsetY, z: mapCam.zoom }, t0 = performance.now(), D = 320;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
        mapCam.offsetX = s.x + (ox - s.x) * e; mapCam.offsetY = s.y + (oy - s.y) * e; mapCam.zoom = s.z + (z - s.z) * e;
        drawCityMap(); updatePinPositionsOnly();
        if (k < 1) camTween = requestAnimationFrame(step);
      };
      camTween = requestAnimationFrame(step);
    }
    function zoomMapBy(delta) { mapCam.zoom = clamp(Number((mapCam.zoom + delta).toFixed(2)), 0.65, 2.1); drawCityMap(); updatePinPositionsOnly(); }
    function resetMapCamera() { tweenCamera(0, 0, 1); showToast('تم توسيط الخريطة على موقعك'); }

    // ---------- الدبابيس ----------
    function famBadgesHtml(fam, short) {
      const t = fam.tierId || 'free';
      const plan = t !== 'free' ? `<span class="plan-tag-badge ${t}">${t === 'bronze' ? '👑 برونزية' : '⚡ مميزة'}</span>` : '';
      const ver = fam.verified ? `<span class="verified-badge">${short || 'أسرة موثقة ✓'}</span>` : '';
      return ver + plan;
    }

    function syncMapPinsAndCards() {
      const overlay = $('map-pins-overlay');
      const filtered = getFilteredFamilies({ noSort: true });
      overlay.innerHTML = filtered.map((fam) => {
        const pos = worldToScreen(fam.worldX, fam.worldY);
        const colorCls = fam.tierId === 'bronze' ? 'gold' : (fam.tierId === 'premium' ? 'premium-glow' : (fam.ringColor === 'yellow' ? 'yellow' : 'emerald'));
        const crown = fam.tierId === 'bronze' ? '👑 ' : (fam.tierId === 'premium' ? '⚡ ' : '');
        const st = openStatus(fam);
        const stories = liveStories(fam), seenAll = stories.length && allSeen(fam);
        const last = stories[0];
        const head = stories.length
          ? `<div class="pin-story ${seenAll ? 'ring-seen' : 'ring-new'}">${imgAvatar(fam, '')}</div>
             <span class="pin-bubble ${seenAll ? 'seen' : ''}" aria-hidden="true"><img src="${esc(storyMedia(fam, last))}" alt="" data-fb="📸" data-fbseed="${esc(last.id)}"><b>${stories.length}</b></span>`
          : `<div class="pin-head ${colorCls}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></div>`;
        return `
          <button id="pin-${fam.id}" onclick="pinTap('${fam.id}')" data-stories="${stories.length}" style="left:${pos.x}px; top:${pos.y}px;" class="map-pin ${st.open ? '' : 'closed'}"
            aria-label="${esc(fam.name)}، تبعد ${fam.distanceKm} كم، ${esc(st.label)}${stories.length ? `، ${stories.length} قصص${seenAll ? '' : ' جديدة'}` : ''}">
            <span class="pin-label">${crown}${esc(fam.name)}${fam.verified ? ' <span style="color:var(--emerald-text2);">✓</span>' : ''} • ${fam.distanceKm} كم</span>
            <div class="pin-wrap">
              ${head}
              <span class="pin-open-dot ${st.open ? '' : 'off'}"></span>
            </div>
            <div class="pin-tip ${colorCls}"></div>
          </button>`;
      }).join('');

      const empty = $('map-empty');
      if (!filtered.length) {
        empty.hidden = false;
        empty.innerHTML = `<div style="font-size:26px;">🗺️</div><div class="bold" style="margin:4px 0;">لا توجد أسر مطابقة</div><p class="small muted" style="line-height:1.6;">غيّر التصنيف أو وسّع نطاق البحث أو امسح كلمة البحث.</p><button class="btn btn-emerald sm" style="margin-top:8px;" onclick="resetFilters()">إعادة ضبط الفلاتر</button>`;
      } else empty.hidden = true;
      renderFloatingCards(filtered);
    }

    // على طريقة خريطة سناب: الدبوس الذي لديه قصص يفتحها مباشرة
    function pinTap(id) {
      const fam = getFam(id);
      if (fam && liveStories(fam).length) { if (typeof recordFamilyCardClick === 'function') { try { recordFamilyCardClick(id); } catch (e) {} } openStoryViewer(id); }
      else focusFamilyCard(id);
    }

    function updatePinPositionsOnly() {
      getFilteredFamilies({ noSort: true }).forEach((fam) => {
        const el = $(`pin-${fam.id}`);
        if (el) { const pos = worldToScreen(fam.worldX, fam.worldY); el.style.left = `${pos.x}px`; el.style.top = `${pos.y}px`; }
      });
    }

    // ---------- البطاقات العائمة ----------
    function renderFloatingCards(filtered) {
      const layer = $('floating-cards-layer');
      if (!showFloatingCards) { layer.innerHTML = ''; return; }
      const cards = filtered.filter((f) => activeFloatingFamilyIds.includes(f.id));
      layer.innerHTML = cards.map((fam, idx) => {
        const dotCls = fam.ringColor === 'yellow' ? 'yellow' : 'emerald';
        const tierId = fam.tierId || 'free';
        const cardTierCls = tierId === 'bronze' ? 'tier-bronze-card' : (tierId === 'premium' ? 'tier-premium-card' : '');
        const prods = sortedProducts(fam);
        const alignCss = idx === 0 ? 'align-self:flex-start; width:242px; max-width:88%;' : 'align-self:flex-end; width:236px; max-width:88%;';
        const r = famRating(fam);
        const head = (sub) => `
          <div class="card-header">
            <div class="card-title-wrap">
              <span class="status-dot ${dotCls}"></span>
              <div>
                <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                  <button class="card-title" style="background:none;border:none;padding:0;cursor:pointer;text-align:start;" onclick="event.stopPropagation(); openFamily('${fam.id}')">${esc(fam.name)}</button>
                  ${famBadgesHtml(fam, fam.id === 'fam-bait' || prods.length >= 3 ? 'أسرة موثقة ✓' : 'بائع موثق ✓')}
                </div>
                <div class="card-sub" style="display:flex; gap:6px; align-items:center; margin-top:1px;">${sub}</div>
              </div>
            </div>
            <button class="close-mini-btn" aria-label="إخفاء البطاقة" onclick="event.stopPropagation(); dismissFloatingCard('${fam.id}')">✕</button>
          </div>`;
        const subHtml = `${openBadge(fam)}<span><span style="color:#F5B50A;">★</span> ${r.n ? r.avg.toFixed(1) : 'جديد'}</span>`;

        if (fam.id === 'fam-bait' || prods.length >= 3 || fam.isCurrentUser) {
          return `
            <div style="${alignCss}" class="glass-card ${cardTierCls}" onclick="recordFamilyCardClick('${fam.id}')">
              ${head(subHtml)}
              <div class="dishes-grid">
                ${prods.slice(0, 3).map((p) => `
                  <button class="dish-item ${p.available === false ? 'unavail' : ''}" aria-label="${esc(p.name)} ${p.price} ر.س" onclick="event.stopPropagation(); openProduct('${fam.id}','${p.id}')">
                    <div style="position:relative;">
                      ${imgProd(fam, p, '', '')}
                      ${p.pinned ? '<span style="position:absolute; top:2px; right:2px; background:#FFFC00; color:#000; font-size:7px; font-weight:900; padding:0 3px; border-radius:4px;">★</span>' : ''}
                    </div>
                    <span class="dish-price">${p.available === false ? 'غير متوفر' : p.price + ' ر.س'}</span>
                  </button>`).join('')}
              </div>
              <div class="card-footer-actions">
                <button class="order-now-btn" onclick="event.stopPropagation(); quickOrderFamily('${fam.id}')">طلب الآن</button>
                <button class="ghost-pill" onclick="event.stopPropagation(); openFamily('${fam.id}')">المتجر</button>
                <button class="story-jump-btn" onclick="event.stopPropagation(); openStoryViewer('${fam.id}')" title="مشاهدة الحالة" aria-label="مشاهدة حالة ${esc(fam.name)}">‹</button>
              </div>
            </div>`;
        }
        return `
          <div style="${alignCss}" class="glass-card ${cardTierCls}" onclick="recordFamilyCardClick('${fam.id}')">
            ${head(`${openBadge(fam)}<span>${esc(fam.subtitle)}</span>`)}
            <div class="card-body-split">
              <div>
                <div class="stars-row" aria-label="التقييم ${r.avg.toFixed(1)} من 5">${starsText(r.avg)} <span class="tiny muted">${r.n ? '(' + r.n + ')' : ''}</span></div>
                <div class="card-actions-2">
                  <button class="follow-btn ${isFollowed(fam.id) ? 'following' : ''}" aria-pressed="${isFollowed(fam.id)}" onclick="event.stopPropagation(); toggleFollowFamily('${fam.id}')">${isFollowed(fam.id) ? 'متابَع ✓' : 'متابعة'} <span class="tiny" style="opacity:.8;">· ${followersCount(fam)}</span></button>
                  <button class="ghost-pill" onclick="event.stopPropagation(); openFamily('${fam.id}')">المتجر</button>
                </div>
              </div>
              <div class="mini-thumbs-row">
                ${prods.slice(0, 2).map((p) => `
                  <div class="mini-thumb" role="button" tabindex="0" onkeydown="if(event.key==='Enter')this.click()" onclick="event.stopPropagation(); openProduct('${fam.id}','${p.id}')" title="${esc(p.name)}">
                    ${imgProd(fam, p, '', p.name)}
                    <span class="mini-thumb-price">${p.price} ر.س</span>
                  </div>`).join('')}
              </div>
            </div>
          </div>`;
      }).join('');
    }

    function recordFamilyCardClick(familyId) {
      if (currentAccount && familyId === currentAccount.familyId) { ensureAccountStoreFields(currentAccount); currentAccount.analytics.cardClicks++; persistAccount(); }
    }
    function focusFamilyCard(familyId) {
      const fam = getFam(familyId);
      if (!fam) return;
      recordFamilyCardClick(familyId);
      showFloatingCards = true;
      $('toggle-cards-btn').textContent = 'إخفاء البطاقات';
      if (!activeFloatingFamilyIds.includes(familyId)) {
        if (activeFloatingFamilyIds.length >= 2) activeFloatingFamilyIds.shift();
        activeFloatingFamilyIds.push(familyId);
      }
      syncMapPinsAndCards();
      tweenCamera(-fam.worldX * mapCam.zoom, -fam.worldY * mapCam.zoom - 55, mapCam.zoom);
    }
    function dismissFloatingCard(familyId) { activeFloatingFamilyIds = activeFloatingFamilyIds.filter((id) => id !== familyId); syncMapPinsAndCards(); }
    function toggleFloatingCards() {
      showFloatingCards = !showFloatingCards;
      $('toggle-cards-btn').textContent = showFloatingCards ? 'إخفاء البطاقات' : 'إظهار البطاقات';
      if (showFloatingCards && activeFloatingFamilyIds.length === 0) activeFloatingFamilyIds = ['fam-warda', 'fam-bait'];
      syncMapPinsAndCards();
    }
    // "طلب الآن": أضف أول منتج متوفر وافتح السلة
    function quickOrderFamily(familyId) {
      const fam = getFam(familyId);
      const p = fam ? availableProducts(fam)[0] : null;
      if (!p) { showToast('لا توجد منتجات متوفرة حالياً لدى هذه الأسرة', 'err'); return; }
      if (addToCart(familyId, p.id)) openCartModal();
    }
