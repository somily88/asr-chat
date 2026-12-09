
    // ==================================================================
    //  القصص — قلب التطبيق: عارض بملء الشاشة على طريقة سناب شات،
    //  قصص قابلة للتسوّق، حلقات المشاهدة، «اكتشف»، وصانع قصص التاجر
    // ==================================================================
    const STORY_TTL = 24 * 60 * MIN;
    const STORY_MS = 5000;
    const REACTIONS = ['😍', '🔥', '😋', '👏', '🤤'];
    const TEXT_COLORS = ['#FFFFFF', '#FFFC00', '#10B981', '#F472B6', '#60A5FA', '#111111'];
    const BG_PRESETS = [['#0f172a', '#7c3aed'], ['#7f1d1d', '#ea580c'], ['#065f46', '#10b981'], ['#1e3a8a', '#06b6d4'], ['#831843', '#f472b6'], ['#422006', '#ca8a04']];
    const STICKER_SET = ['🔥', '😋', '✨', '🎁', '❤️', '👌', '🆕', '⭐', '🌶️', '☕', '🍰', '💯'];
    const safeColor = (c, d) => (/^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : d);
    const pct = (v, d) => clamp(Number.isFinite(+v) ? +v : d, 2, 98);

    const liveStories = (fam) => (fam?.stories || []).filter((s) => !s.ts || Date.now() - s.ts < STORY_TTL);
    const isSeen = (id) => S.seen.includes(id);
    const allSeen = (fam) => liveStories(fam).every((s) => isSeen(s.id));
    const latestTs = (fam) => Math.max(0, ...liveStories(fam).map((s) => s.ts || 0));
    const tierRank = (f) => (SUBSCRIPTION_TIERS[f.tierId || 'free'] || SUBSCRIPTION_TIERS.free).priorityRank ?? 3;
    // المتابَعون أولاً ← غير المشاهَد ← الباقة ← الأحدث
    function storyFamilies() {
      return familiesData.filter((f) => liveStories(f).length).sort((a, b) =>
        (tierRank(a) - tierRank(b)) || (familiesData.indexOf(a) - familiesData.indexOf(b)));
    }
    const storyProduct = (fam, st) => (st && st.productId ? fam.products.find((p) => p.id === st.productId) : null);

    // ---------- الإحصاءات (مشاهدات + تفاعلات) ----------
    function storyStats(st) {
      const own = S.storyStats[st.id] || { views: 0, reacts: {} };
      const reacts = { ...(st.reacts || {}) };
      Object.entries(own.reacts || {}).forEach(([e, n]) => { reacts[e] = (reacts[e] || 0) + n; });
      return { views: (st.views || 0) + (own.views || 0), reacts, total: Object.values(reacts).reduce((a, b) => a + b, 0) };
    }
    function bumpStat(id, kind, emoji) {
      const o = (S.storyStats[id] ||= { views: 0, reacts: {} });
      if (kind === 'view') o.views++; else o.reacts[emoji] = (o.reacts[emoji] || 0) + 1;
      const keys = Object.keys(S.storyStats);
      if (keys.length > 400) delete S.storyStats[keys[0]];
      saveState();
    }
    function markSeen(id) {
      if (isSeen(id)) return false;
      S.seen.push(id);
      if (typeof cloudStoryViewed === 'function') cloudStoryViewed(id);
      if (S.seen.length > 600) S.seen.splice(0, S.seen.length - 600);
      bumpStat(id, 'view');
      return true;
    }

    // ---------- رسم لقطة القصة (صورة أو خلفية ملونة + نص + ملصقات + ملصق السعر) ----------
    function storyItemHTML(fam, st, opts = {}) {
      const e = st.emoji || CAT_EMOJI[fam.category] || '🍽️';
      let h = '';
      if (st.media) {
        h += `<img class="sl-img" src="${esc(st.media)}" alt="${esc(st.caption || fam.name)}" data-fb="${esc(e)}" data-fbseed="${esc(st.id)}" data-tall="1" draggable="false">`;
      } else {
        const hue = hashStr(String(st.id)) % 360;
        const bg = Array.isArray(st.bg) ? st.bg : [`hsl(${hue},55%,32%)`, `hsl(${(hue + 40) % 360},60%,14%)`];
        const c1 = /^hsl|^#/.test(bg[0]) ? bg[0] : '#111', c2 = /^hsl|^#/.test(bg[1]) ? bg[1] : '#000';
        h += `<div class="sl-bg" style="background:linear-gradient(160deg, ${esc(c1)}, ${esc(c2)})"><span class="sl-emoji">${esc(e)}</span></div>`;
      }
      if (st.text) {
        h += `<div class="sl-text${st.textBg ? ' bg' : ''}" ${opts.edit ? 'data-drag="text"' : ''} style="top:${pct(st.textY, 18)}%; color:${safeColor(st.textColor, '#FFFFFF')}">${esc(st.text)}</div>`;
      }
      (st.stickers || []).slice(0, 10).forEach((s, i) => {
        h += `<span class="sl-sticker" ${opts.edit ? `data-drag="sticker" data-i="${i}"` : ''} style="left:${pct(s.x, 50)}%; top:${pct(s.y, 40)}%">${esc(s.e)}</span>`;
      });
      const prod = opts.prod !== undefined ? opts.prod : storyProduct(fam, st);
      if (prod && st.tag !== null) {
        const t = st.tag || { x: 50, y: 66 };
        const inner = `<span class="sl-tag-ic">🏷️</span><span class="sl-tag-txt"><b>${esc(prod.name)}</b><i>${money(prod.price)}</i></span>`;
        const pos = `style="left:${pct(t.x, 50)}%; top:${pct(t.y, 66)}%"`;
        if (opts.viewer) h += `<button class="sl-tag" ${pos} onclick="openStorySheet()" aria-label="عرض المنتج ${esc(prod.name)}">${inner}</button>`;
        else h += `<span class="sl-tag" ${opts.edit ? 'data-drag="tag"' : ''} ${pos}>${inner}</span>`;
      }
      return `<div class="story-layer${opts.thumb ? ' thumb' : ''}">${h}</div>`;
    }

    // ---------- شريط القصص العلوي: حسب الموقع (ضمن النطاق المختار) ----------
    function nearbyStoryFamilies() {
      return storyFamilies().filter((f) => f.isCurrentUser || (f.distanceKm ?? 0) <= searchRadiusKm);
    }
    const LIVE_MS = 5 * MIN; // قصة منشورة خلال آخر 5 دقائق = «مباشر»
    function myStoryRailItemHtml() {
      const me = currentAccount ? getFam(currentAccount.familyId) : null;
      const src = me ? (me.avatar || catPhoto(me.category)) : catPhoto('sweets');
      return `<button class="story-item me-story" onclick="openLiveCamera()" aria-label="أضف قصتك">
          <div class="story-ring ring-add"><img class="story-avatar" src="${esc(src)}" alt="" data-fb="➕"><span class="add-plus" aria-hidden="true">+</span></div>
          <span class="story-name">قصتك</span></button>`;
    }
    function renderStoriesRail() {
      const rail = $('stories-rail');
      if (!rail) return;
      const near = nearbyStoryFamilies();
      const items = near.map((fam) => {
        const seen = allSeen(fam);
        const live = !seen && Date.now() - latestTs(fam) < LIVE_MS;
        return `<button class="story-item ${seen ? 'seen' : 'unseen'}" data-fam="${fam.id}" onclick="openStoryViewer('${fam.id}')" aria-label="قصص ${esc(fam.name)}${seen ? '' : ' — جديدة'}${live ? ' — مباشر' : ''}">
          <div class="story-ring ${seen ? 'ring-seen' : 'ring-yellow'}">${imgAvatar(fam, 'story-avatar')}${live ? '<span class="live-tag">مباشر</span>' : ''}</div>
          <span class="story-name">${esc(fam.name)}</span></button>`;
      }).join('');
      rail.innerHTML = myStoryRailItemHtml() + (items || `<div class="tiny muted" style="padding:14px 6px;">لا توجد قصص ضمن ${searchRadiusKm} كم — وسّع النطاق</div>`);
    }

    // ==================================================================
    //  العارض
    // ==================================================================
    const SV = { open: false, queue: [], famId: null, idx: 0, elapsed: 0, last: 0, raf: 0, paused: false, hold: false, sheet: false, typing: false, qty: 1, mode: 'pickup' };
    const svFam = () => getFam(SV.famId);
    const svItem = () => liveStories(svFam())[SV.idx];

    function openStoryViewer(familyId, itemId) {
      const fam = getFam(familyId);
      if (!fam) return;
      if (!liveStories(fam).length) { showToast('لا توجد قصص حالياً لهذا المتجر'); return; }
      const nearIds = nearbyStoryFamilies().map((f) => f.id);
      const folIds = S.follows.map(getFam).filter((f) => f && liveStories(f).length).map((f) => f.id);
      SV.queue = nearIds.includes(fam.id) && !(S.homeSeg === 'favs' && folIds.includes(fam.id)) ? nearIds : (folIds.includes(fam.id) ? folIds : nearIds);
      if (!SV.queue.includes(fam.id)) SV.queue.unshift(fam.id);
      SV.paused = false; SV.hold = false; SV.typing = false;
      if (!$('stories-viewer').classList.contains('open')) openModal('stories-viewer', '#sv-close');
      SV.open = true;
      startStoryFam(fam.id, itemId);
      SV.last = performance.now();
      cancelAnimationFrame(SV.raf);
      SV.raf = requestAnimationFrame(storyTick);
    }
    function startStoryFam(famId, itemId, dir) {
      const fam = getFam(famId), items = liveStories(fam);
      let idx = itemId ? items.findIndex((s) => s.id === itemId) : items.findIndex((s) => !isSeen(s.id));
      SV.famId = famId; SV.idx = idx < 0 ? 0 : idx;
      if (currentAccount && famId === currentAccount.familyId) { ensureAccountStoreFields(currentAccount); currentAccount.analytics.storyViews++; persistAccount(); }
      const stage = $('sv-stage');
      if (dir) { stage.classList.remove('swap-next', 'swap-prev'); void stage.offsetWidth; stage.classList.add(dir === 'next' ? 'swap-next' : 'swap-prev'); }
      renderStorySlide();
    }

    function renderStorySlide() {
      const fam = svFam(), items = liveStories(fam), st = items[SV.idx];
      if (!fam || !st) { closeStoryViewer(); return; }
      SV.elapsed = 0;
      markSeen(st.id);
      const prod = storyProduct(fam, st);
      $('sv-bars').innerHTML = items.map((_, i) => `<div class="sv-bar"><i id="sv-fill-${i}" style="width:${i < SV.idx ? 100 : 0}%"></i></div>`).join('');
      $('sv-media').innerHTML = storyItemHTML(fam, st, { viewer: true, prod });
      $('sv-avatar').innerHTML = imgAvatar(fam, '');
      $('sv-name').innerHTML = `${esc(fam.name)}${fam.verified ? ' <span class="sv-ver" title="موثّق">✔</span>' : ''}`;
      { const ri = $('sv-reply-input'); if (ri) ri.placeholder = `رد على ${fam.name}…`; }
      $('sv-meta').textContent = `${timeAgo(st.ts || Date.now())} • ${fam.distanceKm ?? '—'} كم • ${SV.idx + 1}/${items.length}`;
      updateStoryFollowBtn();
      $('sv-caption').textContent = st.caption || '';
      $('sv-caption').hidden = !st.caption;
      const shop = $('sv-shop');
      shop.hidden = !prod;
      if (prod) {
        const off = prod.available === false || fam.paused;
        $('sv-add').disabled = off; $('sv-wa').disabled = off;
        $('sv-add').textContent = off ? 'غير متوفر حالياً' : `🛒 أضف للسلة • ${money(prod.price)}`;
      }
      $('sv-reply-input').placeholder = `رد على ${fam.name}…`;
      $('sv-reacts').innerHTML = REACTIONS.map((e) => `<button class="sv-react" onclick="svReact('${e}')" aria-label="تفاعل ${e}">${e}</button>`).join('');
      updateSvCart();
      setPausedUI();
      closeStorySheet(true);
      // جهّز صورة اللقطة التالية مسبقاً
      const nx = items[SV.idx + 1];
      if (nx && nx.media) { const im = new Image(); im.src = nx.media; }
    }
    function updateStoryFollowBtn() {
      const b = $('sv-follow'), fam = svFam();
      if (!b || !fam) return;
      const own = currentAccount && fam.id === currentAccount.familyId;
      b.hidden = !!own;
      const on = isFollowed(fam.id);
      b.textContent = on ? 'متابَع ✓' : '+ متابعة';
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    function updateSvCart() {
      const n = S.cart.reduce((s, i) => s + i.qty, 0), d = $('sv-cart-count');
      if (d) { d.textContent = n; d.hidden = !n; }
    }
    function setPausedUI() {
      const v = $('stories-viewer'), p = SV.paused || SV.hold;
      v.classList.toggle('sv-is-paused', SV.paused);
      v.classList.toggle('sv-holding', SV.hold);
      const b = $('sv-pause-btn');
      b.textContent = SV.paused ? '▶' : '❚❚';
      b.setAttribute('aria-label', SV.paused ? 'تشغيل' : 'إيقاف مؤقت');
      $('sv-paused').classList.toggle('show', p && !SV.sheet);
    }
    function storyTick(now) {
      if (!SV.open) return;
      const dt = Math.min(120, now - SV.last); SV.last = now;
      if (!SV.paused && !SV.hold && !SV.sheet && !SV.typing && !document.hidden) {
        SV.elapsed += dt;
        const f = $(`sv-fill-${SV.idx}`);
        if (f) f.style.width = Math.min(100, (SV.elapsed / STORY_MS) * 100) + '%';
        if (SV.elapsed >= STORY_MS) nextStorySlide();
      }
      if (SV.open) SV.raf = requestAnimationFrame(storyTick);
    }
    function toggleStoryPause(force) { SV.paused = typeof force === 'boolean' ? force : !SV.paused; setPausedUI(); }

    function nextStorySlide() {
      const n = liveStories(svFam()).length;
      if (SV.idx < n - 1) { SV.idx++; renderStorySlide(); } else nextStoryFam();
    }
    function prevStorySlide() {
      if (SV.idx > 0) { SV.idx--; renderStorySlide(); return; }
      const i = SV.queue.indexOf(SV.famId);
      const p = SV.queue.slice(0, Math.max(0, i)).reverse().find((id) => liveStories(getFam(id)).length);
      if (p) startStoryFam(p, liveStories(getFam(p))[0].id, 'prev'); else renderStorySlide();
    }
    function nextStoryFam() {
      const i = SV.queue.indexOf(SV.famId);
      const nx = SV.queue.slice(i + 1).find((id) => liveStories(getFam(id)).length);
      if (nx) startStoryFam(nx, null, 'next'); else closeStoryViewer();
    }
    function prevStoryFam() {
      const i = SV.queue.indexOf(SV.famId);
      const p = SV.queue.slice(0, Math.max(0, i)).reverse().find((id) => liveStories(getFam(id)).length);
      if (p) startStoryFam(p, liveStories(getFam(p))[0].id, 'prev'); else { SV.elapsed = 0; showToast('هذه أول قصة'); }
    }
    function closeStoryViewer() {
      if (!SV.open && !$('stories-viewer').classList.contains('open')) return;
      SV.open = false; cancelAnimationFrame(SV.raf);
      SV.sheet = false; SV.hold = false; SV.paused = false; SV.typing = false;
      $('sv-sheet').classList.remove('open'); $('sv-sheet').setAttribute('aria-hidden', 'true');
      $('stories-viewer').classList.remove('sv-holding', 'sv-is-paused', 'sheet-open');
      $('sv-stage').style.transform = ''; $('sv-stage').style.opacity = '';
      closeModalEl('stories-viewer');
      refreshStorySurfaces();
    }
    function refreshStorySurfaces() {
      renderStoriesRail(); renderHomePanel();
      if (typeof syncMapPinsAndCards === 'function') syncMapPinsAndCards();
    }
    function storyEscape() { if (SV.sheet) closeStorySheet(); else closeStoryViewer(); }

    // ---------- أزرار العارض ----------
    function svFollow() { if (SV.famId) toggleFollowFamily(SV.famId); updateStoryFollowBtn(); }
    function svOpenStore() { const id = SV.famId; closeStoryViewer(); openFamily(id); }
    function openFamilyFromStory(id) { closeStoryViewer(); openFamily(id); }
    function svOpenCart() { closeStoryViewer(); openCartModal(); }
    function svAddToCart() {
      const fam = svFam(), prod = storyProduct(fam, svItem());
      if (!prod) return;
      if (addToCart(fam.id, prod.id, 1)) {
        updateSvCart();
        const b = $('sv-add'); b.classList.add('done'); b.textContent = '✓ أُضيف للسلة';
        setTimeout(() => { if (SV.open && $('sv-add') === b) { b.classList.remove('done'); b.textContent = `🛒 أضف للسلة • ${money(prod.price)}`; } }, 1400);
      }
    }
    function svReact(e) {
      const st = svItem(), fam = svFam();
      if (!st) return;
      bumpStat(st.id, 'react', e);
      const box = $('sv-bursts');
      for (let k = 0; k < 6; k++) {
        const s = document.createElement('span');
        s.className = 'sv-burst'; s.textContent = e;
        s.style.left = (30 + Math.random() * 40) + '%';
        s.style.animationDelay = (k * 70) + 'ms';
        box.appendChild(s);
        setTimeout(() => s.remove(), 1600);
      }
      showToast(`أرسلت ${e} إلى ${fam.name}`);
    }
    function storyRefText(st) { return (st.caption || st.text || 'قصتكم').slice(0, 80); }
    function svSendReply() {
      const fam = svFam(), st = svItem();
      if (!fam || !st) return;
      if (currentAccount && fam.id === currentAccount.familyId) { showToast('هذه قصة متجرك', 'err'); return; }
      const inp = $('sv-reply-input'), txt = inp.value.trim() || 'هل هذا متاح الآن؟';
      const prod = storyProduct(fam, st);
      const ok = sendBuyerMessage(fam.id, { type: 'story', text: txt, story: { id: st.id, media: storyMedia(fam, st), caption: storyRefText(st), productId: prod ? prod.id : null } });
      if (!ok) return;
      inp.value = ''; inp.blur(); SV.typing = false;
      showToast(`تم إرسال ردك إلى ${fam.name} — تجده في الرسائل 💬`);
    }

    // ---------- ورقة المنتج السريعة ----------
    function openStorySheet(focus) {
      const fam = svFam(), st = svItem(), prod = storyProduct(fam, st);
      if (!prod) return;
      SV.sheet = true; SV.qty = 1;
      SV.mode = famHasDelivery(fam) ? groupMode(fam) : 'pickup';
      renderStorySheet();
      $('sv-sheet').classList.add('open'); $('sv-sheet').setAttribute('aria-hidden', 'false');
      $('stories-viewer').classList.add('sheet-open');
      setPausedUI();
      setTimeout(() => { const b = $(focus === 'order' ? 'svs-order' : 'svs-add'); if (b) b.focus({ preventScroll: true }); }, 30);
    }
    function closeStorySheet(silent) {
      const was = SV.sheet;
      SV.sheet = false;
      $('sv-sheet').classList.remove('open'); $('sv-sheet').setAttribute('aria-hidden', 'true');
      $('stories-viewer').classList.remove('sheet-open');
      if (!silent && was) setPausedUI();
    }
    function renderStorySheet() {
      const fam = svFam(), st = svItem(), prod = storyProduct(fam, st);
      if (!prod) return;
      const deliv = famHasDelivery(fam), sub = prod.price * SV.qty;
      const fee = SV.mode === 'delivery' ? (fam.freeFrom && sub >= fam.freeFrom ? 0 : (fam.deliveryFee || 0)) : 0;
      const short = SV.mode === 'delivery' && fam.minOrder && sub < fam.minOrder ? fam.minOrder - sub : 0;
      const o = openStatus(fam), off = prod.available === false || fam.paused;
      $('sv-sheet-body').innerHTML = `
        <div class="svs-grab" aria-hidden="true"></div>
        <div class="svs-head">
          ${imgProd(fam, prod, 'svs-img')}
          <div class="grow">
            <b class="svs-name">${esc(prod.name)}</b>
            <div class="svs-store">${esc(fam.name)} • <span class="${o.open ? 'ok' : 'warn'}">${esc(o.label || (o.open ? 'مفتوح' : 'مغلق'))}</span></div>
            <div class="svs-price">${money(prod.price)}</div>
          </div>
          <button class="sv-icon dark" onclick="closeStorySheet()" aria-label="إغلاق تفاصيل المنتج">✕</button>
        </div>
        ${prod.desc ? `<p class="svs-desc">${esc(prod.desc)}</p>` : ''}
        <div class="svs-row">
          <span class="small">الكمية</span>
          <div class="svs-qty"><button onclick="svQty(-1)" aria-label="إنقاص">−</button><b id="svs-qty">${SV.qty}</b><button onclick="svQty(1)" aria-label="زيادة">+</button></div>
        </div>
        <input id="svs-note" class="dark-input" type="text" maxlength="120" placeholder="ملاحظة للأسرة (اختياري)" onfocus="SV.typing=true" onblur="SV.typing=false">
        ${deliv ? `<div class="svs-modes" role="radiogroup" aria-label="طريقة الاستلام">
            <button role="radio" aria-checked="${SV.mode === 'delivery'}" class="svs-mode ${SV.mode === 'delivery' ? 'on' : ''}" onclick="svMode('delivery')">🛵 توصيل<small>${fam.deliveryFee ? money(fam.deliveryFee) : 'مجاني'}</small></button>
            <button role="radio" aria-checked="${SV.mode === 'pickup'}" class="svs-mode ${SV.mode === 'pickup' ? 'on' : ''}" onclick="svMode('pickup')">🏠 استلام<small>بدون رسوم</small></button>
          </div>` : `<div class="svs-note-box">🏠 هذا المتجر لا يوفر التوصيل — الاستلام من الأسرة فقط.</div>`}
        ${SV.mode === 'delivery' ? `<input id="svs-addr" class="dark-input" type="text" maxlength="160" placeholder="عنوان التوصيل (الحي والشارع)" value="${esc(S.customer.address || '')}" onfocus="SV.typing=true" onblur="SV.typing=false">` : ''}
        ${short ? `<div class="svs-warn">أضف ${money(short)} للوصول للحد الأدنى للتوصيل</div>` : ''}
        <div class="svs-total"><span>الإجمالي${fee ? ` (شامل التوصيل ${money(fee)})` : ''}</span><b>${money(sub + fee)}</b></div>
        <div class="svs-actions">
          <button id="svs-add" class="btn btn-ghost" ${off ? 'disabled' : ''} onclick="svSheetAdd()">🛒 أضف للسلة</button>
          <button id="svs-order" class="btn btn-wa" ${off ? 'disabled' : ''} onclick="svSheetOrder()">💬 اطلب عبر واتساب</button>
        </div>
        <button class="svs-link" onclick="svOpenStore()">عرض كل منتجات ${esc(fam.name)} ←</button>`;
    }
    function svQty(d) { SV.qty = clamp(SV.qty + d, 1, 20); const note = $('svs-note')?.value || '', addr = $('svs-addr')?.value; if (addr !== undefined) S.customer.address = addr; renderStorySheet(); if ($('svs-note')) $('svs-note').value = note; }
    function svMode(m) { const note = $('svs-note')?.value || ''; const addr = $('svs-addr')?.value; if (addr !== undefined) S.customer.address = addr; SV.mode = m; renderStorySheet(); $('svs-note').value = note; }
    function svSheetAdd() {
      const fam = svFam(), prod = storyProduct(fam, svItem());
      if (prod && addToCart(fam.id, prod.id, SV.qty, ($('svs-note')?.value || '').trim())) {
        if (famHasDelivery(fam)) { S.famModes[fam.id] = SV.mode; saveState(); }
        updateSvCart(); closeStorySheet();
      }
    }
    function svSheetOrder() {
      const fam = svFam(), st = svItem(), prod = storyProduct(fam, st);
      if (!prod) return;
      const o = quickStoryOrder(fam.id, prod.id, SV.qty, $('svs-note')?.value, SV.mode, $('svs-addr')?.value, storyRefText(st));
      if (!o) { const a = $('svs-addr'); if (a && SV.mode === 'delivery' && a.value.trim().length < 5) a.focus(); return; }
      closeStorySheet();
      showToast(`أُرسل طلبك ${o.id} عبر واتساب ✓ — تابعه من «طلباتي»`);
    }

    // ---------- الإيماءات: نقر/ضغط مطوّل/سحب ----------
    function setupStoryTouchControls() {
      const stage = $('sv-stage');
      let down = false, sx = 0, sy = 0, drag = null, holdT = null;
      const endHold = () => { SV.hold = false; setPausedUI(); };
      stage.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || e.target.closest('.sl-tag')) return;
        down = true; sx = e.clientX; sy = e.clientY; drag = null;
        try { stage.setPointerCapture(e.pointerId); } catch (er) {}
        clearTimeout(holdT);
        holdT = setTimeout(() => { if (down && !drag) { SV.hold = true; setPausedUI(); } }, 220);
      });
      stage.addEventListener('pointermove', (e) => {
        if (!down) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!drag && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) { drag = Math.abs(dy) > Math.abs(dx) ? 'v' : 'h'; clearTimeout(holdT); if (SV.hold) endHold(); }
        if (drag === 'v' && dy > 0) { stage.style.transform = `translateY(${dy}px) scale(${1 - Math.min(0.12, dy / 1600)})`; stage.style.opacity = String(1 - Math.min(0.45, dy / 700)); }
        else if (drag === 'v') stage.style.transform = `translateY(${dy * 0.25}px)`;
        else if (drag === 'h') stage.style.transform = `translateX(${dx * 0.5}px)`;
      });
      const finish = (e, cancelled) => {
        if (!down) return;
        down = false; clearTimeout(holdT);
        const dx = e.clientX - sx, dy = e.clientY - sy;
        stage.style.transform = ''; stage.style.opacity = '';
        if (SV.hold) { endHold(); return; }
        if (cancelled) return;
        if (drag === 'v') { if (dy > 90) closeStoryViewer(); else if (dy < -70) openStorySheet(); return; }
        // اتجاه عربي: السحب لليمين = المتجر التالي، لليسار = السابق
        if (drag === 'h') { if (dx > 70) nextStoryFam(); else if (dx < -70) prevStoryFam(); return; }
        const r = stage.getBoundingClientRect();
        if (e.clientX - r.left > r.width * 0.66) prevStorySlide(); else nextStorySlide();
      };
      stage.addEventListener('pointerup', (e) => finish(e, false));
      stage.addEventListener('pointercancel', (e) => finish(e, true));
      stage.addEventListener('contextmenu', (e) => e.preventDefault());
      document.addEventListener('keydown', (e) => {
        if (!SV.open || SV.sheet || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); nextStorySlide(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); prevStorySlide(); }
        else if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); toggleStoryPause(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); openStorySheet(); }
      });
      document.addEventListener('visibilitychange', () => { SV.last = performance.now(); });
      setupCreatorDrag();
    }

    // ==================================================================
    //  «أتابعهم»: قصص المتاجر التي أتابعها (داخل الرئيسية)
    // ==================================================================
    function followingStoriesRailHtml() {
      const follows = S.follows.map(getFam).filter(Boolean);
      const withStories = follows.filter((f) => liveStories(f).length).sort((a, b) => (allSeen(a) - allSeen(b)) || (latestTs(b) - latestTs(a)));
      if (!follows.length) {
        return `<div class="empty-state panel-box"><span class="ic">📸</span><b>لا تتابع أي متجر حالياً</b><p>اضغط زر «متابعة» على أي متجر من قائمة الأسر أو من قصصه، وستظهر قصصه هنا.</p><button class="btn btn-emerald sm" onclick="setHomeSeg('families')">تصفح الأسر</button></div>`;
      }
      if (!withStories.length) {
        return `<div class="empty-state panel-box"><span class="ic">📸</span><b>لا توجد قصص جديدة ممن تتابعهم</b><p>القصص تختفي بعد 24 ساعة — عُد لاحقاً.</p></div>`;
      }
      return `<div class="fol-stories">${withStories.map((f) => {
        const items = liveStories(f), cover = items.find((x) => !isSeen(x.id)) || items[0], seen = allSeen(f);
        return `<button class="dc-tile ${seen ? 'seen' : 'unseen'}" data-fam="${f.id}" onclick="openStoryViewer('${f.id}')" aria-label="قصص ${esc(f.name)} — ${items.length} لقطة${seen ? '' : '، جديدة'}">
            ${storyItemHTML(f, cover, { thumb: true })}
            <span class="dc-shade" aria-hidden="true"></span>
            ${seen ? '' : '<span class="dc-new">جديد</span>'}
            <span class="dc-count">${items.length} 📸</span>
            <span class="dc-meta"><span class="dc-av ${seen ? 'ring-seen' : 'ring-new'}">${imgAvatar(f, '')}</span>
              <span class="dc-txt"><b>${esc(f.name)}</b><small>${timeAgo(latestTs(f))} • ${f.distanceKm ?? '—'} كم</small></span></span>
          </button>`;
      }).join('')}</div>`;
    }

    // ==================================================================
    //  صانع القصص (كاميرا / معرض / لقطة تجريبية / خلفية ملونة)
    // ==================================================================
    let cameraStream = null, currentFacingMode = 'environment', capturedImageDataUrl = null;
    const SC_DEFAULT = () => ({ image: null, bg: BG_PRESETS[0], bgIdx: 0, emoji: '🍰', text: '', textColor: '#FFFFFF', textBg: true, textY: 18, stickers: [], productId: '', tag: { x: 50, y: 68 }, preview: false });
    let SC = SC_DEFAULT();

    async function openLiveCamera() {
      if (SV.open) closeStoryViewer();
      SC = SC_DEFAULT();
      resetCameraUI();
      openModal('live-camera-modal', '.sc-shutter');
      await startCameraStream();
    }
    function resetCameraUI() {
      capturedImageDataUrl = null;
      const m = $('live-camera-modal');
      m.classList.remove('editing', 'previewing');
      $('sc-title').textContent = 'قصة جديدة';
      $('camera-video').style.display = 'block';
      $('camera-canvas').style.display = 'none';
      $('camera-preview-img').style.display = 'none';
      $('camera-fallback-box').style.display = 'none';
      $('sc-canvas').hidden = true; $('sc-canvas').innerHTML = '';
      $('camera-capture-controls').style.display = 'flex';
      $('camera-publish-controls').style.display = 'none';
      $('sc-flip').hidden = false;
      ['snap-caption-input', 'sc-caption', 'snap-new-name'].forEach((id) => { $(id).value = ''; });
    }
    async function startCameraStream() {
      stopCameraStream();
      const video = $('camera-video'), fallback = $('camera-fallback-box');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { video.style.display = 'none'; fallback.style.display = 'flex'; return; }
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: currentFacingMode }, audio: false });
        if (!$('live-camera-modal').classList.contains('open') || $('live-camera-modal').classList.contains('editing')) { stopCameraStream(); return; }
        video.srcObject = cameraStream; video.style.display = 'block'; fallback.style.display = 'none';
      } catch (err) { video.style.display = 'none'; fallback.style.display = 'flex'; }
    }
    function stopCameraStream() { if (cameraStream) { cameraStream.getTracks().forEach((t) => t.stop()); cameraStream = null; } }
    async function flipCamera() { currentFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment'; await startCameraStream(); }
    function captureCameraPhoto() {
      const video = $('camera-video'), canvas = $('camera-canvas');
      if (video.style.display === 'none' || !video.videoWidth) { useDemoCameraShot(); return; }
      const k = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * k); canvas.height = Math.round(video.videoHeight * k);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      showCapturedImagePreview(canvas.toDataURL('image/jpeg', 0.8));
    }
    async function handleCameraFallbackFile(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      try { showCapturedImagePreview(await fileToDataUrl(file, 900, 0.8)); } catch (er) { showToast('تعذّر قراءة الصورة', 'err'); }
      e.target.value = '';
    }
    function useDemoCameraShot() {
      const fam = currentAccount ? getFam(currentAccount.familyId) : null;
      const e = fam?.products?.[0]?.emoji || CAT_EMOJI[fam?.category] || '🍰';
      SC.emoji = e;
      const shots = fam ? [catPhoto(fam.category), ...fam.products.map((p) => p.image).filter(Boolean)] : [];
      const pool = shots.length ? shots : ['images/cat-sweets.jpg', 'images/pj-3.jpg', 'images/pj-5.jpg', 'images/pq-4.jpg'];
      showCapturedImagePreview(pool[Math.floor(Math.random() * pool.length)]);
    }
    function useColorBackground() {
      const fam = currentAccount ? getFam(currentAccount.familyId) : null;
      SC.image = null; capturedImageDataUrl = null;
      SC.bgIdx = (SC.bgIdx + ($('live-camera-modal').classList.contains('editing') ? 1 : 0)) % BG_PRESETS.length;
      SC.bg = BG_PRESETS[SC.bgIdx];
      SC.emoji = CAT_EMOJI[fam?.category] || '✨';
      if (!SC.text) { SC.text = 'جديد اليوم ✨'; $('snap-caption-input').value = SC.text; }
      enterCreatorEdit();
    }
    function showCapturedImagePreview(dataUrl) {
      capturedImageDataUrl = dataUrl; SC.image = dataUrl;
      enterCreatorEdit();
    }
    function enterCreatorEdit() {
      stopCameraStream();
      const m = $('live-camera-modal');
      m.classList.add('editing'); m.classList.remove('previewing'); SC.preview = false;
      $('sc-title').textContent = 'حرّر قصتك';
      $('camera-video').style.display = 'none'; $('camera-canvas').style.display = 'none'; $('camera-fallback-box').style.display = 'none';
      $('sc-canvas').hidden = false;
      $('sc-flip').hidden = true;
      $('camera-capture-controls').style.display = 'none';
      $('camera-publish-controls').style.display = 'flex';
      $('sc-guest').hidden = !!currentAccount;
      $('sc-publish').textContent = currentAccount ? 'نشر القصة' : 'سجّل متجرك للنشر';
      $('sc-colors').innerHTML = TEXT_COLORS.map((c) => `<button class="sc-color" style="background:${c}" data-c="${c}" onclick="scSet('textColor','${c}')" aria-label="لون ${c}"></button>`).join('')
        + `<button class="sc-chip" onclick="useColorBackground()" aria-label="تغيير الخلفية">🎨 خلفية</button>`;
      $('sc-stickers').innerHTML = STICKER_SET.map((e) => `<button class="sc-st" onclick="scAddSticker('${e}')" aria-label="ملصق ${e}">${e}</button>`).join('');
      const prods = currentAccount ? (currentAccount.products || []) : [];
      const tier = currentAccount ? (SUBSCRIPTION_TIERS[currentAccount.tierId] || SUBSCRIPTION_TIERS.free) : null;
      const canNew = currentAccount && prods.length < tier.maxProducts;
      $('sc-product').innerHTML = `<option value="">🏷️ بدون ملصق سعر</option>` + prods.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.price)}</option>`).join('')
        + (canNew ? `<option value="__new">＋ منتج جديد بملصق سعر</option>` : '');
      if (!SC.productId && prods[0]) SC.productId = prods[0].id;
      $('sc-product').value = SC.productId;
      $('sc-newprod').hidden = SC.productId !== '__new';
      scRender();
    }
    function scSet(k, v) { SC[k] = v; scRender(); }
    function scAddSticker(e) {
      if (SC.stickers.length >= 8) { showToast('الحد الأقصى 8 ملصقات', 'err'); return; }
      SC.stickers.push({ e, x: 22 + Math.random() * 56, y: 28 + Math.random() * 26 });
      scRender();
    }
    function scPickProduct(v) { SC.productId = v; $('sc-newprod').hidden = v !== '__new'; if (v === '__new') setTimeout(() => $('snap-new-name').focus(), 20); scRender(); }
    function scFam() {
      const fam = currentAccount ? getFam(currentAccount.familyId) : null;
      return fam || { id: 'preview', name: 'متجرك', category: 'sweets', products: [], distanceKm: 0, emoji: '🏠' };
    }
    function scProduct() {
      if (SC.productId === '__new') {
        const name = $('snap-new-name').value.trim() || 'منتج جديد';
        return { id: '__new', name, price: clamp(Number($('snap-price-input').value) || 25, 1, 5000) };
      }
      return currentAccount ? (currentAccount.products || []).find((p) => p.id === SC.productId) || null : null;
    }
    function scItem() {
      return { id: 'sc-preview', media: SC.image || '', bg: SC.image ? null : SC.bg, emoji: SC.emoji, text: SC.text.trim(), textColor: SC.textColor, textBg: SC.textBg, textY: SC.textY, stickers: SC.stickers, tag: SC.tag };
    }
    function scRender() {
      const fam = scFam(), prod = scProduct();
      let html = storyItemHTML(fam, scItem(), { edit: !SC.preview, prod });
      if (SC.preview) {
        html += `<div class="sc-chrome" aria-hidden="true"><div><div class="sv-bars"><div class="sv-bar"><i style="width:35%"></i></div></div>
          <div class="sc-chrome-head"><span class="sv-avatar">${imgAvatar(fam, '')}</span><b>${esc(fam.name)}</b><small>الآن</small></div></div>
          <div class="sc-chrome-foot">${$('sc-caption').value.trim() ? `<p>${esc($('sc-caption').value.trim())}</p>` : ''}${prod ? `<div class="sc-chrome-btns"><span>🛒 أضف للسلة</span><span class="wa">💬 اطلب واتساب</span></div>` : ''}<div class="sc-chrome-reply">رد على القصة…</div></div></div>`;
      }
      $('sc-canvas').innerHTML = html;
      document.querySelectorAll('#sc-colors .sc-color').forEach((b) => b.classList.toggle('on', b.dataset.c === SC.textColor));
      const tb = $('sc-textbg'); tb.classList.toggle('on', SC.textBg); tb.setAttribute('aria-pressed', SC.textBg);
    }
    function toggleStoryPreview() {
      SC.preview = !SC.preview;
      $('live-camera-modal').classList.toggle('previewing', SC.preview);
      $('sc-preview-btn').textContent = SC.preview ? '✎ تعديل' : '👁 معاينة';
      $('sc-title').textContent = SC.preview ? 'معاينة القصة' : 'حرّر قصتك';
      scRender();
    }
    // سحب النص/الملصقات/ملصق السعر داخل المحرر
    function setupCreatorDrag() {
      const root = $('sc-canvas');
      let el = null, kind = '', moved = false, sx = 0, sy = 0;
      root.addEventListener('pointerdown', (e) => {
        if (SC.preview) return;
        const t = e.target.closest('[data-drag]');
        if (!t) return;
        el = t; kind = t.dataset.drag; moved = false; sx = e.clientX; sy = e.clientY;
        try { root.setPointerCapture(e.pointerId); } catch (er) {}
        e.preventDefault();
      });
      root.addEventListener('pointermove', (e) => {
        if (!el) return;
        if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 6) moved = true;
        if (!moved) return;
        const r = root.getBoundingClientRect();
        const x = clamp(((e.clientX - r.left) / r.width) * 100, 4, 96), y = clamp(((e.clientY - r.top) / r.height) * 100, 6, 92);
        el.style.top = y + '%';
        if (kind !== 'text') el.style.left = x + '%';
        if (kind === 'text') SC.textY = y;
        else if (kind === 'tag') SC.tag = { x, y };
        else { const s = SC.stickers[+el.dataset.i]; if (s) { s.x = x; s.y = y; } }
      });
      const up = () => {
        if (!el) return;
        if (!moved && kind === 'sticker') { SC.stickers.splice(+el.dataset.i, 1); scRender(); showToast('أُزيل الملصق'); }
        el = null;
      };
      root.addEventListener('pointerup', up);
      root.addEventListener('pointercancel', up);
    }
    async function retakeCameraPhoto() {
      const keep = { text: SC.text, textColor: SC.textColor, textBg: SC.textBg, stickers: SC.stickers, productId: SC.productId };
      SC = Object.assign(SC_DEFAULT(), keep);
      resetCameraUI();
      $('snap-caption-input').value = SC.text;
      await startCameraStream();
    }

    async function publishCapturedStory() {
      if (!currentAccount) {
        closeLiveCamera(); switchTab('profile');
        showToast('سجّل متجرك مجاناً من «حسابي» لتنشر القصص وتبيع منها', 'err');
        return;
      }
      ensureAccountStoreFields(currentAccount);
      const now = Date.now();
      const btn = $('sc-publish'); btn.disabled = true;
      try {
        let media = '';
        if (SC.image) media = SC.image.startsWith('data:') ? await shrinkDataUrl(SC.image, 720, 0.74) : SC.image;
        let productId = SC.productId === '__new' ? '' : SC.productId;
        if (SC.productId === '__new') {
          const tier = SUBSCRIPTION_TIERS[currentAccount.tierId] || SUBSCRIPTION_TIERS.free;
          const name = $('snap-new-name').value.trim();
          const price = clamp(Number($('snap-price-input').value) || 0, 0, 5000);
          if (name.length < 2 || price < 1) { showToast('اكتب اسم المنتج وسعره لملصق السعر', 'err'); $('snap-new-name').focus(); return; }
          if (currentAccount.products.length >= tier.maxProducts) { showToast(`وصلت للحد الأقصى (${tier.maxProducts} منتجات) في باقتك`, 'err'); return; }
          productId = 'up-' + now;
          currentAccount.products.unshift({ id: productId, name: name.slice(0, 40), price, image: media || '', emoji: SC.emoji, desc: $('sc-caption').value.trim(), available: true, pinned: false });
        }
        const st = {
          id: 'st-' + now, ts: now, media, emoji: SC.emoji, bg: media ? null : SC.bg,
          caption: $('sc-caption').value.trim() || SC.text.trim() || 'جديد من متجرنا ✨',
          text: SC.text.trim(), textColor: SC.textColor, textBg: SC.textBg, textY: Math.round(SC.textY),
          stickers: SC.stickers.map((s) => ({ e: s.e, x: Math.round(s.x), y: Math.round(s.y) })),
          productId: productId || '', tag: productId ? { x: Math.round(SC.tag.x), y: Math.round(SC.tag.y) } : null, views: 0, reacts: {}
        };
        currentAccount.stories = (currentAccount.stories || []).filter((s) => now - (s.ts || now) < STORY_TTL);
        currentAccount.stories.unshift(st);
        currentAccount.stories = currentAccount.stories.slice(0, 12);
        if (!persistAccount()) { currentAccount.stories.shift(); return; }
        syncRegisteredFamilyToMap();
        closeLiveCamera();
        if (typeof refreshAllViews === 'function') refreshAllViews();
        refreshStorySurfaces();
        switchTab('home'); setHomeSeg('favs');
        showToast('تم نشر قصتك ✓ — تظهر لكل المتابعين لمدة 24 ساعة');
      } finally { btn.disabled = false; }
    }
    function closeLiveCamera() { stopCameraStream(); closeModalEl('live-camera-modal'); }

    // ---------- قصص التاجر: المشاهدات والتفاعلات ----------
    function deleteMyStory(id) {
      if (!currentAccount) return;
      currentAccount.stories = (currentAccount.stories || []).filter((s) => s.id !== id);
      persistAccount(); syncRegisteredFamilyToMap();
      if (typeof refreshAllViews === 'function') refreshAllViews();
      refreshStorySurfaces();
      showToast('حُذفت القصة');
    }
    function myStoriesPanelHtml(acc) {
      const fam = getFam(acc.familyId);
      const list = (acc.stories || []).filter((s) => Date.now() - (s.ts || 0) < STORY_TTL);
      const tot = list.reduce((a, s) => { const x = storyStats(s); a.v += x.views; a.r += x.total; return a; }, { v: 0, r: 0 });
      return `<div class="panel-box my-stories">
        <div class="row between"><b class="h3">📸 قصصي (${list.length})</b><button class="btn btn-emerald sm" onclick="openLiveCamera()">＋ قصة جديدة</button></div>
        <div class="ms-sum"><span>👁 <b>${tot.v}</b> مشاهدة</span><span>💬 <b>${tot.r}</b> تفاعل</span><span class="tiny muted">آخر 24 ساعة</span></div>
        ${list.length && fam ? `<div class="ms-list">${list.map((s) => {
          const x = storyStats(s), p = storyProduct(fam, s);
          const rx = Object.entries(x.reacts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
          return `<div class="ms-item" data-story="${esc(s.id)}">
            <button class="ms-thumb" onclick="openStoryViewer('${fam.id}','${esc(s.id)}')" aria-label="معاينة القصة">${storyItemHTML(fam, s, { thumb: true })}</button>
            <div class="grow">
              <div class="small ell"><b>${esc(s.text || s.caption || 'قصة')}</b></div>
              <div class="tiny muted">${timeAgo(s.ts)} • تنتهي بعد ${Math.max(1, Math.round((STORY_TTL - (Date.now() - s.ts)) / 3600000))} س${p ? ` • 🏷️ ${esc(p.name)}` : ''}</div>
              <div class="ms-stats"><span class="ms-views">👁 ${x.views}</span>${rx.length ? rx.map(([e, n]) => `<span>${e} ${n}</span>`).join('') : '<span class="tiny muted">لا تفاعلات بعد</span>'}</div>
            </div>
            <button class="x-btn sm" onclick="deleteMyStory('${esc(s.id)}')" aria-label="حذف القصة">🗑</button>
          </div>`;
        }).join('')}</div>` : `<p class="small muted">لا توجد قصص نشطة. انشر قصة بملصق سعر ليشتري متابعوك مباشرة منها.</p>`}
      </div>`;
    }
