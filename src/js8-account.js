
    // ==================================================================
    //  حساب الأسرة المنتجة + لوحة البائع (منتجات، طلبات، كوبونات، باقات)
    // ==================================================================
    let accounts = [];
    let authPortalMode = 'register';
    let pendingPdfDoc = null;
    const passHash = (pw) => String(hashStr('osar-v3|' + pw));

    function loadAccounts() {
      accounts = lsGet(KEY_ACCOUNTS, []);
      if (!Array.isArray(accounts)) accounts = [];
      // ترحيل حساب النسخة الأصلية إن وجد
      const legacy = lsGet(LEGACY_ACCOUNT, null);
      if (legacy && legacy.storeName && legacy.phone && !accounts.some((a) => waNumber(a.phone) === waNumber(legacy.phone))) {
        legacy.passHash = legacy.passHash || '';
        accounts.push(legacy);
        if (!S.session) S.session = legacy.phone;
        lsSet(KEY_ACCOUNTS, accounts); saveState();
      }
      accounts.forEach(migrateRemoteImages);
      seedDemoAccount();
      currentAccount = S.session ? accounts.find((a) => waNumber(a.phone) === waNumber(S.session)) || null : null;
      if (currentAccount) { ensureAccountStoreFields(currentAccount); syncRegisteredFamilyToMap(); }
    }
    // ---------- الحساب التجريبي (جوال 0500000000 / كلمة المرور 123456) ----------
    const DEMO_PHONE = '0500000000', DEMO_PASS = '123456'; // الحد الأدنى لكلمة المرور في الخادم 6 أحرف
    // ترحيل صور الحسابات المحفوظة سابقاً من روابط خارجية إلى صور محلية
    function migrateRemoteImages(acc) {
      if (!acc) return;
      const demo = { 'demo-p1': 'pj-1', 'demo-p2': 'pj-4', 'demo-p3': 'pq-4' };
      let changed = false;
      (acc.products || []).forEach((p) => {
        if (/^https?:\/\/images\.unsplash\.com/.test(p.image || '')) { p.image = demo[p.id] ? `images/${demo[p.id]}.jpg` : catPhoto(acc.category); changed = true; }
      });
      if (/^https?:\/\/images\.unsplash\.com/.test(acc.avatar || '')) { acc.avatar = acc.isDemo ? 'images/cat-sweets.jpg' : ''; changed = true; }
      if (acc.isDemo && !acc.avatar) { acc.avatar = 'images/cat-sweets.jpg'; changed = true; }
      if (changed) lsSet(KEY_ACCOUNTS, accounts);
    }
    function seedDemoAccount() {
      const ex = accounts.find((a) => waNumber(a.phone) === waNumber(DEMO_PHONE));
      if (ex) { migrateRemoteImages(ex); return; }
      const img = (n) => `images/${n}.jpg`;
      accounts.push({
        familyId: 'fam-user-demo', storeName: 'حلويات أم ريم (تجريبي)', phone: DEMO_PHONE, passHash: passHash(DEMO_PASS),
        category: 'sweets', categoryLabel: CAT_LABEL.sweets, district: 'الرياض - الياسمين',
        verified: true, tierId: 'free', pdfFileName: 'وثيقة-تجريبية.pdf', avatar: 'images/cat-sweets.jpg', stories: [], isDemo: true,
        offersDelivery: true, deliveryFee: 10, bio: 'حلويات بيتية طازجة يومياً من مطبخ أم ريم.',
        products: [
          { id: 'demo-p1', name: 'كيكة العسل الروسية', price: 25, image: img('pj-1'), desc: 'كيكة عسل طازجة بطبقات الكريمة.', available: true, pinned: true,
            options: [{ id: 'g-size', name: 'الحجم', type: 'single', priceMode: 'set', enabled: true, required: true, items: [{ id: 'g-size-1', label: 'صغير', price: 25, enabled: true }, { id: 'g-size-2', label: 'وسط', price: 40, enabled: true }, { id: 'g-size-3', label: 'كبير', price: 60, enabled: false }] },
              { id: 'g-ext', name: 'الإضافات', type: 'multi', priceMode: 'add', enabled: true, required: false, items: [{ id: 'g-ext-1', label: 'شمعة وعبارة', price: 5, enabled: true }, { id: 'g-ext-2', label: 'تغليف هدية', price: 7, enabled: true }] }] },
          { id: 'demo-p2', name: 'بسبوسة بالقشطة', price: 30, image: img('pj-4'), desc: 'صينية بسبوسة بالقشطة والفستق.', available: true, pinned: false },
          { id: 'demo-p3', name: 'معمول تمر (علبة)', price: 45, image: img('pq-4'), desc: 'معمول بالتمر والسمن البري، 24 حبة.', available: true, pinned: false }
        ],
        analytics: { storyViews: 128, cardClicks: 43, ordersCount: 7, followerBroadcasts: 1 },
        coupons: [{ id: 'cpn-demo', code: 'REEM10', kind: 'percent', value: 10, active: true }, { id: 'cpn-demo5', code: 'REEM5', kind: 'fixed', value: 5, minOrder: 30, maxUses: 100, active: true }], createdAt: Date.now()
      });
      lsSet(KEY_ACCOUNTS, accounts);
    }
    function loginDemoAccount() {
      loadAccounts();
      const acc = accounts.find((a) => waNumber(a.phone) === waNumber(DEMO_PHONE));
      if (cloudAvailable()) { cloudFamilyLogin(DEMO_PHONE, DEMO_PASS).then(() => { if (currentAccount) showToast('تم الدخول بالحساب التجريبي'); }); return; }
      if (!acc) return;
      currentAccount = acc; S.session = acc.phone; saveState();
      ensureAccountStoreFields(acc); syncRegisteredFamilyToMap();
      refreshAllViews();
      showToast('تم الدخول بالحساب التجريبي');
    }
    function persistAccount() {
      if (!currentAccount) return true;
      if (!accounts.includes(currentAccount)) accounts.push(currentAccount);
      const ok = lsSet(KEY_ACCOUNTS, accounts);
      if (typeof scheduleCloudPush === 'function') scheduleCloudPush();
      return ok || !!currentAccount.cloud;
    }

    function ensureAccountStoreFields(acc) {
      if (!acc) return acc;
      acc.tierId = SUBSCRIPTION_TIERS[acc.tierId] ? acc.tierId : 'free';
      acc.products = (acc.products || []).map((p) => ({ ...p, pinned: Boolean(p.pinned), available: p.available !== false, desc: p.desc || '' }));
      acc.stories = (acc.stories || []).filter((s) => s.status === 'draft' ? Date.now() - (s.ts || 0) < 7 * 24 * 60 * MIN : (s.ts ? storyAlive(s) : false));
      acc.analytics = acc.analytics || { storyViews: 14, cardClicks: 6, ordersCount: 0, followerBroadcasts: 0 };
      acc.coupons = normStoreCoupons(Array.isArray(acc.coupons) ? acc.coupons : (acc.cloud ? [] : [{ id: 'cpn-default', code: 'BAIT15', discountPercent: 15, active: true }]));
      acc.couponsEnabled = acc.couponsEnabled !== false;
      acc.bio = acc.bio ?? 'أسرة منتجة موثقة — نجهّز طلباتكم بكل حب.';
      acc.hours = acc.hours || { open: '09:00', close: '22:00' };
      acc.offersDelivery = acc.offersDelivery !== false; acc.followers = acc.followers ?? 0;
      acc.deliveryFee = acc.deliveryFee ?? 8; acc.freeFrom = acc.freeFrom ?? 100; acc.minOrder = acc.minOrder ?? 20;
      acc.prep = acc.prep || 'من 30 إلى 45 دقيقة'; acc.paused = Boolean(acc.paused);
      return acc;
    }

    function syncRegisteredFamilyToMap() {
      if (!currentAccount) return;
      const a = ensureAccountStoreFields(currentAccount);
      const prevFam = familiesData.find((f) => f.id === a.familyId);
      const ringColor = a.tierId === 'bronze' || a.tierId === 'premium' ? 'yellow' : 'emerald';
      const famObj = {
        id: a.familyId, name: a.storeName, subtitle: `${a.categoryLabel} • ${a.district}`, category: a.category, emoji: CAT_EMOJI[a.category],
        verified: a.cloud ? !!a.verified : true, tierId: a.tierId, distanceKm: prevFam?.distanceKm ?? 1.1, ringColor, isCurrentUser: true, worldX: prevFam?.worldX ?? -48, worldY: prevFam?.worldY ?? -62, cloud: !!a.cloud,
        district: a.district, phone: a.phone, bio: a.bio, hours: a.hours, offersDelivery: a.offersDelivery, followers: prevFam?.cloud ? prevFam.followers : (a.followers || 0), deliveryFee: a.deliveryFee, freeFrom: a.freeFrom, minOrder: a.minOrder, prep: a.prep, paused: a.paused,
        ratingBase: { avg: 0, n: 0 }, seedReviews: [],
        coupons: a.cloud || a.couponsEnabled === false ? [] : a.coupons.filter((c) => c.active && c.kind === 'percent').map((c) => ({ code: c.code, pct: c.value })),
        avatar: a.avatar || '',
        stories: a.stories.filter((s) => s.status !== 'draft').length ? a.stories.filter((s) => s.status !== 'draft') : [{ id: 'st-user-welcome', media: sortedProducts(a)[0]?.image || catPhoto(a.category), emoji: CAT_EMOJI[a.category], caption: `أهلاً بكم في ${a.storeName} (أسرة موثقة ✓) — نجهز طلباتكم بكل حب`, ts: Date.now(), productId: sortedProducts(a)[0]?.id }],
        products: sortedProducts(a)
      };
      const i = familiesData.findIndex((f) => f.id === a.familyId);
      if (i >= 0) familiesData[i] = famObj; else familiesData.unshift(famObj);
    }
    function refreshAllViews() { renderStoriesRail(); syncMapPinsAndCards(); renderHomePanel(); renderProfileView(); if (typeof refreshMessagingUI === 'function') refreshMessagingUI(); }

    // ---------- التنقل بين التبويبات ----------
    let lastMainTab = 'home';
    function switchTab(tab) {
      const mapEl = $('view-map');
      hideSuggest();
      if (tab !== 'notifications') lastMainTab = tab;
      mapEl.style.display = tab === 'map' ? 'block' : 'none';
      document.body.dataset.tab = tab;
      $('toggle-cards-btn').style.display = tab === 'map' ? '' : 'none';
      ['home', 'notifications', 'messages', 'profile'].forEach((id) => {
        const el = $(`view-${id}`); el.classList.toggle('active', id === tab); if (id === tab) el.scrollTop = 0;
      });
      document.querySelectorAll('.nav-tab').forEach((btn) => { const on = btn.dataset.tab === tab; btn.classList.toggle('active', on); if (on) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current'); });
      $('notif-btn').classList.toggle('active', tab === 'notifications');
      updateFilterUI();
      if (tab === 'map') { requestAnimationFrame(() => { window.resizeMapCanvas && window.resizeMapCanvas(); drawCityMap(); syncMapPinsAndCards(); if (typeof MAPX !== 'undefined' && MAPX.on && typeof userLatLng === 'function') MAPX.map.setView(userLatLng(), MAPX.map.getZoom()); }); }
      else if (tab === 'home') renderHomePanel();
      else if (tab === 'profile') renderProfileView();
      else if (tab === 'messages') renderMessagesView();
      else if (tab === 'notifications') {
        const fresh = new Set((S.notifs || []).filter((n) => n.unread).map((n) => n.id));
        renderNotificationsFeed(fresh);
        markAllNotifsRead(false);
      }
    }
    function openNotifications() {
      if (document.body.dataset.tab === 'notifications') { switchTab(lastMainTab || 'home'); return; }
      switchTab('notifications');
    }

    // ---------- شاشة حسابي ----------
    const statusNextLabel = (o) => ({ new: 'ابدأ التحضير', preparing: o.mode === 'delivery' ? 'جاهز • خرج للتوصيل' : 'جاهز للاستلام', ready: o.mode === 'delivery' ? 'تم التسليم' : 'تم الاستلام' }[o.status]);

    function followedStoresPanelHtml() {
      const follows = S.follows.map(getFam).filter(Boolean);
      return `
        <div class="panel-box col">
          <div class="row between"><h3 class="h3">👥 المتاجر التي أتابعها</h3><span class="tiny muted">${follows.length} متجر</span></div>
          ${follows.length ? follows.map((f) => `
            <div class="row between" style="background:var(--bg-inset); border-radius:11px; padding:8px;">
              <button class="row grow" style="background:none;border:none;color:inherit;text-align:start;cursor:pointer;padding:0;gap:8px;min-width:0;" onclick="openFamily('${f.id}')">
                ${imgAvatar(f, 'avatar-md')}<div class="grow" style="min-width:0;"><div class="bold ell" style="font-size:12.5px;">${esc(f.name)}</div><div class="tiny muted">${esc(f.subtitle)} • ${followersLabel(f)}</div></div>
              </button>
              <button class="follow-btn following" aria-pressed="true" onclick="toggleFollowFamily('${f.id}')">متابَع ✓</button>
            </div>`).join('') : `<div class="empty-state" style="padding:12px;"><span class="ic">👥</span><p>لا تتابع أي متجر حالياً. اضغط «متابعة» في بطاقة أي أسرة أو ملفها.</p></div>`}
        </div>`;
    }

    function prefsPanelHtml() {
      return `
        <div class="panel-box col">
          <div class="h3">⚙️ التفضيلات</div>
          <button class="d1-row-btn" onclick="switchTab('home'); setHomeSeg('orders')">🧾 طلباتي <span class="tiny muted">${S.orders.length} طلب</span></button>
          ${typeof installRowHtml === 'function' ? installRowHtml() : ''}
          <div class="field-group"><label class="field-label" for="pref-name">اسمك في الطلبات</label>
            <input id="pref-name" class="dark-input" type="text" maxlength="30" placeholder="مثال: أبو محمد" value="${esc(S.customer.name || '')}" oninput="S.customer.name=this.value; saveState()"></div>
          <button class="btn btn-danger sm" style="align-self:flex-start;" onclick="resetAppData()">🗑️ مسح بيانات التطبيق من هذا الجهاز</button>
          <div class="row between"><span class="small bold">صوت الإشعارات</span>
            <button class="switch" id="sound-switch" role="switch" aria-checked="${S.soundOn !== false}" aria-label="صوت الإشعارات" onclick="toggleSound()"></button></div>
          <div class="offline-note" style="text-align:start;">${cloudAvailable() ? 'المتاجر والقصص والمتابعة والرسائل محفوظة على خادم أسر شات. السلة والطلبات والمفضلة تبقى على هذا الجهاز.' : 'وضع بلا اتصال: البيانات محفوظة على هذا الجهاز وتُزامَن عند عودة الاتصال.'}</div>
        </div>`;
    }
    function resetAppData() {
      askConfirm('سيتم حذف السلة والطلبات والمفضلة وحساب المتجر المحفوظ من هذا الجهاز.', 'مسح كل شيء', 'مسح البيانات؟').then((ok) => {
        if (!ok) return;
        const wipe = () => { [KEY_STATE, KEY_ACCOUNTS, LEGACY_ACCOUNT, 'osar_chat_live_notifications_v1', 'osar_v3_msgs', KEY_CLOUD].forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} }); location.reload(); };
        if (cloudOn()) cloudSignOut().finally(wipe); else wipe();
      });
    }

    function renderProfileView() {
      const container = $('profile-dynamic-container');
      if (!container) return;
      if (!currentAccount) {
        container.innerHTML = `${buyerPanelHtml()}
          <div class="panel-box col" style="gap:11px;">
            <div style="text-align:center; padding:4px 0;">
              <div style="width:46px; height:46px; border-radius:15px; background:var(--saf-xl); color:var(--saf-d); display:flex; align-items:center; justify-content:center; margin:0 auto 7px; font-size:21px;">🏪</div>
              <h2 class="h2">بوابة الأسر المنتجة</h2>
              <p class="small muted" style="margin-top:3px;">سجّل متجرك وأرفق وثيقة الأسر المنتجة (PDF) للحصول على شارة بائع موثق ✓ والظهور على الخريطة</p>
            </div>
            <div class="auth-switch-tabs" role="tablist">
              <button type="button" role="tab" class="auth-tab-btn ${authPortalMode === 'register' ? 'active' : ''}" onclick="setAuthPortalMode('register')">تسجيل أسرة منتجة</button>
              <button type="button" role="tab" class="auth-tab-btn ${authPortalMode === 'login' ? 'active' : ''}" onclick="setAuthPortalMode('login')">دخول متجري</button>
            </div>
            ${authPortalMode === 'register' ? renderRegisterFormHTML() : renderLoginFormHTML()}
          </div>
          ${followedStoresPanelHtml()}
          ${prefsPanelHtml()}`;
        return;
      }

      const a = ensureAccountStoreFields(currentAccount);
      const tier = SUBSCRIPTION_TIERS[a.tierId];
      const used = a.products.length, pinned = a.products.filter((p) => p.pinned).length;
      const pct = Math.min(100, Math.round((used / tier.maxProducts) * 100));
      const an = a.analytics;
      const engagement = an.storyViews > 0 ? Math.min(100, Math.round(((an.cardClicks + an.ordersCount) / an.storyViews) * 100)) : 0;
      const adv = a.tierId === 'premium' || a.tierId === 'bronze';
      const myOrders = S.orders.filter((o) => o.famId === a.familyId);
      const pendingOrders = myOrders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
      const revenue = myOrders.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.total, 0);

      container.innerHTML = `
        <div class="panel-box col" style="gap:11px;">
          <div class="row between" style="align-items:flex-start;">
            <div class="row" style="gap:10px; min-width:0;">
              <div class="story-ring ${a.tierId === 'free' ? 'ring-emerald' : 'ring-yellow'}" style="width:52px; height:52px; flex-shrink:0;">${imgAvatar(familiesData.find((f) => f.id === a.familyId) || { id: a.familyId, avatar: a.avatar, name: a.storeName, category: a.category }, 'story-avatar')}</div>
              <div style="min-width:0;">
                <div class="row wrap" style="gap:5px;"><span style="font-size:14px; font-weight:900;">${esc(a.storeName)}</span><span class="verified-badge">أسرة موثقة ✓</span><span class="plan-tag-badge ${a.tierId}">${tier.name}</span></div>
                <div class="small muted" style="margin-top:2px;">${esc(a.categoryLabel)} • ${esc(a.district)}</div>
                <div class="tiny em" style="margin-top:3px;">📄 الوثيقة المعتمدة: ${esc(a.pdfFileName)}</div>
              </div>
            </div>
            <button onclick="logoutFamilyAccount()" class="btn btn-ghost sm">خروج</button>
          </div>

          <div class="row between" style="background:var(--bg-inset); border-radius:11px; padding:9px;">
            <div><div class="small bold">استقبال الطلبات</div><div class="tiny muted">${a.paused ? 'متوقف مؤقتاً — لن يتمكن العملاء من الطلب' : 'مفتوح حسب ساعات العمل'}</div></div>
            <button class="switch" role="switch" aria-checked="${!a.paused}" aria-label="استقبال الطلبات" onclick="toggleStorePaused()"></button>
          </div>

          <div class="row between" style="background:var(--bg-inset); border-radius:11px; padding:9px;">
            <div><div class="small bold">🛵 يوجد لدي توصيل</div><div class="tiny muted">${a.offersDelivery ? `مفعّل — يرى المشتري خيار التوصيل (رسوم ${money(a.deliveryFee)})` : 'غير مفعّل — المشتري يرى الاستلام من الأسرة فقط'}</div></div>
            <button class="switch" role="switch" aria-checked="${a.offersDelivery}" aria-label="يوجد لدي توصيل" onclick="toggleStoreDelivery()"></button>
          </div>

          <div style="background:var(--bg-inset); border:1px solid rgba(var(--w),0.08); border-radius:11px; padding:9px;">
            <div class="row between small" style="margin-bottom:5px;">
              <span class="bold price">${tier.name} • المثبّت ${pinned}/${tier.maxPinned}</span>
              <span style="font-weight:900;">${used} / ${tier.maxProducts} منتجات</span>
            </div>
            <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%;"></div></div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:7px;">
            <button onclick="openLiveCamera()" class="btn btn-yellow">📸 نشر قصة</button>
            <button onclick="openProductForm()" class="btn btn-emerald">+ منتج</button>
            <button onclick="openStoreEdit()" class="btn btn-ghost">✎ المتجر</button>
          </div>
        </div>

        ${myStoriesPanelHtml(a)}

        <div class="panel-box col">
          <div class="row between"><h3 class="h3">🛎️ الطلبات الواردة (${pendingOrders.length} جارية)</h3><span class="tiny muted">${myOrders.length} إجمالاً • ${money(revenue)} مُسلّمة</span></div>
          ${myOrders.length ? myOrders.slice(0, 5).map((o) => `
            <div class="my-prod">
              <div class="row between"><b style="font-size:12px;">${o.id} ${o.customerName ? '• ' + esc(o.customerName) : ''}</b><span class="status-pill ${o.status === 'cancelled' ? 'cancelled' : (o.status === 'delivered' ? 'final' : '')}">${STATUS_LABEL(o)[o.status]}</span></div>
              <div class="tiny muted">${o.items.map((i) => esc(i.name) + (i.optText ? ' (' + esc(i.optText) + ')' : '') + ' ×' + i.qty).join(' • ')}${o.coupon ? ' • 🎟️ ' + esc(o.coupon) : ''}</div>
              <div class="row between"><span class="tiny muted">${o.mode === 'delivery' ? '🛵 ' + esc(o.address) : '🏠 استلام'}</span><b class="price">${money(o.total)}</b></div>
              ${['new', 'preparing', 'ready'].includes(o.status) ? `<button class="btn btn-emerald sm" onclick="sellerAdvanceOrder('${o.id}')">${statusNextLabel(o)} ←</button>` : ''}
            </div>`).join('') : `<div class="empty-state" style="padding:14px;"><span class="ic">🛎️</span><p>لا توجد طلبات بعد. جرّب الطلب من متجرك لمعاينة الدورة كاملة.</p></div>`}
        </div>

        <div class="panel-box col">
          <div class="row between"><h3 class="h3">📊 إحصائيات المتجر الحية</h3><span class="tiny em bold">تحديث فوري</span></div>
          <div class="analytics-grid">
            <div class="stat-tile"><div class="stat-val">${an.storyViews}</div><div class="stat-lbl">مشاهدات القصص</div></div>
            <div class="stat-tile"><div class="stat-val">${an.cardClicks}</div><div class="stat-lbl">نقرات الخريطة والبطاقة</div></div>
            <div class="stat-tile"><div class="stat-val">${an.ordersCount}</div><div class="stat-lbl">الطلبات المنفذة</div></div>
            <div class="stat-tile"><div class="stat-val">${engagement}%</div><div class="stat-lbl">معدل التفاعل (${used}/${tier.maxProducts})</div></div>
          </div>
        </div>

        <div class="panel-box col">
          <div class="row between"><h3 class="h3">🔔 بث إشعار فوري للمتابعين</h3><span class="tiny price bold">أُرسل: ${an.followerBroadcasts}</span></div>
          <div class="row">
            <input id="broadcast-msg-input" type="text" aria-label="نص الإشعار" placeholder="مثال: دفعة جديدة من الكيك الآن" class="dark-input" style="font-size:11px; padding:8px 10px;">
            <button type="button" onclick="broadcastInstantFollowerNotification()" class="btn btn-yellow sm" style="flex-shrink:0;">إرسال</button>
          </div>
        </div>

        ${storeCouponsPanelHtml(a)}

        <div class="panel-box col" style="gap:9px;">
          <div class="row between">
            <h3 class="h3">متجري ومنتجاتي (${used}/${tier.maxProducts})</h3>
            <button onclick="switchTab('map'); focusFamilyCard('${a.familyId}')" class="link-btn">معاينة على الخريطة ←</button>
          </div>
          ${used ? sortedProducts(a).map((p) => `
            <div class="my-prod ${p.pinned ? 'pinned' : ''} ${p.available === false ? 'off' : ''}">
              <div class="row" style="gap:8px; min-width:0;">
                ${imgProd({ category: a.category }, p, 'img-sq', '')}
                <div class="grow">
                  <div class="row wrap" style="gap:5px;"><span style="font-size:12px; font-weight:800;">${esc(p.name)}</span>${p.pinned ? '<span class="pinned-pill">مثبّت ★</span>' : ''}${p.available === false ? '<span class="unavail-tag">غير متوفر</span>' : ''}</div>
                  <div class="price" style="font-size:11px;">${hasOptions(p) ? 'من ' + money(fromPrice(p)) : money(p.price)}</div>
                </div>
                <div class="col" style="align-items:center; gap:2px;">
                  <button class="switch" role="switch" aria-checked="${p.available !== false}" aria-label="توفر ${esc(p.name)}" onclick="toggleProductAvail('${p.id}')"></button>
                  <span class="tiny muted">${p.available !== false ? 'متوفر' : 'متوقف'}</span>
                </div>
              </div>
              ${myProdOptionsChipsHtml(p)}
              <div class="row wrap" style="gap:5px;">
                <button class="btn btn-ghost sm" onclick="openProductForm('${p.id}')">✎ تعديل</button>
                <button class="btn btn-ghost sm" style="${p.pinned ? 'border-color:var(--snap-yellow);' : ''}" onclick="togglePinProduct('${p.id}')">${p.pinned ? 'إلغاء التثبيت' : (adv ? 'تثبيت ★' : 'ترقية ★')}</button>
                <button class="btn btn-danger sm" onclick="deleteMyProduct('${p.id}')">حذف</button>
              </div>
            </div>`).join('') : `<div class="empty-state"><span class="ic">📦</span><b>لا توجد منتجات بعد</b><p>أضف أول منتج ليظهر لعملائك على الخريطة وفي متجرك.</p><button class="btn btn-emerald sm" onclick="openProductForm()">+ إضافة منتج</button></div>`}
        </div>

        <div class="panel-box col" style="gap:9px;">
          <div><h3 class="h3">باقات الاشتراك للأسر المنتجة</h3><p class="small muted" style="margin-top:2px;">اختر الباقة المناسبة لزيادة عدد منتجاتك ومضاعفة ظهورك على الخريطة (تجريبي — بدون دفع فعلي)</p></div>
          ${Object.values(SUBSCRIPTION_TIERS).map((t) => {
            const cur = a.tierId === t.id, br = t.id === 'bronze';
            return `
              <div class="tier-card ${cur ? 'active-tier' : ''} ${br ? 'bronze-tier' : ''}">
                ${t.id === 'premium' ? `<span class="tier-popular-tag">${t.badge}</span>` : ''}
                <div class="row between">
                  <div><div style="font-size:13.5px; font-weight:900;">${t.name}</div><div class="small em bold">حتى ${t.maxProducts} منتجات</div></div>
                  <div class="price" style="font-size:12.5px;">${t.priceLabel}</div>
                </div>
                <ul class="tier-features-list">${t.features.map((f) => `<li>✓ ${f}</li>`).join('')}</ul>
                <button onclick="selectSubscriptionTier('${t.id}')" class="btn ${cur ? 'btn-emerald' : 'btn-yellow'} block">${cur ? 'باقتك الحالية المفعّلة ✓' : `الترقية إلى ${t.name}`}</button>
              </div>`;
          }).join('')}
        </div>
        ${followedStoresPanelHtml()}
          ${prefsPanelHtml()}`;
    }

    // ---------- التسجيل والدخول ----------
    function renderRegisterFormHTML() {
      const ok = Boolean(pendingPdfDoc);
      return `
        <form onsubmit="handleFamilyRegistration(event)" class="col" style="gap:9px;" novalidate>
          <div class="field-group"><label class="field-label" for="reg-store-name">اسم المتجر / الأسرة المنتجة <span class="req">*</span></label>
            <input id="reg-store-name" type="text" maxlength="40" placeholder="مثال: مطبخ أم سعود للأكلات الشعبية" class="dark-input"></div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div class="field-group"><label class="field-label" for="reg-category">التصنيف <span class="req">*</span></label>
              <select id="reg-category" class="dark-input"><option value="food">أكلات بيتية</option><option value="sweets">حلويات وقهوة</option><option value="crafts">حِرف وتطريز</option></select></div>
            <div class="field-group"><label class="field-label" for="reg-district">المدينة / الحي <span class="req">*</span></label>
              <input id="reg-district" type="text" maxlength="40" placeholder="الرياض - الياسمين" class="dark-input"></div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div class="field-group"><label class="field-label" for="reg-phone">رقم الجوال / واتساب <span class="req">*</span></label>
              <input id="reg-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05XXXXXXXX" class="dark-input"></div>
            <div class="field-group"><label class="field-label" for="reg-pass">كلمة المرور <span class="req">*</span></label>
              <input id="reg-pass" type="password" autocomplete="new-password" minlength="6" placeholder="6 أحرف على الأقل" class="dark-input"></div>
          </div>
          <div class="field-group">
            <label class="field-label" for="reg-pdf-input">إرفاق وثيقة الأسر المنتجة (PDF فقط) <span class="req">*</span></label>
            <label class="pdf-drop-box ${ok ? 'attached' : ''}">
              <span style="font-size:19px;">${ok ? '✅' : '📄'}</span>
              <span style="font-size:11.5px; font-weight:900; color:${ok ? 'var(--emerald-text2)' : 'var(--accent-text)'};">${ok ? `تم إرفاق: ${esc(pendingPdfDoc.name)}` : 'اضغط لرفع وثيقة الأسر المنتجة (PDF)'}</span>
              <span class="tiny muted" style="line-height:1.5;">
                ${ok ? `الحجم: ${pendingPdfDoc.sizeKb} كيلوبايت • جاهز للتوثيق` : 'إلزامي للحصول على شارة بائع موثق ✓ — إذا لم تتوفر لديك، يمكنك '}
                ${!ok ? `<a href="https://www.sdb.gov.sa/ar/electronic-services/productive-family-certificate" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" style="color:var(--emerald-text); font-weight:800; text-decoration:underline;">إصدار وثيقة</a>` : ''}
              </span>
              <input id="reg-pdf-input" type="file" accept="application/pdf" onchange="handlePdfUpload(event)" style="display:none;">
            </label>
          </div>
          <button type="submit" class="btn btn-emerald block" style="padding:11px;">إكمال التسجيل وتفعيل شارة بائع موثق ✓</button>
          <div class="offline-note">${cloudAvailable() ? 'يُنشأ متجرك على خادم أسر شات ويظهر لكل المستخدمين. الوثيقة لا تُرفع حالياً (يُحفظ اسمها فقط)، وشارة التوثيق تمنحها الإدارة بعد المراجعة.' : 'وضع بلا اتصال: تُحفظ بياناتك على جهازك فقط.'}</div>
        </form>`;
    }
    function renderLoginFormHTML() {
      return `
        <form onsubmit="handleFamilyLogin(event)" class="col" style="gap:10px;" novalidate>
          <div class="field-group"><label class="field-label" for="login-phone">رقم الجوال المسجّل <span class="req">*</span></label>
            <input id="login-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05XXXXXXXX" class="dark-input"></div>
          <div class="field-group"><label class="field-label" for="login-password">كلمة المرور <span class="req">*</span></label>
            <input id="login-password" type="password" autocomplete="current-password" placeholder="••••••••" class="dark-input"></div>
          <button type="submit" class="btn btn-yellow block" style="padding:11px;">دخول إلى لوحة متجري</button>
          <button type="button" class="btn btn-emerald block" style="padding:11px;" onclick="loginDemoAccount()">🧪 دخول بالحساب التجريبي</button>
          <div class="tiny muted" style="text-align:center;">الحساب التجريبي: الجوال 0500000000 • كلمة المرور 123456</div>
          ${accounts.length && !cloudAvailable() ? `<div class="tiny muted" style="text-align:center;">حسابات محفوظة على هذا الجهاز: ${accounts.map((x) => esc(x.storeName)).join('، ')}</div>` : ''}
        </form>`;
    }
    function setAuthPortalMode(mode) { authPortalMode = mode; renderProfileView(); }

    function handlePdfUpload(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!(file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) { showToast('يرجى إرفاق وثيقة الأسر المنتجة بصيغة PDF فقط', 'err'); e.target.value = ''; return; }
      if (file.size > 10 * 1024 * 1024) { showToast('حجم الملف كبير (الحد 10 ميجابايت)', 'err'); e.target.value = ''; return; }
      // نحفظ القيم المدخلة قبل إعادة الرسم
      const keep = ['reg-store-name', 'reg-category', 'reg-district', 'reg-phone', 'reg-pass'].map((id) => [id, $(id)?.value]);
      pendingPdfDoc = { name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)) };
      renderProfileView();
      keep.forEach(([id, v]) => { if ($(id) && v != null) $(id).value = v; });
      showToast('تم إرفاق وثيقة PDF بنجاح');
    }

    function handleFamilyRegistration(e) {
      e.preventDefault();
      const storeName = $('reg-store-name').value.trim(), phone = $('reg-phone').value.trim(), district = $('reg-district').value.trim();
      const category = $('reg-category').value, pass = $('reg-pass').value;
      if (storeName.length < 3) { showToast('اكتب اسم المتجر (3 أحرف على الأقل)', 'err'); $('reg-store-name').focus(); return; }
      if (!district) { showToast('أدخل المدينة / الحي', 'err'); $('reg-district').focus(); return; }
      if (!validSaPhone(phone)) { showToast('رقم الجوال غير صحيح — مثال: 0512345678', 'err'); $('reg-phone').focus(); return; }
      if (pass.length < 6) { showToast('كلمة المرور 6 أحرف على الأقل', 'err'); $('reg-pass').focus(); return; }
      if (!pendingPdfDoc) { showToast('إرفاق وثيقة الأسر المنتجة بصيغة PDF إلزامي لإتمام التسجيل', 'err'); return; }
      if (cloudAvailable()) {
        const btn = e.target.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
        cloudFamilyRegistration({ storeName, phone, district, category, pass, pdfName: pendingPdfDoc.name }).then((ok) => {
          if (btn) btn.disabled = false;
          if (!ok) return;
          pendingPdfDoc = null;
          if (currentAccount) { activeFloatingFamilyIds = [currentAccount.familyId, 'fam-bait']; showFloatingCards = true; }
          refreshAllViews();
          showToast(`تم تسجيل ${storeName} ✓ — متجرك ظاهر الآن لكل المستخدمين`);
        });
        return;
      }
      if (accounts.some((a) => waNumber(a.phone) === waNumber(phone))) { showToast('هذا الرقم مسجّل مسبقاً — سجّل دخولك', 'err'); setAuthPortalMode('login'); return; }

      const first = { id: 'up-' + Date.now(), name: 'طبق اليوم الخاص', price: 28, image: catPhoto(category), desc: 'طبق اليوم من مطبخنا — عدّل الاسم والسعر من لوحة المتجر.', available: true, pinned: false };
      currentAccount = {
        familyId: 'fam-user-' + Date.now(), storeName, phone, passHash: passHash(pass), category, categoryLabel: CAT_LABEL[category], district,
        verified: true, tierId: 'free', pdfFileName: pendingPdfDoc.name, avatar: '', products: [first], stories: [],
        analytics: { storyViews: 14, cardClicks: 6, ordersCount: 0, followerBroadcasts: 0 },
        coupons: [{ id: 'cpn-default', code: 'OSAR15', discountPercent: 15, active: true }], createdAt: Date.now()
      };
      accounts.push(currentAccount);
      S.session = phone; pendingPdfDoc = null;
      persistAccount(); saveState();
      syncRegisteredFamilyToMap();
      activeFloatingFamilyIds = [currentAccount.familyId, 'fam-bait']; showFloatingCards = true;
      refreshAllViews();
      showToast(`تم تسجيل ${storeName} ومنح شارة بائع موثق ✓`);
    }

    function handleFamilyLogin(e) {
      e.preventDefault();
      const phone = $('login-phone').value.trim(), pw = $('login-password').value;
      if (!phone || !pw) { showToast('أدخل رقم الجوال وكلمة المرور', 'err'); return; }
      if (cloudAvailable()) { cloudFamilyLogin(phone, pw); return; }
      const acc = accounts.find((a) => waNumber(a.phone) === waNumber(phone));
      if (!acc) { showToast('لا يوجد متجر بهذا الرقم — سجّل أسرتك أولاً', 'err'); setAuthPortalMode('register'); return; }
      if (acc.passHash && acc.passHash !== passHash(pw) && !(acc.isDemo && pw === '1234')) { showToast('كلمة المرور غير صحيحة', 'err'); return; }
      currentAccount = acc; S.session = acc.phone; saveState();
      ensureAccountStoreFields(acc); syncRegisteredFamilyToMap();
      refreshAllViews();
      showToast(`مرحباً بعودتك إلى ${acc.storeName}`);
    }

    function logoutFamilyAccount() {
      if (cloudOn()) { cloudSignOut().then(() => showToast('تم تسجيل الخروج — متجرك محفوظ على الخادم')); return; }
      if (currentAccount) {
        familiesData = familiesData.filter((f) => f.id !== currentAccount.familyId);
        activeFloatingFamilyIds = activeFloatingFamilyIds.filter((id) => id !== currentAccount.familyId);
        if (!activeFloatingFamilyIds.length) activeFloatingFamilyIds = ['fam-warda', 'fam-bait'];
      }
      currentAccount = null; pendingPdfDoc = null; S.session = null; saveState();
      refreshAllViews();
      showToast('تم تسجيل الخروج — بيانات متجرك محفوظة لدخولك لاحقاً');
    }

    // ---------- بث / كوبونات / باقات ----------
    function broadcastInstantFollowerNotification() {
      if (!currentAccount) return;
      const tier = SUBSCRIPTION_TIERS[currentAccount.tierId] || SUBSCRIPTION_TIERS.free;
      const msg = ($('broadcast-msg-input')?.value || '').trim() || `جديد ${currentAccount.storeName}: منتجات طازجة متوفرة الآن للطلب السريع!`;
      addNotif({ type: 'promo', famId: currentAccount.familyId, title: `${currentAccount.storeName} (أسرة موثقة ✓)`, planLabel: tier.name, planId: tier.id, message: msg, icon: tier.id === 'bronze' ? '👑' : (tier.id === 'premium' ? '⚡' : '🔔') }, true);
      currentAccount.analytics.followerBroadcasts = (currentAccount.analytics.followerBroadcasts || 0) + 1;
      persistAccount(); renderProfileView();
      showToast('تم إرسال الإشعار الفوري للمتابعين في تبويب الإشعارات');
    }
    // ---------- الكوبونات (للتاجر) ----------
    function normStoreCoupons(arr) {
      return (Array.isArray(arr) ? arr : []).map((c, i) => ({
        id: c.id || ('cpn-' + i), code: String(c.code || '').toUpperCase(), kind: c.kind === 'fixed' ? 'fixed' : 'percent',
        value: Number(c.value ?? c.discountPercent ?? c.pct) || 10, minOrder: Number(c.minOrder) || 0, expiresAt: c.expiresAt || '',
        maxUses: Number(c.maxUses) || 0, uses: Number(c.uses) || 0, active: c.active !== false, cloud: !!c.cloud
      })).filter((c) => c.code);
    }
    function couponStateLabel(c, enabled) {
      if (!enabled) return ['off', 'الكوبونات متوقفة'];
      if (!c.active) return ['off', 'متوقف'];
      if (c.expiresAt && Date.parse(c.expiresAt) < Date.now()) return ['warn', 'منتهي'];
      if (c.maxUses && c.uses >= c.maxUses) return ['warn', 'نفد'];
      return ['on', 'مفعّل'];
    }
    function storeCouponsPanelHtml(a) {
      const en = a.couponsEnabled !== false;
      const list = normStoreCoupons(a.coupons);
      return `<div class="panel-box col cp-panel" id="coupons-panel">
          <div class="cp-head"><div><h3 class="h3">🎟️ الكوبونات</h3><small>خصومات خاصة بمتجرك — لا يراها أحد إلا من تعطيه الكود</small></div>
            <button type="button" id="cp-store-toggle" class="d1-switch" role="switch" aria-checked="${en}" aria-label="تفعيل الكوبونات في متجري" onclick="toggleStoreCoupons()"><i></i></button></div>
          ${en ? '' : '<div class="cp-note">الكوبونات متوقفة لكامل المتجر — أي كود يُدخله المشتري سيُرفض.</div>'}
          <div class="cp-form">
            <input id="new-coupon-code" type="text" maxlength="20" aria-label="كود الكوبون" placeholder="الكود (مثال: VIP20)" class="d1-input" style="text-transform:uppercase;">
            <div class="cp-kind" role="radiogroup" aria-label="نوع الخصم">
              <button type="button" role="radio" id="cp-kind-percent" aria-checked="true" class="on" onclick="setCouponKind('percent')">نسبة %</button>
              <button type="button" role="radio" id="cp-kind-fixed" aria-checked="false" onclick="setCouponKind('fixed')">مبلغ ر.س</button>
            </div>
            <div class="cp-grid">
              <label><small>قيمة الخصم</small><input id="new-coupon-value" type="number" min="1" max="90" value="15" class="d1-input" inputmode="decimal"></label>
              <label><small>حد أدنى للطلب (اختياري)</small><input id="new-coupon-min" type="number" min="0" placeholder="—" class="d1-input" inputmode="decimal"></label>
              <label><small>ينتهي في (اختياري)</small><input id="new-coupon-exp" type="date" class="d1-input"></label>
              <label><small>أقصى عدد استخدام (اختياري)</small><input id="new-coupon-max" type="number" min="1" placeholder="بلا حد" class="d1-input" inputmode="numeric"></label>
            </div>
            <button type="button" id="cp-create" class="d1-btn saffron block" onclick="createStoreCoupon()">${IC('plus', 15, 2.6)} إنشاء كوبون</button>
          </div>
          ${list.length ? `<div class="cp-list">${list.map((c) => { const [k, lbl] = couponStateLabel(c, en); return `
            <div class="cp-item ${k}" data-coupon="${esc(c.code)}">
              <div class="cp-code"><b dir="ltr">${esc(c.code)}</b><span class="cp-state ${k}">${lbl}</span></div>
              <div class="cp-meta">${c.kind === 'percent' ? `خصم ${c.value}%` : `خصم ${money(c.value)}`}${c.minOrder ? ` · حد أدنى ${money(c.minOrder)}` : ''}${c.expiresAt ? ` · حتى ${esc(String(c.expiresAt).slice(0, 10))}` : ''}</div>
              <div class="cp-uses">استُخدم <b class="cp-uses-n">${c.uses}</b>${c.maxUses ? ` من ${c.maxUses}` : ''} مرة</div>
              <div class="cp-actions">
                <button type="button" class="d1-switch sm cp-toggle" role="switch" aria-checked="${c.active}" aria-label="تفعيل الكوبون ${esc(c.code)}" onclick="toggleStoreCoupon('${esc(c.id)}')"><i></i></button>
                <button type="button" class="d1-iconbtn sm cp-del" aria-label="حذف الكوبون ${esc(c.code)}" onclick="deleteStoreCoupon('${esc(c.id)}')">${IC('trash', 15)}</button>
              </div>
            </div>`; }).join('')}</div>` : '<p class="small muted">لا توجد كوبونات بعد.</p>'}
        </div>`;
    }
    let newCouponKind = 'percent';
    function setCouponKind(k) {
      newCouponKind = k;
      ['percent', 'fixed'].forEach((x) => { const b = $('cp-kind-' + x); if (b) { b.classList.toggle('on', x === k); b.setAttribute('aria-checked', x === k); } });
      const v = $('new-coupon-value'); if (v) v.max = k === 'percent' ? 90 : 100000;
    }
    async function createStoreCoupon() {
      if (!currentAccount) return;
      ensureAccountStoreFields(currentAccount);
      const code = ($('new-coupon-code')?.value || '').trim().toUpperCase().replace(/\s+/g, '');
      const value = Number($('new-coupon-value')?.value);
      const minOrder = Number($('new-coupon-min')?.value) || 0, maxUses = Math.round(Number($('new-coupon-max')?.value) || 0);
      const exp = $('new-coupon-exp')?.value || '';
      if (code.length < 3 || code.length > 20) { showToast('الكود من 3 إلى 20 حرفاً/رقماً بدون مسافات', 'err'); $('new-coupon-code')?.focus(); return; }
      if (GLOBAL_COUPONS[code] || currentAccount.coupons.some((c) => c.code === code)) { showToast('هذا الكود مستخدم مسبقاً', 'err'); return; }
      if (!(value > 0) || (newCouponKind === 'percent' && value > 90)) { showToast(newCouponKind === 'percent' ? 'النسبة بين 1 و 90%' : 'أدخل مبلغ خصم صحيح', 'err'); return; }
      const c = { id: 'cp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), code, kind: newCouponKind, value, minOrder, maxUses,
        expiresAt: exp ? new Date(exp + 'T23:59:59').toISOString() : '', uses: 0, active: true };
      if (!(await cloudSaveCoupon(c))) return;
      currentAccount.coupons.unshift(c);
      persistAccount(); syncRegisteredFamilyToMap(); renderProfileView();
      showToast(`تم إنشاء كوبون ${code} — ${c.kind === 'percent' ? value + '%' : money(value)}`);
    }
    async function toggleStoreCoupon(id) {
      const cp = currentAccount?.coupons.find((c) => c.id === id);
      if (!cp) return;
      cp.active = !cp.active;
      if (!(await cloudSaveCoupon(cp))) { cp.active = !cp.active; return; }
      persistAccount(); syncRegisteredFamilyToMap(); renderProfileView();
      showToast(cp.active ? `تم تفعيل الكوبون ${cp.code}` : `تم إيقاف الكوبون ${cp.code}`);
    }
    async function deleteStoreCoupon(id) {
      if (!currentAccount) return;
      const cp = currentAccount.coupons.find((c) => c.id === id);
      if (!cp) return;
      const ok = await askConfirm(`سيتم حذف الكوبون «${cp.code}» نهائياً.`, 'حذف الكوبون');
      if (!ok) return;
      await cloudDeleteCoupon(id);
      currentAccount.coupons = currentAccount.coupons.filter((c) => c.id !== id);
      persistAccount(); syncRegisteredFamilyToMap(); renderProfileView(); showToast('تم حذف الكوبون');
    }
    function toggleStoreCoupons() {
      if (!currentAccount) return;
      currentAccount.couponsEnabled = currentAccount.couponsEnabled === false;
      persistAccount(); syncRegisteredFamilyToMap(); renderProfileView();
      showToast(currentAccount.couponsEnabled ? 'تم تفعيل الكوبونات في متجرك' : 'تم إيقاف كل الكوبونات في متجرك');
    }
    function selectSubscriptionTier(tierId) {
      if (!currentAccount || !SUBSCRIPTION_TIERS[tierId]) return;
      currentAccount.tierId = tierId;
      const maxPinned = SUBSCRIPTION_TIERS[tierId].maxPinned || 0;
      let seen = 0;
      currentAccount.products = currentAccount.products.map((p) => (p.pinned && seen < maxPinned ? (seen++, p) : { ...p, pinned: false }));
      persistAccount(); syncRegisteredFamilyToMap(); refreshAllViews();
      showToast(`تم تفعيل ${SUBSCRIPTION_TIERS[tierId].name} بنجاح!`);
    }
    function toggleStorePaused() {
      if (!currentAccount) return;
      currentAccount.paused = !currentAccount.paused;
      persistAccount(); syncRegisteredFamilyToMap(); refreshAllViews();
      showToast(currentAccount.paused ? 'تم إيقاف استقبال الطلبات مؤقتاً' : 'تم استئناف استقبال الطلبات');
    }

    function toggleStoreDelivery() {
      if (!currentAccount) return;
      currentAccount.offersDelivery = !currentAccount.offersDelivery;
      persistAccount(); syncRegisteredFamilyToMap(); refreshAllViews();
      if ($('cart-modal').classList.contains('open')) renderCart();
      showToast(currentAccount.offersDelivery ? 'تم تفعيل التوصيل — سيظهر للمشتري خيار التوصيل 🛵' : 'تم إيقاف التوصيل — المشتري يرى الاستلام فقط');
    }
    function toggleSeDelivery(btn) { btn.setAttribute('aria-checked', btn.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); }

    // ---------- المنتجات: إضافة / تعديل / توفر / تثبيت / حذف ----------
    const pe = { id: null, img: '' };
    function openProductForm(id) {
      if (!currentAccount) { switchTab('profile'); showToast('يرجى تسجيل متجرك أولاً من حسابي'); return; }
      const tier = SUBSCRIPTION_TIERS[currentAccount.tierId] || SUBSCRIPTION_TIERS.free;
      const p = id ? currentAccount.products.find((x) => x.id === id) : null;
      if (!p && currentAccount.products.length >= tier.maxProducts) { showToast(`وصلت للحد الأقصى (${tier.maxProducts} منتجات) — اختر باقة أعلى لإضافة المزيد`, 'err'); return; }
      pe.id = p ? p.id : null; pe.img = p ? (p.image || '') : '';
      $('pe-title').textContent = p ? 'تعديل المنتج' : 'إضافة منتج لمتجرك';
      $('pe-submit').textContent = p ? 'حفظ التعديلات' : 'حفظ ونشر المنتج في متجري';
      $('modal-tier-quota-hint').textContent = p ? '' : `المتاح في باقتك: ${currentAccount.products.length} من ${tier.maxProducts} منتجات`;
      $('pe-name').value = p ? p.name : ''; $('pe-price').value = p ? p.price : ''; $('pe-desc').value = p ? p.desc || '' : '';
      $('pe-avail').value = p && p.available === false ? '0' : '1'; $('pe-file').value = '';
      peOptionsInit(p);
      updatePeImage();
      openModal('product-edit-modal', '#pe-name');
    }
    function updatePeImage() {
      const prev = $('pe-preview');
      if (pe.img) { prev.src = pe.img; prev.hidden = false; $('pe-img-label').textContent = '✅ صورة المنتج جاهزة — اضغط لتغييرها'; $('pe-img-remove').hidden = false; }
      else { prev.hidden = true; prev.removeAttribute('src'); $('pe-img-label').textContent = '📷 إرفاق صورة للمنتج (اختياري)'; $('pe-img-remove').hidden = true; }
    }
    async function handleProductImage(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { showToast('اختر ملف صورة صالح', 'err'); return; }
      try { pe.img = await fileToDataUrl(file, 640, 0.78); updatePeImage(); } catch (er) { showToast('تعذّر قراءة الصورة', 'err'); }
    }
    function removeProductImage() { pe.img = ''; $('pe-file').value = ''; updatePeImage(); }
    function closeProductEdit() { closeModalEl('product-edit-modal'); }

    function submitProductForm(e) {
      e.preventDefault();
      if (!currentAccount) return;
      const name = $('pe-name').value.trim(), price = Number($('pe-price').value);
      if (name.length < 2) { showToast('اكتب اسم المنتج', 'err'); $('pe-name').focus(); return; }
      if (!(price >= 1 && price <= 9999)) { showToast('أدخل سعراً صحيحاً بين 1 و 9999 ر.س', 'err'); $('pe-price').focus(); return; }
      const desc = $('pe-desc').value.trim(), available = $('pe-avail').value === '1';
      const options = peCollectOptions();
      if (pe.id) {
        const p = currentAccount.products.find((x) => x.id === pe.id);
        if (!p) return;
        Object.assign(p, { name, price, desc, available, image: pe.img, options });
      } else {
        const tier = SUBSCRIPTION_TIERS[currentAccount.tierId] || SUBSCRIPTION_TIERS.free;
        if (currentAccount.products.length >= tier.maxProducts) { closeProductEdit(); showToast(`وصلت للحد الأقصى (${tier.maxProducts} منتجات) في ${tier.name}`, 'err'); return; }
        currentAccount.products.unshift({ id: 'up-' + Date.now(), name, price, desc, available, image: pe.img, pinned: false, options });
      }
      if (!persistAccount()) return;
      closeProductEdit(); syncRegisteredFamilyToMap(); refreshAllViews();
      showToast(pe.id ? 'تم حفظ التعديلات ✓' : 'تمت إضافة المنتج لمتجرك الموثق ✓');
    }
    function toggleProductAvail(id) {
      const p = currentAccount?.products.find((x) => x.id === id);
      if (!p) return;
      p.available = p.available === false;
      persistAccount(); syncRegisteredFamilyToMap(); refreshAllViews(); updateCartUI();
      showToast(p.available ? `"${p.name}" متوفر الآن` : `"${p.name}" غير متوفر حالياً`);
    }
    function togglePinProduct(id) {
      if (!currentAccount) return;
      const tier = SUBSCRIPTION_TIERS[currentAccount.tierId] || SUBSCRIPTION_TIERS.free;
      if (!tier.maxPinned) { showToast('تثبيت المنتجات متاح في الباقة المميزة والبرونزية', 'err'); return; }
      const p = currentAccount.products.find((x) => x.id === id);
      if (!p) return;
      if (!p.pinned && currentAccount.products.filter((x) => x.pinned).length >= tier.maxPinned) { showToast(`يمكنك تثبيت حتى ${tier.maxPinned} منتجات فقط`, 'err'); return; }
      p.pinned = !p.pinned;
      persistAccount(); syncRegisteredFamilyToMap(); refreshAllViews();
      showToast(p.pinned ? `تم تثبيت "${p.name}" في المقدمة ★` : `تم إلغاء تثبيت "${p.name}"`);
    }
    function deleteMyProduct(id) {
      const p = currentAccount?.products.find((x) => x.id === id);
      if (!p) return;
      askConfirm(`سيتم حذف «${p.name}» نهائياً من متجرك.`, 'حذف المنتج').then((ok) => {
        if (!ok) return;
        currentAccount.products = currentAccount.products.filter((x) => x.id !== id);
        persistAccount(); syncRegisteredFamilyToMap(); refreshAllViews(); updateCartUI();
        showToast('تم حذف المنتج من متجرك');
      });
    }

    // ---------- تعديل بيانات المتجر ----------
    let storeEditAvatar = null;
    function openStoreEdit() {
      if (!currentAccount) return;
      const a = ensureAccountStoreFields(currentAccount);
      storeEditAvatar = a.avatar || '';
      $('store-edit-sheet').innerHTML = `
        <div class="row between"><h3 class="h2">تعديل بيانات المتجر</h3><button type="button" onclick="closeStoreEdit()" class="x-btn" aria-label="إغلاق">✕</button></div>
        <div class="sheet-scroll" style="padding:0; max-height:62dvh;">
          <label class="upload-box" for="se-avatar-file"><img id="se-avatar-prev" alt="شعار المتجر" src="${esc(storeEditAvatar || catPhoto(a.category))}"><div class="grow"><div class="small bold">شعار / صورة المتجر</div><div class="tiny muted">اضغط لاختيار صورة</div></div>
            <input id="se-avatar-file" type="file" accept="image/*" style="display:none;" onchange="handleStoreAvatar(event)"></label>
          <div class="field-group"><label class="field-label" for="se-name">اسم المتجر</label><input id="se-name" class="dark-input" maxlength="40" value="${esc(a.storeName)}"></div>
          <div class="field-group"><label class="field-label" for="se-district">المدينة / الحي</label><input id="se-district" class="dark-input" maxlength="40" value="${esc(a.district)}"></div>
          <div class="field-group"><label class="field-label" for="se-phone">جوال / واتساب</label><input id="se-phone" class="dark-input" type="tel" value="${esc(a.phone)}"></div>
          <div class="field-group"><label class="field-label" for="se-bio">نبذة عن الأسرة</label><textarea id="se-bio" class="dark-input" maxlength="220">${esc(a.bio)}</textarea></div>
          <div class="time-row"><div class="field-group"><label class="field-label" for="se-open">يفتح</label><input id="se-open" class="dark-input" type="time" value="${esc(a.hours.open)}"></div>
            <div class="field-group"><label class="field-label" for="se-close">يغلق</label><input id="se-close" class="dark-input" type="time" value="${esc(a.hours.close)}"></div></div>
          <div class="row between" style="background:var(--bg-inset); border-radius:11px; padding:9px;">
            <div><div class="small bold">🛵 يوجد لدي توصيل</div><div class="tiny muted">عند التفعيل يظهر للمشتري خيار التوصيل ورسومه</div></div>
            <button type="button" id="se-delivery" class="switch" role="switch" aria-checked="${a.offersDelivery}" aria-label="يوجد لدي توصيل" onclick="toggleSeDelivery(this)"></button>
          </div>
          <div class="time-row"><div class="field-group"><label class="field-label" for="se-fee">رسوم التوصيل (ر.س)</label><input id="se-fee" class="dark-input" type="number" min="0" max="200" value="${a.deliveryFee}"></div>
            <div class="field-group"><label class="field-label" for="se-free">توصيل مجاني فوق (ر.س)</label><input id="se-free" class="dark-input" type="number" min="0" max="2000" value="${a.freeFrom}"></div></div>
          <div class="time-row"><div class="field-group"><label class="field-label" for="se-min">الحد الأدنى للتوصيل</label><input id="se-min" class="dark-input" type="number" min="0" max="2000" value="${a.minOrder}"></div>
            <div class="field-group"><label class="field-label" for="se-prep">مدة التجهيز</label><input id="se-prep" class="dark-input" maxlength="24" value="${esc(a.prep)}"></div></div>
          <div class="field-group"><label class="field-label" for="se-pass">كلمة مرور جديدة (اختياري)</label><input id="se-pass" class="dark-input" type="password" autocomplete="new-password" placeholder="اتركها فارغة دون تغيير"></div>
        </div>
        <button type="submit" class="btn btn-emerald block" style="padding:11px;">حفظ التغييرات</button>`;
      openModal('store-edit-modal', '#se-name');
    }
    async function handleStoreAvatar(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      try { storeEditAvatar = await fileToDataUrl(file, 240, 0.8); $('se-avatar-prev').src = storeEditAvatar; } catch (er) { showToast('تعذّر قراءة الصورة', 'err'); }
    }
    function closeStoreEdit() { closeModalEl('store-edit-modal'); }
    function submitStoreEdit(e) {
      e.preventDefault();
      const a = currentAccount;
      if (!a) return;
      const name = $('se-name').value.trim(), district = $('se-district').value.trim(), phone = $('se-phone').value.trim();
      if (name.length < 3) { showToast('اسم المتجر قصير جداً', 'err'); return; }
      if (!district) { showToast('أدخل الحي', 'err'); return; }
      if (!validSaPhone(phone)) { showToast('رقم الجوال غير صحيح', 'err'); return; }
      if (!a.cloud && accounts.some((x) => x !== a && waNumber(x.phone) === waNumber(phone))) { showToast('هذا الرقم مستخدم في متجر آخر', 'err'); return; }
      const pw = $('se-pass').value;
      if (pw && pw.length < 6) { showToast('كلمة المرور 6 أحرف على الأقل', 'err'); return; }
      if (pw && a.cloud && cloudOn()) sb.auth.updateUser({ password: pw }).then(({ error }) => showToast(error ? 'تعذّر تغيير كلمة المرور' : 'تم تغيير كلمة المرور ✓', error ? 'err' : undefined));
      Object.assign(a, {
        storeName: name, district, bio: $('se-bio').value.trim(), avatar: storeEditAvatar || '',
        hours: { open: $('se-open').value || '09:00', close: $('se-close').value || '22:00' },
        offersDelivery: $('se-delivery') ? $('se-delivery').getAttribute('aria-checked') === 'true' : a.offersDelivery,
        deliveryFee: clamp(Number($('se-fee').value) || 0, 0, 200), freeFrom: clamp(Number($('se-free').value) || 0, 0, 2000),
        minOrder: clamp(Number($('se-min').value) || 0, 0, 2000), prep: $('se-prep').value.trim() || a.prep
      });
      a.phone = phone; S.session = phone;
      if (pw) a.passHash = passHash(pw);
      if (!persistAccount()) return;
      saveState(); closeStoreEdit(); syncRegisteredFamilyToMap(); refreshAllViews();
      showToast('تم حفظ بيانات المتجر ✓');
    }

    // ==================================================================
    //  التهيئة
    // ==================================================================
    function bootstrapApp() {
      applyTheme(S.theme);
      if (!S.notifs) { S.notifs = seedNotifs(); saveState(); }
      loadAccounts();
      // ثبّت حالات الفلاتر في الواجهة
      refreshMapPalette();
      initCanvasMap();
      renderStoriesRail(); syncMapPinsAndCards(); renderHomePanel(); renderNotificationsFeed(); renderProfileView();
      setupStoryTouchControls(); updateCartUI(); updateNavBadge();
      initMessaging();
      switchTab('home');
      tickOrders(); setInterval(tickOrders, 3000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { tickOrders(); renderHomePanel(); } });
      requestAnimationFrame(animateMapLoop);
    }
