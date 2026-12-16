
    // ==================================================================
    //  السلة، الكوبونات، الطلب (تطبيق / واتساب)، تتبع الطلبات، الإشعارات
    // ==================================================================

    const newLid = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    function addToCart(familyId, productId, qty = 1, note = '', replace = false, opts, occ) {
      const fam = getFam(familyId), prod = fam?.products.find((p) => p.id === productId);
      if (!fam || !prod) return false;
      if (fam.paused) { showToast('هذه الأسرة لا تستقبل طلبات حالياً', 'err'); return false; }
      if (prod.available === false) { showToast('هذا المنتج غير متوفر حالياً', 'err'); return false; }
      const chk = checkSel(prod, opts || defaultSel(prod));
      if (chk.problem) { showToast(chk.problem, 'err'); return false; }
      const occN = typeof occClean === 'function' ? occClean(occ) : null;
      const sel = chk.sel, key = optKeyOf(sel) + (occN ? '#' + occSig(occN) : ''), txt = optText(prod, sel), price = optPrice(prod, sel);
      const ex = S.cart.find((i) => i.productId === productId && i.familyId === familyId && (i.optKey || '') === key);
      if (ex) {
        ex.qty = clamp(replace ? qty : ex.qty + qty, 1, 20);
        if (replace || note) ex.note = note;
        Object.assign(ex, { name: prod.name, price, image: prod.image || '', emoji: prod.emoji || '', opts: sel, optKey: key, optText: txt, occ: occN, lid: ex.lid || newLid() });
      } else {
        S.cart.push({ lid: newLid(), familyId, familyName: fam.name, productId, name: prod.name, price, image: prod.image || '', emoji: prod.emoji || '', qty: clamp(qty, 1, 20), note: note || '', opts: sel, optKey: key, optText: txt, occ: occN });
      }
      saveState(); updateCartUI();
      const st = openStatus(fam);
      const nm = txt ? `${prod.name} (${txt})` : prod.name;
      showToast(st.open ? `أُضيف "${nm}" إلى السلة` : `أُضيف "${nm}" — الأسرة مغلقة الآن (طلب مسبق)`);
      return true;
    }

    function cartLines() {
      return S.cart.map((item) => {
        if (!item.lid) item.lid = newLid();
        const fam = getFam(item.familyId), prod = fam?.products.find((p) => p.id === item.productId);
        let unavailable = !fam || !prod || prod.available === false || fam.paused, reason = '';
        let price = item.price;
        if (prod && !unavailable) {
          const chk = checkSel(prod, item.opts || defaultSel(prod));
          if (chk.problem) { unavailable = true; reason = chk.problem; }
          price = optPrice(prod, item.opts ? chk.sel : defaultSel(prod));
          item.optText = optText(prod, item.opts || {});
        }
        return { item, fam, prod, unavailable, reason, price };
      });
    }

    function changeCartQty(productId, delta, familyId) {
      const idx = S.cart.findIndex((i) => i.productId === productId && (!familyId || i.familyId === familyId));
      if (idx === -1) return;
      S.cart[idx].qty = clamp(S.cart[idx].qty + delta, 0, 20);
      if (S.cart[idx].qty <= 0) S.cart.splice(idx, 1);
      saveState(); updateCartUI(); if (famModal.id) renderFamily(true);
    }
    function removeCartLine(productId, familyId) {
      const i = S.cart.findIndex((x) => x.productId === productId && x.familyId === familyId);
      if (i >= 0) S.cart.splice(i, 1);
      saveState(); updateCartUI(); if (famModal.id) renderFamily(true);
    }
    function clearCart() {
      askConfirm('سيتم حذف جميع المنتجات من السلة.', 'إفراغ السلة').then((ok) => {
        if (!ok) return;
        S.cart = []; S.famCoupons = {}; saveState(); updateCartUI(); if (famModal.id) renderFamily(true);
      });
    }

    // ---------- الكوبونات (لكل أسرة) ----------
    // S.famCoupons[famId] = { code, kind: 'percent'|'fixed'|'freeShip', value, minOrder, scope: 'store'|'global', label }
    const couponMsgs = {};
    function couponDiscount(c, sub) {
      if (!c) return 0;
      if (c.kind === 'percent') return Math.round((sub * (Number(c.value) || 0)) / 100 * 100) / 100;
      if (c.kind === 'fixed') return Math.min(Number(c.value) || 0, sub);
      return 0;
    }
    const couponLabel = (c) => c.kind === 'percent' ? `خصم ${Number(c.value)}%` : c.kind === 'fixed' ? `خصم ${money(c.value)}` : 'توصيل مجاني';
    // التحقق المحلي (وضع بدون خادم): نفس رسائل validate_coupon
    function validateCouponLocal(fam, code, subtotal) {
      const acc = (accounts || []).find((a) => a.familyId === fam.id);
      const enabled = acc ? acc.couponsEnabled !== false : true;
      const list = acc ? normStoreCoupons(acc.coupons) : (fam.coupons || []).map((c, i) => ({ id: 'seed-' + i, code: c.code, kind: 'percent', value: c.pct, active: true, uses: 0 }));
      const c = list.find((x) => String(x.code).toUpperCase() === code);
      if (!c) return { ok: false, error: 'الكود غير صحيح لهذا المتجر' };
      if (!enabled) return { ok: false, error: 'الكوبونات متوقفة لدى هذا المتجر حالياً' };
      if (!c.active) return { ok: false, error: 'هذا الكوبون متوقف حالياً' };
      if (c.expiresAt && Date.parse(c.expiresAt) < Date.now()) return { ok: false, error: 'انتهت صلاحية هذا الكوبون' };
      if (c.maxUses && (c.uses || 0) >= c.maxUses) return { ok: false, error: 'نفدت مرات استخدام هذا الكوبون' };
      if (c.minOrder && subtotal < c.minOrder) return { ok: false, error: `الحد الأدنى للطلب ${money(c.minOrder)} لاستخدام هذا الكوبون` };
      return { ok: true, code: c.code, kind: c.kind, value: c.value, min_order: c.minOrder || 0, discount: couponDiscount({ kind: c.kind, value: c.value }, subtotal) };
    }
    async function applyFamCoupon(famId, codeArg) {
      const fam = getFam(famId);
      if (!fam) return;
      const input = $('cart-coupon-' + famId);
      const code = String(codeArg ?? (input ? input.value : '')).trim().toUpperCase().replace(/\s+/g, '');
      if (!code) { couponMsgs[famId] = { ok: false, text: 'اكتب كود الكوبون أولاً' }; renderCart(); return; }
      const sub = cartLines().filter((l) => l.item.familyId === famId && !l.unavailable).reduce((n, l) => n + l.price * l.item.qty, 0);
      let res;
      const g = GLOBAL_COUPONS[code];
      if (g) {
        if (g.firstOnly && S.orders.some((o) => o.status !== 'cancelled')) res = { ok: false, error: 'كود الترحيب صالح لأول طلب فقط' };
        else res = { ok: true, code, kind: g.freeShip ? 'freeShip' : 'percent', value: g.pct || 0, min_order: 0, scope: 'global' };
      } else if (fam.cloud && typeof cloudAvailable === 'function' && cloudAvailable()) {
        try {
          const { data, error } = await sb.rpc('validate_coupon', { p_store_id: famId, p_code: code, p_subtotal: sub });
          res = error ? { ok: false, error: 'تعذّر التحقق من الكوبون — حاول مرة أخرى' } : (data || { ok: false, error: 'الكود غير صحيح لهذا المتجر' });
        } catch (e) { res = { ok: false, error: 'تعذّر التحقق من الكوبون — تحقق من الاتصال' }; }
      } else res = validateCouponLocal(fam, code, sub);
      if (res.ok) {
        S.famCoupons[famId] = { code: res.code || code, kind: res.kind, value: Number(res.value) || 0, minOrder: Number(res.min_order) || 0, scope: res.scope || 'store' };
        couponMsgs[famId] = { ok: true, text: `تم تطبيق ${couponLabel(S.famCoupons[famId])}` };
        showToast(`تم تطبيق كوبون ${code} ✓`);
      } else { delete S.famCoupons[famId]; couponMsgs[famId] = { ok: false, text: res.error || 'الكود غير صحيح' }; }
      saveState(); renderCart();
    }
    function removeFamCoupon(famId) { delete S.famCoupons[famId]; delete couponMsgs[famId]; saveState(); renderCart(); }
    // توافق مع الواجهات القديمة
    function applyCartCouponCode(code) { const f = S.cart[0]?.familyId; if (f) applyFamCoupon(f, code); }
    function removeCoupon() { Object.keys(S.famCoupons).forEach((k) => delete S.famCoupons[k]); saveState(); renderCart(); }

    function computeTotals() {
      S.famCoupons ||= {};
      const lines = cartLines().filter((l) => !l.unavailable);
      const groups = {};
      lines.forEach((l) => {
        const g = (groups[l.fam.id] ||= { fam: l.fam, lines: [], subtotal: 0 });
        g.lines.push(l); g.subtotal += l.price * l.item.qty;
      });
      const list = Object.values(groups);
      list.forEach((g) => {
        g.subtotal = Math.round(g.subtotal * 100) / 100;
        const c = S.famCoupons[g.fam.id] || null;
        g.coupon = c; g.couponError = '';
        if (c && c.minOrder && g.subtotal < c.minOrder) { g.couponError = `الحد الأدنى للطلب ${money(c.minOrder)} لاستخدام الكوبون`; g.discount = 0; }
        else g.discount = couponDiscount(c, g.subtotal);
        const afterDisc = g.subtotal - g.discount;
        const baseFee = g.fam.deliveryFee || 0;
        g.freeBy = null;
        g.mode = groupMode(g.fam);
        if (g.mode === 'delivery') {
          if (c && c.kind === 'freeShip') { g.delivery = 0; g.freeBy = 'coupon'; }
          else if (g.fam.freeFrom && afterDisc >= g.fam.freeFrom) { g.delivery = 0; g.freeBy = 'threshold'; }
          else g.delivery = baseFee;
        } else g.delivery = 0;
        g.minShort = g.mode === 'delivery' && g.fam.minOrder && g.subtotal < g.fam.minOrder ? g.fam.minOrder - g.subtotal : 0;
        g.total = Math.round((afterDisc + g.delivery) * 100) / 100;
      });
      return {
        groups: list, coupon: null,
        subtotal: list.reduce((s, g) => s + g.subtotal, 0), discount: list.reduce((s, g) => s + g.discount, 0),
        delivery: list.reduce((s, g) => s + g.delivery, 0), total: Math.round(list.reduce((s, g) => s + g.total, 0) * 100) / 100
      };
    }

    // ---------- واجهة السلة ----------
    function updateCartUI() {
      const count = S.cart.reduce((s, i) => s + i.qty, 0);
      const topBadge = $('top-cart-badge');
      if (topBadge) { topBadge.textContent = count; topBadge.style.display = count > 0 ? 'flex' : 'none'; topBadge.hidden = count === 0; }
      const cartBtn = $('hdr-cart-btn'); if (cartBtn) cartBtn.setAttribute('aria-label', count > 0 ? `السلة (${count})` : 'السلة');
      $('notif-cart-count').textContent = count;
      updateNavBadge();
      if ($('cart-modal').classList.contains('open')) renderCart();
    }

    function openCartModal() {
      renderCart();
      openModal('cart-modal', '.x-btn');
    }
    function closeCartModal() { closeModalEl('cart-modal'); }
    const famHasDelivery = (fam) => !!fam && fam.offersDelivery !== false;
    function groupMode(fam) {
      if (!famHasDelivery(fam)) return 'pickup';
      return S.famModes && S.famModes[fam.id] === 'pickup' ? 'pickup' : 'delivery';
    }
    function setFamMode(famId, m) {
      const fam = getFam(famId);
      if (m === 'delivery' && !famHasDelivery(fam)) { showToast('هذا المتجر لا يوفر التوصيل', 'err'); return; }
      S.famModes[famId] = m === 'pickup' ? 'pickup' : 'delivery';
      saveState(); renderCart();
    }

    // ---------- رسالة واتساب ----------
    function buildOrderMsg(o) {
      const lines = o.items.map((i) => `• ${i.name}${i.optText ? ` (${i.optText})` : ''} × ${i.qty} = ${money(i.price * i.qty)}${i.note ? `\n   ↳ ملاحظة: ${i.note}` : ''}${i.occ && occRows(i.occ).length ? '\n' + occMsgLines(i.occ) : ''}`).join('\n');
      const parts = [
        `السلام عليكم ورحمة الله 🌷`,
        `${o.customerName ? `أنا ${o.customerName}، ` : ''}لدي طلب جديد عبر تطبيق *أسر شات* (رقم الطلب ${o.id}):`,
        '', lines, '',
        `المجموع الفرعي: ${money(o.subtotal)}`
      ];
      if (o.coupon && o.discount > 0) parts.push(`🎟️ كوبون ${o.coupon}: -${money(o.discount)}`);
      else if (o.coupon) parts.push(`🎟️ كوبون ${o.coupon}: توصيل مجاني`);
      parts.push(o.mode === 'delivery' ? `التوصيل: ${o.delivery === 0 ? 'مجاني' : money(o.delivery)}` : 'الاستلام: من الأسرة (بدون رسوم)');
      parts.push(`*الإجمالي: ${money(o.total)}*`);
      parts.push(o.mode === 'delivery' ? `📍 العنوان: ${o.address}` : `🏠 طريقة الاستلام: من مقر الأسرة`);
      if (o.note) parts.push(`📝 ملاحظة الطلب: ${o.note}`);
      parts.push('', 'شكراً لكم 🙏');
      return parts.join('\n');
    }

    // ---------- إتمام الطلب ----------
    async function sendStoreOrder(famId, keepOpen) {
      const T = computeTotals();
      const g = T.groups.find((x) => x.fam.id === famId);
      if (!g) {
        if (S.cart.some((i) => i.familyId === famId)) showToast('احذف المنتجات غير المتوفرة أولاً', 'err');
        return;
      }
      if (cartLines().some((l) => l.item.familyId === famId && l.unavailable)) { showToast('احذف المنتجات غير المتوفرة أولاً', 'err'); return; }
      if (g.minShort > 0) { showToast('لم يبلغ الطلب الحد الأدنى للتوصيل', 'err'); return; }
      if (g.mode === 'delivery' && String(S.customer.address || '').trim().length < 5) {
        showToast('أدخل عنوان التوصيل (الحي والشارع)', 'err');
        const a = document.querySelector('[id^="cart-addr"]'); if (a) { a.focus(); a.scrollIntoView({ block: 'center' }); }
        return;
      }
      const now = Date.now();
      const useCoupon = g.coupon && !g.couponError && (g.discount > 0 || g.freeBy === 'coupon');
      const o = {
        id: newOrderId(), famId: g.fam.id, famName: g.fam.name, famPhone: g.fam.phone || '',
        items: g.lines.map((l) => ({ productId: l.item.productId, name: l.item.name, optText: l.item.optText || '', opts: l.item.opts || {}, price: l.price, qty: l.item.qty, note: l.item.note || '', occ: l.item.occ || null, image: l.prod?.image || '', emoji: l.prod?.emoji || '' })),
        subtotal: g.subtotal, discount: useCoupon ? g.discount : 0, delivery: g.delivery, total: g.total,
        coupon: useCoupon ? g.coupon.code : '',
        mode: g.mode, address: g.mode === 'delivery' ? String(S.customer.address).trim() : '', customerName: (S.customer.name || '').trim(),
        note: (S.orderNote || '').trim(), status: 'new', createdAt: now, history: [{ s: 'new', ts: now }], manual: false, via: 'whatsapp'
      };
      const url = () => waLink(o.famPhone, buildOrderMsg(o));
      // كوبون متجر: يُحتسب الاستخدام عند الإرسال (مع فرض الحد الأقصى) قبل فتح واتساب
      if (useCoupon && g.coupon.scope === 'store') {
        let red;
        if (g.fam.cloud && typeof cloudAvailable === 'function' && cloudAvailable()) {
          const w = window.open('', '_blank');
          try {
            const { data, error } = await sb.rpc('redeem_coupon', { p_store_id: g.fam.id, p_code: g.coupon.code, p_subtotal: g.subtotal });
            red = error ? { ok: false, error: 'تعذّر تأكيد الكوبون — حاول مرة أخرى' } : data;
          } catch (e) { red = { ok: false, error: 'تعذّر تأكيد الكوبون — تحقق من الاتصال' }; }
          if (!red || !red.ok) { try { w && w.close(); } catch (e) {} }
          else if (w) { try { w.location.href = url(); } catch (e) { window.open(url(), '_blank', 'noopener'); } }
          else window.open(url(), '_blank', 'noopener');
        } else {
          red = validateCouponLocal(g.fam, g.coupon.code, g.subtotal);
          if (red.ok) {
            const acc = (accounts || []).find((a) => a.familyId === g.fam.id);
            const c = acc && normStoreCoupons(acc.coupons).find((x) => x.code.toUpperCase() === g.coupon.code.toUpperCase());
            if (acc && c) { acc.coupons = normStoreCoupons(acc.coupons).map((x) => (x.id === c.id ? { ...x, uses: (x.uses || 0) + 1 } : x)); if (currentAccount && currentAccount.familyId === acc.familyId) currentAccount.coupons = acc.coupons; lsSet(KEY_ACCOUNTS, accounts); }
            window.open(url(), '_blank', 'noopener');
          }
        }
        if (!red || !red.ok) {
          delete S.famCoupons[famId]; couponMsgs[famId] = { ok: false, text: (red && red.error) || 'تعذّر تطبيق الكوبون' };
          S.orderSeq = Math.max(0, (S.orderSeq || 1) - 1);
          saveState(); renderCart(); showToast(couponMsgs[famId].text, 'err');
          return;
        }
      } else {
        // افتح واتساب مباشرة (ضمن ضغطة المستخدم) مع الرسالة الجاهزة
        window.open(url(), '_blank', 'noopener');
      }
      recordOrder(o);
      S.cart = S.cart.filter((i) => i.familyId !== famId);
      delete S.famCoupons[famId]; delete couponMsgs[famId];
      if (!S.cart.length) { S.orderNote = ''; }
      saveState(); updateCartUI();
      if (!S.cart.length) { closeCartModal(); closeFamily(); }
      else renderCart();
      if (!keepOpen) { renderOrderDone([o], 'whatsapp'); openModal('order-done-modal', '#od-track'); }
      renderHomePanel(); renderProfileView();
    }


    // تسجيل الطلب في «طلباتي» + إشعارات (مشترك بين السلة وطلب القصة السريع)
    function newOrderId() { S.orderSeq = (S.orderSeq || 0) + 1; return `AS-${1000 + S.orderSeq}`; }
    function recordOrder(o) {
      S.orders.unshift(o);
      if (currentAccount && o.famId === currentAccount.familyId) {
        ensureAccountStoreFields(currentAccount);
        currentAccount.analytics.ordersCount += o.items.reduce((s, i) => s + i.qty, 0);
        persistAccount();
        addNotif({ type: 'order', orderId: o.id, title: `طلب جديد على متجرك ${o.id}`, message: `${money(o.total)} • ${o.items.length} منتج — تابعه من «حسابي».`, icon: '🛎️', planLabel: 'متجري', planId: 'free' }, true);
      }
      addNotif({ type: 'order', orderId: o.id, title: `تم إرسال طلبك ${o.id}`, message: `إلى ${o.famName} — ${money(o.total)}. ستصلك تحديثات الحالة هنا.`, icon: '📦', planLabel: 'تتبع الطلب', planId: 'free' }, true);
      if (S.orders.length > 40) S.orders.length = 40;
    }

    // طلب سريع من القصة: منتج واحد → واتساب مباشرة (بدون خطوة تأكيد منفصلة)
    function quickStoryOrder(famId, productId, qty, note, mode, address, storyRef, opts, occ) {
      const fam = getFam(famId), prod = fam?.products.find((p) => p.id === productId);
      if (!fam || !prod) return null;
      if (fam.paused) { showToast('هذا المتجر لا يستقبل طلبات حالياً', 'err'); return null; }
      if (prod.available === false) { showToast('هذا المنتج غير متوفر حالياً', 'err'); return null; }
      if (mode === 'delivery' && !famHasDelivery(fam)) mode = 'pickup';
      qty = clamp(qty | 0 || 1, 1, 20);
      const chk = checkSel(prod, opts || defaultSel(prod));
      if (chk.problem) { showToast(chk.problem, 'err'); return null; }
      const unit = optPrice(prod, chk.sel), otx = optText(prod, chk.sel);
      const subtotal = Math.round(unit * qty * 100) / 100;
      if (mode === 'delivery' && fam.minOrder && subtotal < fam.minOrder) { showToast(`الحد الأدنى للتوصيل ${money(fam.minOrder)} — زد الكمية أو اختر الاستلام`, 'err'); return null; }
      address = String(address || '').trim();
      if (mode === 'delivery' && address.length < 5) { showToast('أدخل عنوان التوصيل (الحي والشارع)', 'err'); return null; }
      const delivery = mode === 'delivery' ? (fam.freeFrom && subtotal >= fam.freeFrom ? 0 : (fam.deliveryFee || 0)) : 0;
      const now = Date.now();
      const o = {
        id: newOrderId(), famId: fam.id, famName: fam.name, famPhone: fam.phone || '',
        items: [{ productId: prod.id, name: prod.name, optText: otx, opts: chk.sel, price: unit, qty, note: String(note || '').trim(), occ: occClean(occ), image: prod.image || '', emoji: prod.emoji || '' }],
        subtotal, discount: 0, delivery, total: subtotal + delivery, coupon: '', mode, address: mode === 'delivery' ? address : '',
        customerName: (S.customer.name || '').trim(), note: storyRef ? `من القصة: «${storyRef}»` : '', status: 'new', createdAt: now,
        history: [{ s: 'new', ts: now }], manual: false, via: 'whatsapp', fromStory: true
      };
      if (mode === 'delivery') S.customer.address = address;
      recordOrder(o);
      saveState();
      window.open(waLink(o.famPhone, buildOrderMsg(o)), '_blank', 'noopener');
      renderHomePanel(); renderProfileView();
      return o;
    }

    function renderOrderDone(orders, method) {
      $('order-done-sheet').innerHTML = `
        <div class="done-check" aria-hidden="true">✓</div>
        <div style="text-align:center;"><h3 class="h2">تم إرسال طلبك بنجاح!</h3>
          <p class="small muted" style="margin-top:3px;">${orders.length > 1 ? 'تم تقسيم سلتك إلى طلبات حسب الأسرة.' : 'ستصلك تحديثات الحالة في الإشعارات.'}</p></div>
        ${orders.map((o) => `
          <div class="panel-box" style="background:var(--bg-inset); display:flex; flex-direction:column; gap:7px;">
            <div class="row between"><b style="font-size:12.5px;">${esc(o.famName)}</b><span class="status-pill">${o.id}</span></div>
            <div class="tiny muted">${o.items.map((i) => esc(i.name) + ' ×' + i.qty).join(' • ')}</div>
            <div class="row between"><span class="small muted">${o.mode === 'delivery' ? '🛵 توصيل' : '🏠 استلام'}</span><span class="price">${money(o.total)}</span></div>
            <a class="btn btn-wa sm" target="_blank" rel="noopener noreferrer" href="${esc(waLink(o.famPhone, buildOrderMsg(o)))}">💬 إعادة فتح واتساب</a>
          </div>`).join('')}
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <button id="od-track" class="btn btn-emerald" onclick="closeOrderDone(); setHomeSeg('orders'); switchTab('home')">تتبّع طلباتي</button>
          <button class="btn btn-ghost" onclick="closeOrderDone()">متابعة التسوق</button>
        </div>
        <div class="offline-note">تتبّع الحالة هنا محاكاة تجريبية.</div>`;
    }
    function closeOrderDone() { closeModalEl('order-done-modal'); }

    // ---------- تتبع الطلبات (محاكاة) ----------
    const STATUSES = ['new', 'preparing', 'ready', 'delivered'];
    const STEP_AT = [0, 15000, 40000, 75000];
    const STATUS_LABEL = (o) => ({
      new: 'أُرسل الطلب', preparing: 'قيد التحضير', ready: o.mode === 'delivery' ? 'في الطريق إليك' : 'جاهز للاستلام',
      delivered: o.mode === 'delivery' ? 'تم التسليم' : 'تم الاستلام', cancelled: 'ملغي'
    });
    const STATUS_ICON = { new: '📦', preparing: '👩‍🍳', ready: '🛵', delivered: '✅', cancelled: '✖️' };

    function setOrderStatus(o, status, notify = true) {
      o.status = status; o.history.push({ s: status, ts: Date.now() });
      if (!notify) return;
      const label = STATUS_LABEL(o)[status];
      const mine = currentAccount && o.famId === currentAccount.familyId;
      addNotif({ type: 'order', orderId: o.id, title: `طلبك ${o.id}: ${label}`, message: `${o.famName} — ${status === 'delivered' ? 'نتمنى أن ينال إعجابك! يمكنك تقييم الأسرة.' : status === 'ready' && o.mode === 'pickup' ? 'تفضّل بالاستلام من مقر الأسرة.' : status === 'cancelled' ? 'تم إلغاء الطلب.' : 'تم تحديث حالة طلبك.'}`, icon: STATUS_ICON[status], planLabel: 'تتبع الطلب', planId: 'free' }, true);
      if (status === 'delivered' || status === 'ready' || status === 'cancelled') showToast(`${STATUS_ICON[status]} الطلب ${o.id}: ${label}`);
    }

    function tickOrders() {
      let changed = false;
      const now = Date.now();
      S.orders.forEach((o) => {
        if (o.status === 'cancelled' || o.status === 'delivered' || o.manual) return;
        const idx = STATUSES.indexOf(o.status);
        const elapsed = now - o.createdAt;
        let target = idx;
        STEP_AT.forEach((t, i) => { if (elapsed >= t) target = Math.max(target, i); });
        if (target > idx) {
          // نقفز للأحدث ونُشعر مرة واحدة (مفيد عند إعادة فتح الصفحة)
          for (let i = idx + 1; i < target; i++) o.history.push({ s: STATUSES[i], ts: o.createdAt + STEP_AT[i] });
          setOrderStatus(o, STATUSES[target]);
          changed = true;
        }
      });
      if (changed) {
        saveState();
        if ($('view-home').classList.contains('active') && S.homeSeg === 'orders') renderHomePanel();
        else renderHomePanel();
        if ($('view-profile').classList.contains('active')) renderProfileView();
        if ($('view-notifications').classList.contains('active')) renderNotificationsFeed();
      }
    }

    function stepperHtml(o) {
      if (o.status === 'cancelled') return `<div class="status-pill cancelled" style="align-self:flex-start;">✖️ ملغي</div>`;
      const idx = STATUSES.indexOf(o.status), L = STATUS_LABEL(o);
      return `<div class="stepper-track" role="img" aria-label="حالة الطلب: ${L[o.status]}">
        ${STATUSES.map((s, i) => `<div class="st-step ${i < idx || (i === idx && s === 'delivered') ? 'done' : (i === idx ? 'done current' : '')}"><span class="dot">✓</span><span>${L[s]}</span></div>`).join('')}
      </div>`;
    }

    function ordersHtml() {
      if (!S.orders.length) {
        return `<div class="empty-state panel-box"><span class="ic">🧾</span><b>لا توجد طلبات بعد</b><p>عند إرسال أول طلب ستجد هنا حالته: أُرسل ← قيد التحضير ← جاهز ← تم التسليم.</p><button class="btn btn-emerald sm" onclick="setHomeSeg('near')">اطلب الآن</button></div>`;
      }
      return S.orders.map((o) => {
        const fin = o.status === 'delivered' || o.status === 'cancelled';
        const fam = getFam(o.famId);
        const L = STATUS_LABEL(o);
        return `
          <article class="panel-box order-card" aria-label="طلب ${o.id}">
            <div class="row between">
              <div><div class="bold" style="font-size:12.5px;">${esc(o.famName)}</div><div class="tiny muted">${o.id} • ${timeAgo(o.createdAt)} • ${o.mode === 'delivery' ? '🛵 توصيل' : '🏠 استلام'}</div></div>
              <span class="status-pill ${o.status === 'cancelled' ? 'cancelled' : (fin ? 'final' : '')}">${L[o.status]}</span>
            </div>
            ${stepperHtml(o)}
            <div class="lines-box">
              ${o.items.map((i) => `<div class="row between"><span>${esc(i.name)} × ${i.qty}${i.note ? ` <span class="tiny muted">(${esc(i.note)})</span>` : ''}</span><span>${money(i.price * i.qty)}</span></div>${i.occ && occRows(i.occ).length ? `<div class="tiny muted">${esc(occInline(i.occ))}</div>` : ''}`).join('')}
              ${o.discount > 0 ? `<div class="row between em"><span>خصم ${esc(o.coupon)}</span><span>-${money(o.discount)}</span></div>` : ''}
              <div class="row between"><span>${o.mode === 'delivery' ? 'التوصيل' : 'الاستلام'}</span><span>${o.delivery ? money(o.delivery) : 'مجاني'}</span></div>
              <div class="row between bold" style="color:var(--text-main);"><span>الإجمالي</span><span class="price">${money(o.total)}</span></div>
            </div>
            <div class="row wrap" style="gap:6px;">
              <a class="btn btn-wa sm" target="_blank" rel="noopener noreferrer" href="${esc(waLink(o.famPhone, buildOrderMsg(o)))}">💬 واتساب</a>
              <button class="btn btn-ghost sm" onclick="reorder('${o.id}')">↻ إعادة الطلب</button>
              ${o.status === 'new' ? `<button class="btn btn-danger sm" onclick="cancelOrder('${o.id}')">إلغاء</button>` : ''}
              ${o.status === 'delivered' && fam ? `<button class="btn btn-yellow sm" onclick="openFamily('${fam.id}','reviews')">⭐ قيّم الأسرة</button>` : ''}
            </div>
          </article>`;
      }).join('') + `<button class="link-btn" style="align-self:center; color:var(--text-muted);" onclick="clearOrderHistory()">مسح سجل الطلبات المنتهية</button>`;
    }
    function clearOrderHistory() {
      const n = S.orders.filter((o) => o.status === 'delivered' || o.status === 'cancelled').length;
      if (!n) { showToast('لا توجد طلبات منتهية لمسحها'); return; }
      askConfirm(`سيتم مسح ${n} من الطلبات المنتهية من سجلك.`, 'مسح').then((ok) => { if (!ok) return; S.orders = S.orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)); saveState(); renderHomePanel(); });
    }
    function cancelOrder(id) {
      const o = S.orders.find((x) => x.id === id);
      if (!o || o.status !== 'new') { showToast('لا يمكن إلغاء الطلب بعد بدء التحضير', 'err'); return; }
      askConfirm(`هل تريد إلغاء الطلب ${id}؟`, 'نعم، إلغاء').then((ok) => {
        if (!ok) return;
        const cur = S.orders.find((x) => x.id === id);
        if (!cur || cur.status !== 'new') { showToast('بدأ تحضير الطلب ولم يعد بالإمكان إلغاؤه', 'err'); renderHomePanel(); return; }
        setOrderStatus(cur, 'cancelled'); saveState(); renderHomePanel(); renderProfileView();
      });
    }
    function reorder(id) {
      const o = S.orders.find((x) => x.id === id);
      if (!o) return;
      let added = 0;
      o.items.forEach((i) => {
        const fam = getFam(o.famId), p = fam?.products.find((x) => x.id === i.productId);
        if (fam && p && p.available !== false && !fam.paused) {
          const ex = i.occ ? null : S.cart.find((c) => c.productId === p.id && c.familyId === fam.id && !c.occ);
          if (ex) ex.qty = clamp(ex.qty + i.qty, 1, 20);
          else S.cart.push({ familyId: fam.id, familyName: fam.name, productId: p.id, name: p.name, price: p.price, image: p.image || '', emoji: p.emoji || '', qty: i.qty, note: i.note || '', occ: i.occ || null, optKey: i.occ ? '#' + occSig(i.occ) : '' });
          added++;
        }
      });
      saveState(); updateCartUI();
      if (!added) { showToast('منتجات هذا الطلب غير متوفرة حالياً', 'err'); return; }
      showToast(`أُضيف ${added} ${added === 1 ? 'منتج' : 'منتجات'} من الطلب ${id}`);
      openCartModal();
    }

    // طلبات المتجر (للبائع)
    function sellerAdvanceOrder(id) {
      const o = S.orders.find((x) => x.id === id);
      if (!o || o.status === 'cancelled' || o.status === 'delivered') return;
      o.manual = true;
      setOrderStatus(o, STATUSES[STATUSES.indexOf(o.status) + 1]);
      saveState(); renderProfileView(); renderHomePanel();
    }

    // ---------- الإشعارات ----------
    function addNotif(n, unread = true) {
      S.notifs = S.notifs || [];
      S.notifs.unshift({ id: 'n-' + Date.now() + '-' + Math.floor(Math.random() * 1000), ts: Date.now(), unread, planLabel: 'أسر شات', planId: 'free', ...n });
      if (S.notifs.length > 40) S.notifs.length = 40;
      saveState(); updateNavBadge();
      if ($('view-notifications').classList.contains('active')) renderNotificationsFeed();
      if (unread && typeof playNotify === 'function') playNotify();
    }
    function updateNavBadge() {
      const n = (S.notifs || []).filter((x) => x.unread).length;
      const b = $('notif-badge');
      b.textContent = n > 9 ? '9+' : n; b.hidden = n === 0;
    }
    function markAllNotifsRead(rerender) {
      (S.notifs || []).forEach((n) => { n.unread = false; });
      saveState(); updateNavBadge();
      if (rerender) renderNotificationsFeed();
    }
    function renderNotificationsFeed(freshIds) {
      const c = $('notifications-feed-list');
      const fresh = freshIds || new Set();
      const list = S.notifs || [];
      if (!list.length) { c.innerHTML = `<div class="empty-state panel-box"><span class="ic">🔔</span><b>لا توجد إشعارات</b><p>ستظهر هنا تحديثات طلباتك وعروض الأسر التي تتابعها.</p></div>`; return; }
      c.innerHTML = list.map((n) => {
        const badgeCls = n.planId === 'bronze' ? 'bronze' : (n.planId === 'premium' ? 'premium' : 'free');
        const accent = n.planId === 'bronze' ? 'var(--bronze-text)' : (n.planId === 'premium' ? 'var(--accent-text)' : 'var(--emerald-text2)');
        return `
          <button class="panel-box notif-item ${fresh.has(n.id) ? 'fresh' : ''}" onclick="openNotif('${n.id}')" aria-label="${esc(n.title)}">
            <div class="notif-ic" style="color:${accent};">${n.icon || '🔔'}</div>
            <div class="grow">
              <div class="row between wrap" style="gap:6px;">
                <span style="font-size:12px; font-weight:800;">${esc(n.title)}</span>
                <span class="plan-tag-badge ${badgeCls}">${esc(n.planLabel || 'الباقة المجانية')}</span>
              </div>
              <div style="font-size:11px; color:var(--text-soft); margin-top:3px; line-height:1.5;">${esc(n.message)}</div>
              <div class="tiny muted" style="margin-top:4px;">${n.ts ? timeAgo(n.ts) : esc(n.timeAgo || '')}</div>
            </div>
          </button>`;
      }).join('');
    }
    function openNotif(id) {
      const n = (S.notifs || []).find((x) => x.id === id);
      if (!n) return;
      if (n.type === 'order' && n.orderId) {
        const o = S.orders.find((x) => x.id === n.orderId);
        if (o && currentAccount && o.famId === currentAccount.familyId && /متجرك/.test(n.title)) { switchTab('profile'); return; }
        setHomeSeg('orders'); switchTab('home');
      } else if (n.famId && getFam(n.famId)) openFamily(n.famId);
    }
