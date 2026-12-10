
    // ==================================================================
    //  الرئيسية: قائمة الأسر / المفضلة — ملف الأسرة — تفاصيل المنتج
    // ==================================================================
    const SORT_LABELS = { nearest: 'الأقرب', rating: 'الأعلى تقييماً', price: 'الأقل سعراً' };
    let sortMenuOpen = false;
    function toggleSortMenu(ev) { if (ev) ev.stopPropagation(); sortMenuOpen = !sortMenuOpen; renderHomePanel(); }
    document.addEventListener('pointerdown', (e) => {
      if (sortMenuOpen && !e.target.closest('.sort-wrap')) { sortMenuOpen = false; renderHomePanel(); }
    });

    function familiesListHtml() {
      const list = getFilteredFamilies();
      const q = searchQuery.trim();
      const countTxt = `${list.length} ${list.length > 2 && list.length <= 10 ? 'أسر' : 'أسرة'}${q ? ` لـ «${esc(q)}»` : ''} · ${SORT_LABELS[S.sort] || 'الأقرب'}${S.sort === 'nearest' ? ' أولاً' : ''}`;
      const head = `
        <div class="list-head">
          <div class="lh-text">
            <h2 class="lh-title">الأسر القريبة منك</h2>
            <div class="lh-sub"><span class="lh-count">${countTxt}</span>${activeFilterChipsHtml()}</div>
          </div>
          <div class="sort-wrap">
            <button class="sort-btn" aria-haspopup="menu" aria-expanded="${sortMenuOpen}" onclick="toggleSortMenu(event)">الترتيب <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button>
            ${sortMenuOpen ? `<div class="sort-menu" role="menu">${Object.entries(SORT_LABELS).map(([k, l]) => `<button role="menuitemradio" aria-checked="${S.sort === k}" class="${S.sort === k ? 'on' : ''}" onclick="setSort('${k}')">${l}${S.sort === k ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
          </div>
        </div>`;
      if (!list.length) {
        return head + `<div class="empty-state panel-box"><span class="ic">🔍</span><b>لا توجد نتائج مطابقة</b><p>جرّب تغيير التصنيف أو توسيع النطاق أو إلغاء «مفتوح الآن».</p><button class="btn btn-emerald sm" onclick="resetFilters()">إعادة ضبط الفلاتر</button></div>`;
      }
      const cards = list.map(familyCardHtml);
      const strip = followedNewStripHtml();
      if (strip) cards.splice(Math.min(2, cards.length), 0, strip);
      return head + cards.join('');
    }

    // «جديد اليوم من أسر تتابعها» — منتجات من المتاجر المتابَعة
    function followedNewStripHtml() {
      const fams = S.follows.map(getFam).filter(Boolean);
      if (!fams.length) return '';
      const items = [];
      for (let round = 0; round < 3 && items.length < 6; round++) {
        fams.forEach((f) => { const p = availableProducts(f)[round]; if (p && items.length < 6) items.push({ f, p }); });
      }
      if (!items.length) return '';
      return `
        <section class="new-strip" aria-label="جديد اليوم من أسر تتابعها">
          <div class="ns-head"><h3>جديد اليوم من أسر تتابعها</h3><button class="link-btn" onclick="setHomeSeg('favs')">عرض الكل</button></div>
          <div class="ns-row">${items.map(({ f, p }) => `
            <button class="ns-item" onclick="openProduct('${f.id}','${p.id}')" aria-label="${esc(p.name)} من ${esc(f.name)}">
              <span class="ns-img">${imgProd(f, p, '', '')}<b>${money(p.price)}</b></span>
              <span class="ns-name">${esc(p.name)}</span>
              <span class="ns-fam">${esc(f.name)}</span>
            </button>`).join('')}</div>
        </section>`;
    }

    function familyCardHtml(fam) {
      const r = famRating(fam);
      const prods = sortedProducts(fam);
      const shown = prods.slice(0, 3);
      const st = openStatus(fam);
      const mine = currentAccount && fam.id === currentAccount.familyId;
      const fol = isFollowed(fam.id);
      const deliv = fam.offersDelivery !== false;
      const pill = st.open ? `<span class="st-pill on"><i></i>مفتوح</span>` : `<span class="st-pill off" title="${esc(st.label)}"><i></i>${st.paused ? 'متوقف' : 'مغلق'}</span>`;
      return `
        <article class="fam-card v2" aria-label="${esc(fam.name)}">
          <div class="fc-head">
            <button class="fc-id" onclick="openFamily('${fam.id}')" aria-label="فتح متجر ${esc(fam.name)}">
              <span class="fc-av">${imgAvatar(fam, 'fc-av-img')}${fam.verified ? '<span class="fc-vf" title="أسرة موثقة" aria-label="أسرة موثقة">✓</span>' : ''}</span>
              <span class="fc-t">
                <span class="fc-name">${esc(fam.name)}</span>
                <span class="fc-meta"><span class="star">★</span><b>${r.n ? r.avg.toFixed(1) : 'جديد'}</b><i class="sep"></i><span>${fam.distanceKm} كم</span><i class="sep"></i><span class="dl">${deliv ? ICONS.truck + 'يوصّل' : ICONS.store + 'استلام فقط'}</span></span>
              </span>
            </button>
            <div class="fc-side">
              ${pill}
              ${mine ? '<span class="st-pill mine">متجري</span>' : `<button class="fc-follow follow-btn ${fol ? 'following' : ''}" aria-pressed="${fol}" onclick="toggleFollowFamily('${fam.id}')">${fol ? '✓ متابَع' : '+ متابعة'}</button>`}
            </div>
          </div>
          ${shown.length ? `<div class="fc-strip">${shown.map((p) => `
            <button class="prod-mini fc-prod ${p.available === false ? 'unavail' : ''}" onclick="openProduct('${fam.id}','${p.id}')" aria-label="${esc(p.name)}، ${p.price} ريال">
              ${imgProd(fam, p, '', '')}
              <span class="fc-price">${p.available === false ? 'غير متوفر' : money(p.price)}</span>
            </button>`).join('')}</div>` : `<div class="tiny muted">لا توجد منتجات بعد</div>`}
        </article>`;
    }

    function favsHtml() {
      const follows = S.follows.map(getFam).filter(Boolean);
      let html = follows.length ? '' : followingStoriesRailHtml();
      html += follows.length ? `<div class="h3" style="margin-top:6px;">المتاجر التي أتابعها (${follows.length})</div>` + follows.map((f) => `
        <div class="panel-box row between">
          <button class="row grow" style="background:none;border:none;color:inherit;text-align:start;cursor:pointer;padding:0;" onclick="openFamily('${f.id}')">
            ${imgAvatar(f, 'avatar-md')}<div class="grow"><div class="bold ell" style="font-size:12.5px;">${esc(f.name)}</div><div class="tiny muted">${esc(f.subtitle)} • ${f.distanceKm} كم</div></div>
          </button>
          ${openBadge(f)}
        </div>`).join('') : '';
      return html;
    }

    // صف منتج (يُستخدم في المفضلة وملف الأسرة)
    function prodRowHtml(fam, p, showFam) {
      const dis = p.available === false;
      return `
        <div class="prod-row ${dis ? 'unavail' : ''}">
          <div style="cursor:pointer;" onclick="openProduct('${fam.id}','${p.id}')">${imgProd(fam, p, 'pr-img', '')}</div>
          <div class="grow col" style="gap:2px;">
            <div class="row wrap" style="gap:5px;">
              <button class="pr-name" onclick="openProduct('${fam.id}','${p.id}')">${esc(p.name)}</button>
              ${p.pinned ? '<span class="pinned-pill">★ مميّز</span>' : ''}${dis ? '<span class="unavail-tag">غير متوفر</span>' : ''}
            </div>
            ${showFam ? `<div class="tiny em ell">${esc(fam.name)}</div>` : ''}
            ${p.desc ? `<div class="pr-desc">${esc(p.desc)}</div>` : ''}
            <div class="price" style="font-size:12.5px;">${money(p.price)}</div>
          </div>
          <div class="col" style="align-items:center; gap:6px;">
            <button class="heart-btn ${isFav(fam.id, p.id) ? 'on' : ''}" aria-pressed="${isFav(fam.id, p.id)}" aria-label="${isFav(fam.id, p.id) ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}" onclick="toggleFav('${fam.id}','${p.id}', event)">${isFav(fam.id, p.id) ? '♥' : '♡'}</button>
            <button class="add-btn" ${dis ? 'disabled' : ''} aria-label="أضف ${esc(p.name)} إلى السلة" onclick="addToCart('${fam.id}','${p.id}')">+</button>
          </div>
        </div>`;
    }

    // ---------- ملف الأسرة ----------
    const famModal = { id: null, tab: 'products', stars: 5 };
    function openFamily(id, tab) {
      const fam = getFam(id);
      if (!fam) return;
      famModal.id = id; famModal.tab = tab || 'products'; famModal.stars = 5;
      recordFamilyCardClick(id);
      renderFamily();
      openModal('family-modal', '.x-btn');
    }
    function closeFamily() { famModal.id = null; closeModalEl('family-modal'); }
    function setFamTab(t) { famModal.tab = t; renderFamily(true); }

    function famCartInfo(famId) {
      const ls = cartLines().filter((l) => l.fam && l.fam.id === famId && !l.unavailable);
      return { qty: ls.reduce((s, l) => s + l.item.qty, 0), total: ls.reduce((s, l) => s + l.price * l.item.qty, 0) };
    }

    function renderFamily(keep) {
      const fam = getFam(famModal.id);
      if (!fam) { closeFamily(); return; }
      const sheet = $('family-sheet');
      const sc = sheet.querySelector('.sheet-scroll');
      const top = keep && sc ? sc.scrollTop : 0;
      const r = famRating(fam);
      const st = openStatus(fam);
      const stories = liveStories(fam);
      const firstWithImg = fam.products.find((p) => p.image);
      const coverSrc = stories[0] ? storyMedia(fam, stories[0]) : (firstWithImg?.image || catPhoto(fam.category));
      const mine = currentAccount && fam.id === currentAccount.familyId;
      const cart = famCartInfo(fam.id);
      const reviews = famReviews(fam);
      const waText = `السلام عليكم ورحمة الله، حابّ أستفسر عن منتجات ${fam.name} (عبر أسر شات) 🌷`;
      const tier = tierOf(fam);

      const productsTab = fam.products.length ? sortedProducts(fam).map((p) => prodRowHtml(fam, p, false)).join('') :
        `<div class="empty-state"><span class="ic">📦</span><b>لا توجد منتجات بعد</b><p>ستظهر منتجات الأسرة هنا عند إضافتها.</p></div>`;

      const reviewsTab = `
        <div class="row between">
          <div><span style="font-size:22px; font-weight:900;">${r.n ? r.avg.toFixed(1) : '—'}</span> <span class="stars-row" style="font-size:14px;">${starsText(r.avg)}</span></div>
          <span class="small muted">${r.n ? r.n + ' تقييم' : 'لا توجد تقييمات بعد'}</span>
        </div>
        ${mine ? `<div class="empty-state" style="padding:12px;"><p>لا يمكنك تقييم متجرك الخاص. ستظهر تقييمات عملائك هنا.</p></div>` : `
        <form class="panel-box col" style="background:var(--bg-inset);" onsubmit="submitReview(event)" novalidate>
          <div class="h3">أضف تقييمك</div>
          <div class="star-input" role="radiogroup" aria-label="عدد النجوم">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${famModal.stars === n}" aria-label="${n} من 5" class="${n <= famModal.stars ? 'on' : ''}" onclick="setReviewStars(${n})">★</button>`).join('')}
          </div>
          <input id="rv-name" class="dark-input" type="text" maxlength="30" placeholder="اسمك (اختياري)" aria-label="اسمك" value="${esc(S.customer.name || '')}">
          <textarea id="rv-text" class="dark-input" maxlength="200" placeholder="كيف كانت تجربتك مع ${esc(fam.name)}؟" aria-label="نص التقييم"></textarea>
          <button class="btn btn-yellow block" type="submit">إرسال التقييم</button>
        </form>`}
        ${reviews.length ? reviews.slice(0, 20).map((rv) => `
          <div class="review">
            <div class="row between"><span class="who">${esc(rv.name || 'عميل')}</span><span class="tiny muted">${timeAgo(rv.ts)}</span></div>
            <div class="stars-row" style="font-size:12px;">${starsText(rv.stars)}</div>
            ${rv.text ? `<div class="txt">${esc(rv.text)}</div>` : ''}
          </div>`).join('') : `<div class="empty-state"><span class="ic">💬</span><b>كن أول من يقيّم</b></div>`}`;

      sheet.innerHTML = `
        <div class="fam-cover">
          <img src="${esc(coverSrc)}" alt="" data-fb="${fam.emoji || '🏠'}" data-fbseed="${esc(fam.id)}cover">
          <button class="x-btn" onclick="closeFamily()" aria-label="إغلاق">✕</button>
        </div>
        <div class="fam-top">
          ${imgAvatar(fam, 'avatar-lg' + (fam.ringColor === 'yellow' ? ' yellow' : ''))}
          <div class="grow" style="padding-bottom:2px; min-width:0;">
            <h3 class="h2" style="line-height:1.25;">${esc(fam.name)}</h3>
            <div class="row wrap" style="gap:5px; margin-top:3px;">${famBadgesHtml(fam)}${fam.tierId && fam.tierId !== 'free' ? '' : ''}</div>
          </div>
        </div>
        <div class="sheet-scroll" style="padding-top:10px;">
          <div class="row wrap" style="gap:8px; font-size:11px;">
            <span><span style="color:#F5B50A;">★</span> <b>${r.n ? r.avg.toFixed(1) : 'جديد'}</b> <span class="muted">${r.n ? '(' + r.n + ' تقييم)' : ''}</span></span>
            <span class="muted">📍 ${fam.distanceKm} كم</span>
            ${openBadge(fam)}
          </div>
          <div class="row wrap" style="gap:6px;">
            ${mine ? '' : `<button class="btn btn-ghost sm" aria-pressed="${isFollowed(fam.id)}" style="${isFollowed(fam.id) ? 'background:var(--snap-emerald);color:#04130D;border-color:transparent;' : ''}" onclick="toggleFollowFamily('${fam.id}')">${isFollowed(fam.id) ? 'متابَع ✓' : '+ متابعة'}</button>`}
            <span class="tiny muted" style="align-self:center;">👥 ${followersLabel(fam)}</span>
            ${mine ? '' : `<button class="btn btn-yellow sm msg-btn" onclick="openChatWith('${fam.id}')" aria-label="مراسلة ${esc(fam.name)}">${ICONS.chat} مراسلة</button>`}
            <a class="btn btn-wa sm" target="_blank" rel="noopener noreferrer" href="${esc(waLink(fam.phone, waText))}" aria-label="التواصل مع ${esc(fam.name)} عبر واتساب">💬 واتساب</a>
            <button class="btn btn-ghost sm" onclick="closeFamily(); switchTab('map'); focusFamilyCard('${fam.id}')">🗺️ الخريطة</button>
            ${stories.length ? `<button class="btn btn-ghost sm" onclick="closeFamily(); openStoryViewer('${fam.id}')">▶ الحالة</button>` : ''}
          </div>
          ${fam.bio ? `<p class="small" style="line-height:1.7; color:var(--text-soft);">${esc(fam.bio)}</p>` : ''}
          <div class="info-grid">
            <div class="info-tile"><div class="k">🕒 ساعات العمل</div><div class="v">${fam.hours ? `${fmtClock(fam.hours.open)} – ${fmtClock(fam.hours.close)}` : '—'}</div></div>
            <div class="info-tile"><div class="k">⏱ مدة التجهيز</div><div class="v">${esc(fam.prep || '—')}</div></div>
            <div class="info-tile"><div class="k">🛵 التوصيل</div><div class="v">${fam.offersDelivery === false ? 'لا يوفر التوصيل<div class="tiny muted" style="font-weight:600;">استلام من الأسرة فقط</div>' : `${fam.deliveryFee ? money(fam.deliveryFee) : 'مجاني'}${fam.freeFrom ? `<div class="tiny muted" style="font-weight:600;">مجاني فوق ${money(fam.freeFrom)}</div>` : ''}`}</div></div>
            <div class="info-tile"><div class="k">🧾 الحد الأدنى (توصيل)</div><div class="v">${fam.minOrder ? money(fam.minOrder) : 'لا يوجد'}</div></div>
          </div>
          ${st.paused ? `<div class="err-text">⚠️ هذه الأسرة أوقفت استقبال الطلبات مؤقتاً.</div>` : (!st.open ? `<div class="small muted">الأسرة مغلقة الآن — يمكنك إرسال طلب مسبق وسيُجهّز عند الفتح.</div>` : '')}
          ${fam.coupons && fam.coupons.length ? `<div class="row wrap" style="gap:5px;"><span class="tiny muted">كوبون المتجر:</span>${fam.coupons.map((c) => `<button class="coupon-chip" onclick="copyCoupon('${esc(c.code)}')">${esc(c.code)} • ${c.pct ? c.pct + '%' : ''}</button>`).join('')}</div>` : ''}
          <div class="seg" role="tablist">
            <button class="seg-btn ${famModal.tab === 'products' ? 'active' : ''}" role="tab" aria-selected="${famModal.tab === 'products'}" onclick="setFamTab('products')">المنتجات (${fam.products.length})</button>
            <button class="seg-btn ${famModal.tab === 'reviews' ? 'active' : ''}" role="tab" aria-selected="${famModal.tab === 'reviews'}" onclick="setFamTab('reviews')">التقييمات (${r.n})</button>
          </div>
          ${famModal.tab === 'products' ? productsTab : reviewsTab}
        </div>
        ${cart.qty ? `<div style="padding:10px 15px calc(12px + env(safe-area-inset-bottom,0px)); border-top:1px solid var(--border-glass); background:var(--bg-card);">
          <button class="btn btn-emerald block" style="padding:12px;" onclick="openCartModal()">🛒 عرض السلة (${cart.qty}) • ${money(cart.total)}</button></div>` : ''}`;
      const sc2 = sheet.querySelector('.sheet-scroll');
      if (sc2) sc2.scrollTop = top;
    }

    function setReviewStars(n) {
      famModal.stars = n;
      document.querySelectorAll('#family-sheet .star-input button').forEach((b, i) => { b.classList.toggle('on', i < n); b.setAttribute('aria-checked', i + 1 === n); });
    }
    function submitReview(e) {
      e.preventDefault();
      const fam = getFam(famModal.id);
      if (!fam) return;
      const text = $('rv-text').value.trim();
      const name = $('rv-name').value.trim() || 'عميل';
      if (!famModal.stars) { showToast('اختر عدد النجوم أولاً', 'err'); return; }
      (S.reviews[fam.id] ||= []).unshift({ id: 'rv-' + Date.now(), name, stars: famModal.stars, text, ts: Date.now() });
      if ($('rv-name').value.trim()) S.customer.name = $('rv-name').value.trim();
      saveState();
      famModal.stars = 5;
      renderFamily(true);
      syncMapPinsAndCards(); renderHomePanel();
      showToast('شكراً لك! تم نشر تقييمك ⭐');
    }
    function copyCoupon(code) {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).catch(() => {});
      showToast(`تم نسخ الكود ${code} — الصقه في «عندك كوبون؟» داخل السلة`);
      if ($('cart-modal').classList.contains('open')) renderCart();
    }

