
    // ==================================================================
    //  الخادم المشترك (Supabase): متاجر، منتجات، قصص، متابعة، رسائل لحظية
    //  - مفتاح عام (publishable) فقط في الواجهة؛ الحماية عبر RLS في قاعدة البيانات.
    //  - التخزين المحلي يبقى كذاكرة مؤقتة/وضع بلا اتصال.
    //  - ?local=1 يفرض الوضع المحلي القديم (يُستخدم في الاختبارات القديمة).
    // ==================================================================
    const CLOUD = {
      url: 'https://ibiqyhxvvoymrgxsensp.supabase.co',
      key: 'sb_publishable_UWk8LJC8gDh0M5D4XzpRVA_GGfhAmXg',
      lib: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js',
      emailDomain: 'phone.asrchat.app' // مؤقت حتى تفعيل OTP عبر SMS
    };
    const KEY_CLOUD = 'osar_v3_cloud';
    const FORCE_LOCAL = /[?&]local=1\b/.test(location.search) || window.ASR_FORCE_LOCAL === true;
    const HOME_LAT = 24.8406, HOME_LNG = 46.6406, PX_PER_KM = 111; // موقع المستخدم الافتراضي (حي النرجس) ومقياس الخريطة
    let sb = null, cloudUser = null, cloudProfile = null, cloudFeedCh = null, cloudUserCh = null;
    const cloudAvailable = () => !!sb && !FORCE_LOCAL;
    const cloudOn = () => cloudAvailable() && !!cloudUser;
    const phoneEmail = (phone) => `${waNumber(phone)}@${CLOUD.emailDomain}`;
    const localPhone = (n) => { const d = waNumber(n); return /^9665\d{8}$/.test(d) ? '0' + d.slice(3) : String(n || ''); };
    const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => { const r = Math.random() * 16 | 0; return (ch === 'x' ? r : (r & 3 | 8)).toString(16); }));
    const SEED_BY_ID = Object.fromEntries(seedFamilies().map((f) => [f.id, f]));

    // ---------- صوت الإشعارات ----------
    let userInteracted = false, lastSoundAt = 0, notifyAudio = null;
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => { userInteracted = true; }, { once: true, passive: true, capture: true }));
    function playNotify() {
      if (S.soundOn === false || !userInteracted) return;
      const now = Date.now();
      if (now - lastSoundAt < 1200) return;
      lastSoundAt = now;
      try {
        notifyAudio = notifyAudio || new Audio('sounds/notify.mp3');
        notifyAudio.currentTime = 0;
        const p = notifyAudio.play();
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* المتصفح منع التشغيل — نتجاهل */ }
    }
    function toggleSound() { S.soundOn = S.soundOn === false; saveState(); renderProfileView(); if (S.soundOn) { userInteracted = true; playNotify(); } }

    // ---------- تحميل المكتبة ----------
    function loadSupabaseLib() {
      return new Promise((resolve) => {
        if (window.supabase && window.supabase.createClient) return resolve(true);
        const s = document.createElement('script');
        s.src = CLOUD.lib; s.async = true; s.crossOrigin = 'anonymous';
        const t = setTimeout(() => resolve(false), 9000);
        s.onload = () => { clearTimeout(t); resolve(!!(window.supabase && window.supabase.createClient)); };
        s.onerror = () => { clearTimeout(t); resolve(false); };
        document.head.appendChild(s);
      });
    }

    // ---------- تحويل صفوف القاعدة إلى نموذج التطبيق ----------
    function geoToWorld(lat, lng) {
      const dyKm = (lat - HOME_LAT) * 111.32, dxKm = (lng - HOME_LNG) * 111.32 * Math.cos(HOME_LAT * Math.PI / 180);
      return { worldX: Math.round(dxKm * PX_PER_KM), worldY: Math.round(-dyKm * PX_PER_KM), km: Math.round(Math.hypot(dxKm, dyKm) * 10) / 10 };
    }
    function storyFromRow(r) {
      const ov = r.overlay || {};
      const ts = r.is_demo && ov.minsAgo != null ? Date.now() - ov.minsAgo * MIN : Date.parse(r.created_at);
      return { ...ov, id: r.id, media: r.media_url || '', productId: r.product_id || '', ts, views: (ov.views || 0) + (r.views_count || 0), cloud: true,
        qtyTotal: r.qty_total ?? ov.qtyTotal ?? null, qtyLeft: r.qty_left ?? ov.qtyLeft ?? null, readyAt: r.ready_at ? Date.parse(r.ready_at) : null,
        showInTimeline: r.show_in_timeline !== false, status: r.status || 'published', expiresAt: r.is_demo ? null : Date.parse(r.expires_at) };
    }
    const prodFromRow = (p) => ({ id: p.id, name: p.name, price: Number(p.price), image: p.image_url || '', desc: p.description || '', emoji: p.emoji || '', available: p.available !== false, pinned: !!p.pinned, sort: p.sort || 0, options: normOptions(p.options) });
    const normCoupons = (arr) => (Array.isArray(arr) ? arr : []).map((c, i) => ({ id: c.id || 'cpn-' + i, code: String(c.code || ''), discountPercent: Number(c.discountPercent ?? c.pct) || 10, active: c.active !== false }));
    function famFromRow(row, prods, stories) {
      const base = SEED_BY_ID[row.id] || {};
      const g = geoToWorld(row.lat, row.lng);
      const mine = cloudUser && row.owner_id === cloudUser.id;
      const followedHere = isFollowed(row.id) && cloudUser ? 1 : 0;
      return {
        ...base,
        id: row.id, name: row.name, category: row.category, emoji: base.emoji || CAT_EMOJI[row.category],
        subtitle: row.subtitle || base.subtitle || `${CAT_LABEL[row.category]} • ${row.district}`,
        verified: !!row.verified, district: row.district, phone: row.whatsapp || base.phone || '', bio: row.bio,
        hours: row.hours || { open: '09:00', close: '22:00' }, offersDelivery: !!row.offers_delivery,
        deliveryFee: Number(row.delivery_fee), freeFrom: Number(row.free_from), minOrder: Number(row.min_order), prep: row.prep || base.prep || '',
        paused: !!row.paused, tierId: row.tier || 'free', followers: Math.max(0, (row.followers_count || 0) - followedHere),
        ratingBase: base.ratingBase || { avg: 0, n: 0 }, seedReviews: base.seedReviews || [], reviews: base.reviews || [],
        coupons: normCoupons(row.coupons).filter((c) => c.active).map((c) => ({ code: c.code, pct: c.discountPercent })),
        avatar: row.avatar_url || base.avatar || '', ringColor: base.ringColor || (row.tier === 'free' ? 'emerald' : 'yellow'),
        worldX: base.worldX ?? g.worldX, worldY: base.worldY ?? g.worldY, distanceKm: base.distanceKm ?? g.km,
        ownerId: row.owner_id, isDemoStore: !!row.is_demo && !row.owner_id, isCurrentUser: !!mine, cloud: true,
        products: prods.sort((a, b) => a.sort - b.sort), stories
      };
    }
    function applyCloudData(snap) {
      if (!snap || !Array.isArray(snap.stores) || !snap.stores.length) return false;
      const prodsBy = {}, storiesBy = {};
      (snap.products || []).forEach((p) => { if (p.hidden) return; (prodsBy[p.store_id] = prodsBy[p.store_id] || []).push(prodFromRow(p)); });
      (snap.stories || []).forEach((s) => { if ((s.status || 'published') === 'published' && (s.is_demo || Date.parse(s.expires_at) > Date.now())) (storiesBy[s.store_id] = storiesBy[s.store_id] || []).push(storyFromRow(s)); });
      familiesData = snap.stores.filter((r) => !r.suspended).map((r) => famFromRow(r, prodsBy[r.id] || [], (storiesBy[r.id] || []).sort((a, b) => a.ts - b.ts)));
      if (currentAccount) syncRegisteredFamilyToMap();
      return true;
    }
    async function fetchPublicData() {
      const nowIso = new Date().toISOString();
      const [st, pr, sto] = await Promise.all([
        sb.from('stores').select('*').order('created_at'),
        sb.from('products').select('*').order('sort'),
        sb.from('stories').select('*').or(`expires_at.gt.${nowIso},is_demo.eq.true`).order('created_at')
      ]);
      if (st.error || pr.error || sto.error) throw (st.error || pr.error || sto.error);
      const snap = { stores: st.data, products: pr.data, stories: sto.data, at: Date.now() };
      lsSet(KEY_CLOUD, snap);
      return snap;
    }
    let refetchTimer = 0;
    function scheduleRefetch(ms = 700) {
      clearTimeout(refetchTimer);
      refetchTimer = setTimeout(async () => {
        try { applyCloudData(await fetchPublicData()); refreshAllViews(); refreshStorySurfacesSafe(); } catch (e) { /* بلا اتصال */ }
      }, ms);
    }
    function refreshStorySurfacesSafe() { if (typeof refreshStorySurfaces === 'function') try { refreshStorySurfaces(); } catch (e) {} }

    // ---------- التشغيل ----------
    async function cloudBoot() {
      if (FORCE_LOCAL) return;
      // ذاكرة مؤقتة: اعرض آخر نسخة من الخادم فوراً (تعمل بلا اتصال)
      if (applyCloudData(lsGet(KEY_CLOUD, null))) refreshAllViews();
      const ok = await loadSupabaseLib();
      if (!ok) return; // بلا اتصال: نكمل محلياً
      sb = window.supabase.createClient(CLOUD.url, CLOUD.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'asrchat-auth' } });
      try {
        const { data } = await sb.auth.getSession();
        cloudUser = data?.session?.user || null;
      } catch (e) { cloudUser = null; }
      try { applyCloudData(await fetchPublicData()); } catch (e) { /* نكمل بالذاكرة المؤقتة */ }
      if (cloudUser) await afterCloudLogin(true);
      else if (currentAccount && currentAccount.cloud) { currentAccount = null; S.session = null; saveState(); }
      subscribeFeed();
      refreshAllViews(); refreshStorySurfacesSafe();
      document.addEventListener('visibilitychange', () => { if (!document.hidden && cloudAvailable()) { scheduleRefetch(200); if (cloudOn()) cloudLoadConvos(); } });
      document.body.dataset.cloud = '1';
    }
    function subscribeFeed() {
      if (cloudFeedCh) sb.removeChannel(cloudFeedCh);
      cloudFeedCh = sb.channel('feed')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'stories' }, () => scheduleRefetch())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => scheduleRefetch())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'stores' }, () => scheduleRefetch())
        .subscribe();
    }

    // ---------- الحساب ----------
    const AUTH_ERR = {
      invalid_phone: 'رقم الجوال غير صحيح — مثال: 0512345678', weak_password: 'كلمة المرور 6 أحرف على الأقل',
      invalid_name: 'اكتب اسمك (حرفان على الأقل)', phone_taken: 'هذا الرقم مسجّل مسبقاً — سجّل دخولك', create_failed: 'تعذّر إنشاء الحساب، حاول لاحقاً'
    };
    async function cloudRegister({ phone, password, name, role }) {
      let res;
      try {
        res = await fetch(`${CLOUD.url}/functions/v1/register`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CLOUD.key, Authorization: `Bearer ${CLOUD.key}` }, body: JSON.stringify({ phone, password, name, role }) });
      } catch (e) { return { error: 'تعذّر الاتصال بالخادم — تحقق من الإنترنت' }; }
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return { error: AUTH_ERR[j.error] || 'تعذّر إنشاء الحساب', code: j.error };
      return { ok: true };
    }
    async function cloudSignIn(phone, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email: phoneEmail(phone), password });
      if (error) return { error: /invalid/i.test(error.message) ? 'رقم الجوال أو كلمة المرور غير صحيحة' : 'تعذّر تسجيل الدخول' };
      cloudUser = data.user;
      await afterCloudLogin(false);
      return { ok: true };
    }
    async function cloudSignOut() {
      try { if (cloudUserCh) sb.removeChannel(cloudUserCh); cloudUserCh = null; await sb.auth.signOut(); } catch (e) {}
      cloudUser = null; cloudProfile = null;
      currentAccount = null; S.session = null; saveState();
      loadMsgs(); refreshMessagingUI();
      try { applyCloudData(lsGet(KEY_CLOUD, null)); } catch (e) {}
      refreshAllViews();
    }
    function accountFromStore(s, prods, stories) {
      const prevA = (accounts || []).find((a) => a.familyId === s.id);
      return {
        familyId: s.id, storeName: s.name, phone: localPhone(s.whatsapp || cloudProfile?.phone), category: s.category, categoryLabel: CAT_LABEL[s.category],
        district: s.district, verified: !!s.verified, tierId: s.tier || 'free', pdfFileName: s.pdf_file_name || '—', avatar: s.avatar_url || '',
        bio: s.bio, hours: s.hours, offersDelivery: !!s.offers_delivery, deliveryFee: Number(s.delivery_fee), freeFrom: Number(s.free_from), minOrder: Number(s.min_order),
        prep: s.prep, paused: !!s.paused, followers: s.followers_count || 0, coupons: [], couponsEnabled: s.coupons_enabled !== false, isDemo: !!s.is_demo,
        products: prods.map(prodFromRow), stories: stories.map(storyFromRow),
        analytics: prevA?.analytics || { storyViews: stories.reduce((n, x) => n + (x.views_count || 0), 0), cardClicks: 0, ordersCount: 0, followerBroadcasts: 0 },
        cloud: true, cloudProductIds: prods.map((p) => p.id), cloudStoryIds: stories.map((x) => x.id), createdAt: Date.parse(s.created_at)
      };
    }
    async function loadMyStore() {
      const { data: stores } = await sb.from('stores').select('*').eq('owner_id', cloudUser.id).limit(1);
      const s = stores && stores[0];
      if (!s) return null;
      const [pr, st, cp] = await Promise.all([
        sb.from('products').select('*').eq('store_id', s.id).order('sort'),
        sb.from('stories').select('*').eq('store_id', s.id).or(`expires_at.gt.${new Date().toISOString()},status.eq.draft`).order('created_at', { ascending: false }),
        sb.from('store_coupons').select('*').eq('store_id', s.id).order('created_at', { ascending: false })
      ]);
      const acc = accountFromStore(s, pr.data || [], st.data || []);
      acc.coupons = (cp.data || []).map(couponFromRow);
      return acc;
    }
    async function afterCloudLogin(silent) {
      try {
        const { data: prof } = await sb.from('profiles').select('*').eq('id', cloudUser.id).maybeSingle();
        cloudProfile = prof || null;
        if (cloudProfile?.name && !S.customer.name) S.customer.name = cloudProfile.name;
        const acc = await loadMyStore();
        if (acc) {
          ensureAccountStoreFields(acc);
          accounts = (accounts || []).filter((a) => a.familyId !== acc.familyId && waNumber(a.phone) !== waNumber(acc.phone));
          accounts.push(acc); lsSet(KEY_ACCOUNTS, accounts);
          currentAccount = acc; S.session = acc.phone;
          syncRegisteredFamilyToMap();
        } else if (currentAccount && currentAccount.cloud) { currentAccount = null; S.session = null; }
        saveState();
        await cloudSyncFollows();
        loadMsgs();
        await cloudLoadConvos();
        await cloudLoadNotifs();
        subscribeUser();
      } catch (e) { if (!silent) showToast('تعذّر تحميل بيانات حسابك', 'err'); }
      refreshAllViews();
    }

    // ---------- المتابعة ----------
    async function cloudSyncFollows() {
      const { data, error } = await sb.from('follows').select('store_id');
      if (error) return;
      const remote = new Set(data.map((r) => r.store_id));
      const valid = new Set(familiesData.map((f) => f.id));
      const toAdd = S.follows.filter((id) => !remote.has(id) && valid.has(id) && id !== currentAccount?.familyId);
      if (toAdd.length) await sb.from('follows').insert(toAdd.map((store_id) => ({ user_id: cloudUser.id, store_id })));
      S.follows = [...new Set([...remote, ...toAdd])];
      saveState();
      // أعد بناء الأسر حتى لا تُحسب متابعتي مرتين في عدد المتابعين
      if (toAdd.length) { try { applyCloudData(await fetchPublicData()); } catch (e) {} } else applyCloudData(lsGet(KEY_CLOUD, null));
    }
    function cloudFollowChanged(famId, followed) {
      if (!cloudOn()) return;
      const q = followed ? sb.from('follows').insert({ user_id: cloudUser.id, store_id: famId }) : sb.from('follows').delete().eq('user_id', cloudUser.id).eq('store_id', famId);
      q.then(({ error }) => { if (error && error.code !== '23505') showToast('تعذّر حفظ المتابعة على الخادم', 'err'); });
    }
    function cloudStoryViewed(storyId) {
      if (!cloudOn() || !storyId || /^st-user-welcome/.test(storyId)) return;
      sb.from('story_views').insert({ story_id: storyId, viewer_id: cloudUser.id }).then(() => {});
    }

    // ---------- رفع الصور ----------
    function dataUrlToBlob(d) {
      const [h, b] = d.split(','); const mime = (h.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
      const bin = atob(b); const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    }
    async function ensureUploaded(url, kind, id) {
      if (!url || !String(url).startsWith('data:')) return url || '';
      const blob = dataUrlToBlob(url);
      const ext = blob.type === 'image/png' ? 'png' : (blob.type === 'image/webp' ? 'webp' : blob.type.startsWith('video/') ? (blob.type.includes('mp4') ? 'mp4' : 'webm') : 'jpg');
      const path = `${cloudUser.id}/${kind}-${String(id).replace(/[^\w-]/g, '')}-${Date.now()}.${ext}`;
      const { error } = await sb.storage.from('media').upload(path, blob, { contentType: blob.type, upsert: false, cacheControl: '31536000' });
      if (error) throw error;
      return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
    }

    // ---------- مزامنة متجر التاجر (عند كل حفظ) ----------
    let pushTimer = 0, pushBusy = false, pushAgain = false;
    function scheduleCloudPush() { if (!cloudOn() || !currentAccount?.cloud) return; clearTimeout(pushTimer); pushTimer = setTimeout(cloudPushAccount, 400); }
    function storyRowFields(st, keepP) {
      const { id, media, productId, ts, cloud, qtyTotal, qtyLeft, readyAt, showInTimeline, status, expiresAt, dirty, views, ...ov } = st;
      const qt = Number.isFinite(+qtyTotal) && qtyTotal !== null && qtyTotal !== '' ? clamp(Math.round(+qtyTotal), 0, 9999) : null;
      const ql = qt === null ? null : clamp(Math.round(+(qtyLeft ?? qt)), 0, qt);
      const maxExp = (ts || Date.now()) + 48 * 60 * MIN;
      return {
        media_url: media || '', media_type: media ? 'image' : 'none', overlay: { ...ov, views: 0 }, product_id: keepP.has(productId) ? productId : null,
        qty_total: qt, qty_left: ql, ready_at: readyAt ? new Date(readyAt).toISOString() : null, show_in_timeline: showInTimeline !== false,
        status: status === 'draft' ? 'draft' : 'published', expires_at: new Date(Math.min(expiresAt || (Date.now() + 24 * 60 * MIN), maxExp)).toISOString()
      };
    }
    // ---------- كوبونات المتجر (جدول خاص بالمالك) ----------
    const couponFromRow = (r) => ({ id: r.id, code: r.code, kind: r.kind, value: Number(r.value), minOrder: r.min_order == null ? 0 : Number(r.min_order),
      expiresAt: r.expires_at || '', maxUses: r.max_uses || 0, uses: r.uses || 0, active: r.active !== false, cloud: true });
    async function cloudSaveCoupon(c) {
      if (!cloudOn() || !currentAccount?.cloud) return true;
      const row = { code: c.code, kind: c.kind, value: c.value, min_order: c.minOrder || null, expires_at: c.expiresAt || null, max_uses: c.maxUses || null, active: c.active !== false };
      const r = c.cloud ? await sb.from('store_coupons').update(row).eq('id', c.id) : await sb.from('store_coupons').insert({ id: c.id, store_id: currentAccount.familyId, ...row });
      if (r.error) { showToast(/duplicate|unique/i.test(r.error.message || '') ? 'هذا الكود مستخدم مسبقاً في متجرك' : 'تعذّر حفظ الكوبون على الخادم', 'err'); return false; }
      c.cloud = true; return true;
    }
    async function cloudDeleteCoupon(id) { if (cloudOn() && currentAccount?.cloud) await sb.from('store_coupons').delete().eq('id', id); }
    async function cloudRefreshCoupons() {
      if (!cloudOn() || !currentAccount?.cloud) return;
      const { data } = await sb.from('store_coupons').select('*').eq('store_id', currentAccount.familyId).order('created_at', { ascending: false });
      if (data) { currentAccount.coupons = data.map(couponFromRow); lsSet(KEY_ACCOUNTS, accounts); if ($('view-profile').classList.contains('active')) renderProfileView(); }
    }
    async function cloudPushAccount() {
      const a = currentAccount;
      if (!cloudOn() || !a || !a.cloud) return;
      if (pushBusy) { pushAgain = true; return; }
      pushBusy = true;
      try {
        a.avatar = await ensureUploaded(a.avatar, 'avatar', a.familyId);
        const row = {
          name: a.storeName, category: a.category, subtitle: `${a.categoryLabel} • ${a.district}`, bio: a.bio || '', avatar_url: a.avatar || '', district: a.district,
          offers_delivery: !!a.offersDelivery, delivery_fee: a.deliveryFee || 0, free_from: a.freeFrom || 0, min_order: a.minOrder || 0, prep: a.prep || '',
          coupons: [], coupons_enabled: a.couponsEnabled !== false, whatsapp: /^9665\d{8}$/.test(waNumber(a.phone)) ? waNumber(a.phone) : '', hours: a.hours, paused: !!a.paused, tier: a.tierId || 'free', pdf_file_name: a.pdfFileName || ''
        };
        let r = await sb.from('stores').update(row).eq('id', a.familyId);
        if (r.error) throw r.error;
        // المنتجات
        for (const p of a.products) p.image = await ensureUploaded(p.image, 'product', p.id);
        const prows = a.products.map((p, i) => ({ id: p.id, store_id: a.familyId, name: String(p.name).slice(0, 60), price: Number(p.price) || 0, image_url: p.image || '', description: p.desc || '', emoji: p.emoji || '', available: p.available !== false, pinned: !!p.pinned, sort: i, options: cleanOptionsForSave(p.options) }));
        if (prows.length) { r = await sb.from('products').upsert(prows, { onConflict: 'id' }); if (r.error) throw r.error; }
        const keepP = new Set(a.products.map((p) => p.id));
        const delP = (a.cloudProductIds || []).filter((id) => !keepP.has(id));
        if (delP.length) await sb.from('products').delete().in('id', delP);
        a.cloudProductIds = [...keepP];
        // القصص
        const known = new Set(a.cloudStoryIds || []);
        for (const st of a.stories.filter((s) => !known.has(s.id))) {
          st.media = await ensureUploaded(st.media, 'story', st.id);
          if (st.video) st.video = await ensureUploaded(st.video, 'story-video', st.id);
          r = await sb.from('stories').insert({ id: st.id, store_id: a.familyId, ...storyRowFields(st, keepP) });
          if (r.error) throw r.error;
          known.add(st.id); st.dirty = false;
        }
        // قصص موجودة تغيّرت (نشر مسودة، تعديل الكمية المتبقية…)
        for (const st of a.stories.filter((s) => known.has(s.id) && s.dirty)) {
          st.media = await ensureUploaded(st.media, 'story', st.id);
          if (st.video) st.video = await ensureUploaded(st.video, 'story-video', st.id);
          r = await sb.from('stories').update(storyRowFields(st, keepP)).eq('id', st.id);
          if (r.error) throw r.error;
          st.dirty = false;
        }
        const keepS = new Set(a.stories.map((s) => s.id));
        const delS = [...known].filter((id) => !keepS.has(id));
        if (delS.length) await sb.from('stories').delete().in('id', delS);
        a.cloudStoryIds = [...keepS];
        lsSet(KEY_ACCOUNTS, accounts);
      } catch (e) {
        console.warn('cloud push failed', e && e.message);
        showToast('تعذّر رفع التغييرات للخادم — ستبقى محفوظة على جهازك', 'err');
      } finally {
        pushBusy = false;
        if (pushAgain) { pushAgain = false; scheduleCloudPush(); }
      }
    }

    async function cloudCreateStore({ storeName, category, district, phone, pdfName }) {
      const ang = Math.random() * Math.PI * 2, km = 0.6 + Math.random() * 1.6;
      const lat = HOME_LAT + (Math.sin(ang) * km) / 111.32, lng = HOME_LNG + (Math.cos(ang) * km) / (111.32 * Math.cos(HOME_LAT * Math.PI / 180));
      const { data, error } = await sb.from('stores').insert({
        owner_id: cloudUser.id, name: storeName, category, district, subtitle: `${CAT_LABEL[category]} • ${district}`, whatsapp: waNumber(phone),
        lat, lng, pdf_file_name: pdfName || '', coupons: [],
        bio: 'أسرة منتجة — نجهّز طلباتكم بكل حب.', prep: 'من 30 إلى 45 دقيقة'
      }).select().single();
      if (error) return { error: 'تعذّر إنشاء المتجر' };
      await sb.from('products').insert({ id: 'up-' + Date.now(), store_id: data.id, name: 'طبق اليوم الخاص', price: 28, image_url: catPhoto(category), description: 'طبق اليوم من مطبخنا — عدّل الاسم والسعر من لوحة المتجر.' });
      return { ok: true, id: data.id };
    }

    // ---------- الرسائل عبر الخادم ----------
    const cloudMsgKey = () => 'osar_v3_msgs_u_' + (cloudUser ? cloudUser.id : 'x');
    function msgFromRow(r) {
      return { id: r.id, from: r.sender_role, type: r.kind, text: r.body || '', productId: r.product_id || (r.meta?.productId) || undefined, product: r.meta?.product || undefined,
        story: r.meta?.story || undefined, ts: Date.parse(r.created_at), read: !!r.read_at, _synced: true, _readSynced: !!r.read_at, demo: !!r.meta?.demo };
    }
    function convoFromRow(c, msgs) {
      const st = c.stores || {};
      return { id: c.id, famId: c.store_id, famName: st.name || convoFam(c.store_id).name, famAvatar: st.avatar_url || '', buyerId: c.buyer_id, buyerName: c.buyer_name || 'عميل',
        msgs: msgs.sort((a, b) => a.ts - b.ts), updatedAt: Date.parse(c.last_message_at), _synced: true };
    }
    async function cloudLoadConvos() {
      if (!cloudOn()) return;
      const { data: convs, error } = await sb.from('conversations').select('id,buyer_id,store_id,buyer_name,last_message_at,stores(name,avatar_url)').order('last_message_at', { ascending: false }).limit(100);
      if (error) return;
      const ids = convs.map((c) => c.id);
      let rows = [];
      if (ids.length) { const r = await sb.from('messages').select('*').in('conversation_id', ids).order('created_at').limit(3000); rows = r.data || []; }
      const by = {};
      rows.forEach((r) => { (by[r.conversation_id] = by[r.conversation_id] || []).push(msgFromRow(r)); });
      const fresh = convs.map((c) => convoFromRow(c, by[c.id] || []));
      // احتفظ بما لم يُرفع بعد
      (MS.convos || []).forEach((lc) => {
        const rc = fresh.find((x) => x.id === lc.id || (x.famId === lc.famId && x.buyerId === lc.buyerId));
        const pending = lc.msgs.filter((m) => !m._synced);
        if (!rc && (pending.length || !lc._synced)) fresh.push(lc);
        else if (rc && pending.length) { pending.forEach((m) => { if (!rc.msgs.some((x) => x.id === m.id)) rc.msgs.push(m); }); rc.msgs.sort((a, b) => a.ts - b.ts); }
      });
      fresh.forEach((c) => { const l = c.msgs[c.msgs.length - 1]; if (l && l.from === 'store' && l.ts <= Date.now() && pendingReplies[c.id]) { clearTimeout(pendingReplies[c.id]); delete pendingReplies[c.id]; } });
      // رسائل واردة جديدة وصلت عبر إعادة التحميل (قد تسبق حدث INSERT اللحظي) → نفس التنبيه والصوت
      const known = new Set((MS.convos || []).flatMap((c) => c.msgs.map((m) => m.id)));
      let incoming = 0;
      if (convoLoadedOnce) fresh.forEach((c) => {
        const role = roleIn(c), viewing = CH.open && CH.convoId === c.id && !document.hidden;
        c.msgs.forEach((m) => { if (!known.has(m.id) && m.from !== role && Date.now() - m.ts < 120000) { incoming++; if (viewing) m.read = true; } });
      });
      convoLoadedOnce = true;
      MS = { v: 1, seeded: true, convos: fresh };
      saveMsgs();
      refreshMessagingUI();
      if (incoming) { playNotify(); if (CH.open) cloudSyncMsgs(); }
    }
    let convoLoadedOnce = false;
    let msgSyncBusy = false, msgSyncAgain = false;
    async function cloudSyncMsgs() {
      if (!cloudOn()) return;
      if (msgSyncBusy) { msgSyncAgain = true; return; }
      msgSyncBusy = true;
      try {
        for (const c of MS.convos) {
          const role = roleIn(c);
          if (!c._synced) {
            if (role !== 'buyer' || !c.msgs.length) continue;
            const r = await sb.from('conversations').insert({ id: c.id, buyer_id: cloudUser.id, store_id: c.famId, buyer_name: (S.customer.name || cloudProfile?.name || 'عميل').slice(0, 40) });
            if (r.error) {
              if (r.error.code !== '23505') { console.warn('convo insert', r.error.message); continue; }
              const ex = await sb.from('conversations').select('id').eq('buyer_id', cloudUser.id).eq('store_id', c.famId).maybeSingle();
              if (!ex.data) continue;
              c.id = ex.data.id; if (CH.famId === c.famId) CH.convoId = c.id;
            }
            c._synced = true;
          }
          const mine = c.msgs.filter((m) => !m._synced && m.from === role);
          for (const m of mine) {
            const meta = {}; if (m.product) meta.product = m.product; if (m.story) meta.story = m.story; if (m.productId) meta.productId = m.productId;
            const row = { id: m.id, conversation_id: c.id, sender_id: cloudUser.id, sender_role: role, kind: m.type || 'text', body: m.text || '', product_id: m.productId || null, story_id: m.story?.id || null, meta };
            let r = await sb.from('messages').insert(row);
            if (r.error && r.error.code === '23503') r = await sb.from('messages').insert({ ...row, product_id: null, story_id: null });
            if (r.error && r.error.code !== '23505') { console.warn('msg insert', r.error.message); continue; }
            m._synced = true;
            // احتياط: إن لم يصل رد المتجر التجريبي عبر الاتصال اللحظي، نحدّث بعد قليل
            if (role === 'buyer' && getFam(c.famId)?.isDemoStore) setTimeout(() => { if (pendingReplies[c.id] || !c.msgs.some((x) => x.from === 'store' && x.ts >= m.ts)) cloudLoadConvos(); }, 3500);
          }
          const reads = c.msgs.filter((m) => m._synced && m.from !== role && m.read && !m._readSynced).map((m) => m.id);
          if (reads.length) {
            const r = await sb.from('messages').update({ read_at: new Date().toISOString() }).in('id', reads);
            if (!r.error) c.msgs.forEach((m) => { if (reads.includes(m.id)) m._readSynced = true; });
          }
        }
        lsSet(cloudMsgKey(), MS);
      } finally {
        msgSyncBusy = false;
        if (msgSyncAgain) { msgSyncAgain = false; cloudSyncMsgs(); }
      }
    }
    async function onCloudMsgInsert(row) {
      let c = MS.convos.find((x) => x.id === row.conversation_id);
      if (!c) {
        const { data } = await sb.from('conversations').select('id,buyer_id,store_id,buyer_name,last_message_at,stores(name,avatar_url)').eq('id', row.conversation_id).maybeSingle();
        if (!data) return;
        c = MS.convos.find((x) => x.id === data.id);
        if (!c) { c = convoFromRow(data, []); MS.convos.push(c); }
      }
      const ex = c.msgs.find((m) => m.id === row.id);
      if (ex) { ex._synced = true; return; }
      const m = msgFromRow(row);
      const deliver = () => {
        if (c.msgs.some((x) => x.id === m.id)) return;
        clearTimeout(pendingReplies[c.id]); delete pendingReplies[c.id];
        const role = roleIn(c);
        c.msgs.push(m); c.msgs.sort((a, b) => a.ts - b.ts); c.updatedAt = Math.max(c.updatedAt || 0, m.ts);
        const viewing = CH.open && CH.convoId === c.id && !document.hidden;
        if (m.from !== role) {
          if (viewing) m.read = true;
          else showToast(`💬 رسالة جديدة من ${role === 'store' ? c.buyerName : c.famName}`);
          playNotify();
        }
        saveMsgs(); refreshMessagingUI();
      };
      const wait = m.ts - Date.now();
      if (wait > 0 && wait < 5000) { pendingReplies[c.id] = setTimeout(deliver, wait); if (CH.open && CH.convoId === c.id) renderChatMessages(); refreshMessagingUI(); }
      else deliver();
    }
    function onCloudMsgUpdate(row) {
      const c = MS.convos.find((x) => x.id === row.conversation_id);
      const m = c && c.msgs.find((x) => x.id === row.id);
      if (!m) return;
      m.read = !!row.read_at; m._readSynced = !!row.read_at;
      lsSet(cloudMsgKey(), MS); refreshMessagingUI();
    }
    let convoReloadT = 0;
    function scheduleConvoReload() { clearTimeout(convoReloadT); convoReloadT = setTimeout(() => { if (cloudOn()) cloudLoadConvos(); }, 400); }
    function subscribeUser() {
      if (cloudUserCh) sb.removeChannel(cloudUserCh);
      const uid = cloudUser.id;
      cloudUserCh = sb.channel('user-' + uid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, (p) => { window.__rtEvents = (window.__rtEvents || 0) + 1; scheduleConvoReload(); })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => { window.__rtEvents = (window.__rtEvents || 0) + 1; onCloudMsgInsert(p.new); })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, (p) => onCloudMsgUpdate(p.new))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` }, (p) => onCloudNotif(p.new))
        .subscribe((status) => { document.body.dataset.rt = status; });
      // احتياط عند انقطاع الاتصال اللحظي: تحديث دوري خفيف
      clearInterval(window.__asrPoll);
      // احتياط دائم: لوحظ أن أحداث Realtime قد لا تصل أحياناً (خصوصاً لمحادثة جديدة) رغم حالة SUBSCRIBED،
      // لذلك نحدّث المحادثات كل 6 ثوانٍ (أسرع عند فتح «الرسائل» أو محادثة) وكلما عادت الصفحة للواجهة.
      window.__asrPoll = setInterval(() => { if (cloudOn() && !document.hidden) cloudLoadConvos(); }, 6000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden && cloudOn()) cloudLoadConvos(); });
    }

    // ---------- الإشعارات من الخادم ----------
    function onCloudNotif(n) {
      S.cloudNotifSeen = S.cloudNotifSeen || [];
      if (S.cloudNotifSeen.includes(n.id)) return;
      S.cloudNotifSeen.push(n.id); if (S.cloudNotifSeen.length > 200) S.cloudNotifSeen.shift();
      addNotif({ type: 'promo', famId: n.store_id || undefined, title: n.title, message: n.body || '', icon: n.kind === 'story' ? '✨' : '🔔', ts: Date.parse(n.created_at) }, !n.read_at);
      sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id).then(() => {});
    }
    async function cloudLoadNotifs() {
      const { data } = await sb.from('notifications').select('*').is('read_at', null).order('created_at').limit(30);
      (data || []).forEach(onCloudNotif);
    }

    // ---------- واجهة حساب المشتري ----------
    let buyerAuthMode = 'register', afterAuth = null;
    function buyerAuthFormHtml(ctx) {
      const reg = buyerAuthMode === 'register';
      return `
        <div class="auth-switch-tabs" role="tablist">
          <button type="button" role="tab" class="auth-tab-btn ${reg ? 'active' : ''}" onclick="setBuyerAuthMode('register','${ctx}')">حساب جديد</button>
          <button type="button" role="tab" class="auth-tab-btn ${!reg ? 'active' : ''}" onclick="setBuyerAuthMode('login','${ctx}')">لدي حساب</button>
        </div>
        <form class="col" style="gap:9px;" novalidate onsubmit="handleBuyerAuth(event,'${ctx}')">
          ${reg ? `<div class="field-group"><label class="field-label" for="${ctx}-name">اسمك</label><input id="${ctx}-name" class="dark-input" maxlength="30" autocomplete="name" placeholder="مثال: نورة" value="${esc(S.customer.name || '')}"></div>` : ''}
          <div class="field-group"><label class="field-label" for="${ctx}-phone">رقم الجوال</label><input id="${ctx}-phone" class="dark-input" type="tel" inputmode="tel" autocomplete="tel" placeholder="05XXXXXXXX"></div>
          <div class="field-group"><label class="field-label" for="${ctx}-pass">كلمة المرور</label><input id="${ctx}-pass" class="dark-input" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="6 أحرف على الأقل"></div>
          <button type="submit" class="btn btn-yellow block" id="${ctx}-submit" style="padding:11px;">${reg ? 'إنشاء حسابي' : 'دخول'}</button>
          <div class="tiny muted" style="text-align:center;">حسابك يحفظ متابعاتك ورسائلك على كل أجهزتك 🔒</div>
        </form>`;
    }
    function setBuyerAuthMode(m, ctx) { buyerAuthMode = m; if (ctx === 'auth') renderAuthSheet(); else renderProfileView(); }
    function buyerPanelHtml() {
      if (!cloudAvailable()) return '';
      if (cloudUser) {
        return `<div class="panel-box col" id="buyer-panel" style="gap:8px;">
          <div class="row between"><div class="row" style="gap:9px;">${initialsAvatar(cloudProfile?.name || S.customer.name || 'أ')}<div><b id="buyer-name">${esc(cloudProfile?.name || S.customer.name || 'حسابي')}</b><div class="tiny muted">${esc(localPhone(cloudProfile?.phone || ''))} • ${currentAccount ? 'صاحب متجر' : 'حساب مشتري'}</div></div></div>
          <button class="btn btn-ghost sm" id="cloud-logout" onclick="cloudSignOut().then(()=>showToast('تم تسجيل الخروج'))">خروج</button></div>
          <div class="tiny em">✓ متابعاتك ورسائلك محفوظة على الخادم وتظهر على كل أجهزتك</div></div>`;
      }
      return `<div class="panel-box col" id="buyer-panel" style="gap:9px;"><h2 class="h2">👤 حساب المشتري</h2><p class="small muted">سجّل لتراسل الأسر وتحفظ متابعاتك على كل أجهزتك.</p>${buyerAuthFormHtml('ba')}</div>`;
    }
    function openAuthSheet(reason, cb) {
      afterAuth = cb || null; buyerAuthMode = 'register';
      renderAuthSheet(reason);
      openModal('auth-modal', '#auth-name');
    }
    function renderAuthSheet(reason) {
      const el = $('auth-sheet-inner');
      if (reason !== undefined) el.dataset.reason = reason || '';
      el.innerHTML = `<div class="row between"><h3 class="h3">سجّل لإرسال رسالتك</h3><button class="x-btn" onclick="closeAuthSheet()" aria-label="إغلاق">✕</button></div>
        <p class="small muted">${esc(el.dataset.reason || 'الرسائل تصل للأسرة فعلياً وتُحفظ على حسابك.')}</p>${buyerAuthFormHtml('auth')}`;
    }
    function closeAuthSheet() { afterAuth = null; closeModalEl('auth-modal'); }
    async function handleBuyerAuth(e, ctx) {
      e.preventDefault();
      if (!cloudAvailable()) { showToast('الخادم غير متاح الآن — تحقق من الاتصال', 'err'); return; }
      const reg = buyerAuthMode === 'register';
      const name = reg ? ($(`${ctx}-name`).value || '').trim() : '';
      const phone = ($(`${ctx}-phone`).value || '').trim(), pass = $(`${ctx}-pass`).value || '';
      if (reg && name.length < 2) { showToast(AUTH_ERR.invalid_name, 'err'); return; }
      if (!validSaPhone(phone)) { showToast(AUTH_ERR.invalid_phone, 'err'); return; }
      if (pass.length < 6) { showToast(AUTH_ERR.weak_password, 'err'); return; }
      const btn = $(`${ctx}-submit`); if (btn) { btn.disabled = true; btn.textContent = '…'; }
      try {
        if (reg) {
          const r = await cloudRegister({ phone, password: pass, name, role: 'buyer' });
          if (r.error) { showToast(r.error, 'err'); if (r.code === 'phone_taken') setBuyerAuthMode('login', ctx); return; }
          S.customer.name = name; saveState();
        }
        const r2 = await cloudSignIn(phone, pass);
        if (r2.error) { showToast(r2.error, 'err'); return; }
        showToast(reg ? `أهلاً ${name}! تم إنشاء حسابك ✓` : 'تم تسجيل الدخول ✓');
        const cb = afterAuth; afterAuth = null;
        if ($('auth-modal').classList.contains('open')) closeModalEl('auth-modal');
        renderProfileView();
        if (cb) cb();
      } finally { if (btn && document.body.contains(btn)) { btn.disabled = false; btn.textContent = reg ? 'إنشاء حسابي' : 'دخول'; } }
    }

    // ---------- تسجيل/دخول التاجر عبر الخادم ----------
    async function cloudFamilyRegistration({ storeName, phone, district, category, pass, pdfName }) {
      if (!cloudUser) {
        const r = await cloudRegister({ phone, password: pass, name: storeName, role: 'merchant' });
        if (r.error) { showToast(r.error, 'err'); if (r.code === 'phone_taken') setAuthPortalMode('login'); return false; }
        const s = await sb.auth.signInWithPassword({ email: phoneEmail(phone), password: pass });
        if (s.error) { showToast('تم إنشاء الحساب لكن تعذّر الدخول', 'err'); return false; }
        cloudUser = s.data.user;
      }
      const c = await cloudCreateStore({ storeName, category, district, phone, pdfName });
      if (c.error) { showToast(c.error, 'err'); return false; }
      await afterCloudLogin(false);
      return true;
    }
    async function cloudFamilyLogin(phone, pw) {
      const r = await cloudSignIn(phone, pw);
      if (r.error) { showToast(r.error, 'err'); return; }
      if (currentAccount) showToast(`مرحباً بعودتك إلى ${currentAccount.storeName}`);
      else showToast('تم الدخول بحساب المشتري — سجّل أسرتك لفتح متجر');
    }

    // ---------- التشغيل ----------
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { bootstrapApp(); cloudBoot(); });
    else { bootstrapApp(); cloudBoot(); }
