
    // ==================================================================
    //  النموذج: الأسر، التقييم، ساعات العمل، الفلاتر والفرز
    // ==================================================================
    let familiesData = seedFamilies();
    let currentAccount = null;
    const getFam = (id) => familiesData.find((f) => f.id === id);
    const getProd = (famId, pid) => getFam(famId)?.products.find((p) => p.id === pid);
    const isFollowed = (id) => S.follows.includes(id);
    const followersCount = (fam) => (Number(fam.followers) || 0) + (isFollowed(fam.id) ? 1 : 0);
    const followersLabel = (fam) => { const n = followersCount(fam); return `${n} ${n >= 3 && n <= 10 ? 'متابعين' : 'متابع'}`; };
    const favKey = (famId, pid) => `${famId}|${pid}`;
    const isFav = (famId, pid) => S.favorites.includes(favKey(famId, pid));
    const tierOf = (fam) => SUBSCRIPTION_TIERS[fam.tierId || 'free'] || SUBSCRIPTION_TIERS.free;
    const sortedProducts = (fam) => [...(fam.products || [])].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    const availableProducts = (fam) => sortedProducts(fam).filter((p) => p.available !== false);

    function famReviews(fam) { return [...(S.reviews[fam.id] || []), ...(fam.seedReviews || [])].sort((a, b) => b.ts - a.ts); }
    function famRating(fam) {
      const own = S.reviews[fam.id] || [];
      const b = fam.ratingBase || { avg: 0, n: 0 };
      const n = b.n + own.length;
      const sum = b.avg * b.n + own.reduce((s, r) => s + r.stars, 0);
      return { avg: n ? sum / n : 0, n };
    }
    const starsText = (avg) => { const r = clamp(Math.round(avg), 0, 5); return '★'.repeat(r) + '☆'.repeat(5 - r); };

    function openStatus(fam) {
      if (fam.paused) return { open: false, label: 'متوقفة مؤقتاً', paused: true };
      const h = fam.hours;
      if (!h) return { open: true, label: 'مفتوح' };
      const d = new Date();
      const now = d.getHours() * 60 + d.getMinutes();
      const o = toMin(h.open), c = toMin(h.close);
      const open = (c <= o) ? (now >= o || now < c) : (now >= o && now < c);
      return open ? { open: true, label: `مفتوح حتى ${fmtClock(h.close)}` } : { open: false, label: `مغلق • يفتح ${fmtClock(h.open)}` };
    }
    const openBadge = (fam) => { const s = openStatus(fam); return `<span class="open-badge ${s.open ? 'on' : 'off'}">${esc(s.label)}</span>`; };
    const minPrice = (fam) => { const a = availableProducts(fam); return a.length ? Math.min(...a.map((p) => p.price)) : Infinity; };

    // ---------- الفلاتر / البحث / الفرز ----------
    let activeCategory = 'all';
    let searchRadiusKm = 5;
    let searchQuery = '';

    function famMatchesQuery(f, q) {
      if (!q) return true;
      const hay = normAr([f.name, f.subtitle, f.district, CAT_LABEL[f.category], f.bio].join(' '));
      return hay.includes(q) || f.products.some((p) => normAr(p.name + ' ' + (p.desc || '')).includes(q));
    }
    function getFilteredFamilies(opts = {}) {
      const q = normAr(searchQuery);
      const list = familiesData.filter((f) => {
        const matchCat = activeCategory === 'all' || f.category === activeCategory;
        const matchRadius = f.distanceKm <= searchRadiusKm;
        const matchOpen = !S.openOnly || openStatus(f).open;
        const matchDelivery = !S.deliveryOnly || f.offersDelivery !== false;
        return matchCat && matchRadius && matchOpen && matchDelivery && famMatchesQuery(f, q);
      });
      if (opts.noSort) return list;
      const by = {
        nearest: (a, b) => a.distanceKm - b.distanceKm,
        rating: (a, b) => famRating(b).avg - famRating(a).avg || famRating(b).n - famRating(a).n,
        price: (a, b) => minPrice(a) - minPrice(b)
      }[S.sort] || ((a, b) => a.distanceKm - b.distanceKm);
      return list.sort(by);
    }
    function matchProducts(limit = 6) {
      const q = normAr(searchQuery);
      if (!q) return [];
      const out = [];
      familiesData.forEach((f) => f.products.forEach((p) => { if (normAr(p.name + ' ' + (p.desc || '')).includes(q)) out.push({ fam: f, p }); }));
      return out.slice(0, limit);
    }

    function setCategoryFilter(cat) {
      activeCategory = cat;
      document.querySelectorAll('.filter-chip[data-cat]').forEach((btn) => btn.classList.toggle('active', btn.dataset.cat === cat));
      document.querySelectorAll('.filter-chip[data-cat]').forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.cat === cat));
      refreshFamilyViews();
    }
    function setSearchRadius(km) {
      searchRadiusKm = km;
      document.querySelectorAll('.radius-chip').forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.km) === km));
      document.querySelectorAll('.radius-chip').forEach((btn) => btn.setAttribute('aria-pressed', Number(btn.dataset.km) === km));
      drawCityMap();
      refreshFamilyViews();
      if (!$('filters-modal').classList.contains('open')) showToast(`عرض الأسر ضمن نطاق ${km} كم`);
    }
    function setSort(s) { S.sort = s; sortMenuOpen = false; saveState(); refreshFamilyViews(); }
    function toggleOpenOnly() { S.openOnly = !S.openOnly; saveState(); refreshFamilyViews(); }
    function toggleDeliveryOnly() { S.deliveryOnly = !S.deliveryOnly; saveState(); refreshFamilyViews(); }
    function resetFilters() {
      searchQuery = ''; $('search-input').value = ''; $('search-clear').hidden = true; hideSuggest();
      activeCategory = 'all'; S.openOnly = false; S.deliveryOnly = false; searchRadiusKm = 10;
      document.querySelectorAll('.filter-chip[data-cat]').forEach((b) => b.classList.toggle('active', b.dataset.cat === 'all'));
      document.querySelectorAll('.radius-chip').forEach((b) => b.classList.toggle('active', Number(b.dataset.km) === 10));
      saveState(); drawCityMap(); refreshFamilyViews();
    }
    function refreshFamilyViews() {
      updateFilterUI();
      syncMapPinsAndCards();
      if (S.homeSeg === 'near' || $('view-home').classList.contains('active')) renderHomePanel();
      renderStoriesRail();
    }

    // ---------- البحث + الاقتراحات ----------
    function handleSearch(val) {
      searchQuery = val;
      $('search-clear').hidden = !val;
      refreshFamilyViews();
      renderSuggest();
    }
    function clearSearch() { $('search-input').value = ''; handleSearch(''); hideSuggest(); $('search-input').focus(); }
    function hideSuggest() { const s = $('search-suggest'); if (s) s.hidden = true; }
    function renderSuggest() {
      const box = $('search-suggest');
      const q = normAr(searchQuery);
      if (!q) { box.hidden = true; return; }
      const fams = familiesData.filter((f) => normAr([f.name, f.subtitle, f.district].join(' ')).includes(q)).slice(0, 4);
      const prods = matchProducts(5);
      if (!fams.length && !prods.length) {
        box.innerHTML = `<div class="empty-state" style="padding:14px;"><span class="ic">🔍</span><b>ما لقينا نتائج لـ «${esc(searchQuery.trim())}»</b><p>جرّب كلمة أبسط مثل: كبسة، قهوة، سدو</p></div>`;
        box.hidden = false; return;
      }
      box.innerHTML =
        (fams.length ? `<div class="sg-title">الأسر</div>` + fams.map((f) => `
          <button class="sg-item" role="option" onclick="pickSuggest('${f.id}')">
            ${imgAvatar(f, 'avatar-md', 'style="width:30px;height:30px;"')}
            <div class="grow"><div class="sg-name ell">${esc(f.name)}</div><div class="sg-sub">${esc(f.subtitle)} • ${f.distanceKm} كم</div></div>
            ${openBadge(f)}
          </button>`).join('') : '') +
        (prods.length ? `<div class="sg-title">المنتجات</div>` + prods.map(({ fam, p }) => `
          <button class="sg-item" role="option" onclick="pickSuggest('${fam.id}','${p.id}')">
            ${imgProd(fam, p)}
            <div class="grow"><div class="sg-name ell">${esc(p.name)}</div><div class="sg-sub">${esc(fam.name)} • ${money(p.price)}</div></div>
          </button>`).join('') : '') +
        `<button class="sg-more" onclick="searchSubmit(true)">عرض كل النتائج ←</button>`;
      box.hidden = false;
    }
    function pickSuggest(famId, pid) {
      hideSuggest();
      if (pid) openProduct(famId, pid); else openFamily(famId);
    }
    function searchSubmit(forceHome) {
      hideSuggest();
      $('search-input').blur();
      const tab = document.querySelector('.nav-tab.active')?.dataset.tab;
      if (forceHome || (tab !== 'map' && tab !== 'home')) { S.homeSeg = 'near'; switchTab('home'); }
    }
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.search-row')) hideSuggest();
    });

    // ---------- حساب المشاهدات / متابعة / مفضلة ----------
    function toggleFollowFamily(familyId) {
      const fam = getFam(familyId);
      if (!fam) return;
      const i = S.follows.indexOf(familyId);
      if (i >= 0) S.follows.splice(i, 1); else S.follows.push(familyId);
      saveState();
      if (typeof cloudFollowChanged === 'function') cloudFollowChanged(familyId, i < 0);
      showToast(isFollowed(familyId) ? `تمت متابعة ${fam.name}` : `تم إلغاء متابعة ${fam.name}`);
      syncMapPinsAndCards(); renderHomePanel(); renderProfileView();
      if (famModal.id === familyId) renderFamily();
      if (SV.open && SV.famId === familyId) updateStoryFollowBtn();
      renderStoriesRail(); renderHomePanel();
    }
    function toggleFav(famId, pid, ev) {
      if (ev) ev.stopPropagation();
      const k = favKey(famId, pid);
      const i = S.favorites.indexOf(k);
      if (i >= 0) S.favorites.splice(i, 1); else S.favorites.push(k);
      saveState();
      showToast(i >= 0 ? 'أُزيل من المفضلة' : 'أُضيف إلى المفضلة ♥');
      if (famModal.id) renderFamily(true);
      if (prodModal.pid === pid) renderProduct(true);
      renderHomePanel();
    }
