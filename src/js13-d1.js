
    // ==================================================================
    //  «جدول اليوم + القصص» (تصميم d1v2) — خيارات المنتجات، الجدول الزمني،
    //  صفحة المنتج، سلة اليوم، شاشة «قصة جديدة»، محرر خيارات التاجر
    // ==================================================================
    const D1P = {
      search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
      sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
      pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
      clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
      plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
      minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
      x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      back: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
      right: '<polyline points="9 18 15 12 9 6"/>',
      left: '<polyline points="15 18 9 12 15 6"/>',
      share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>',
      heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
      chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
      truck: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
      camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
      send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
      sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>',
      eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
      cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
      trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
      down: '<polyline points="6 9 12 15 18 9"/>',
      store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>'
    };
    const D1_WA = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';
    function IC(name, size = 20, sw = 1.9, color = 'currentColor') {
      if (name === 'wa') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" aria-hidden="true"><path d="${D1_WA}"/></svg>`;
      if (name === 'play') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="#14213D" aria-hidden="true"><polygon points="7 3 21 12 7 21"/></svg>`;
      if (name === 'verified') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="#1D9BF0" d="M12 2l2.4 1.8 3-.2 1 2.8 2.6 1.6-.8 2.9L21 13l-2 2.2-.3 3-2.9.8L14 21l-2-1.5L10 21l-1.8-2-2.9-.8-.3-3L3 13l1.8-1.8L4 8.2l2.6-1.6 1-2.8 3 .2z"/><polyline points="8.5 12 11 14.5 15.5 9.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D1P[name] || ''}</svg>`;
    }
    const PLAYB = (size = 44) => `<span class="d1-play" style="width:${size}px;height:${size}px">${IC('play', Math.round(size * 0.34))}</span>`;
    const moneyH = (n) => `${Number((Number(n) || 0).toFixed(2))} <small>ر.س</small>`;
    const kmTxt = (f) => `${f.distanceKm ?? '—'} كم`;

    // ---------- الوقت ----------
    function agoShort(ts) {
      const m = Math.max(0, Math.round((Date.now() - ts) / MIN));
      if (m < 1) return 'الآن';
      if (m < 60) return `قبل ${m} د`;
      const h = Math.round(m / 60);
      if (h === 1) return 'قبل ساعة';
      return `قبل ${h} س`;
    }
    function agoLong(ts) {
      const m = Math.max(0, Math.round((Date.now() - ts) / MIN));
      if (m < 1) return 'الآن';
      if (m < 60) return `قبل ${m} ${m >= 3 && m <= 10 ? 'دقائق' : 'دقيقة'}`;
      const h = Math.round(m / 60);
      if (h === 1) return 'قبل ساعة';
      if (h === 2) return 'قبل ساعتين';
      return `قبل ${h} ${h <= 10 ? 'ساعات' : 'ساعة'}`;
    }
    const clockOf = (ts) => { const d = new Date(ts); return fmtClock(`${d.getHours()}:${d.getMinutes()}`); };
    const sameDay = (a, b) => { const x = new Date(a), y = new Date(b); return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate(); };
    const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    function slotLabel(ts) {
      const now = Date.now();
      if (!sameDay(ts, now)) {
        const tm = new Date(); tm.setDate(tm.getDate() + 1);
        return sameDay(ts, tm.getTime()) ? 'بكرة' : WEEKDAYS[new Date(ts).getDay()];
      }
      const h = new Date(ts).getHours() + new Date(ts).getMinutes() / 60;
      if (h < 11) return 'الضحى';
      if (h < 15) return 'بعد الظهر';
      if (h < 18) return 'بعد العصر';
      if (h < 19.5) return 'المغرب';
      return 'الليلة';
    }

    // ==================================================================
    //  خيارات المنتج
    // ==================================================================
    function normOptions(arr) {
      if (!Array.isArray(arr)) return [];
      return arr.slice(0, 8).map((g, gi) => {
        if (!g || typeof g !== 'object') return null;
        const id = String(g.id || ('g' + gi)).slice(0, 24);
        const items = (Array.isArray(g.items) ? g.items : []).slice(0, 12).map((it, ii) => ({
          id: String(it.id || (id + '-' + (ii + 1))).slice(0, 32), label: String(it.label || '').slice(0, 30),
          price: clamp(Math.round((Number(it.price) || 0) * 100) / 100, 0, 100000), enabled: it.enabled !== false
        })).filter((it) => it.label);
        return { id, name: String(g.name || 'خيار').slice(0, 30), type: g.type === 'multi' ? 'multi' : 'single', priceMode: g.priceMode === 'add' ? 'add' : 'set',
          enabled: g.enabled !== false, required: g.type === 'multi' ? false : g.required !== false, def: g.def || '', items };
      }).filter((g) => g && g.items.length);
    }
    const cleanOptionsForSave = (arr) => normOptions(arr).map(({ def, ...g }) => (def ? { ...g, def } : g));
    // المجموعات الظاهرة للمشتري: المجموعة مفعّلة وفيها خيار واحد متاح على الأقل
    const OCC_GID = 'g-occasion'; // مجموعة خاصة: مفتاح تفعيل «المناسبة» للمنتج (لا تظهر كخيار عادي)
    const liveGroups = (p) => normOptions(p && p.options).filter((g) => g.id !== OCC_GID && g.enabled && g.items.some((it) => it.enabled));
    const hasOptions = (p) => liveGroups(p).length > 0;
    function defaultSel(p) {
      const sel = {};
      liveGroups(p).forEach((g) => {
        if (g.type === 'single') {
          const d = g.items.find((it) => it.id === g.def && it.enabled) || g.items.find((it) => it.enabled);
          if (d) sel[g.id] = [d.id];
        } else sel[g.id] = [];
      });
      return sel;
    }
    // يُرجع الاختيار بعد حذف المعطّل/غير المعروف، و problem إن كان خيار مختار أصبح غير متوفر
    function checkSel(p, sel) {
      const out = {}; let problem = '';
      const groups = normOptions(p && p.options);
      Object.entries(sel || {}).forEach(([gid, ids]) => {
        const g = groups.find((x) => x.id === gid);
        if (!g) return;
        (ids || []).forEach((iid) => {
          const it = g.items.find((x) => x.id === iid);
          if (!it) return;
          if (!g.enabled || !it.enabled) { problem = problem || `«${it.label}» غير متوفر الآن`; return; }
          (out[gid] ||= []).push(iid);
        });
      });
      liveGroups(p).forEach((g) => { if (g.type === 'single' && g.required && !(out[g.id] || []).length) problem = problem || `اختر ${g.name}`; });
      return { sel: out, problem };
    }
    function optPrice(p, sel) {
      let base = Number(p.price) || 0, add = 0;
      liveGroups(p).forEach((g) => {
        (sel?.[g.id] || []).forEach((iid) => {
          const it = g.items.find((x) => x.id === iid && x.enabled);
          if (!it) return;
          if (g.priceMode === 'set') base = it.price; else add += it.price;
        });
      });
      return Math.round((base + add) * 100) / 100;
    }
    function optLabels(p, sel) {
      const out = [];
      normOptions(p && p.options).forEach((g) => {
        (sel?.[g.id] || []).forEach((iid) => { const it = g.items.find((x) => x.id === iid); if (it) out.push(g.priceMode === 'add' ? `+ ${it.label}` : it.label); });
      });
      return out;
    }
    const optText = (p, sel) => optLabels(p, sel).join(' · ');
    const optKeyOf = (sel) => Object.keys(sel || {}).sort().map((g) => `${g}:${[...(sel[g] || [])].sort().join(',')}`).filter((s) => !/:$/.test(s)).join('|');
    // أقل سعر يبدأ منه المنتج (لعرض «من 38 ر.س»)
    function fromPrice(p) {
      const g = liveGroups(p).find((x) => x.priceMode === 'set');
      if (!g) return Number(p.price) || 0;
      return Math.min(...g.items.filter((i) => i.enabled).map((i) => i.price));
    }

    // ==================================================================
    //  الدفعات والجدول الزمني
    // ==================================================================
    function storyReadyAt(st) {
      if (st.readyAt) return st.readyAt;
      if (st.readyClock) {
        const [h, m] = String(st.readyClock).split(':').map(Number);
        const d = new Date(); d.setHours(h || 0, m || 0, 0, 0);
        if (st.readyDay) d.setDate(d.getDate() + Number(st.readyDay));
        return d.getTime();
      }
      return st.ts || Date.now();
    }
    const batchOf = (st) => (st && Number.isFinite(+st.qtyTotal) && st.qtyTotal !== null && +st.qtyTotal > 0 ? { total: +st.qtyTotal, left: clamp(Number.isFinite(+st.qtyLeft) && st.qtyLeft !== null ? +st.qtyLeft : +st.qtyTotal, 0, +st.qtyTotal), unit: st.qtyUnit || '' } : null);
    function batchBarHtml(st, opts = {}) {
      const b = batchOf(st);
      if (!b) return '';
      const sold = b.total - b.left, pctLeft = Math.round((b.left / b.total) * 100);
      const unit = b.unit ? ' ' + b.unit : '';
      const txt = b.left === 0 ? 'نفدت الكمية' : (opts.long ? `باقي ${b.left}${unit} من ${b.total}` : `باقي ${b.left}${unit}${pctLeft <= 40 ? ' فقط' : ''}`);
      return `<div class="d1-bar ${opts.cls || ''}"><div class="d1-bar-top"><span class="${opts.warn ? 'warn' : ''}">${txt}</span><span dir="ltr">${sold} / ${b.total}</span></div><div class="d1-bar-track"><i style="width:${pctLeft}%"></i></div></div>`;
    }
    // آخر دفعة مرتبطة بمنتج (لصفحة المنتج)
    function productBatchStory(fam, pid) {
      return liveStories(fam).filter((s) => s.productId === pid && s.showInTimeline !== false).sort((a, b) => (b.ts || 0) - (a.ts || 0))[0] || null;
    }
    function timelineFamilies(seg) {
      if (seg === 'favs') return S.follows.map(getFam).filter(Boolean);
      const q = searchQuery.trim();
      let list = familiesData.filter((f) => f.isCurrentUser || (f.distanceKm ?? 0) <= searchRadiusKm);
      if (q || activeCategory !== 'all' || S.openOnly || S.deliveryOnly) { const ok = new Set(getFilteredFamilies().map((f) => f.id)); list = list.filter((f) => ok.has(f.id) || f.isCurrentUser && !q); }
      return list;
    }
    function timelineSections(seg) {
      const now = Date.now();
      const entries = [];
      timelineFamilies(seg).forEach((fam) => {
        const sts = liveStories(fam).filter((s) => s.showInTimeline !== false && s.status !== 'draft' && storyProduct(fam, s));
        const buckets = {};
        sts.forEach((s) => {
          const ra = storyReadyAt(s);
          const key = ra <= now ? 'now' : (sameDay(ra, now) ? 'today' : 'later');
          if (seg === 'pre' && key === 'now') return;
          if (seg !== 'pre' && key === 'later') return;
          const bk = key === 'now' ? 'now' : slotLabel(ra) + '|' + new Date(ra).toDateString();
          (buckets[bk] ||= []).push(s);
        });
        Object.entries(buckets).forEach(([bk, list]) => {
          list.sort((a, b) => (b.ts || 0) - (a.ts || 0));
          const lead = list.find((s) => batchOf(s)) || list[0];
          entries.push({ fam, bucket: bk, stories: list, lead, prod: storyProduct(fam, lead), readyAt: storyReadyAt(lead), allStories: sts });
        });
      });
      const secs = {};
      entries.forEach((e) => { (secs[e.bucket] ||= []).push(e); });
      const out = [];
      if (secs.now) out.push({ key: 'now', label: 'طازج الآن', entries: secs.now.sort((a, b) => (b.lead.ts || 0) - (a.lead.ts || 0)) });
      Object.keys(secs).filter((k) => k !== 'now').map((k) => ({ key: k, entries: secs[k].sort((a, b) => a.readyAt - b.readyAt) }))
        .sort((a, b) => a.entries[0].readyAt - b.entries[0].readyAt)
        .forEach((s) => out.push({ key: s.key, label: s.key.split('|')[0], clock: clockOf(s.entries[0].readyAt), entries: s.entries }));
      return out;
    }
    const famDeliveryTxt = (f) => (f.offersDelivery !== false ? 'يوصّل' : 'استلام من البيت');
    function tlBigCard(e, variant) {
      const { fam, lead, prod } = e;
      const isNow = e.bucket === 'now';
      const img = storyMedia(fam, lead);
      const cnt = e.allStories.length;
      const badge = isNow ? `🔥 طلعت ${agoLong(storyReadyAt(lead))}` : `⏰ جاهز ${clockOf(e.readyAt)}`;
      const page = variant === 'page';
      const title = page ? (lead.text || prod.name) : prod.name;
      const sub = page ? (cnt > 1 ? `${cnt === 2 ? 'قصتان' : cnt + ' قصص'} من ${fam.name}` : `قصة من ${fam.name}`) : (lead.caption || prod.desc || '');
      const views = e.stories.reduce((n, s) => n + storyStats(s).views, 0);
      const row = page && cnt > 1 ? `<div class="tl-fam-stories-h">قصص الأسرة اليوم</div>
          <div class="tl-fam-stories">${e.allStories.slice(0, 3).map((s, i) => `<button class="tl-fs ${i === 0 ? 'on' : ''}" onclick="openStoryViewer('${fam.id}','${esc(s.id)}')" aria-label="قصة ${esc(s.text || s.caption || '')}"><img src="${esc(storyMedia(fam, s))}" alt="" loading="lazy" data-fb="${esc(s.emoji || '🍽️')}" data-fbseed="${esc(s.id)}"><i class="tl-fs-shade"></i>${PLAYB(26)}<span>${agoShort(s.ts)}</span></button>`).join('')}
            <button class="tl-fs all" onclick="openStoryViewer('${fam.id}')"><b class="h">الكل</b><small>${cnt} ${cnt <= 10 && cnt >= 3 ? 'قصص' : 'قصة'}</small></button></div>` : '';
      return `<article class="tl-card big" data-fam="${fam.id}" data-story="${esc(lead.id)}">
        <button class="tl-hero" onclick="openStoryViewer('${fam.id}','${esc(lead.id)}')" aria-label="شاهد قصة ${esc(fam.name)}">
          <img src="${esc(img)}" alt="${esc(prod.name)}" loading="lazy" data-fb="${esc(lead.emoji || '🍽️')}" data-fbseed="${esc(lead.id)}" data-tall="1">
          <i class="tl-hero-shade"></i>
          <span class="tl-badge">${badge}</span>
          ${page ? `<span class="tl-chip">قصة + دفعة</span>${PLAYB(50)}` : ''}
          <span class="tl-hero-txt"><span><b class="h">${esc(title)}</b><small>${esc(sub)}</small></span>${page ? `<span class="tl-views">${IC('eye', 12, 2)} ${views}</span>` : ''}</span>
        </button>
        <div class="tl-fam">
          <button class="tl-fam-id" onclick="openFamily('${fam.id}')">${imgAvatar(fam, 'tl-av')}<span><b>${esc(fam.name)}</b><small>${kmTxt(fam)} · ${famDeliveryTxt(fam)}</small></span></button>
          <div class="tl-price h">${moneyH(fromPrice(prod))}</div>
        </div>
        ${row}
        <div class="tl-act">${batchBarHtml(lead, { long: page }) || `<div class="d1-bar muted-line">${isNow ? 'جاهز للطلب الآن' : 'احجز قبل الجاهزية'}</div>`}
          <button class="d1-wa sm tl-book" onclick="openProduct('${fam.id}','${prod.id}')" ${prod.available === false || fam.paused ? 'disabled' : ''}>${IC('wa', 16)} احجز</button></div>
      </article>`;
    }
    function tlRowCard(e) {
      const { fam, lead, prod } = e;
      const cnt = e.allStories.length;
      return `<article class="tl-card row" data-fam="${fam.id}" data-story="${esc(lead.id)}">
        <button class="tl-thumb" onclick="openStoryViewer('${fam.id}','${esc(lead.id)}')" aria-label="شاهد قصة ${esc(fam.name)}"><img src="${esc(storyMedia(fam, lead))}" alt="" loading="lazy" data-fb="${esc(lead.emoji || '🍽️')}" data-fbseed="${esc(lead.id)}">${PLAYB(28)}</button>
        <button class="tl-row-body" onclick="openProduct('${fam.id}','${prod.id}')">
          <b>${esc(prod.name)}</b>
          <small>${esc(fam.name)} · ${kmTxt(fam)} · ${cnt > 1 ? (cnt === 2 ? 'قصتان' : cnt + ' قصص') : 'قصة واحدة'}</small>
          <span class="h">${moneyH(fromPrice(prod))}</span>
        </button>
      </article>`;
    }
    function timelineHtml(seg, variant) {
      const secs = timelineSections(seg);
      if (!secs.length) {
        const msg = seg === 'favs' ? (S.follows.length ? 'لا توجد دفعات اليوم ممن تتابعهم بعد' : 'تابع أسرك المفضلة لتظهر دفعاتها هنا') : seg === 'pre' ? 'لا توجد دفعات قادمة للحجز المسبق حالياً' : 'لا توجد دفعات قريبة الآن — وسّع النطاق';
        return `<div class="d1-empty">${IC('clock', 26, 1.8)}<b>${msg}</b></div>`;
      }
      let first = true;
      return `<div class="tl ${variant === 'page' ? 'page' : ''}"><i class="tl-track" aria-hidden="true"></i>${secs.map((sec) => `
        <section class="tl-sec" data-sec="${esc(sec.key)}">
          <div class="tl-head"><i class="tl-dot ${sec.key === 'now' ? 'now' : ''}"></i><h3 class="h">${esc(sec.label)}</h3><span class="tl-tag ${sec.key === 'now' ? 'now' : ''}">${sec.key === 'now' ? `${sec.entries.length} ${sec.entries.length === 1 ? 'دفعة' : sec.entries.length === 2 ? 'دفعتان' : 'دفعات'}` : esc(sec.clock)}</span></div>
          ${sec.entries.map((e) => {
            const big = sec.key === 'now' && (variant === 'page' || first);
            if (sec.key === 'now') first = false;
            return big ? tlBigCard(e, variant) : tlRowCard(e);
          }).join('')}
        </section>`).join('')}</div>`;
    }

    // ---------- رأس الصفحة + المقاطع ----------
    function updateHeaderD1() {
      const h = new Date().getHours();
      const nm = (currentAccount ? (currentAccount.ownerName || '') : '') || (S.customer.name || '').trim().split(/\s+/)[0] || '';
      const t = $('d1-hello-text'); if (t) t.textContent = 'هلا والله، يا هلا فيك في أسر شات';
      const tab = document.body.dataset.tab || 'home';
      const titles = { home: 'وش يطلع اليوم؟', map: 'الأسر حولك', messages: 'الرسائل', profile: 'حسابي', notifications: 'الإشعارات' };
      const ti = $('d1-title'); if (ti) ti.textContent = titles[tab] || titles.home;
      const ll = $('loc-label'); if (ll && typeof renderLocLabel === 'function') renderLocLabel();
      const lr = $('loc-radius'); if (lr) lr.textContent = `${searchRadiusKm} كم`;
    }
    function setHomeSeg(seg) {
      if (seg === 'families') seg = 'near';
      S.homeSeg = seg; saveState(); renderHomePanel(); renderStoriesRail();
      const v = $('view-home'); if (v) v.scrollTop = 0;
    }
    function railFamilies() {
      const seg = S.homeSeg;
      if (seg === 'favs') return storyFamilies().filter((f) => isFollowed(f.id));
      if (seg === 'pre') return storyFamilies().filter((f) => liveStories(f).some((s) => storyReadyAt(s) > Date.now()));
      return nearbyStoryFamilies();
    }
    function renderHomePanel() {
      const panel = $('home-panel');
      if (!panel) return;
      if (!['near', 'favs', 'orders'].includes(S.homeSeg)) S.homeSeg = 'near'; // «حجز مسبق» لم يعد له زر
      updateHeaderD1();
      const favNew = S.follows.map(getFam).filter((f) => f && liveStories(f).length && !allSeen(f)).length;
      [['near', 'seg-near', 'قريبة منك', 0], ['favs', 'seg-favs', 'أتابعهم', favNew]].forEach(([k, id, label, n]) => {
        const b = $(id); if (!b) return;
        b.classList.toggle('active', S.homeSeg === k); b.setAttribute('aria-selected', S.homeSeg === k);
        b.innerHTML = `${label}${n ? `<span class="d1-seg-n">${n}</span>` : ''}`;
      });
      const block = $('d1-stories-block');
      if (S.homeSeg === 'orders') {
        if (block) block.hidden = true;
        panel.innerHTML = `<div class="d1-sec-head"><div class="d1-sec-title"><h2 class="h">طلباتي</h2></div><button class="d1-link" onclick="setHomeSeg('near')">رجوع لليوم ‹</button></div>` + ordersHtml();
        return;
      }
      if (block) block.hidden = false;
      let html = timelineHtml(S.homeSeg, 'home');
      const secs = timelineSections(S.homeSeg);
      if (secs.length) html += `<button class="d1-more" onclick="openTimelinePage()">عرض جدول اليوم كاملاً ‹</button>`;
      if (S.homeSeg === 'near') html += `<div class="d1-fams">${familiesListHtml()}</div>`;
      else if (S.homeSeg === 'favs') html += `<div class="d1-fams">${favsHtml()}</div>`;
      panel.innerHTML = html;
    }
    // ---------- شريط «قصص الأسر» (بطاقات طويلة) ----------
    function railCardHtml(fam) {
      const items = liveStories(fam);
      const seen = allSeen(fam);
      const cover = items.find((s) => !isSeen(s.id)) || items[items.length - 1];
      const segs = items.slice(0, 6).map((s) => `<i class="${isSeen(s.id) ? 'seen' : ''}"></i>`).join('');
      return `<button class="story-item d1-sc ${seen ? 'seen ring-seen' : 'unseen ring-yellow'}" data-fam="${fam.id}" onclick="openStoryViewer('${fam.id}')" aria-label="قصص ${esc(fam.name)}${seen ? '' : ' — جديدة'}">
        <img class="d1-sc-cover" src="${esc(storyMedia(fam, cover))}" alt="" loading="lazy" data-fb="${esc(cover.emoji || '🍽️')}" data-fbseed="${esc(cover.id)}" data-tall="1">
        <i class="d1-sc-shade"></i>
        <span class="d1-sc-segs">${segs}</span>
        ${imgAvatar(fam, 'd1-sc-av story-avatar')}
        <span class="d1-sc-txt"><b class="story-name">${esc(fam.name)}</b><small>${agoShort(latestTs(fam))}</small></span>
      </button>`;
    }
    function myStoryRailItemHtml() {
      return `<button class="story-item me-story d1-sc-add" onclick="openLiveCamera()" aria-label="أضف قصتك">
        <span class="d1-sc-plus">${IC('plus', 24, 2.8)}</span><b class="story-name">قصتك</b><small>أضف دفعة جديدة</small></button>`;
    }
    function renderStoriesRail() {
      const rail = $('stories-rail');
      if (!rail) return;
      const fams = railFamilies().sort((a, b) => (allSeen(a) - allSeen(b)));
      const unseen = fams.filter((f) => !allSeen(f)).length;
      const nc = $('d1-new-count'); if (nc) { nc.hidden = !unseen; nc.textContent = `${unseen} ${unseen >= 3 && unseen <= 10 ? 'جديدة' : 'جديدة'}`; }
      rail.innerHTML = myStoryRailItemHtml() + (fams.map(railCardHtml).join('') || `<div class="d1-rail-empty">لا توجد قصص هنا الآن</div>`);
    }

    // ---------- صفحة «قصص ودفعات الأسر» ----------
    function openTimelinePage() {
      renderTimelinePage();
      openModal('timeline-page', '.tlp-close');
    }
    function closeTimelinePage() { closeModalEl('timeline-page'); }
    function renderTimelinePage() {
      const el = $('timeline-page-body');
      if (!el) return;
      $('tlp-sub').textContent = `جدول اليوم · ${WEEKDAYS[new Date().getDay()]}`;
      el.innerHTML = timelineHtml(S.homeSeg === 'pre' ? 'pre' : (S.homeSeg === 'favs' ? 'favs' : 'near'), 'page');
    }

    // ==================================================================
    //  صفحة المنتج (d1-detail) مع منتقي الخيارات
    // ==================================================================
    const prodModal = { famId: null, pid: null, qty: 1, note: '', editing: false, sel: {}, mode: 'pickup', lid: null, occ: { occ: '', phrase: '', name: '' } };
    function openProduct(famId, pid, lid) {
      const fam = getFam(famId), p = fam?.products.find((x) => x.id === pid);
      if (!p) return;
      const inCart = lid ? S.cart.find((i) => i.lid === lid) : null;
      Object.assign(prodModal, { famId, pid, qty: inCart ? inCart.qty : 1, note: inCart ? inCart.note || '' : '', editing: !!inCart, lid: inCart ? inCart.lid : null,
        sel: inCart ? checkSel(p, inCart.opts).sel : defaultSel(p), mode: famHasDelivery(fam) ? groupMode(fam) : 'pickup',
        occ: inCart && inCart.occ ? { occ: inCart.occ.occ || '', phrase: inCart.occ.phrase || '', name: inCart.occ.name || '' } : { occ: '', phrase: '', name: '' } });
      if (inCart && !Object.keys(prodModal.sel).length) prodModal.sel = defaultSel(p);
      renderProduct();
      openModal('product-modal', '#prod-wa');
      const sc = $('product-sheet'); if (sc) sc.scrollTop = 0;
    }
    function closeProduct() { prodModal.pid = null; closeModalEl('product-modal'); }
    function optionPickerHtml(p, sel, fn) {
      return liveGroups(p).map((g) => {
        const single = g.type === 'single';
        return `<div class="op-group" data-group="${esc(g.id)}">
          <div class="op-title">${single ? (g.priceMode === 'set' ? 'اختر ' + esc(g.name.replace(/^ال/, 'ال')) : esc(g.name)) : esc(g.name) + ' <small>(اختياري)</small>'}</div>
          <div class="op-items ${single ? 'single' : 'multi'}" role="${single ? 'radiogroup' : 'group'}" aria-label="${esc(g.name)}">
            ${g.items.map((it) => {
              const on = (sel[g.id] || []).includes(it.id);
              const off = !it.enabled;
              const price = g.priceMode === 'set' ? moneyH(it.price) : `+${moneyH(it.price)}`;
              return `<button type="button" class="op-item ${on ? 'on' : ''} ${off ? 'off' : ''}" data-opt="${esc(it.id)}" role="${single ? 'radio' : 'checkbox'}" aria-checked="${on}" ${off ? 'disabled aria-disabled="true"' : ''} onclick="${fn}('${esc(g.id)}','${esc(it.id)}')">
                ${single ? '' : `<span class="op-check">${on ? IC('check', 12, 3) : ''}</span>`}<b>${esc(it.label)}</b><span class="op-price h">${off ? 'غير متوفر' : price}</span></button>`;
            }).join('')}
          </div></div>`;
      }).join('');
    }
    function toggleSelIn(p, sel, gid, iid) {
      const g = liveGroups(p).find((x) => x.id === gid), it = g?.items.find((x) => x.id === iid);
      if (!g || !it || !it.enabled) return sel;
      if (g.type === 'single') sel[gid] = [iid];
      else { const cur = new Set(sel[gid] || []); cur.has(iid) ? cur.delete(iid) : cur.add(iid); sel[gid] = [...cur]; }
      return sel;
    }
    function pickProdOpt(gid, iid) {
      const fam = getFam(prodModal.famId), p = fam?.products.find((x) => x.id === prodModal.pid);
      if (!p) return;
      toggleSelIn(p, prodModal.sel, gid, iid);
      const scroll = $('product-sheet').scrollTop;
      renderProduct();
      $('product-sheet').scrollTop = scroll;
    }
    function renderProduct() {
      const fam = getFam(prodModal.famId), p = fam?.products.find((x) => x.id === prodModal.pid);
      if (!p) { closeProduct(); return; }
      const dis = p.available === false || fam.paused;
      const fav = isFav(fam.id, p.id);
      const mine = currentAccount && fam.id === currentAccount.familyId;
      const fol = isFollowed(fam.id);
      const bs = productBatchStory(fam, p.id);
      const ra = bs ? storyReadyAt(bs) : null;
      const badge = bs ? (ra <= Date.now() ? `🔥 طلع ${agoLong(ra)}` : `⏰ جاهز ${clockOf(ra)}`) : '';
      const r = famRating(fam);
      const b = batchOf(bs);
      const deliv = famHasDelivery(fam);
      $('product-sheet').innerHTML = `
        <div class="pd-hero">
          ${imgProd(fam, p, 'pd-hero-img', p.name)}
          <i class="pd-hero-shade"></i>
          <button class="pd-ic pd-back" onclick="closeProduct()" aria-label="رجوع">${IC('back', 19)}</button>
          <div class="pd-ic-group">
            <button class="pd-ic" onclick="shareProduct('${fam.id}','${p.id}')" aria-label="مشاركة">${IC('share', 18)}</button>
            <button class="pd-ic heart-btn ${fav ? 'on' : ''}" aria-pressed="${fav}" aria-label="المفضلة" onclick="toggleFav('${fam.id}','${p.id}')">${fav ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="#E5484D" aria-hidden="true"><path d="' + 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z' + '"/></svg>' : IC('heart', 18)}</button>
          </div>
          ${badge ? `<span class="pd-badge">${badge}</span>` : ''}
        </div>
        <div class="pd-body">
          <div class="pd-fam">
            <button class="pd-fam-id" onclick="openFamilyFromProduct()">${imgAvatar(fam, 'pd-av')}<span><b>${esc(fam.name)} ${fam.verified ? IC('verified', 14) : ''}</b><small>${kmTxt(fam)} · ★ ${r.n ? r.avg.toFixed(1) : 'جديد'} · ${followersLabel(fam)}</small></span></button>
            ${mine ? '<span class="pd-mine">متجري</span>' : `<button class="pd-follow follow-btn ${fol ? 'following' : ''}" aria-pressed="${fol}" onclick="toggleFollowFamily('${fam.id}'); renderProduct()">${fol ? IC('check', 14, 2.6) + ' متابَع' : IC('plus', 14, 2.6) + ' متابعة'}</button>`}
          </div>
          <h2 class="pd-title h">${esc(p.name)}</h2>
          ${p.desc ? `<p class="pd-desc">${esc(p.desc)}</p>` : ''}
          ${dis ? `<div class="pd-warn">${fam.paused ? 'الأسرة لا تستقبل طلبات حالياً' : 'هذا المنتج غير متوفر حالياً'}</div>` : ''}
          <div class="pd-tiles">
            <div class="pd-tile"><small>جاهز</small><b class="h">${ra && ra > Date.now() ? clockOf(ra) : (bs ? 'الآن' : esc((fam.prep || '').replace(/^من\s+/, '').replace(' إلى ', '–') || 'الآن'))} ${IC('clock', 13, 2, '#FF8A1F')}</b></div>
            <div class="pd-tile wide"><div class="pd-tile-top"><small>المتبقي</small>${b ? `<small class="warn">${b.left} من ${b.total}${b.unit ? ' ' + esc(b.unit) : ''}</small>` : '<small class="ok">متوفر</small>'}</div><div class="d1-bar-track"><i style="width:${b ? Math.round(b.left / b.total * 100) : 100}%"></i></div></div>
            <div class="pd-tile"><small>التسليم</small><b class="pd-deliv">${deliv ? 'توصيل أو استلام' : 'استلام من البيت'}</b></div>
          </div>
          ${optionPickerHtml(p, prodModal.sel, 'pickProdOpt')}
          ${occasionEnabled(fam, p) ? occasionBoxHtml() : ''}
          ${deliv ? `<div class="d1-modes" role="radiogroup" aria-label="طريقة الاستلام">
              <button class="mode-card ${prodModal.mode === 'pickup' ? 'active' : ''}" role="radio" aria-checked="${prodModal.mode === 'pickup'}" onclick="prodModal.mode='pickup'; renderProduct()">استلام من البيت</button>
              <button class="mode-card ${prodModal.mode === 'delivery' ? 'active' : ''}" role="radio" aria-checked="${prodModal.mode === 'delivery'}" onclick="prodModal.mode='delivery'; renderProduct()">${IC('truck', 16)} توصيل · ${fam.deliveryFee ? money(fam.deliveryFee) : 'مجاني'}</button>
            </div>
            ${prodModal.mode === 'delivery' ? `<input id="prod-addr" class="d1-input" type="text" maxlength="120" placeholder="عنوان التوصيل (الحي والشارع)" value="${esc(S.customer.address || '')}" oninput="S.customer.address=this.value; saveState()">` : ''}` : ''}
          <label class="d1-note">${IC('chat', 16)}<input id="prod-note" type="text" maxlength="140" placeholder="أضف ملاحظة: «بدون بصل مقلي»…" value="${esc(prodModal.note)}" oninput="prodModal.note=this.value"></label>
          <button id="prod-cta" class="pd-addcart" ${dis ? 'disabled' : ''} onclick="submitProduct()">${IC('cart', 17)} ${prodModal.editing ? 'تحديث الطلب في السلة' : 'أضف إلى سلة اليوم'} <small>(لطلب أكثر من منتج)</small></button>
          ${mine ? '' : `<button class="d1-link pd-chat msg-btn" onclick="chatAboutProduct('${fam.id}','${p.id}')">${IC('chat', 15)} مراسلة الأسرة عن هذا المنتج</button>`}
        </div>
        <div class="pd-bar">
          <div class="d1-stepper big"><button type="button" aria-label="زيادة" onclick="prodQty(1)">${IC('plus', 16, 2.4)}</button><b id="prod-qty" class="h" aria-live="polite">${prodModal.qty}</b><button type="button" aria-label="تقليل" onclick="prodQty(-1)">${IC('minus', 16, 2.4)}</button></div>
          <button id="prod-wa" class="d1-wa pd-wa" ${dis ? 'disabled' : ''} onclick="orderProductNow()"><span>${IC('wa', 22)} اطلب عبر واتساب</span><b class="h" id="prod-total"></b></button>
        </div>`;
      updateProdCta();
    }
    function prodUnitPrice() {
      const fam = getFam(prodModal.famId), p = fam?.products.find((x) => x.id === prodModal.pid);
      return p ? optPrice(p, prodModal.sel) : 0;
    }
    function updateProdCta() {
      const t = $('prod-total'); if (!t) return;
      $('prod-qty').textContent = prodModal.qty;
      t.innerHTML = moneyH(prodUnitPrice() * prodModal.qty);
    }
    function prodQty(d) { prodModal.qty = clamp(prodModal.qty + d, 1, 20); updateProdCta(); }
    function submitProduct() {
      const fam = getFam(prodModal.famId), p = fam?.products.find((x) => x.id === prodModal.pid);
      if (!p) return;
      const chk = checkSel(p, prodModal.sel);
      if (chk.problem) { showToast(chk.problem, 'err'); return; }
      if (famHasDelivery(fam)) { S.famModes[fam.id] = prodModal.mode; }
      if (prodModal.editing && prodModal.lid) {
        const ln = S.cart.find((i) => i.lid === prodModal.lid);
        if (ln) S.cart.splice(S.cart.indexOf(ln), 1);
      }
      if (addToCart(prodModal.famId, prodModal.pid, prodModal.qty, prodModal.note.trim(), prodModal.editing, chk.sel, occasionEnabled(fam, p) ? occClean(prodModal.occ) : null)) closeProduct();
    }
    function orderProductNow() {
      const fam = getFam(prodModal.famId), p = fam?.products.find((x) => x.id === prodModal.pid);
      if (!p) return;
      const chk = checkSel(p, prodModal.sel);
      if (chk.problem) { showToast(chk.problem, 'err'); return; }
      const bs = productBatchStory(fam, p.id);
      const o = quickStoryOrder(fam.id, p.id, prodModal.qty, prodModal.note, famHasDelivery(fam) ? prodModal.mode : 'pickup', $('prod-addr')?.value, bs ? storyRefText(bs) : '', chk.sel, occasionEnabled(fam, p) ? occClean(prodModal.occ) : null);
      if (!o) { const a = $('prod-addr'); if (a) a.focus(); return; }
      closeProduct();
      showToast(`أُرسل طلبك ${o.id} عبر واتساب ✓ — تابعه من «طلباتي»`);
    }
    function shareProduct(famId, pid) {
      const fam = getFam(famId), p = fam?.products.find((x) => x.id === pid);
      if (!p) return;
      const text = `${p.name} من ${fam.name} — ${money(fromPrice(p))} على أسر شات`;
      const url = location.href.split('#')[0];
      if (navigator.share) navigator.share({ title: p.name, text, url }).catch(() => {});
      else { try { navigator.clipboard.writeText(`${text}\n${url}`); showToast('تم نسخ رابط المنتج'); } catch (e) { showToast(text); } }
    }
    function openFamilyFromProduct() {
      const id = prodModal.famId;
      closeProduct();
      if (!($('family-modal').classList.contains('open') && famModal.id === id)) openFamily(id);
    }

    // ==================================================================
    //  سلة اليوم (d1-cart)
    // ==================================================================
    function cartFamStatus(fam) {
      const st = openStatus(fam);
      const up = liveStories(fam).map(storyReadyAt).filter((t) => t > Date.now()).sort((a, b) => a - b)[0];
      const deliv = famHasDelivery(fam) ? '' : ' · استلام فقط';
      if (!st.open) return `<small class="warn">● ${esc(st.label || 'مغلق الآن')} — طلب مسبق${deliv}</small>`;
      if (up) return `<small class="warn">● جاهز ${clockOf(up)}${deliv}</small>`;
      return `<small class="ok">● جاهز الآن${deliv}</small>`;
    }
    function renderCart() {
      const body = $('cart-body');
      if (!body) return;
      const bar = $('cart-bar');
      if (!S.cart.length) {
        body.innerHTML = `<div class="d1-empty big">${IC('cart', 30, 1.8)}<b>السلة فارغة حالياً</b><p>تصفّح جدول اليوم واختر من الدفعات الطازجة.</p>
          <button class="d1-btn navy" onclick="closeCartModal(); closeFamily(); switchTab('home'); setHomeSeg('near')">تصفّح جدول اليوم</button></div>`;
        if (bar) bar.hidden = true;
        return;
      }
      const T = computeTotals();
      const lines = cartLines();
      const unavail = lines.filter((l) => l.unavailable);
      const byFam = {};
      lines.forEach((l) => { (byFam[l.item.familyId] ||= []).push(l); });
      body.innerHTML = `
        <div class="ct-info">${IC('wa', 17, 1.9, '#128C4A')}<span>لكل أسرة طلب مستقل يُرسل لها في محادثة واتساب، وتؤكد معك الوقت والدفع.</span></div>
        ${Object.entries(byFam).map(([fid, ls]) => {
          const fam = ls[0].fam; const grp = T.groups.find((g) => g.fam.id === fid);
          const mode = fam ? groupMode(fam) : 'pickup';
          const hasDel = famHasDelivery(fam);
          const blocked = ls.some((l) => l.unavailable) || !grp || grp.minShort > 0;
          const n = ls.reduce((s, l) => s + 1, 0);
          return `<div class="cart-group ct-card" data-fam="${fid}">
            <div class="ct-head">${fam ? imgAvatar(fam, 'ct-av') : ''}<span class="ct-name"><b>${esc(fam ? fam.name : ls[0].item.familyName)}</b>${fam ? cartFamStatus(fam) : ''}</span>${n > 1 ? `<span class="ct-count">${n} منتجات</span>` : ''}</div>
            ${ls.map((l) => {
              const sub = l.item.optText || (l.prod ? optText(l.prod, l.item.opts) : '');
              return `<div class="cart-line ct-line" data-lid="${esc(l.item.lid || '')}">
                <button class="ct-thumb" onclick="${l.prod ? `openProduct('${l.item.familyId}','${l.item.productId}','${esc(l.item.lid || '')}')` : ''}" aria-label="تعديل ${esc(l.item.name)}">${l.fam && l.prod ? imgProd(l.fam, l.prod, '', '') : `<img src="${esc(artUrl(l.item.emoji || '🍽️', l.item.productId))}" alt="">`}</button>
                <div class="ct-txt"><b>${esc(l.item.name)}</b>${sub ? `<small class="ct-opts">${esc(sub)}</small>` : ''}${l.item.note ? `<small class="note">📝 ${esc(l.item.note)}</small>` : ''}${occRows(l.item.occ).map((r) => `<small class="occ-line">${r[0]} ${esc(r[1])}: ${esc(r[2])}</small>`).join('')}${l.unavailable ? `<small class="err-text">${esc(l.reason || 'غير متوفر حالياً')} — احذفه للمتابعة</small>` : ''}</div>
                <div class="d1-stepper stepper"><button aria-label="تقليل ${esc(l.item.name)}" onclick="changeCartLine('${esc(l.item.lid)}', -1)">${IC('minus', 13, 2.5)}</button><span class="q h">${l.item.qty}</span><button class="plus" aria-label="زيادة ${esc(l.item.name)}" onclick="changeCartLine('${esc(l.item.lid)}', 1)">${IC('plus', 13, 2.5)}</button></div>
                <b class="ct-price h">${l.unavailable ? '—' : Number((l.price * l.item.qty).toFixed(2))}</b>
              </div>`;
            }).join('')}
            ${hasDel ? `<div class="d1-modes" role="radiogroup" aria-label="طريقة الاستلام من ${esc(fam ? fam.name : '')}">
              <button class="mode-card ${mode === 'pickup' ? 'active' : ''}" role="radio" aria-checked="${mode === 'pickup'}" onclick="setFamMode('${fid}', 'pickup')">استلام من البيت</button>
              <button class="mode-card ${mode === 'delivery' ? 'active' : ''}" role="radio" aria-checked="${mode === 'delivery'}" onclick="setFamMode('${fid}', 'delivery')">${IC('truck', 16)} توصيل · ${grp && mode === 'delivery' && grp.delivery === 0 ? 'مجاني' : money(fam.deliveryFee || 0)}</button>
            </div>` : `<div class="ct-nodel">${IC('store', 15)} هذا المتجر لا يوفر التوصيل — الطلب استلام من البيت</div>`}
            ${grp && grp.minShort > 0 ? `<div class="err-text">الحد الأدنى للتوصيل ${money(grp.fam.minOrder)} — أضف ${money(grp.minShort)} أو اختر الاستلام.</div>` : ''}
            ${mode === 'delivery' ? `<input id="cart-addr-${fid}" class="d1-input cart-addr" type="text" maxlength="120" autocomplete="street-address" aria-label="عنوان التوصيل" placeholder="عنوان التوصيل: الحي، الشارع، رقم المبنى" value="${esc(S.customer.address || '')}" oninput="S.customer.address=this.value; saveState()">` : ''}
            ${grp ? famCouponHtml(fid, grp) : ''}
            ${grp ? `<div class="ct-sum"><span>المجموع${mode === 'delivery' ? (grp.delivery ? ` (شامل التوصيل ${money(grp.delivery)})` : ' (توصيل مجاني)') : ''}</span><b class="h">${moneyH(grp.total)}</b></div>` : ''}
            <button class="btn-wa d1-wa block" ${blocked ? 'disabled' : ''} onclick="sendStoreOrder('${fid}')">${IC('wa', 20)} أرسل الطلب لـ${esc(fam ? fam.name : '')}</button>
          </div>`;
        }).join('')}
        <div class="ct-card ct-extra">
          <div class="ct-extra-h">تفاصيل الطلب <small>(اختياري)</small></div>
          <input id="cart-name" class="d1-input" type="text" maxlength="30" autocomplete="name" aria-label="اسمك" placeholder="اسمك (يظهر للأسرة)" value="${esc(S.customer.name || '')}" oninput="S.customer.name=this.value; saveState()">
          <input id="cart-note" class="d1-input" type="text" maxlength="200" aria-label="ملاحظة على الطلب" placeholder="ملاحظة على الطلب: التسليم بعد المغرب…" value="${esc(S.orderNote || '')}" oninput="S.orderNote=this.value; saveState()">
        </div>
        ${unavail.length ? `<div class="err-text" style="text-align:center">احذف المنتجات غير المتوفرة لإتمام الطلب.</div>` : ''}`;
      const n = T.groups.length;
      if (bar) {
        bar.hidden = !n;
        $('cart-bar-label').textContent = `الإجمالي · ${n === 1 ? 'طلب واحد' : n === 2 ? 'طلبان' : n + ' طلبات'}`;
        $('cart-bar-total').innerHTML = moneyH(T.total);
        $('cart-send-all').innerHTML = `${n === 1 ? 'أرسل الطلب' : n === 2 ? 'أرسل الطلبين' : `أرسل الطلبات (${n})`} ${IC('left', 17, 2.6)}`;
      }
    }
    function famCouponHtml(fid, grp) {
      const c = grp.coupon, msg = couponMsgs[fid];
      if (c) {
        return `<div class="ct-coupon-on" data-coupon-fam="${fid}"><span class="ct-cp-chip">🎟️ <b dir="ltr">${esc(c.code)}</b> · ${esc(couponLabel(c))}</span><button class="d1-link" onclick="removeFamCoupon('${fid}')">إزالة</button></div>
          ${grp.couponError ? `<div class="err-text ct-cp-err">${esc(grp.couponError)}</div>` : `<div class="ct-lines"><div><span>المجموع قبل الخصم</span><span>${money(grp.subtotal)}</span></div>${grp.discount > 0 ? `<div class="disc"><span>خصم الكوبون (${esc(c.code)})</span><span>-${money(grp.discount)}</span></div>` : ''}${grp.freeBy === 'coupon' ? `<div class="disc"><span>توصيل مجاني بالكوبون</span><span>✓</span></div>` : ''}</div>`}`;
      }
      return `<div class="ct-coupon" data-coupon-fam="${fid}"><span class="ct-cp-q">عندك كوبون؟</span>
          <input id="cart-coupon-${fid}" class="d1-input cart-coupon-input" type="text" maxlength="20" aria-label="كود الكوبون لـ${esc(grp.fam.name)}" placeholder="اكتب الكود" style="text-transform:uppercase" onkeydown="if(event.key==='Enter'){event.preventDefault();applyFamCoupon('${fid}');}">
          <button class="d1-btn navy sm" onclick="applyFamCoupon('${fid}')">تطبيق</button></div>
        ${msg && !msg.ok ? `<div class="err-text ct-cp-err">${esc(msg.text)}</div>` : ''}`;
    }
    // «أرسل الطلبين»: يرسل أول طلب (المتصفح يسمح بفتح واتساب واحد لكل ضغطة) ويبقي الباقي جاهزاً
    function sendAllOrders() {
      const T = computeTotals();
      const g = T.groups.find((x) => !cartLines().some((l) => l.item.familyId === x.fam.id && l.unavailable) && x.minShort <= 0);
      if (!g) { showToast('راجع السلة: لا يوجد طلب جاهز للإرسال', 'err'); return; }
      const remaining = T.groups.length - 1;
      sendStoreOrder(g.fam.id, remaining > 0);
      if (remaining > 0) showToast(`أُرسل طلب ${g.fam.name} ✓ — اضغط مرة أخرى لإرسال ${remaining === 1 ? 'الطلب التالي' : 'الطلبات المتبقية'}`);
    }
    function changeCartLine(lid, delta) {
      const idx = S.cart.findIndex((i) => i.lid === lid);
      if (idx === -1) return;
      S.cart[idx].qty = clamp(S.cart[idx].qty + delta, 0, 20);
      if (S.cart[idx].qty <= 0) S.cart.splice(idx, 1);
      saveState(); updateCartUI(); if (famModal.id) renderFamily(true);
    }

    // ==================================================================
    //  «قصة جديدة» للتاجر (d1v2 add)
    // ==================================================================
    const AS = { image: '', video: '', productId: '', qty: 7, ready: '', showInTimeline: true, duration: 24, text: '', recent: [] };
    // زر الكاميرا في الشريط السفلي: للتاجر يفتح كاميرا الجهاز مباشرة، ولغيره يذهب إلى «حسابي» كما كان
    function navCameraTap() {
      if (!currentAccount) { openLiveCamera(); return; }
      const inp = $('nav-camera-input');
      if (!inp) { openLiveCamera(); return; }
      inp.value = '';
      inp.click();
    }
    function readFileAsDataUrl(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onerror = () => rej(new Error('read')); r.onload = () => res(String(r.result)); r.readAsDataURL(file); }); }
    function videoPoster(src) {
      return new Promise((resolve) => {
        const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
        let done = false;
        const finish = (val) => { if (done) return; done = true; resolve(val); };
        const grab = () => {
          try {
            const k = Math.min(1, 720 / Math.max(v.videoWidth || 1, v.videoHeight || 1));
            const c = document.createElement('canvas'); c.width = Math.max(1, Math.round((v.videoWidth || 1) * k)); c.height = Math.max(1, Math.round((v.videoHeight || 1) * k));
            c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); finish(c.toDataURL('image/jpeg', 0.76));
          } catch (e) { finish(''); }
        };
        v.onloadeddata = () => { if (v.currentTime < 0.05 && v.duration > 0.2) { try { v.currentTime = 0.1; return; } catch (e) {} } grab(); };
        v.onseeked = grab;
        v.onerror = () => finish('');
        setTimeout(() => finish(''), 6000);
        v.src = src;
      });
    }
    async function navCameraCaptured(e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file || !currentAccount) return;
      const isImg = file.type.startsWith('image/'), isVid = file.type.startsWith('video/');
      if (!isImg && !isVid) { showToast('اختر صورة أو فيديو', 'err'); return; }
      if (isVid && file.size > 15 * 1024 * 1024) { showToast('الفيديو كبير جداً — صوّر مقطعاً أقصر', 'err'); return; }
      let image = '', video = '';
      try {
        if (isImg) image = await fileToDataUrl(file, 900, 0.8);
        else { video = await readFileAsDataUrl(file); image = await videoPoster(video); }
      } catch (er) { showToast('تعذّرت قراءة الملف', 'err'); return; }
      openLiveCamera();
      AS.image = image; AS.video = video;
      renderAddStory();
    }
    function openLiveCamera() {
      if (typeof SV !== 'undefined' && SV.open) closeStoryViewer();
      if (!currentAccount) {
        switchTab('profile');
        showToast('سجّل متجرك مجاناً من «حسابي» لتنشر القصص وتبيع منها', 'err');
        return;
      }
      ensureAccountStoreFields(currentAccount);
      const prods = sortedProducts(currentAccount);
      const d = new Date(Date.now() + 30 * MIN); d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15 % 60);
      Object.assign(AS, { image: '', productId: prods[0]?.id || '', qty: 7, ready: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, showInTimeline: true, duration: 24, text: '', video: '' });
      AS.image = prods[0]?.image || '';
      renderAddStory();
      openModal('live-camera-modal', '#as-camera');
    }
    function closeLiveCamera() { closeModalEl('live-camera-modal'); }
    function asProduct() { return currentAccount ? currentAccount.products.find((p) => p.id === AS.productId) : null; }
    function asReadyTs() {
      if (!AS.ready) return Date.now();
      const [h, m] = AS.ready.split(':').map(Number);
      const d = new Date(); d.setHours(h || 0, m || 0, 0, 0);
      if (d.getTime() < Date.now() - 6 * 60 * MIN) d.setDate(d.getDate() + 1);
      return d.getTime();
    }
    function renderAddStory() {
      const a = currentAccount;
      if (!a) return;
      const fam = getFam(a.familyId) || { name: a.storeName, category: a.category, avatar: a.avatar, id: a.familyId };
      const prods = sortedProducts(a);
      const p = asProduct();
      const recent = [...new Set([...(a.stories || []).map((s) => s.media), ...prods.map((x) => x.image)].filter((x) => x && !String(x).startsWith('data:image/svg') && !String(x).startsWith('data:video')))].slice(0, 6);
      const ready = asReadyTs();
      const unit = (p && liveGroups(p)[0]?.name === 'حجم الوجبة') ? 'أنفار' : 'قطع';
      $('as-body').innerHTML = `
        <div class="as-top">
          <span class="as-store">${imgAvatar(fam, '')}${esc(a.storeName)}</span>
          <div class="as-title"><h2 class="h">قصة جديدة</h2><button class="d1-iconbtn" onclick="closeLiveCamera()" aria-label="إغلاق">${IC('x', 18, 2.3)}</button></div>
        </div>
        <div class="as-row1">
          <div class="as-preview">
            ${AS.video ? `<video class="as-preview-video" src="${esc(AS.video)}" ${AS.image ? `poster="${esc(AS.image)}"` : ''} controls playsinline muted loop autoplay preload="metadata"></video>` : AS.image ? `<img src="${esc(AS.image)}" alt="معاينة القصة">` : `<div class="as-preview-ph">${IC('camera', 30, 1.6)}</div>`}
            <i></i><span class="as-prev-tag">معاينة</span>
            <span class="as-prev-txt">${esc(AS.text || 'نص القصة')}<small>${p ? `${money(fromPrice(p))}${AS.qty ? ' · باقي ' + AS.qty : ''}` : ''}</small></span>
          </div>
          <div class="as-pick">
            <div class="as-lbl"><span>1</span><b class="h">اختر صورة القصة</b></div>
            <label id="as-camera" class="as-camera" tabindex="0">${IC('camera', 18)} التقط صورة<input type="file" accept="image/*" capture="environment" onchange="asPickFile(event)" hidden></label>
            <div class="as-recent-h">أو من صورك الأخيرة</div>
            <div class="as-recent">${recent.map((src, i) => `<button class="${src === AS.image ? 'on' : ''}" onclick="asSetImage(${i})" aria-label="صورة ${i + 1}"><img src="${esc(src)}" alt=""></button>`).join('')}
              <label class="as-gallery" aria-label="من المعرض">${IC('plus', 18, 2.4)}<input type="file" accept="image/*" onchange="asPickFile(event)" hidden></label></div>
          </div>
        </div>
        <label class="as-text">نص على القصة: <input id="snap-caption-input" type="text" maxlength="60" value="${esc(AS.text)}" placeholder="«طلع المندي 🔥»" oninput="AS.text=this.value; asUpdatePreview()">${IC('sparkle', 16, 1.9, '#FF8A1F')}</label>
        <div class="as-lbl"><span>2</span><b class="h">اربط القصة بمنتج</b></div>
        <div class="as-prods" id="sc-product">${prods.length ? prods.map((x) => `<button class="as-prod ${x.id === AS.productId ? 'on' : ''}" data-pid="${esc(x.id)}" onclick="asPickProduct('${esc(x.id)}')">${imgProd(fam, x, '', '')}<span><b>${esc(x.name)}${liveGroups(x)[0] ? ` <small>(${esc(liveGroups(x)[0].items.find((i) => i.enabled)?.label || '')})</small>` : ''}</b><i class="h">${moneyH(fromPrice(x))}</i></span><em>${x.id === AS.productId ? IC('check', 13, 3) : ''}</em></button>`).join('')
          : `<button class="as-prod" onclick="closeLiveCamera(); openProductForm()">أضف منتجاً أولاً</button>`}
          <button class="as-prod none ${!AS.productId ? 'on' : ''}" onclick="asPickProduct('')"><span><b>بدون منتج</b><i>قصة فقط</i></span><em>${!AS.productId ? IC('check', 13, 3) : ''}</em></button></div>
        <div class="as-row2">
          <div class="as-box"><small>الكمية المتوفرة</small><div class="as-qty"><button onclick="asQty(1)" aria-label="زيادة">${IC('plus', 16, 2.5)}</button><b class="h" id="as-qty">${AS.qty}<small> ${unit}</small></b><button class="light" onclick="asQty(-1)" aria-label="تقليل">${IC('minus', 16, 2.5)}</button></div></div>
          <label class="as-box"><small>وقت الجاهزية</small><div class="as-time"><b class="h">${esc(fmtClock(AS.ready).replace(/ (ص|م)$/, ''))}<small> ${fmtClock(AS.ready).slice(-1)}</small></b><span>${IC('clock', 17, 2.2)}</span><input id="as-ready" type="time" value="${esc(AS.ready)}" onchange="AS.ready=this.value; renderAddStory()" aria-label="وقت الجاهزية"></div></label>
        </div>
        <div class="as-settings">
          <div class="as-set"><div><b>أظهرها في جدول اليوم</b><small>${AS.showInTimeline ? `ستظهر ضمن «${ready <= Date.now() + 5 * MIN ? 'طازج الآن' : slotLabel(ready) + ' · ' + clockOf(ready)}»` : 'لن تظهر في الجدول — في القصص فقط'}</small></div>
            <button id="as-timeline" class="d1-switch" role="switch" aria-checked="${AS.showInTimeline}" aria-label="أظهرها في جدول اليوم" onclick="AS.showInTimeline=!AS.showInTimeline; renderAddStory()"><i></i></button></div>
          <div class="as-sep"></div>
          <div class="as-set"><div><b>مدة ظهور القصة</b><small>تختفي تلقائياً بعدها</small></div>
            <div class="as-dur" role="radiogroup" aria-label="مدة ظهور القصة">${[24, 48].map((h) => `<button role="radio" aria-checked="${AS.duration === h}" class="${AS.duration === h ? 'on' : ''}" onclick="AS.duration=${h}; renderAddStory()">${h} ساعة</button>`).join('')}</div></div>
        </div>
        ${myDraftsHtml()}`;
    }
    function asUpdatePreview() { const t = document.querySelector('.as-prev-txt'); if (t) t.firstChild.textContent = AS.text || 'نص القصة'; }
    async function asPickFile(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      AS.video = '';
      if (!file.type.startsWith('image/')) { showToast('اختر ملف صورة صالح', 'err'); return; }
      try { AS.image = await fileToDataUrl(file, 900, 0.8); renderAddStory(); } catch (er) { showToast('تعذّر قراءة الصورة', 'err'); }
    }
    function asSetImage(i) {
      const a = currentAccount; if (!a) return;
      const prods = sortedProducts(a);
      const recent = [...new Set([...(a.stories || []).map((s) => s.media), ...prods.map((x) => x.image)].filter((x) => x && !String(x).startsWith('data:image/svg') && !String(x).startsWith('data:video')))].slice(0, 6);
      AS.image = recent[i] || AS.image; AS.video = ''; renderAddStory();
    }
    function asPickProduct(pid) { AS.productId = pid; const p = asProduct(); if (p && !AS.image) AS.image = p.image || ''; renderAddStory(); }
    function asQty(d) { AS.qty = clamp((AS.qty || 0) + d, 0, 999); renderAddStory(); }
    async function publishCapturedStory(asDraft) {
      if (!currentAccount) { openLiveCamera(); return; }
      ensureAccountStoreFields(currentAccount);
      const btn = $('sc-publish'); if (btn) btn.disabled = true;
      try {
        const now = Date.now();
        let media = AS.image || '';
        if (media.startsWith('data:image/jpeg') || media.startsWith('data:image/png') || media.startsWith('data:image/webp')) media = await shrinkDataUrl(media, 720, 0.74);
        const p = asProduct();
        if (!media && !AS.text.trim()) { showToast('اختر صورة أو اكتب نصاً للقصة', 'err'); return; }
        const ready = asReadyTs();
        const st = {
          id: 'st-' + now, ts: now, media, emoji: p ? (p.emoji || CAT_EMOJI[currentAccount.category]) : CAT_EMOJI[currentAccount.category],
          bg: media ? null : BG_PRESETS[0], caption: p ? `${p.name} · ${money(fromPrice(p))}` : (AS.text.trim() || 'جديد من متجرنا ✨'),
          text: AS.text.trim(), textColor: '#FFFFFF', textBg: 'saffron', textY: 22, stickers: [],
          productId: p ? p.id : '', tag: null, views: 0, reacts: {},
          video: AS.video || '',
          qtyTotal: p && AS.qty > 0 ? AS.qty : null, qtyLeft: p && AS.qty > 0 ? AS.qty : null, qtyUnit: p && liveGroups(p)[0]?.name === 'حجم الوجبة' ? 'أنفار' : '',
          readyAt: ready > now + 5 * MIN ? ready : null, showInTimeline: AS.showInTimeline, status: asDraft ? 'draft' : 'published',
          expiresAt: now + AS.duration * 60 * MIN, durationH: AS.duration
        };
        currentAccount.stories = (currentAccount.stories || []).filter((s) => s.status === 'draft' || storyAlive(s));
        currentAccount.stories.unshift(st);
        currentAccount.stories = currentAccount.stories.slice(0, 14);
        if (!persistAccount()) { currentAccount.stories.shift(); return; }
        syncRegisteredFamilyToMap();
        if (asDraft) { renderAddStory(); showToast('حُفظت المسودة ✓ — تجدها أسفل الشاشة وفي «حسابي»'); return; }
        closeLiveCamera();
        if (typeof refreshAllViews === 'function') refreshAllViews();
        refreshStorySurfaces();
        switchTab('home'); setHomeSeg('near');
        showToast(`تم نشر قصتك ✓ — تظهر لمدة ${AS.duration} ساعة${AS.showInTimeline && p ? ' وفي جدول اليوم' : ''}`);
      } finally { if (btn) btn.disabled = false; }
    }
    function saveStoryDraft() { return publishCapturedStory(true); }
    function myDraftsHtml() {
      const ds = (currentAccount?.stories || []).filter((s) => s.status === 'draft');
      if (!ds.length) return '';
      return `<div class="as-drafts"><div class="as-recent-h">مسوداتك (${ds.length})</div>${ds.map((s) => `<div class="as-draft" data-story="${esc(s.id)}">
        ${s.media ? `<img src="${esc(s.media)}" alt="">` : '<span class="as-preview-ph sm"></span>'}<span class="grow"><b>${esc(s.text || s.caption || 'مسودة')}</b><small>${timeAgo(s.ts)}</small></span>
        <button class="d1-btn saffron sm" onclick="publishDraft('${esc(s.id)}')">نشر</button><button class="d1-iconbtn sm" onclick="deleteMyStory('${esc(s.id)}'); if($('live-camera-modal').classList.contains('open')) renderAddStory()" aria-label="حذف المسودة">${IC('trash', 15)}</button></div>`).join('')}</div>`;
    }
    function publishDraft(id) {
      const s = (currentAccount?.stories || []).find((x) => x.id === id);
      if (!s) return;
      const now = Date.now();
      Object.assign(s, { status: 'published', ts: now, expiresAt: now + (s.durationH || 24) * 60 * MIN, dirty: true });
      persistAccount(); syncRegisteredFamilyToMap();
      if (typeof refreshAllViews === 'function') refreshAllViews();
      refreshStorySurfaces();
      if ($('live-camera-modal').classList.contains('open')) renderAddStory();
      showToast('تم نشر المسودة ✓');
    }
    // تعديل الكمية المتبقية من «قصصي» (عند كل بيع عبر واتساب)
    function adjustStoryLeft(id, d) {
      const s = (currentAccount?.stories || []).find((x) => x.id === id);
      const b = batchOf(s);
      if (!b) return;
      s.qtyLeft = clamp(b.left + d, 0, b.total); s.dirty = true;
      persistAccount(); syncRegisteredFamilyToMap();
      if (typeof refreshAllViews === 'function') refreshAllViews();
    }

    // ==================================================================
    //  محرر خيارات المنتج (للتاجر) — قوالب جاهزة + خيارات مخصصة + تفعيل/تعطيل
    // ==================================================================
    let peOpts = [];
    const peUid = () => Math.random().toString(36).slice(2, 7);
    function peOptionsInit(p) { peOpts = JSON.parse(JSON.stringify(normOptions(p ? p.options : []))); renderPeOptions(); }
    function peBasePrice() { return Number($('pe-price')?.value) || 0; }
    function addPresetGroup(key) {
      const pr = OPTION_PRESETS.find((x) => x.key === key);
      if (!pr) return;
      if (peOpts.length >= 8) { showToast('الحد الأقصى 8 مجموعات خيارات', 'err'); return; }
      if (peOpts.some((g) => g.name === pr.name)) { showToast(`مجموعة «${pr.name}» مضافة مسبقاً`, 'err'); return; }
      const base = peBasePrice() || 20;
      const gid = 'g-' + key + '-' + peUid();
      peOpts.push({ id: gid, name: pr.name, type: pr.type, priceMode: pr.priceMode, enabled: true, required: pr.type === 'single',
        items: pr.items.map(([label, f], i) => ({ id: gid + '-' + (i + 1), label, price: pr.priceMode === 'set' ? Math.round(base * f) : f, enabled: true })) });
      renderPeOptions();
    }
    function addCustomGroup() {
      if (peOpts.length >= 8) { showToast('الحد الأقصى 8 مجموعات خيارات', 'err'); return; }
      const gid = 'g-c-' + peUid();
      peOpts.push({ id: gid, name: 'خيار جديد', type: 'single', priceMode: 'set', enabled: true, required: true, items: [{ id: gid + '-1', label: 'خيار 1', price: peBasePrice() || 0, enabled: true }] });
      renderPeOptions();
      setTimeout(() => { const el = document.querySelector(`[data-pe-group="${gid}"] .peo-gname`); if (el) { el.focus(); el.select(); } }, 30);
    }
    function peG(gid) { return peOpts.find((g) => g.id === gid); }
    function peSetGroup(gid, k, v) { const g = peG(gid); if (!g) return; g[k] = v; if (k === 'type') { g.priceMode = v === 'multi' ? 'add' : 'set'; g.required = v !== 'multi'; } if (k !== 'name') renderPeOptions(); }
    function peToggleGroup(gid) { const g = peG(gid); if (!g) return; g.enabled = !g.enabled; renderPeOptions(); }
    function peDelGroup(gid) { peOpts = peOpts.filter((g) => g.id !== gid); renderPeOptions(); }
    function peAddItem(gid) {
      const g = peG(gid); if (!g) return;
      if (g.items.length >= 12) { showToast('الحد الأقصى 12 خياراً في المجموعة', 'err'); return; }
      g.items.push({ id: gid + '-' + peUid(), label: '', price: g.priceMode === 'set' ? (peBasePrice() || 0) : 0, enabled: true });
      renderPeOptions();
      setTimeout(() => { const els = document.querySelectorAll(`[data-pe-group="${gid}"] .peo-label`); const el = els[els.length - 1]; if (el) el.focus(); }, 30);
    }
    function peSetItem(gid, iid, k, v) { const it = peG(gid)?.items.find((x) => x.id === iid); if (!it) return; it[k] = k === 'price' ? clamp(Number(v) || 0, 0, 100000) : v; }
    function peToggleItem(gid, iid) { const it = peG(gid)?.items.find((x) => x.id === iid); if (!it) return; it.enabled = !it.enabled; renderPeOptions(); }
    function peDelItem(gid, iid) { const g = peG(gid); if (!g) return; g.items = g.items.filter((x) => x.id !== iid); if (!g.items.length) peDelGroup(gid); else renderPeOptions(); }
    function renderPeOptions() {
      const box = $('pe-options');
      if (!box) return;
      box.innerHTML = `
        <div class="peo-head"><b>خيارات المنتج</b><small>أحجام وأعداد وإضافات بأسعارها — فعّل أو عطّل أي خيار متى شئت</small></div>
        <div class="peo-presets" role="group" aria-label="قوالب جاهزة">${OPTION_PRESETS.map((pr) => `<button type="button" class="peo-preset" data-preset="${pr.key}" onclick="addPresetGroup('${pr.key}')">${IC('plus', 13, 2.6)} ${esc(pr.name)}</button>`).join('')}
          <button type="button" class="peo-preset custom" onclick="addCustomGroup()">${IC('plus', 13, 2.6)} خيار مخصص</button></div>
        <div class="peo-occ"><span><b>🎂 خيارات المناسبة وعبارة الكيك</b><small>المشتري يختار المناسبة ويكتب الاسم والعبارة. تعمل تلقائياً لمنتجات الكيك في متاجر الحلويات — وتقدر تفعّلها أو تعطّلها لهذا المنتج</small></span><button type="button" id="peo-occ-sw" class="d1-switch sm" role="switch" aria-checked="${peOccEffective()}" aria-label="خيارات المناسبة" onclick="peOccToggle()"><i></i></button></div>
        ${peOpts.filter((g) => g.id !== OCC_GID).map((g) => `<div class="peo-group ${g.enabled ? '' : 'off'}" data-pe-group="${esc(g.id)}">
          <div class="peo-ghead">
            <input class="peo-gname" type="text" maxlength="30" value="${esc(g.name)}" aria-label="اسم المجموعة" oninput="peSetGroup('${esc(g.id)}','name',this.value)">
            <select class="peo-type" aria-label="نوع الاختيار" onchange="peSetGroup('${esc(g.id)}','type',this.value)"><option value="single" ${g.type === 'single' ? 'selected' : ''}>اختيار واحد · السعر للخيار</option><option value="multi" ${g.type === 'multi' ? 'selected' : ''}>إضافات متعددة · تُضاف للسعر</option></select>
            <button type="button" class="d1-switch sm peo-gtoggle" role="switch" aria-checked="${g.enabled}" aria-label="تفعيل مجموعة ${esc(g.name)}" onclick="peToggleGroup('${esc(g.id)}')"><i></i></button>
            <button type="button" class="d1-iconbtn sm" onclick="peDelGroup('${esc(g.id)}')" aria-label="حذف المجموعة">${IC('trash', 15)}</button>
          </div>
          ${g.enabled ? '' : '<div class="peo-note">المجموعة معطّلة — لن تظهر للمشتري</div>'}
          ${g.items.map((it) => `<div class="peo-item ${it.enabled ? '' : 'off'}" data-pe-item="${esc(it.id)}">
            <input class="peo-label" type="text" maxlength="30" value="${esc(it.label)}" placeholder="اسم الخيار" aria-label="اسم الخيار" oninput="peSetItem('${esc(g.id)}','${esc(it.id)}','label',this.value)">
            <label class="peo-price">${g.priceMode === 'add' ? '+' : ''}<input type="number" inputmode="decimal" min="0" max="100000" step="0.5" value="${it.price}" aria-label="سعر ${esc(it.label)}" oninput="peSetItem('${esc(g.id)}','${esc(it.id)}','price',this.value)"><small>ر.س</small></label>
            <button type="button" class="d1-switch sm peo-itoggle" role="switch" aria-checked="${it.enabled}" aria-label="${it.enabled ? 'متوفر' : 'غير متوفر'}: ${esc(it.label)}" onclick="peToggleItem('${esc(g.id)}','${esc(it.id)}')"><i></i></button>
            <button type="button" class="d1-iconbtn sm" onclick="peDelItem('${esc(g.id)}','${esc(it.id)}')" aria-label="حذف الخيار">${IC('x', 14, 2.2)}</button>
          </div>`).join('')}
          <button type="button" class="d1-link peo-additem" onclick="peAddItem('${esc(g.id)}')">${IC('plus', 13, 2.6)} أضف خياراً</button>
        </div>`).join('')}`;
    }
    function peCollectOptions() {
      return cleanOptionsForSave(peOpts.map((g) => ({ ...g, items: g.items.filter((it) => String(it.label).trim()).map((it) => ({ ...it, label: String(it.label).trim() })) })));
    }
    // تبديل سريع من قائمة منتجاتي
    function quickToggleOption(pid, gid, iid) {
      const p = currentAccount?.products.find((x) => x.id === pid);
      if (!p) return;
      p.options = normOptions(p.options);
      const g = p.options.find((x) => x.id === gid);
      if (!g) return;
      let msg;
      if (iid) { const it = g.items.find((x) => x.id === iid); if (!it) return; it.enabled = !it.enabled; msg = `«${it.label}» ${it.enabled ? 'متوفر الآن' : 'غير متوفر اليوم'}`; }
      else { g.enabled = !g.enabled; msg = `مجموعة «${g.name}» ${g.enabled ? 'مفعّلة' : 'معطّلة'}`; }
      persistAccount(); syncRegisteredFamilyToMap(); refreshAllViews(); updateCartUI();
      showToast(msg);
    }
    function myProdOptionsChipsHtml(p) {
      const gs = normOptions(p.options).filter((g) => g.id !== OCC_GID);
      const occOn = occasionEnabled(currentAccount ? getFam(currentAccount.familyId) : null, p), occShow = occOn || !!occMarker(p) || isCakeProduct(currentAccount ? getFam(currentAccount.familyId) : null, p);
      const occChip = occShow ? `<div class="mp-og ${occOn ? '' : 'off'}"><button class="mp-og-name" onclick="quickToggleOcc('${esc(p.id)}')" aria-pressed="${occOn}" title="تفعيل/تعطيل خيارات المناسبة">${occOn ? '●' : '○'} 🎂 خيارات المناسبة</button></div>` : '';
      if (!gs.length && !occChip) return '';
      return `<div class="mp-opts">${occChip}${gs.map((g) => `<div class="mp-og ${g.enabled ? '' : 'off'}"><button class="mp-og-name" onclick="quickToggleOption('${esc(p.id)}','${esc(g.id)}')" aria-pressed="${g.enabled}" title="تفعيل/تعطيل المجموعة">${g.enabled ? '●' : '○'} ${esc(g.name)}</button>${g.items.map((it) => `<button class="mp-chip ${it.enabled ? 'on' : 'off'}" data-opt="${esc(it.id)}" aria-pressed="${it.enabled}" onclick="quickToggleOption('${esc(p.id)}','${esc(g.id)}','${esc(it.id)}')">${esc(it.label)}</button>`).join('')}</div>`).join('')}</div>`;
    }

    // ---------- ملصق القصة/العارض ----------
    function storyAlive(s) { if (!s) return false; if (s.expiresAt) return s.expiresAt > Date.now(); return !s.ts || Date.now() - s.ts < STORY_TTL; }

    // تهيئة
    if (!['near', 'favs', 'orders'].includes(S.homeSeg)) S.homeSeg = 'near'; // «حجز مسبق» لم يعد له زر
