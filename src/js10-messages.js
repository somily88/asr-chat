
    // ==================================================================
    //  الرسائل: صندوق الوارد + المحادثة (تخزين محلي على هذا الجهاز، بلا خادم)
    //  - المشتري يراسل المتجر، والتاجر (عند تسجيل دخوله) يرى محادثات عملاء متجره ويرد.
    //  - الطلب نفسه يبقى عبر واتساب فقط (لا يوجد تأكيد طلب داخل المحادثة).
    // ==================================================================
    const KEY_MSGS = 'osar_v3_msgs';
    let MS = { v: 1, seeded: false, convos: [] };
    const CH = { open: false, convoId: null, famId: null, buyerId: null, role: 'buyer', pendingProduct: null, picker: false };
    const MV = { tab: 'store', q: '' };
    const pendingReplies = {}; // convoId -> timer (ردود تجريبية)

    function loadMsgs() {
      const d = lsGet(typeof cloudOn === 'function' && cloudOn() ? cloudMsgKey() : KEY_MSGS, null);
      MS = d && Array.isArray(d.convos) ? d : { v: 1, seeded: false, convos: [] };
    }
    function saveMsgs() {
      if (typeof cloudOn === 'function' && cloudOn()) { lsSet(cloudMsgKey(), MS); cloudSyncMsgs(); return true; }
      return lsSet(KEY_MSGS, MS);
    }
    function myBuyerId() {
      if (typeof cloudOn === 'function' && cloudOn()) return cloudUser.id;
      if (!S.buyerId) { S.buyerId = 'b-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); saveState(); }
      return S.buyerId;
    }
    const newMsgId = () => (typeof cloudOn === 'function' && cloudOn()) ? uuid() : 'm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const myStoreId = () => (currentAccount ? currentAccount.familyId : null);
    const convoById = (id) => MS.convos.find((c) => c.id === id);
    const findConvo = (famId, buyerId) => MS.convos.find((c) => c.famId === famId && c.buyerId === buyerId);
    const lastMsg = (c) => c.msgs[c.msgs.length - 1];
    const roleIn = (c) => (myStoreId() && c.famId === myStoreId() ? 'store' : 'buyer');
    const otherSide = (role) => (role === 'store' ? 'buyer' : 'store');
    const unreadIn = (c, role) => c.msgs.filter((m) => m.from === otherSide(role) && !m.read).length;

    // بيانات المتجر للمحادثة (حتى لو لم يكن المتجر ظاهراً على الخريطة الآن)
    function convoFam(famId) {
      const f = getFam(famId);
      if (f) return f;
      const acc = (accounts || []).find((a) => a.familyId === famId);
      if (acc) return { id: famId, name: acc.storeName, avatar: acc.avatar || '', category: acc.category, phone: acc.phone, products: acc.products || [], verified: true };
      const c = MS.convos.find((x) => x.famId === famId);
      return { id: famId, name: c?.famName || 'متجر', avatar: c?.famAvatar || '', category: 'food', products: [] };
    }
    function buyerConvos() { const me = myBuyerId(), st = myStoreId(); return MS.convos.filter((c) => c.buyerId === me && c.famId !== st && c.msgs.length); }
    function storeConvos() { const st = myStoreId(); return st ? MS.convos.filter((c) => c.famId === st && c.msgs.length) : []; }
    function totalUnread() {
      return buyerConvos().reduce((s, c) => s + unreadIn(c, 'buyer'), 0) + storeConvos().reduce((s, c) => s + unreadIn(c, 'store'), 0);
    }

    // ---------- محادثات تجريبية أولية (مرة واحدة لكل جهاز) ----------
    function seedConversations() {
      if (MS.seeded || (typeof cloudOn === 'function' && cloudOn())) return;
      const now = Date.now(), me = myBuyerId();
      const mk = (from, text, minsAgo, read, extra = {}) => ({ id: newMsgId() + Math.round(minsAgo), from, type: 'text', text, ts: now - minsAgo * MIN, read, ...extra });
      const snap = (famId, pid) => { const p = getProd(famId, pid); return p ? { name: p.name, price: p.price, image: p.image || '' } : null; };
      const conv = (famId, buyerId, buyerName, msgs) => {
        const f = getFam(famId);
        return { id: 'c-' + famId + '-' + buyerId, famId, famName: f ? f.name : 'حلويات أم ريم (تجريبي)', famAvatar: f ? f.avatar : 'images/cat-sweets.jpg', buyerId, buyerName, msgs, updatedAt: msgs[msgs.length - 1].ts };
      };
      MS.convos.push(
        conv('fam-jouri', me, S.customer.name || 'أنت', [
          mk('buyer', 'السلام عليكم، هل كيكة العسل متوفرة اليوم؟', 125, true),
          mk('store', 'وعليكم السلام! نعم متوفرة اليوم 🍯 تحب أجهز لك وحدة؟ الطلب يكون من السلة عبر واتساب.', 118, false)
        ]),
        conv('fam-bait', me, S.customer.name || 'أنت', [
          mk('buyer', '', 60 * 26, true, { type: 'product', productId: 'pb-3', product: snap('fam-bait', 'pb-3') }),
          mk('buyer', 'كم شخص يكفي هذا الطبق؟', 60 * 26 - 1, true),
          mk('store', 'يكفي شخصين بالراحة 😊', 60 * 25, true),
          mk('buyer', 'تمام، شكراً لكم', 60 * 25 - 2, true)
        ]),
        conv('fam-user-demo', 'demo-cust-noura', 'نورة العتيبي', [
          mk('buyer', 'مرحباً، أبي صينية بسبوسة بالقشطة لبكرة الساعة 5، ممكن؟', 25, false)
        ]),
        conv('fam-user-demo', 'demo-cust-sara', 'سارة الغامدي', [
          mk('buyer', '', 190, true, { type: 'product', productId: 'demo-p1', product: { name: 'كيكة العسل الروسية', price: 25, image: 'images/pj-1.jpg' } }),
          mk('buyer', 'هل تقدرون تكتبون عليها اسم؟', 189, true),
          mk('store', 'أكيد! اكتبي الاسم المطلوب 🌸', 180, true)
        ])
      );
      MS.seeded = true;
      saveMsgs();
    }

    function initMessaging() {
      loadMsgs();
      myBuyerId();
      seedConversations();
      refreshMessagingUI();
      window.addEventListener('storage', (e) => { if (e.key === KEY_MSGS) { loadMsgs(); refreshMessagingUI(); } });
    }

    function refreshMessagingUI() {
      const n = totalUnread();
      const b = $('msg-nav-badge');
      if (b) { b.textContent = n > 9 ? '9+' : n; b.hidden = n === 0; }
      if ($('view-messages')?.classList.contains('active')) renderMessagesView();
      if (CH.open) renderChatMessages();
    }

    // ---------- إرسال ----------
    function pushMessage(c, from, partial) {
      const m = { id: newMsgId(), from, type: partial.type || 'text', text: String(partial.text || '').slice(0, 600), ts: Date.now(), read: false };
      if (partial.productId) {
        m.productId = partial.productId;
        const f = convoFam(c.famId), p = (f.products || []).find((x) => x.id === partial.productId);
        m.product = p ? { name: p.name, price: p.price, image: p.image || '' } : partial.product || null;
      }
      if (partial.story) m.story = { id: partial.story.id, media: partial.story.media, caption: partial.story.caption, productId: partial.story.productId || null };
      c.msgs.push(m);
      if (c.msgs.length > 300) c.msgs.splice(0, c.msgs.length - 300);
      c.updatedAt = m.ts;
      return m;
    }
    function ensureBuyerConvo(famId) {
      const me = myBuyerId();
      let c = findConvo(famId, me);
      if (!c) {
        const f = convoFam(famId);
        c = { id: cloudOn() ? uuid() : 'c-' + famId + '-' + me, famId, famName: f.name, famAvatar: f.avatar || '', buyerId: me, buyerName: S.customer.name || 'عميل', msgs: [], updatedAt: Date.now() };
        MS.convos.push(c);
      }
      if (S.customer.name) c.buyerName = S.customer.name;
      return c;
    }
    // يرجع true عند الإرسال. الضيف يستطيع المراسلة (مثل الطلب عبر واتساب) مع اقتراح إضافة اسمه.
    function sendBuyerMessage(famId, partial) {
      if (myStoreId() && famId === myStoreId()) { showToast('لا يمكنك مراسلة متجرك', 'err'); return false; }
      if (!getFam(famId) && !convoFam(famId)) return false;
      // مع الخادم: المراسلة تتطلب حساباً (حتى تصل الرسالة للأسرة فعلياً)
      if (cloudAvailable() && !cloudUser) {
        openAuthSheet('سجّل حساباً سريعاً (الاسم والجوال) لتصل رسالتك إلى ' + convoFam(famId).name + '.', () => { if (sendBuyerMessage(famId, partial)) { if (CH.open && CH.famId === famId) { CH.convoId = findConvo(famId, myBuyerId())?.id || null; renderChat(); } showToast('تم إرسال رسالتك ✓'); } });
        return false;
      }
      const c = ensureBuyerConvo(famId);
      // الطرف الآخر قرأ ما سبق عندما يرد؛ رسائل المتجر غير المقروءة تصبح مقروءة لأن المشتري يكتب الآن
      c.msgs.forEach((m) => { if (m.from === 'store') m.read = true; });
      pushMessage(c, 'buyer', partial);
      saveMsgs();
      if (cloudOn()) {
        // DEMO ONLY: المتاجر التجريبية (بلا مالك) يرد عليها الخادم آلياً — نعرض «يكتب…» حتى يصل الرد
        const fam = getFam(famId);
        if (fam && fam.isDemoStore) { clearTimeout(pendingReplies[c.id]); pendingReplies[c.id] = setTimeout(() => { delete pendingReplies[c.id]; refreshMessagingUI(); }, 6000); }
      } else scheduleDemoReply(c, partial);
      refreshMessagingUI();
      return true;
    }
    function sendStoreMessage(convoId, partial) {
      const c = convoById(convoId);
      if (!c || c.famId !== myStoreId()) return false;
      c.msgs.forEach((m) => { if (m.from === 'buyer') m.read = true; });
      pushMessage(c, 'store', partial);
      saveMsgs();
      refreshMessagingUI();
      return true;
    }

    // ---------- سلوك تجريبي (DEMO ONLY) ----------
    // لا يوجد خادم: المتاجر التجريبية ترد آلياً برد ودّي قصير بعد ~1.5 ثانية لمحاكاة محادثة حقيقية.
    // متاجر الحسابات المسجلة على الجهاز (fam-user-*) لا ترد آلياً — صاحب المتجر يرد بنفسه من «الرسائل».
    const DEMO_REPLY_MS = 1500;
    const isDemoAutoReplyStore = (famId) => !/^fam-user-/.test(famId) && !!getFam(famId) && !getFam(famId).isCurrentUser;
    function demoReplyText(fam, partial) {
      const t = normAr(partial.text || '');
      if (partial.type === 'story') return `شكراً لتفاعلك مع قصتنا 💛 ${/متوفر|متاح/.test(t) || !t ? 'نعم متوفر اليوم.' : 'وصلنا ردك.'} تقدر تضيفه للسلة وترسل الطلب عبر واتساب 🌷`;
      if (partial.type === 'product') return 'اختيار موفق! 😍 متوفر، أضفه للسلة وأرسل الطلب عبر واتساب.';
      if (/توصيل|توصل|يوصل/.test(t)) return fam.offersDelivery === false ? 'حالياً الاستلام من البيت فقط 🏠 نرسل لك الموقع عند الطلب.' : `نعم نوصّل 🛵 رسوم التوصيل ${fam.deliveryFee ? money(fam.deliveryFee) : 'مجانية'}${fam.freeFrom ? ` ومجاني فوق ${money(fam.freeFrom)}` : ''}.`;
      if (/مده|تجهيز|متى|وقت/.test(t)) return `مدة التجهيز ${fam.prep || 'قصيرة'} تقريباً ⏱`;
      if (/متوفر|متاح|موجود/.test(t)) return 'أهلاً! نعم متوفر 🌸';
      if (/سعر|كم/.test(t)) return 'الأسعار موضحة على كل منتج في المتجر، وأي استفسار أنا حاضرة 😊';
      if (/شكر|تسلم|يعطيك/.test(t)) return 'العفو، بالهناء والعافية مقدماً 🌷';
      return 'أهلاً وسهلاً! وصلتنا رسالتك وبنرد عليك بالتفصيل قريباً 🌷';
    }
    function scheduleDemoReply(c, partial) {
      if (!isDemoAutoReplyStore(c.famId)) return;
      clearTimeout(pendingReplies[c.id]);
      pendingReplies[c.id] = setTimeout(() => {
        delete pendingReplies[c.id];
        const fresh = convoById(c.id) || c;
        const fam = getFam(c.famId);
        if (!fam) return;
        const m = pushMessage(fresh, 'store', { text: demoReplyText(fam, partial) });
        fresh.msgs.forEach((x) => { if (x.from === 'buyer') x.read = true; });
        const viewing = CH.open && CH.convoId === fresh.id && CH.role === 'buyer' && !document.hidden;
        if (viewing) m.read = true;
        saveMsgs();
        refreshMessagingUI();
        if (!viewing) showToast(`💬 رسالة جديدة من ${fam.name}`);
      }, DEMO_REPLY_MS);
      if (CH.open && CH.famId === c.famId) renderChatMessages();
    }

    // ---------- أدوات العرض ----------
    function msgClock(ts) { const d = new Date(ts); return fmtClock(`${d.getHours()}:${d.getMinutes()}`); }
    function dayLabel(ts) {
      const d = new Date(ts), t = new Date(); t.setHours(0, 0, 0, 0);
      const diff = Math.round((t - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
      if (diff <= 0) return 'اليوم';
      if (diff === 1) return 'أمس';
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
    }
    function listTime(ts) { const l = dayLabel(ts); return l === 'اليوم' ? msgClock(ts) : l; }
    function previewText(m, role) {
      if (!m) return '';
      const mine = m.from === role ? 'أنت: ' : '';
      if (m.type === 'product') return `${mine}📦 ${m.product ? m.product.name : 'منتج'}${m.text ? ' — ' + m.text : ''}`;
      if (m.type === 'story') return `${mine}↩️ رد على قصة: ${m.text || ''}`;
      return mine + m.text;
    }
    function initialsAvatar(name) {
      const ch = String(name || 'ع').trim().charAt(0) || 'ع';
      return `<span class="initials-av" style="--h:${hashStr(String(name)) % 360}">${esc(ch)}</span>`;
    }

    // ---------- صندوق الوارد ----------
    function setMsgTab(t) { MV.tab = t; renderMessagesView(); }
    function setMsgQuery(v) { MV.q = v; renderMessagesList(); }
    function renderMessagesView() {
      const box = $('messages-container');
      if (!box) return;
      const merchant = !!currentAccount;
      if (!merchant) { MV.tab = 'buyer'; MV.acct = null; }
      else if (MV.acct !== currentAccount.familyId) { MV.tab = 'store'; MV.acct = currentAccount.familyId; }
      const su = storeConvos().reduce((s, c) => s + unreadIn(c, 'store'), 0);
      const bu = buyerConvos().reduce((s, c) => s + unreadIn(c, 'buyer'), 0);
      box.innerHTML = `
        <div class="msg-head"><h2 class="h2">الرسائل</h2>${merchant ? `<span class="tiny muted">${esc(currentAccount.storeName)}</span>` : ''}</div>
        ${merchant ? `<div class="u-tabs" role="tablist">
          <button class="u-tab ${MV.tab === 'store' ? 'active' : ''}" role="tab" id="msg-tab-store" aria-selected="${MV.tab === 'store'}" onclick="setMsgTab('store')">عملاء متجري${su ? `<small class="u-count hot">${su}</small>` : ''}</button>
          <button class="u-tab ${MV.tab === 'buyer' ? 'active' : ''}" role="tab" id="msg-tab-buyer" aria-selected="${MV.tab === 'buyer'}" onclick="setMsgTab('buyer')">محادثاتي${bu ? `<small class="u-count hot">${bu}</small>` : ''}</button>
        </div>` : ''}
        <div class="msg-search">${ICONS.search}<input id="msg-search-input" type="search" placeholder="ابحث في المحادثات…" value="${esc(MV.q)}" oninput="setMsgQuery(this.value)" aria-label="بحث في المحادثات"></div>
        <div id="msg-list" class="msg-list"></div>`;
      renderMessagesList();
    }
    function renderMessagesList() {
      const el = $('msg-list');
      if (!el) return;
      const role = currentAccount && MV.tab === 'store' ? 'store' : 'buyer';
      let list = (role === 'store' ? storeConvos() : buyerConvos()).sort((a, b) => b.updatedAt - a.updatedAt);
      const q = normAr(MV.q);
      if (q) list = list.filter((c) => normAr((role === 'store' ? c.buyerName : convoFam(c.famId).name) + ' ' + c.msgs.map((m) => m.text).join(' ')).includes(q));
      if (!list.length) {
        el.innerHTML = q ? `<div class="empty-state"><span class="ic">🔍</span><b>لا توجد نتائج</b></div>` :
          role === 'store' ? `<div class="empty-state panel-box"><span class="ic">💬</span><b>لا توجد رسائل من العملاء بعد</b><p>عندما يراسل عميل متجرك ستظهر المحادثة هنا وتستطيع الرد مباشرة.</p></div>` :
          `<div class="empty-state panel-box"><span class="ic">💬</span><b>لا توجد محادثات بعد</b><p>راسل أي أسرة من صفحة المتجر أو المنتج، أو رد على قصصهم.</p><button class="btn btn-yellow sm" onclick="switchTab('home')">تصفح الأسر</button></div>`;
        return;
      }
      el.innerHTML = list.map((c) => {
        const m = lastMsg(c), un = unreadIn(c, role);
        const f = convoFam(c.famId);
        const av = role === 'store' ? initialsAvatar(c.buyerName) : imgAvatar(f, 'msg-av');
        const name = role === 'store' ? c.buyerName : f.name;
        const typing = role === 'buyer' && pendingReplies[c.id];
        return `<button class="msg-row ${un ? 'unread' : ''}" data-convo="${c.id}" onclick="openChat('${c.id}')" aria-label="محادثة ${esc(name)}${un ? '، ' + un + ' غير مقروءة' : ''}">
          <span class="msg-av-wrap">${av}</span>
          <span class="msg-mid"><span class="msg-name">${esc(name)}</span><span class="msg-prev">${typing ? '<i class="typing-txt">يكتب…</i>' : esc(previewText(m, role))}</span></span>
          <span class="msg-end"><span class="msg-time">${listTime(m.ts)}</span>${un ? `<span class="msg-unread">${un}</span>` : (m.from === role ? `<span class="tick ${m.read ? 'read' : ''}">${m.read ? '✓✓' : '✓'}</span>` : '')}</span>
        </button>`;
      }).join('');
    }

    // ---------- شاشة المحادثة ----------
    function openChatWith(famId, opts = {}) {
      if (myStoreId() && famId === myStoreId()) { showToast('هذا متجرك — رسائل العملاء تجدها في «الرسائل»', 'err'); return; }
      const f = convoFam(famId);
      if (!f) return;
      if ($('family-modal').classList.contains('open')) closeFamily();
      if ($('product-modal').classList.contains('open')) closeProduct();
      const c = findConvo(famId, myBuyerId());
      Object.assign(CH, { open: true, convoId: c ? c.id : null, famId, buyerId: myBuyerId(), role: 'buyer', pendingProduct: opts.productId || null, picker: false });
      showChat();
    }
    function chatAboutProduct(famId, pid) { openChatWith(famId, { productId: pid }); }
    function openChat(convoId) {
      const c = convoById(convoId);
      if (!c) return;
      Object.assign(CH, { open: true, convoId, famId: c.famId, buyerId: c.buyerId, role: roleIn(c), pendingProduct: null, picker: false });
      showChat();
    }
    function showChat() {
      renderChat();
      openModal('chat-modal', '#chat-input');
    }
    function closeChat() {
      CH.open = false; CH.picker = false;
      closeModalEl('chat-modal');
      refreshMessagingUI();
    }
    const chatConvo = () => (CH.convoId ? convoById(CH.convoId) : findConvo(CH.famId, CH.buyerId));

    function renderChat() {
      const inner = $('chat-inner');
      const f = convoFam(CH.famId);
      const c = chatConvo();
      const store = CH.role === 'store';
      const title = store ? (c ? c.buyerName : 'عميل') : f.name;
      const av = store ? initialsAvatar(title) : imgAvatar(f, 'chat-av');
      const sub = store ? 'عميل عبر أسر شات' : (getFam(CH.famId) ? openStatus(getFam(CH.famId)).label : '');
      const waText = `السلام عليكم ${f.name}، بخصوص محادثتنا في أسر شات 🌷`;
      const quick = store ? ['نعم متوفر ✅', 'يجهز خلال ساعة ⏱', 'أرسل طلبك عبر واتساب من السلة 🌷'] : ['هل متوفر؟', 'كم مدة التجهيز؟', 'هل يوجد توصيل؟'];
      inner.innerHTML = `
        <div class="chat-top">
          <button class="chat-back" onclick="closeChat()" aria-label="رجوع">${ICONS.back}</button>
          <button class="chat-who" ${store ? '' : `onclick="openFamily('${f.id}')"`} aria-label="${esc(title)}">
            <span class="chat-av-wrap">${av}</span>
            <span class="chat-who-t"><b id="chat-title">${esc(title)}</b><span class="tiny muted">${esc(sub)}</span></span>
          </button>
          ${store ? '' : `<button class="chat-ic-btn" onclick="openFamily('${f.id}')" aria-label="فتح المتجر" title="المتجر">${ICONS.store}<span>المتجر</span></button>
          ${f.phone ? `<a class="chat-ic-btn wa" id="chat-wa" target="_blank" rel="noopener noreferrer" href="${esc(waLink(f.phone, waText))}" aria-label="واتساب ${esc(f.name)}" title="واتساب">${ICONS.wa}</a>` : ''}`}
        </div>
        ${store ? '' : `<div class="chat-note">الطلب يتم عبر واتساب: أضف المنتجات للسلة ثم «إرسال الطلب» 🛒</div>`}
        ${!store && !S.customer.name ? `<div class="chat-name-tip" id="chat-name-tip"><span>أضف اسمك ليعرفك المتجر:</span><input id="chat-name-input" maxlength="30" placeholder="اسمك" aria-label="اسمك"><button class="btn btn-ghost sm" onclick="saveChatName()">حفظ</button></div>` : ''}
        <div id="chat-msgs" class="chat-msgs" aria-live="polite"></div>
        <div id="chat-picker" class="chat-picker" hidden></div>
        <div class="chat-quick" id="chat-quick">${quick.map((q) => `<button class="qr-chip" onclick="sendQuick(this.textContent)">${esc(q)}</button>`).join('')}</div>
        <div id="chat-pending" class="chat-pending" hidden></div>
        <form class="chat-composer" onsubmit="event.preventDefault(); sendChat();">
          <button type="button" class="chat-attach" onclick="toggleChatPicker()" aria-label="إرفاق منتج" title="إرفاق منتج">${ICONS.plus}</button>
          <input id="chat-input" type="text" maxlength="600" autocomplete="off" placeholder="اكتب رسالة…" aria-label="اكتب رسالة">
          <button type="submit" class="chat-send" id="chat-send" aria-label="إرسال">${ICONS.send}</button>
        </form>`;
      renderChatPending();
      renderChatMessages();
    }
    function saveChatName() {
      const v = ($('chat-name-input')?.value || '').trim();
      if (!v) { showToast('اكتب اسمك أولاً', 'err'); return; }
      S.customer.name = v; saveState();
      MS.convos.filter((c) => c.buyerId === myBuyerId()).forEach((c) => { c.buyerName = v; });
      saveMsgs();
      $('chat-name-tip')?.remove();
      showToast('تم حفظ اسمك ✓');
    }
    function renderChatPending() {
      const el = $('chat-pending');
      if (!el) return;
      const f = convoFam(CH.famId), p = CH.pendingProduct ? (f.products || []).find((x) => x.id === CH.pendingProduct) : null;
      if (!p) { el.hidden = true; el.innerHTML = ''; return; }
      el.hidden = false;
      el.innerHTML = `${imgProd(f, p, 'cp-img', '')}<span class="grow ell"><b>${esc(p.name)}</b> <span class="muted">· ${money(p.price)}</span><br><span class="tiny muted">سيُرفق مع رسالتك</span></span><button class="x-btn" onclick="CH.pendingProduct=null; renderChatPending()" aria-label="إزالة المنتج">✕</button>`;
    }
    function toggleChatPicker() {
      CH.picker = !CH.picker;
      const el = $('chat-picker');
      if (!CH.picker) { el.hidden = true; return; }
      const f = convoFam(CH.famId);
      const prods = sortedProducts(f);
      el.hidden = false;
      el.innerHTML = `<div class="cp-head"><b>شارك منتجاً من ${esc(f.name)}</b><button class="x-btn" onclick="toggleChatPicker()" aria-label="إغلاق">✕</button></div>
        <div class="cp-row">${prods.length ? prods.map((p) => `<button class="cp-item" data-pid="${p.id}" onclick="shareProductInChat('${p.id}')">${imgProd(f, p, '', '')}<span class="ell">${esc(p.name)}</span><b>${money(p.price)}</b></button>`).join('') : '<span class="tiny muted">لا توجد منتجات</span>'}</div>`;
    }
    function shareProductInChat(pid) {
      CH.picker = false; $('chat-picker').hidden = true;
      sendChatPartial({ type: 'product', productId: pid, text: '' });
    }
    function sendQuick(t) { sendChatPartial(CH.pendingProduct ? { type: 'product', productId: CH.pendingProduct, text: t.trim() } : { text: t.trim() }); CH.pendingProduct = null; renderChatPending(); }
    function sendChat() {
      const inp = $('chat-input');
      const txt = inp.value.trim();
      if (!txt && !CH.pendingProduct) { inp.focus(); return; }
      const ok = sendChatPartial(CH.pendingProduct ? { type: 'product', productId: CH.pendingProduct, text: txt } : { text: txt });
      if (ok) { inp.value = ''; CH.pendingProduct = null; renderChatPending(); inp.focus(); }
    }
    function sendChatPartial(partial) {
      let ok;
      if (CH.role === 'store') ok = sendStoreMessage(CH.convoId, partial);
      else { ok = sendBuyerMessage(CH.famId, partial); if (ok) CH.convoId = findConvo(CH.famId, myBuyerId())?.id || null; }
      if (ok) renderChatMessages();
      return ok;
    }

    function bubbleHtml(c, m) {
      const mine = m.from === CH.role;
      const f = convoFam(c.famId);
      let body = '';
      if (m.type === 'product') {
        const p = (f.products || []).find((x) => x.id === m.productId);
        const snap = m.product || (p ? { name: p.name, price: p.price, image: p.image } : { name: 'منتج', price: 0, image: '' });
        body += `<div class="b-prod">
          <img src="${esc(snap.image || catPhoto(f.category))}" alt="" data-fb="${esc(CAT_EMOJI[f.category] || '🍽️')}" data-fbseed="${esc(m.productId)}">
          <div class="b-prod-t"><b>${esc(snap.name)}</b><span>${money(snap.price)}</span></div>
          ${p ? `<button class="b-prod-btn" onclick="openProduct('${f.id}','${p.id}')">عرض المنتج</button>` : ''}
        </div>`;
      }
      if (m.type === 'story' && m.story) {
        body += `<div class="b-story"><img src="${esc(m.story.media || '')}" alt="" data-fb="📸" data-tall="1"><span><i>${mine ? 'رددت على قصة' : 'رد على قصتك'}</i>${esc(m.story.caption || '')}</span></div>`;
      }
      if (m.text) body += `<div class="b-text">${esc(m.text)}</div>`;
      return `<div class="bubble-row ${mine ? 'mine' : 'theirs'}" data-mid="${m.id}"><div class="bubble ${mine ? 'mine' : 'theirs'} ${m.type !== 'text' ? 'rich' : ''}">${body}
        <div class="b-meta">${msgClock(m.ts)}${mine ? ` <span class="tick ${m.read ? 'read' : ''}" aria-label="${m.read ? 'مقروءة' : 'أُرسلت'}">${m.read ? '✓✓' : '✓'}</span>` : ''}</div></div></div>`;
    }
    function renderChatMessages() {
      const el = $('chat-msgs');
      if (!el || !CH.open) return;
      const c = chatConvo();
      if (c && !CH.convoId) CH.convoId = c.id;
      // فتح المحادثة = قراءة رسائل الطرف الآخر
      if (c && unreadIn(c, CH.role) && !document.hidden) {
        c.msgs.forEach((m) => { if (m.from === otherSide(CH.role)) m.read = true; });
        saveMsgs();
        const b = $('msg-nav-badge'); if (b) { const n = totalUnread(); b.textContent = n > 9 ? '9+' : n; b.hidden = n === 0; }
      }
      const f = convoFam(CH.famId);
      if (!c || !c.msgs.length) {
        el.innerHTML = `<div class="chat-empty">${CH.role === 'store' ? '' : imgAvatar(f, 'chat-empty-av')}<b>ابدأ المحادثة مع ${esc(f.name)}</b><p>اسأل عن التوفر أو مدة التجهيز أو التوصيل. الطلب نفسه يتم عبر واتساب.</p></div>`;
        return;
      }
      let html = '', lastDay = '';
      c.msgs.forEach((m) => {
        const d = dayLabel(m.ts);
        if (d !== lastDay) { html += `<div class="day-sep"><span>${d}</span></div>`; lastDay = d; }
        html += bubbleHtml(c, m);
      });
      if (CH.role === 'buyer' && pendingReplies[c.id]) html += `<div class="bubble-row theirs typing-row"><div class="bubble theirs typing"><i></i><i></i><i></i></div></div>`;
      el.innerHTML = html;
      el.scrollTop = el.scrollHeight;
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && CH.open) renderChatMessages(); });

    // ---------- التشغيل ----------
