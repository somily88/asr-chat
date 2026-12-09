
    // ==================================================================
    //  الواجهة الهادئة: أيقونات، زر التصفية + ورقة الفلاتر، شرائح الفلاتر النشطة
    // ==================================================================
    const ICONS = {
      truck: '<svg class="ic-i" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
      store: '<svg class="ic-i" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>',
      chat: '<svg class="ic-i" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 21l1.9-5.1A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4z"/></svg>',
      x: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
      send: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true" style="transform:scaleX(-1)"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
      plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
      back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
      wa: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2z"/></svg>',
      search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
    };
    const DEFAULT_RADIUS = 5;

    function activeFilterCount() {
      return (activeCategory !== 'all' ? 1 : 0) + (searchRadiusKm !== DEFAULT_RADIUS ? 1 : 0) + (S.openOnly ? 1 : 0) + (S.deliveryOnly ? 1 : 0);
    }
    // شرائح صغيرة قابلة للإزالة تظهر فقط عند تفعيل الفلاتر (النطاق يظهر دائماً كملخص)
    function activeFilterChipsHtml() {
      const chips = [`<button class="af-chip" onclick="openFilters()" aria-label="تغيير النطاق">ضمن ${searchRadiusKm} كم${searchRadiusKm !== DEFAULT_RADIUS ? ` <span class="af-x" role="button" aria-label="إعادة النطاق" onclick="event.stopPropagation(); setSearchRadius(${DEFAULT_RADIUS})">${ICONS.x}</span>` : ''}</button>`];
      if (activeCategory !== 'all') chips.push(`<button class="af-chip" onclick="setCategoryFilter('all')" aria-label="إزالة فلتر ${esc(CAT_LABEL[activeCategory])}">${esc(CAT_LABEL[activeCategory])} ${ICONS.x}</button>`);
      if (S.openOnly) chips.push(`<button class="af-chip" onclick="toggleOpenOnly()" aria-label="إزالة فلتر مفتوح الآن">مفتوح الآن ${ICONS.x}</button>`);
      if (S.deliveryOnly) chips.push(`<button class="af-chip" onclick="toggleDeliveryOnly()" aria-label="إزالة فلتر التوصيل">يوصّل ${ICONS.x}</button>`);
      return `<span class="af-chips">${chips.join('')}</span>`;
    }

    function updateFilterUI() {
      const n = activeFilterCount();
      const b = $('filter-count');
      if (b) { b.textContent = n; b.hidden = n === 0; }
      const fb = $('filter-btn'); if (fb) fb.classList.toggle('has', n > 0);
      const row = $('map-chips-row');
      if (row) {
        const show = document.body.dataset.tab === 'map' && n > 0;
        row.innerHTML = show ? activeFilterChipsHtml() : '';
        row.hidden = !show;
      }
      if ($('filters-modal')?.classList.contains('open')) renderFiltersSheet();
    }

    function openFilters() { hideSuggest(); renderFiltersSheet(); openModal('filters-modal', '.fs-apply'); }
    function closeFilters() { closeModalEl('filters-modal'); }
    function renderFiltersSheet() {
      const sheet = $('filters-sheet');
      if (!sheet) return;
      const count = getFilteredFamilies({ noSort: true }).length;
      const cats = [['all', 'الكل'], ['food', 'أكلات بيتية'], ['sweets', 'حلويات وقهوة'], ['crafts', 'حِرف وتطريز']];
      sheet.innerHTML = `
        <div class="sheet-grip"></div>
        <div class="fs-head"><h3 class="fs-title">تصفية النتائج</h3><button class="link-btn" onclick="resetFiltersDefault()">إعادة ضبط</button></div>
        <div class="fs-sec"><div class="fs-label">الفئة</div>
          <div class="fs-chips">${cats.map(([k, l]) => `<button class="filter-chip fs-chip ${activeCategory === k ? 'active' : ''}" data-cat="${k}" aria-pressed="${activeCategory === k}" onclick="setCategoryFilter('${k}')">${l}</button>`).join('')}</div></div>
        <div class="fs-sec"><div class="fs-label">المسافة</div>
          <div class="fs-seg">${[2, 5, 10].map((km) => `<button class="radius-chip ${searchRadiusKm === km ? 'active' : ''}" data-km="${km}" aria-pressed="${searchRadiusKm === km}" onclick="setSearchRadius(${km})">${km} كم</button>`).join('')}</div></div>
        <div class="fs-sec"><div class="fs-label">الترتيب</div>
          <div class="fs-chips">${Object.entries(SORT_LABELS).map(([k, l]) => `<button class="sort-chip fs-chip ${S.sort === k ? 'active' : ''}" aria-pressed="${S.sort === k}" onclick="setSort('${k}')">${l}</button>`).join('')}</div></div>
        <div class="fs-sec"><div class="fs-label">أخرى</div>
          <div class="fs-toggle"><span>المفتوح الآن فقط</span><button class="switch" role="switch" id="fs-open" aria-checked="${!!S.openOnly}" aria-label="المفتوح الآن فقط" onclick="toggleOpenOnly()"></button></div>
          <div class="fs-toggle"><span>يوصل إلى موقعي</span><button class="switch" role="switch" id="fs-delivery" aria-checked="${!!S.deliveryOnly}" aria-label="يوصل إلى موقعي" onclick="toggleDeliveryOnly()"></button></div>
        </div>
        <div class="fs-cta"><button class="btn btn-yellow fs-apply" onclick="closeFilters()">عرض ${count} ${count > 2 && count <= 10 ? 'أسر' : 'أسرة'}</button><button class="btn btn-ghost fs-cancel" onclick="closeFilters()">إغلاق</button></div>`;
    }
    function resetFiltersDefault() {
      activeCategory = 'all'; S.openOnly = false; S.deliveryOnly = false; S.sort = 'nearest'; searchRadiusKm = DEFAULT_RADIUS;
      saveState(); drawCityMap(); refreshFamilyViews();
    }

    function locLineTap() {
      if (document.body.dataset.tab === 'map') resetMapCamera();
      else showToast(`نعرض الأسر القريبة من ${$('loc-label').textContent} ضمن ${searchRadiusKm} كم`);
    }
