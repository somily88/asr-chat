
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
