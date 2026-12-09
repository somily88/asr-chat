
    // ==================================================================
    //  السلة، الكوبونات، الطلب (تطبيق / واتساب)، تتبع الطلبات، الإشعارات
    // ==================================================================
    let couponMsg = null; // { ok, text }

    function addToCart(familyId, productId, qty = 1, note = '', replace = false) {
      const fam = getFam(familyId), prod = fam?.products.find((p) => p.id === productId);
      if (!fam || !prod) return false;
      if (fam.paused) { showToast('هذه الأسرة لا تستقبل طلبات حالياً', 'err'); return false; }
      if (prod.available === false) { showToast('هذا المنتج غير متوفر حالياً', 'err'); return false; }
      const ex = S.cart.find((i) => i.productId === productId && i.familyId === familyId);
      if (ex) {
        ex.qty = clamp(replace ? qty : ex.qty + qty, 1, 20);
        if (replace || note) ex.note = note;
        Object.assign(ex, { name: prod.name, price: prod.price, image: prod.image || '', emoji: prod.emoji || '' });
      } else {
        S.cart.push({ familyId, familyName: fam.name, productId, name: prod.name, price: prod.price, image: prod.image || '', emoji: prod.emoji || '', qty: clamp(qty, 1, 20), note: note || '' });
      }
      saveState(); updateCartUI();
      const st = openStatus(fam);
      showToast(st.open ? `أُضيف "${prod.name}" إلى السلة` : `أُضيف "${prod.name}" — الأسرة مغلقة الآن (طلب مسبق)`);
      return true;
    }

    function cartLines() {
      return S.cart.map((item) => {
        const fam = getFam(item.familyId), prod = fam?.products.find((p) => p.id === item.productId);
        const unavailable = !fam || !prod || prod.available === false || fam.paused;
        return { item, fam, prod, unavailable, price: prod ? prod.price : item.price };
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
        S.cart = []; S.coupon = ''; couponMsg = null; saveState(); updateCartUI(); if (famModal.id) renderFamily(true);
      });
    }

    // ---------- الكوبونات ----------
    function resolveCoupon(codeRaw, groupFamIds) {
      const code = String(codeRaw || '').trim().toUpperCase();
      if (!code) return { none: true };
      const g = GLOBAL_COUPONS[code];
      if (g) {
        if (g.firstOnly && S.orders.some((o) => o.status !== 'cancelled')) return { error: 'كود الترحيب صالح لأول طلب فقط' };
        return { coupon: { ...g } };
      }
      for (const f of familiesData) {
        const c = (f.coupons || []).find((x) => String(x.code).toUpperCase() === code);
        if (c) {
          if (!groupFamIds.includes(f.id)) return { error: `هذا الكود خاص بمتجر «${f.name}» ولا توجد منتجاته في سلتك` };
          return { coupon: { code, pct: c.pct, famId: f.id, label: `خصم ${c.pct}% على منتجات ${f.name}` } };
        }
      }
      return { error: 'الكود غير صحيح أو غير مفعّل' };
    }

    function computeTotals() {
      const lines = cartLines().filter((l) => !l.unavailable);
      const groups = {};
      lines.forEach((l) => {
        const g = (groups[l.fam.id] ||= { fam: l.fam, lines: [], subtotal: 0 });
        g.lines.push(l); g.subtotal += l.price * l.item.qty;
      });
      const list = Object.values(groups);
      const res = resolveCoupon(S.coupon, list.map((g) => g.fam.id));
      const coupon = res.coupon || null;
      list.forEach((g) => {
        const eligible = coupon && (!coupon.famId || coupon.famId === g.fam.id) ? g.subtotal : 0;
        g.discount = coupon && coupon.pct ? Math.round((eligible * coupon.pct) / 100) : 0;
        const afterDisc = g.subtotal - g.discount;
        const baseFee = g.fam.deliveryFee || 0;
        g.freeBy = null;
        g.mode = groupMode(g.fam);
        if (g.mode === 'delivery') {
          if (coupon && coupon.freeShip) { g.delivery = 0; g.freeBy = 'coupon'; }
          else if (g.fam.freeFrom && afterDisc >= g.fam.freeFrom) { g.delivery = 0; g.freeBy = 'threshold'; }
          else g.delivery = baseFee;
        } else g.delivery = 0;
        g.minShort = g.mode === 'delivery' && g.fam.minOrder && g.subtotal < g.fam.minOrder ? g.fam.minOrder - g.subtotal : 0;
        g.total = afterDisc + g.delivery;
      });
      return {
        groups: list, coupon, couponError: res.error || null, hasCoupon: !res.none,
        subtotal: list.reduce((s, g) => s + g.subtotal, 0), discount: list.reduce((s, g) => s + g.discount, 0),
        delivery: list.reduce((s, g) => s + g.delivery, 0), total: list.reduce((s, g) => s + g.total, 0)
      };
    }

    function applyCartCouponCode(codeArg) {
      const input = $('cart-coupon-input');
      const code = String(codeArg ?? (input ? input.value : '')).trim().toUpperCase();
      if (!code) { couponMsg = { ok: false, text: 'اكتب كود الخصم أولاً' }; renderCart(); return; }
      const ids = [...new Set(S.cart.map((i) => i.familyId))];
      const res = resolveCoupon(code, ids);
      if (res.coupon) {
        S.coupon = code; couponMsg = { ok: true, text: `تم تطبيق ${res.coupon.label || res.coupon.code}` };
        showToast(`تم تطبيق كوبون ${code}`);
      } else couponMsg = { ok: false, text: res.error };
      saveState(); renderCart();
    }
    function removeCoupon() { S.coupon = ''; couponMsg = null; saveState(); renderCart(); }

    // ---------- واجهة السلة ----------
    function updateCartUI() {
      const count = S.cart.reduce((s, i) => s + i.qty, 0);
      const topBadge = $('top-cart-badge');
      topBadge.textContent = count; topBadge.style.display = count > 0 ? 'flex' : 'none';
      $('notif-cart-count').textContent = count;
      updateNavBadge();
      if ($('cart-modal').classList.contains('open')) renderCart();
    }

    function openCartModal() {
      if (!S.cart.length && S.orders.length === 0) couponMsg = null;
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

    function renderCart() {
      const body = $('cart-body');
      if (!body) return;
      if (!S.cart.length) {
        body.innerHTML = `<div class="empty-state"><span class="ic">🛒</span><b>السلة فارغة حالياً</b><p>تصفح الأسر القريبة واضغط على أي منتج لإضافته إلى السلة.</p>
          <button class="btn btn-emerald sm" onclick="closeCartModal(); closeFamily(); switchTab('home'); setHomeSeg('families')">تصفح الأسر</button></div>`;
        return;
      }
      const T = computeTotals();
      const lines = cartLines();
      const unavail = lines.filter((l) => l.unavailable);
      const byFam = {};
      lines.forEach((l) => { (byFam[l.item.familyId] ||= []).push(l); });
      const anyDelivery = T.groups.some((g) => g.mode === 'delivery');
      const multi = T.groups.length > 1;

      body.innerHTML = `
        ${Object.entries(byFam).map(([fid, ls]) => {
          const fam = ls[0].fam; const grp = T.groups.find((g) => g.fam.id === fid);
          const mode = fam ? groupMode(fam) : 'pickup';
          const hasDel = famHasDelivery(fam);
          const grpUnavail = ls.some((l) => l.unavailable);
          const blocked = grpUnavail || !grp || grp.minShort > 0;
          return `<div class="cart-group">
            <div class="row between">
              <div class="row" style="gap:7px; min-width:0;">${fam ? imgAvatar(fam, 'img-sm', 'style="border-radius:50%;"') : ''}<div style="min-width:0;"><div class="bold ell" style="font-size:12px;">${esc(fam ? fam.name : ls[0].item.familyName)}</div>${fam ? openBadge(fam) : ''}</div></div>
              ${grp ? `<span class="tiny muted">${mode === 'delivery' ? (grp.delivery === 0 ? '🛵 توصيل مجاني' : '🛵 توصيل ' + money(grp.delivery)) : '🏠 استلام'}</span>` : ''}
            </div>
            ${ls.map((l) => `
              <div class="cart-line">
                ${l.fam && l.prod ? imgProd(l.fam, l.prod, 'img-sq', '') : `<img class="img-sq" src="${esc(artUrl(l.item.emoji || '🍽️', l.item.productId))}" alt="">`}
                <div class="grow">
                  <div class="bold" style="font-size:12px;">${esc(l.item.name)}</div>
                  ${l.item.note ? `<div class="note">📝 ${esc(l.item.note)}</div>` : ''}
                  ${l.unavailable ? `<div class="err-text">غير متوفر حالياً — احذفه للمتابعة</div>` : `<div class="price" style="font-size:12px;">${money(l.price * l.item.qty)}</div>`}
                </div>
                <div class="row" style="gap:4px; flex-shrink:0;">
                  <div class="stepper"><button aria-label="زيادة ${esc(l.item.name)}" onclick="changeCartQty('${l.item.productId}', 1, '${l.item.familyId}')">+</button><span class="q">${l.item.qty}</span><button aria-label="تقليل ${esc(l.item.name)}" onclick="changeCartQty('${l.item.productId}', -1, '${l.item.familyId}')">−</button></div>
                  <button class="heart-btn" style="color:var(--danger);" aria-label="حذف ${esc(l.item.name)}" onclick="removeCartLine('${l.item.productId}', '${l.item.familyId}')">🗑</button>
                </div>
              </div>`).join('')}

            ${hasDel ? `<div class="seg" style="grid-auto-columns:1fr;" role="radiogroup" aria-label="طريقة الاستلام من ${esc(fam ? fam.name : '')}">
              <button class="mode-card ${mode === 'delivery' ? 'active' : ''}" role="radio" aria-checked="${mode === 'delivery'}" onclick="setFamMode('${fid}', 'delivery')">🛵 توصيل<small>رسوم ${money(fam.deliveryFee || 0)}${fam.freeFrom ? ' • مجاني فوق ' + money(fam.freeFrom) : ''}</small></button>
              <button class="mode-card ${mode === 'pickup' ? 'active' : ''}" role="radio" aria-checked="${mode === 'pickup'}" onclick="setFamMode('${fid}', 'pickup')">🏠 استلام من الأسرة<small>بدون رسوم توصيل</small></button>
            </div>` : `<div class="small muted" style="line-height:1.6;">🏠 هذا المتجر لا يوفر التوصيل — الاستلام من مقر الأسرة فقط${fam && fam.district ? ' (' + esc(fam.district) + ')' : ''}.</div>`}
            ${grp && grp.minShort > 0 ? `<div class="err-text">⚠️ الحد الأدنى للتوصيل من هذه الأسرة ${money(grp.fam.minOrder)} — أضف ${money(grp.minShort)} أو اختر الاستلام.</div>` : ''}
            ${mode === 'delivery' ? `<div class="field-group"><label class="field-label" for="cart-addr-${fid}">عنوان التوصيل <span class="req">*</span></label>
              <input id="cart-addr-${fid}" class="dark-input cart-addr" type="text" maxlength="120" autocomplete="street-address" placeholder="الحي، الشارع، رقم المبنى" value="${esc(S.customer.address || '')}" oninput="S.customer.address=this.value; saveState()"></div>` : ''}
            ${grp ? `<div class="col" style="gap:3px; border-top:1px dashed rgba(var(--w),0.12); padding-top:6px;">
              <div class="sum-row"><span>المجموع</span><span>${money(grp.subtotal)}</span></div>
              ${grp.discount > 0 ? `<div class="sum-row disc"><span>خصم الكوبون (${esc(T.coupon.code)})</span><span>-${money(grp.discount)}</span></div>` : ''}
              <div class="sum-row"><span>${mode === 'delivery' ? 'التوصيل' : 'الاستلام'}</span><span>${mode === 'delivery' ? (grp.delivery === 0 ? 'مجاني' : money(grp.delivery)) : 'مجاني'}</span></div>
              <div class="sum-row total"><span>إجمالي هذا المتجر</span><span class="price">${money(grp.total)}</span></div>
            </div>` : ''}
            <button class="btn btn-wa block" ${blocked ? 'disabled' : ''} onclick="sendStoreOrder('${fid}')">💬 إرسال الطلب عبر واتساب</button>
          </div>`;
        }).join('')}

        <div class="field-group"><label class="field-label" for="cart-name">اسمك (يظهر للأسرة)</label>
          <input id="cart-name" class="dark-input" type="text" maxlength="30" autocomplete="name" placeholder="مثال: أبو محمد" value="${esc(S.customer.name || '')}" oninput="S.customer.name=this.value; saveState()"></div>
        <div class="field-group"><label class="field-label" for="cart-note">ملاحظة على الطلب</label>
          <textarea id="cart-note" class="dark-input" maxlength="200" placeholder="مثال: التسليم بعد صلاة المغرب" oninput="S.orderNote=this.value; saveState()">${esc(S.orderNote || '')}</textarea></div>

        <div class="col" style="gap:6px;">
          <div class="row">
            <input id="cart-coupon-input" type="text" class="dark-input" aria-label="كود الخصم" placeholder="كود الخصم (مثال: OSAR15)" style="padding:7px 10px; font-size:11.5px; text-transform:uppercase;" value="${esc(S.coupon || '')}" onkeydown="if(event.key==='Enter'){event.preventDefault();applyCartCouponCode();}">
            ${S.coupon && T.coupon ? `<button class="btn btn-ghost sm" onclick="removeCoupon()">إزالة</button>` : `<button class="btn btn-ghost sm" onclick="applyCartCouponCode()">تطبيق</button>`}
          </div>
          ${T.coupon ? `<div class="ok-text">✓ ${esc(T.coupon.label || T.coupon.code)}</div>` : ''}
          ${!T.coupon && T.hasCoupon && T.couponError ? `<div class="err-text">${esc(T.couponError)}</div>` : ''}
          ${couponMsg && !couponMsg.ok && !T.coupon ? `<div class="err-text">${esc(couponMsg.text)}</div>` : ''}
          ${!T.coupon ? `<div class="row wrap" style="gap:5px;"><span class="tiny muted">جرّب:</span>${['OSAR15', 'WELCOME10', 'FREESHIP'].map((c) => `<button class="coupon-chip" onclick="applyCartCouponCode('${c}')">${c}</button>`).join('')}</div>` : ''}
        </div>

        ${multi ? `<div class="cart-group" style="gap:6px;">
          <div class="sum-row"><span>المجموع الفرعي (كل المتاجر)</span><span>${money(T.subtotal)}</span></div>
          ${T.discount > 0 ? `<div class="sum-row disc"><span>خصم الكوبون (${esc(T.coupon.code)}${T.coupon.pct ? ' -' + T.coupon.pct + '%' : ''})</span><span>-${money(T.discount)}</span></div>` : ''}
          <div class="sum-row"><span>${anyDelivery ? 'التوصيل' : 'الاستلام'}</span><span>${anyDelivery ? (T.delivery === 0 ? 'مجاني' : money(T.delivery)) : 'مجاني'}</span></div>
          <div class="sum-row total"><span>الإجمالي</span><span class="price">${money(T.total)}</span></div>
          <div class="tiny muted">سلتك من ${T.groups.length} متاجر — أرسل كل متجر على حدة عبر واتساب.</div>
        </div>` : ''}

        ${unavail.length ? `<div class="err-text">احذف المنتجات غير المتوفرة لإتمام الطلب.</div>` : ''}
        <button class="link-btn" style="color:var(--danger); align-self:center;" onclick="clearCart()">إفراغ السلة</button>`;
    }

    // ---------- رسالة واتساب ----------
    function buildOrderMsg(o) {
      const lines = o.items.map((i) => `• ${i.name} × ${i.qty} = ${money(i.price * i.qty)}${i.note ? `\n   ↳ ملاحظة: ${i.note}` : ''}`).join('\n');
      const parts = [
        `السلام عليكم ورحمة الله 🌷`,
        `${o.customerName ? `أنا ${o.customerName}، ` : ''}لدي طلب جديد عبر تطبيق *أسر شات* (رقم الطلب ${o.id}):`,
        '', lines, '',
        `المجموع الفرعي: ${money(o.subtotal)}`
      ];
      if (o.discount > 0) parts.push(`الخصم (${o.coupon}): -${money(o.discount)}`);
      parts.push(o.mode === 'delivery' ? `التوصيل: ${o.delivery === 0 ? 'مجاني' : money(o.delivery)}` : 'الاستلام: من الأسرة (بدون رسوم)');
      parts.push(`*الإجمالي: ${money(o.total)}*`);
      parts.push(o.mode === 'delivery' ? `📍 العنوان: ${o.address}` : `🏠 طريقة الاستلام: من مقر الأسرة`);
      if (o.note) parts.push(`📝 ملاحظة الطلب: ${o.note}`);
      parts.push('', 'شكراً لكم 🙏');
      return parts.join('\n');
    }

    // ---------- إتمام الطلب ----------
    function sendStoreOrder(famId) {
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
      const o = {
        id: newOrderId(), famId: g.fam.id, famName: g.fam.name, famPhone: g.fam.phone || '',
        items: g.lines.map((l) => ({ productId: l.item.productId, name: l.item.name, price: l.price, qty: l.item.qty, note: l.item.note || '', image: l.prod?.image || '', emoji: l.prod?.emoji || '' })),
        subtotal: g.subtotal, discount: g.discount, delivery: g.delivery, total: g.total,
        coupon: T.coupon && g.discount > 0 ? T.coupon.code : (T.coupon && T.coupon.freeShip && g.freeBy === 'coupon' ? T.coupon.code : ''),
        mode: g.mode, address: g.mode === 'delivery' ? String(S.customer.address).trim() : '', customerName: (S.customer.name || '').trim(),
        note: (S.orderNote || '').trim(), status: 'new', createdAt: now, history: [{ s: 'new', ts: now }], manual: false, via: 'whatsapp'
      };
      recordOrder(o);

      // افتح واتساب مباشرة (ضمن ضغطة المستخدم) مع الرسالة الجاهزة
      window.open(waLink(o.famPhone, buildOrderMsg(o)), '_blank', 'noopener');

      S.cart = S.cart.filter((i) => i.familyId !== famId);
      if (!S.cart.length) { S.coupon = ''; S.orderNote = ''; couponMsg = null; }
      saveState(); updateCartUI();
      if (!S.cart.length) { closeCartModal(); closeFamily(); }
      else renderCart();
      renderOrderDone([o], 'whatsapp');
      openModal('order-done-modal', '#od-track');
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
    function quickStoryOrder(famId, productId, qty, note, mode, address, storyRef) {
      const fam = getFam(famId), prod = fam?.products.find((p) => p.id === productId);
      if (!fam || !prod) return null;
      if (fam.paused) { showToast('هذا المتجر لا يستقبل طلبات حالياً', 'err'); return null; }
      if (prod.available === false) { showToast('هذا المنتج غير متوفر حالياً', 'err'); return null; }
      if (mode === 'delivery' && !famHasDelivery(fam)) mode = 'pickup';
      qty = clamp(qty | 0 || 1, 1, 20);
      const subtotal = prod.price * qty;
      if (mode === 'delivery' && fam.minOrder && subtotal < fam.minOrder) { showToast(`الحد الأدنى للتوصيل ${money(fam.minOrder)} — زد الكمية أو اختر الاستلام`, 'err'); return null; }
      address = String(address || '').trim();
      if (mode === 'delivery' && address.length < 5) { showToast('أدخل عنوان التوصيل (الحي والشارع)', 'err'); return null; }
      const delivery = mode === 'delivery' ? (fam.freeFrom && subtotal >= fam.freeFrom ? 0 : (fam.deliveryFee || 0)) : 0;
      const now = Date.now();
      const o = {
        id: newOrderId(), famId: fam.id, famName: fam.name, famPhone: fam.phone || '',
        items: [{ productId: prod.id, name: prod.name, price: prod.price, qty, note: String(note || '').trim(), image: prod.image || '', emoji: prod.emoji || '' }],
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
        return `<div class="empty-state panel-box"><span class="ic">🧾</span><b>لا توجد طلبات بعد</b><p>عند إرسال أول طلب ستجد هنا حالته: أُرسل ← قيد التحضير ← جاهز ← تم التسليم.</p><button class="btn btn-emerald sm" onclick="setHomeSeg('families')">اطلب الآن</button></div>`;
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
              ${o.items.map((i) => `<div class="row between"><span>${esc(i.name)} × ${i.qty}${i.note ? ` <span class="tiny muted">(${esc(i.note)})</span>` : ''}</span><span>${money(i.price * i.qty)}</span></div>`).join('')}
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
          const ex = S.cart.find((c) => c.productId === p.id && c.familyId === fam.id);
          if (ex) ex.qty = clamp(ex.qty + i.qty, 1, 20);
          else S.cart.push({ familyId: fam.id, familyName: fam.name, productId: p.id, name: p.name, price: p.price, image: p.image || '', emoji: p.emoji || '', qty: i.qty, note: i.note || '' });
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
