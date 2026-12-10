
    // ==================================================================
    //  بيانات الأسر المنتجة (عيّنات سعودية واقعية — الأسعار بالريال)
    // ==================================================================
    // صور حقيقية محلية (images/…) — تعمل دون اتصال وعلى Netlify
    const IMG = (n) => `images/${n}.jpg`;

    // ==================================================================
    //  محتوى القصص (عدة لقطات لكل متجر — كل لقطة قد ترتبط بمنتج وملصق سعر)
    // ==================================================================
    const STORY_SEED = {
      'fam-warda': [
        { id: 'sw-1', minsAgo: 12, media: '', emoji: '🛋️', caption: 'تطريز يدوي فاخر للوسائد والمفارش ✨ متوفر للتسليم الفوري', text: 'جديد اليوم ✨', textColor: '#FFFC00', textY: 16, productId: 'pw-1', tag: { x: 32, y: 60 }, views: 342, reacts: { '😍': 41, '🔥': 12 } },
        { id: 'sw-2', minsAgo: 95, emoji: '🕌', bg: ['#1e3a8a', '#7c3aed'], caption: 'سجادة صلاة مطرزة بخيوط ذهبية مع كيس هدية 🎁', text: 'هدية تليق بأمك', textColor: '#FFFFFF', textY: 20, stickers: [{ e: '🎁', x: 80, y: 30 }, { e: '✨', x: 18, y: 38 }], productId: 'pw-3', tag: { x: 50, y: 68 }, views: 210, reacts: { '😍': 22 } },
        { id: 'sw-3', minsAgo: 320, emoji: '👜', bg: ['#9d174d', '#f59e0b'], caption: 'شنطة سدو بألوان جديدة — الكمية محدودة', text: 'آخر 3 قطع', textColor: '#FFFFFF', textBg: true, textY: 18, stickers: [{ e: '🔥', x: 78, y: 44 }], productId: 'pw-4', tag: { x: 58, y: 66 }, views: 180, reacts: { '🔥': 9 } }
      ],
      'fam-bait': [
        { id: 'sb-1', minsAgo: 6, media: '', emoji: '🍲', caption: 'أطباق الغداء المنزلية الساخنة جاهزة الآن 🔥 اطلب قبل نفاد الكمية', text: 'غداء اليوم 🍽️', textColor: '#FFFFFF', textBg: true, textY: 15, productId: 'pb-1', tag: { x: 64, y: 58 }, views: 512, reacts: { '😋': 60, '🔥': 33 } },
        { id: 'sb-2', photo: 'cat-food', minsAgo: 50, emoji: '🍛', bg: ['#b45309', '#7c2d12'], caption: 'كبسة دجاج محمر برز بسمتي وصلصة دقوس', text: 'كبسة الخميس', textColor: '#FFFC00', textY: 20, stickers: [{ e: '😋', x: 20, y: 30 }, { e: '🌶️', x: 82, y: 50 }], productId: 'pb-3', tag: { x: 40, y: 66 }, views: 401, reacts: { '😋': 44 } },
        { id: 'sb-3', minsAgo: 140, emoji: '🥟', bg: ['#065f46', '#10b981'], caption: 'سمبوسة جبن ولحم جاهزة للقلي — مناسبة للعزايم', text: '12 حبة بـ 15 ر.س', textColor: '#FFFFFF', textY: 22, productId: 'pb-5', tag: { x: 52, y: 64 }, views: 260, reacts: { '👏': 15 } },
        { id: 'sb-4', minsAgo: 600, emoji: '🌿', bg: ['#14532d', '#84cc16'], caption: 'ورق عنب بدبس الرمان — طلبات مسبقة لنهاية الأسبوع', text: 'احجز طلبك', textColor: '#FFFFFF', textBg: true, textY: 18, productId: 'pb-4', tag: { x: 30, y: 62 }, views: 190, reacts: { '😍': 11 } }
      ],
      'fam-mandi': [
        { id: 'sm-1', minsAgo: 35, emoji: '🍖', bg: ['#7f1d1d', '#ea580c'], caption: 'مندي لحم على الفحم طازج بعد صلاة العصر 🔥 الكمية محدودة', text: 'طلع المندي 🔥', textColor: '#FFFC00', textY: 16, stickers: [{ e: '🔥', x: 20, y: 36 }, { e: '🔥', x: 84, y: 42 }], productId: 'pm-1', tag: { x: 50, y: 64 }, views: 298, reacts: { '🔥': 40, '😋': 25 } },
        { id: 'sm-2', minsAgo: 180, emoji: '🍗', bg: ['#92400e', '#facc15'], caption: 'مضغوط دجاج بالبهارات مع رز بخاري', text: 'نفر واحد يكفيك', textColor: '#111111', textBg: true, textY: 20, productId: 'pm-2', tag: { x: 40, y: 66 }, views: 150, reacts: { '😋': 12 } },
        { id: 'sm-3', minsAgo: 410, emoji: '🥘', bg: ['#431407', '#c2410c'], caption: 'مرقوق لحم على الطريقة النجدية — يكفي 3 أشخاص', text: 'للعزايم', textColor: '#FFFFFF', textY: 22, productId: 'pm-3', tag: { x: 56, y: 64 }, views: 120, reacts: { '👏': 8 } }
      ],
      'fam-oud': [
        { id: 'so-1', minsAgo: 90, emoji: '🪔', bg: ['#3b0764', '#a21caf'], caption: 'دفعة جديدة من بخور العود المعطّر بالمسك والعنبر ✨', text: 'وصل حديثاً', textColor: '#FDE68A', textY: 18, stickers: [{ e: '✨', x: 22, y: 30 }, { e: '💜', x: 80, y: 46 }], productId: 'po-1', tag: { x: 48, y: 64 }, views: 175, reacts: { '😍': 19 } },
        { id: 'so-2', minsAgo: 260, emoji: '🧴', bg: ['#1c1917', '#a16207'], caption: 'دهن عود مخلّط بعلبة زجاجية فاخرة — هدية مثالية', text: 'هدية فخمة 🎁', textColor: '#FFFFFF', textBg: true, textY: 20, productId: 'po-2', tag: { x: 58, y: 66 }, views: 132, reacts: { '😍': 14, '👏': 5 } },
        { id: 'so-3', minsAgo: 700, emoji: '🌸', bg: ['#831843', '#f472b6'], caption: 'معطّر ملابس بالمسك — رائحة تدوم طوال اليوم', text: 'جرّبه', textColor: '#FFFFFF', textY: 22, productId: 'po-4', tag: { x: 40, y: 62 }, views: 98, reacts: { '😍': 6 } }
      ],
      'fam-jouri': [
        { id: 'sj-1', minsAgo: 3, media: '', emoji: '🍯', caption: 'كيكة العسل الروسية الطازجة من الفرن 🍯', text: 'طازجة الآن', textColor: '#FFFFFF', textBg: true, textY: 15, productId: 'pj-1', tag: { x: 36, y: 60 }, views: 640, reacts: { '😍': 88, '🤤': 51 } },
        { id: 'sj-2', minsAgo: 40, emoji: '🥐', bg: ['#78350f', '#f59e0b'], caption: 'سينابون بالقرفة وصوص الجبن الكريمي', text: 'صباح السينابون ☀️', textColor: '#FFFFFF', textY: 18, stickers: [{ e: '☀️', x: 82, y: 28 }, { e: '🤤', x: 18, y: 44 }], productId: 'pj-2', tag: { x: 56, y: 66 }, views: 455, reacts: { '🤤': 39 } },
        { id: 'sj-3', minsAgo: 160, emoji: '🍰', bg: ['#7c2d12', '#fb923c'], caption: 'تشيز كيك لوتس بقاعدة مقرمشة — خصم 20% بكود JOURI20', text: 'JOURI20 = خصم 20%', textColor: '#FFFC00', textBg: true, textY: 20, productId: 'pj-3', tag: { x: 44, y: 64 }, views: 380, reacts: { '😍': 30, '🔥': 14 } },
        { id: 'sj-4', minsAgo: 520, emoji: '🍪', bg: ['#422006', '#a16207'], caption: 'كوكيز فستق وشوكولاتة بحجم كبير', text: 'مخبوز الصبح', textColor: '#FFFFFF', textY: 22, productId: 'pj-5', tag: { x: 60, y: 62 }, views: 210, reacts: { '🤤': 17 } }
      ],
      'fam-qahwa': [
        { id: 'sq-1', minsAgo: 45, media: '', emoji: '☕', caption: 'قهوة سعودية محمصة بالهيل والزعفران ☕️', text: 'قهوة العصرية', textColor: '#FFFFFF', textBg: true, textY: 16, productId: 'pq-1', tag: { x: 54, y: 62 }, views: 233, reacts: { '😍': 21 } },
        { id: 'sq-2', minsAgo: 220, emoji: '🌴', bg: ['#3f2a14', '#b45309'], caption: 'تمر سكري القصيم الفاخر — 1 كجم', text: 'سكري فاخر', textColor: '#FDE68A', textY: 20, stickers: [{ e: '🌴', x: 20, y: 32 }], productId: 'pq-3', tag: { x: 46, y: 66 }, views: 140, reacts: { '👏': 9 } },
        { id: 'sq-3', minsAgo: 900, emoji: '🥮', bg: ['#451a03', '#d97706'], caption: 'معمول تمر بالسمن البلدي — علبة 12 حبة', text: 'للضيافة', textColor: '#FFFFFF', textBg: true, textY: 22, productId: 'pq-4', tag: { x: 56, y: 64 }, views: 110, reacts: { '😋': 7 } }
      ],
      'fam-kabsa': [
        { id: 'sk-1', minsAgo: 60, media: '', emoji: '🍚', caption: 'جريش أحمر بالسمن البري جاهز 🔥 (استلام من الأسرة)', text: 'جريش الجدة', textColor: '#FFFC00', textBg: true, textY: 16, productId: 'pk-1', tag: { x: 40, y: 60 }, views: 205, reacts: { '😋': 26 } },
        { id: 'sk-2', minsAgo: 300, emoji: '🍲', bg: ['#422006', '#ca8a04'], caption: 'قرصان بالسمن البري — على أصوله', text: 'قرصان نجدي', textColor: '#FFFFFF', textY: 20, stickers: [{ e: '👌', x: 80, y: 36 }], productId: 'pk-2', tag: { x: 52, y: 66 }, views: 160, reacts: { '👏': 12 } },
        { id: 'sk-3', minsAgo: 1100, emoji: '🥣', bg: ['#1c1917', '#78716c'], caption: 'مطازيز باللحم والبصل المكرمل — يكفي 4', text: 'طبق الشتاء', textColor: '#FFFFFF', textBg: true, textY: 22, productId: 'pk-3', tag: { x: 44, y: 64 }, views: 90, reacts: { '😋': 5 } }
      ]
    };

    // ==================================================================
    //  خيارات المنتجات (أحجام/أعداد/أوزان/إضافات) — قوالب جاهزة للتاجر + بذور العرض
    //  مجموعة: { id, name, type:'single'|'multi', priceMode:'set'|'add', enabled, required, items:[{id,label,price,enabled}] }
    //  'set' = سعر الخيار يحل محل السعر الأساسي (مثل نفر/نفرين)، 'add' = يُضاف للسعر (الإضافات)
    // ==================================================================
    const OPTION_PRESETS = [
      { key: 'meal', name: 'حجم الوجبة', type: 'single', priceMode: 'set', items: [['نفر', 1], ['نفرين', 1.9], ['4 أنفار', 3.6], ['6 أنفار', 5.2]] },
      { key: 'count', name: 'العدد', type: 'single', priceMode: 'set', items: [['حبة', 0.2], ['علبة 6', 1], ['علبة 12', 1.85]] },
      { key: 'size', name: 'الحجم', type: 'single', priceMode: 'set', items: [['صغير', 0.75], ['وسط', 1], ['كبير', 1.4]] },
      { key: 'weight', name: 'الوزن', type: 'single', priceMode: 'set', items: [['نصف كيلو', 0.55], ['كيلو', 1]] },
      { key: 'extras', name: 'الإضافات', type: 'multi', priceMode: 'add', items: [['صوص إضافي', 3], ['تغليف هدية', 5]] }
    ];
    const optGroup = (id, name, type, priceMode, items, extra = {}) => ({ id, name, type, priceMode, enabled: true, required: type === 'single', ...extra,
      items: items.map(([label, price, enabled], i) => ({ id: id + '-' + (i + 1), label, price, enabled: enabled !== false })) });
    const SEED_OPTIONS = {
      'pm-1': [optGroup('g-meal', 'حجم الوجبة', 'single', 'set', [['نفر', 38], ['نفرين', 72], ['4 أنفار', 138], ['6 أنفار', 200]]),
               optGroup('g-ext', 'الإضافات', 'multi', 'add', [['رز إضافي', 8], ['دقوس إضافي', 3], ['لبن', 4]])],
      'pm-2': [optGroup('g-meal', 'حجم الوجبة', 'single', 'set', [['نفر', 28], ['نفرين', 54], ['4 أنفار', 105]])],
      'pm-3': [optGroup('g-meal', 'حجم الوجبة', 'single', 'set', [['يكفي 3', 60], ['يكفي 5', 95]])],
      'pb-1': [optGroup('g-meal', 'حجم الوجبة', 'single', 'set', [['نفر', 18], ['نفرين', 34]])],
      'pb-3': [optGroup('g-meal', 'حجم الوجبة', 'single', 'set', [['نفر', 12], ['نفرين', 23], ['4 أنفار', 44]])],
      'pj-1': [optGroup('g-size', 'الحجم', 'single', 'set', [['صغير', 25], ['وسط', 40], ['كبير', 60]])],
      'pj-2': [optGroup('g-count', 'العدد', 'single', 'set', [['علبة 6', 15], ['علبة 12', 28]]),
               optGroup('g-ext', 'الإضافات', 'multi', 'add', [['صوص جبن إضافي', 3], ['رشة مكسرات', 4]])],
      'pj-4': [optGroup('g-size', 'الحجم', 'single', 'set', [['علبة صغيرة', 12], ['علبة وسط', 20], ['علبة كبيرة', 35]], { def: 'g-size-2' })],
      'pj-5': [optGroup('g-count', 'العدد', 'single', 'set', [['علبة 6', 24], ['علبة 12', 45]])],
      'pq-2': [optGroup('g-weight', 'الوزن', 'single', 'set', [['ربع كيلو', 40], ['نصف كيلو', 75], ['كيلو', 140]])],
      'pq-3': [optGroup('g-weight', 'الوزن', 'single', 'set', [['نصف كيلو', 19], ['كيلو', 35]], { def: 'g-weight-2' })],
      'pq-4': [optGroup('g-count', 'العدد', 'single', 'set', [['علبة 6', 15], ['علبة 12', 28]], { def: 'g-count-2' })],
      'pk-3': [optGroup('g-meal', 'حجم الوجبة', 'single', 'set', [['4 أنفار', 45], ['6 أنفار', 65]])]
    };
    const SEED_PRODUCT_PATCH = {
      'pm-1': { name: 'مندي لحم على الفحم', desc: 'لحم حاشي طري مع رز بسمتي مدخّن، يُقدَّم مع صلصة الدقوس.' },
      'pm-2': { name: 'مضغوط دجاج' },
      'pj-2': { desc: 'سينابون طري بصوص الجبن الكريمي، ساخن من الفرن.' },
      'pj-4': { name: 'بسبوسة بالقشطة' },
      'pk-3': { name: 'مطازيز باللحم' }
    };
    // دفعات «جدول اليوم»: الكمية المتوفرة/المتبقية + وقت الجاهزية (readyClock = اليوم، readyDay = بعد أيام)
    const SEED_BATCH = {
      'sj-2': { minsAgo: 6, qtyTotal: 16, qtyLeft: 6, qtyUnit: 'علب', text: 'سينابون ساخن من الفرن 🔥', textBg: 'saffron', caption: 'علبة 6 حبات · ساخنة من الفرن' },
      'sj-1': { minsAgo: 70, qtyTotal: 8, qtyLeft: 3, qtyUnit: 'كيكات' },
      'sm-1': { qtyTotal: 15, qtyLeft: 7, qtyUnit: 'أنفار', caption: 'قصتان من سفرة أم فهد' },
      'sb-1': { qtyTotal: 20, qtyLeft: 12, qtyUnit: 'طبق' },
      'sk-3': { minsAgo: 20, readyClock: '17:15', qtyTotal: 6, qtyLeft: 6, qtyUnit: 'أطباق', caption: 'مطازيز باللحم والبصل المكرمل — يكفي 4' },
      'sb-4': { readyClock: '13:00', readyDay: 1, qtyTotal: 10, qtyLeft: 10, qtyUnit: 'علب', caption: 'ورق عنب بدبس الرمان — احجز لبكرة الظهر' }
    };
    function applySeedExtras(f) {
      f.products = f.products.map((p) => ({ ...p, ...(SEED_PRODUCT_PATCH[p.id] || {}), options: JSON.parse(JSON.stringify(SEED_OPTIONS[p.id] || [])) }));
      f.stories = (f.stories || []).map((s) => ({ showInTimeline: true, ...s, ...(SEED_BATCH[s.id] || {}) }));
      return f;
    }

    function seedFamilies() {
      const now = Date.now();
      return [
        {
          id: 'fam-warda', offersDelivery: true, followers: 128, name: 'أسرة الوردة البيضاء', subtitle: 'منتجات يدوية وتطريز', category: 'crafts', emoji: '🧵',
          verified: true, distanceKm: 1.4, ringColor: 'yellow', worldX: 115, worldY: -105,
          district: 'الرياض - الياسمين', phone: '966501110001',
          bio: 'أسرة منتجة من حي الياسمين، نطرّز بالسدو والتراث النجدي منذ 2017. نستقبل طلبات التفصيل حسب الألوان والمقاسات.',
          hours: { open: '09:00', close: '21:00' }, deliveryFee: 10, freeFrom: 120, minOrder: 40, prep: 'يوم إلى يومين',
          ratingBase: { avg: 4.6, n: 86 },
          reviews: [
            { name: 'نورة العتيبي', stars: 5, text: 'تطريز راقي جداً والتغليف ممتاز، الوسادة طلعت أحلى من الصورة.', minsAgo: 60 * 30 },
            { name: 'سارة الغامدي', stars: 4, text: 'مفرش جميل بس تأخر يوم عن الموعد. التعامل محترم.', minsAgo: 60 * 24 * 5 },
            { name: 'ريم الشمري', stars: 5, text: 'طلبت هدية لأمي وانبسطت فيها، شكراً أم عبدالله!', minsAgo: 60 * 24 * 12 }
          ],
          coupons: [{ code: 'WARDA10', pct: 10 }],
          avatar: '',
          stories: [{ id: 'st-1', media: '', caption: 'تطريز يدوي فاخر للوسائد والمفارش المنزلية ✨ متوفر للتسليم الفوري', minsAgo: 10, productId: 'pw-1' }],
          products: [
            { id: 'pw-1', name: 'وسادة مطرزة يدوياً', price: 45, image: '', desc: 'وسادة قطن 40×40 بتطريز سدو يدوي، لون حسب الطلب.' },
            { id: 'pw-2', name: 'مفرش طاولة تراثي', price: 65, image: '', desc: 'مفرش بنقوش نجدية، مقاس 120×80 سم، قابل للغسل.' },
            { id: 'pw-3', name: 'سجادة صلاة مطرزة', price: 85, emoji: '🕌', desc: 'سجادة ناعمة بتطريز ذهبي مع كيس هدية.' },
            { id: 'pw-4', name: 'شنطة سدو يدوية', price: 70, emoji: '👜', desc: 'حقيبة كتف من خيوط السدو الملوّنة، مبطّنة من الداخل.' },
            { id: 'pw-5', name: 'علّاقة مفاتيح مطرزة (3 حبات)', price: 30, emoji: '🔑', desc: 'هدايا صغيرة مناسبة للتوزيعات.' }
          ]
        },
        {
          id: 'fam-bait', offersDelivery: true, followers: 340, name: 'مأكولات البيت', subtitle: 'وجبات منزلية طازجة', category: 'food', emoji: '🍲',
          verified: true, distanceKm: 1.8, ringColor: 'emerald', worldX: 85, worldY: 95,
          district: 'الرياض - النخيل', phone: '966501110002',
          bio: 'مطبخ منزلي في حي النخيل نطبخ يومياً بمكونات طازجة وبدون مواد حافظة. الغداء يبدأ من الظهر ونوصّل لحد باب البيت.',
          hours: { open: '11:00', close: '23:00' }, deliveryFee: 8, freeFrom: 80, minOrder: 20, prep: 'من 30 إلى 40 دقيقة',
          ratingBase: { avg: 4.8, n: 212 },
          reviews: [
            { name: 'محمد القحطاني', stars: 5, text: 'الكبسة طعمها بيت بحق، والحجم ممتاز بالنسبة للسعر.', minsAgo: 60 * 3 },
            { name: 'هند الزهراني', stars: 5, text: 'الطاجن لذيذ وساخن وصل بسرعة. أكيد بطلب مرة ثانية.', minsAgo: 60 * 26 },
            { name: 'خالد السبيعي', stars: 4, text: 'التبولة طازجة بس تحتاج ليمون زيادة 😄', minsAgo: 60 * 24 * 4 }
          ],
          coupons: [],
          avatar: '',
          stories: [{ id: 'st-2', media: '', caption: 'أطباق الغداء المنزلية الساخنة جاهزة الآن 🔥 اطلب وجبتك قبل نفاد الكمية', minsAgo: 20, productId: 'pb-1' }],
          products: [
            { id: 'pb-1', name: 'طاجن لحم بالخضار', price: 18, image: '', desc: 'لحم غنم طري مع خضار موسمية، يقدّم ساخن.' },
            { id: 'pb-2', name: 'سلطة تبولة منزلية', price: 7, image: '', desc: 'بقدونس طازج وبرغل ناعم وصلصة ليمون.' },
            { id: 'pb-3', name: 'كبسة دجاج محمر', price: 12, image: '', desc: 'رز بسمتي مع دجاج محمّر وصلصة دقوس.' },
            { id: 'pb-4', name: 'ورق عنب (20 حبة)', price: 22, emoji: '🌿', desc: 'محشي بالرز واللحم المفروم، بدبس الرمان.' },
            { id: 'pb-5', name: 'سمبوسة جبن ولحم (12 حبة)', price: 15, emoji: '🥟', desc: 'مقرمشة، تُحضّر طازجة وتُغلّف جاهزة للقلي.' }
          ]
        },
        {
          id: 'fam-mandi', offersDelivery: false, followers: 95, name: 'سفرة أم فهد', subtitle: 'مندي ومضغوط ومرقوق', category: 'food', emoji: '🍖',
          verified: true, distanceKm: 2.3, ringColor: 'emerald', worldX: 185, worldY: 28,
          district: 'الرياض - الروضة', phone: '966501110003',
          bio: 'أكلات شعبية على أصولها: مندي لحم على الفحم ومضغوط ومرقوق. نقبل الطلبات المسبقة للعزائم والمناسبات.',
          hours: { open: '12:00', close: '23:30' }, deliveryFee: 12, freeFrom: 100, minOrder: 35, prep: 'من 45 إلى 60 دقيقة',
          ratingBase: { avg: 4.7, n: 64 },
          reviews: [
            { name: 'عبدالله الدوسري', stars: 5, text: 'مندي لحم ما يتعوّض! اللحم ينفك من العظم.', minsAgo: 60 * 8 },
            { name: 'منيرة المطيري', stars: 4, text: 'الأكل ممتاز والتوصيل تأخر شوي وقت الذروة.', minsAgo: 60 * 24 * 3 }
          ],
          coupons: [],
          avatar: '',
          stories: [{ id: 'st-6', media: '', emoji: '🍖', caption: 'مندي لحم على الفحم طازج بعد صلاة العصر 🔥 الكمية محدودة', minsAgo: 35, productId: 'pm-1' }],
          products: [
            { id: 'pm-1', name: 'مندي لحم (نفر)', price: 38, emoji: '🍖', desc: 'رز مندي مع لحم غنم مدخّن على الفحم + صلصة حارة.' },
            { id: 'pm-2', name: 'مضغوط دجاج (نفر)', price: 28, emoji: '🍗', desc: 'دجاج مضغوط بالبهارات مع رز بخاري.' },
            { id: 'pm-3', name: 'مرقوق لحم (يكفي 3)', price: 60, emoji: '🥘', desc: 'مرقوق بالخضار واللحم على الطريقة النجدية.' },
            { id: 'pm-4', name: 'سلطة جرجير بالرمان', price: 12, emoji: '🥗', desc: 'جرجير وحب رمان وصلصة دبس.' }
          ]
        },
        {
          id: 'fam-oud', offersDelivery: false, followers: 76, name: 'ركن العود والبخور', subtitle: 'بخور ودهن عود وعطور منزلية', category: 'crafts', emoji: '🪔',
          verified: true, distanceKm: 2.9, ringColor: 'yellow', worldX: -190, worldY: -98,
          district: 'الرياض - الورود', phone: '966501110004',
          bio: 'مجموعة بخور وعطور مخلّطة يدوياً بخبرة العائلة. نقدّم هدايا جاهزة وتغليف فاخر للمناسبات.',
          hours: { open: '16:00', close: '23:00' }, deliveryFee: 10, freeFrom: 150, minOrder: 40, prep: 'نفس اليوم',
          ratingBase: { avg: 4.9, n: 48 },
          reviews: [
            { name: 'فهد العنزي', stars: 5, text: 'ريحة البخور فخمة وثابتة، والتغليف يصلح للهدية.', minsAgo: 60 * 24 * 2 },
            { name: 'لولوة الحربي', stars: 5, text: 'دهن العود أصلي وسعره مناسب.', minsAgo: 60 * 24 * 9 }
          ],
          coupons: [],
          avatar: '',
          stories: [{ id: 'st-7', media: '', emoji: '🪔', caption: 'دفعة جديدة من بخور العود المعطّر بالمسك والعنبر ✨', minsAgo: 90, productId: 'po-1' }],
          products: [
            { id: 'po-1', name: 'بخور عود معطّر (50 جم)', price: 45, emoji: '🪵', desc: 'عود مخلّط بالمسك والعنبر، رائحة ثابتة.' },
            { id: 'po-2', name: 'دهن عود مخلّط (3 مل)', price: 120, emoji: '🧴', desc: 'دهن عود مركّز بعلبة زجاجية فاخرة.' },
            { id: 'po-3', name: 'مبخرة خزف مزخرفة', price: 80, emoji: '🪔', desc: 'مبخرة يدوية الصنع بنقوش تراثية.' },
            { id: 'po-4', name: 'معطّر ملابس بالمسك', price: 35, emoji: '🌸', desc: 'رذاذ معطّر للملابس والمفروشات.' }
          ]
        },
        {
          id: 'fam-jouri', offersDelivery: true, followers: 512, name: 'مطبخ الجوري', subtitle: 'حلويات ومخبوزات', category: 'sweets', emoji: '🍰',
          verified: true, distanceKm: 3.2, ringColor: 'yellow', worldX: -120, worldY: -45,
          district: 'الرياض - الورود', phone: '966501110005',
          bio: 'حلويات ومخبوزات منزلية بالزبدة الطبيعية. نستقبل طلبات الكيك للمناسبات قبل 48 ساعة.',
          hours: { open: '08:00', close: '22:00' }, deliveryFee: 9, freeFrom: 90, minOrder: 25, prep: 'من 20 إلى 30 دقيقة',
          ratingBase: { avg: 4.9, n: 301 },
          reviews: [
            { name: 'ريم الشمري', stars: 5, text: 'كيكة العسل أفضل ما جربت! طرية وحلاوتها مظبوطة.', minsAgo: 60 * 2 },
            { name: 'العنود القحطاني', stars: 5, text: 'السينابون طازج وريحته تفتح النفس 😍', minsAgo: 60 * 20 },
            { name: 'بدر الشهري', stars: 5, text: 'طلبت للمناسبة وكانت الكمية والتغليف ممتازين.', minsAgo: 60 * 24 * 6 }
          ],
          coupons: [{ code: 'JOURI20', pct: 20 }],
          avatar: '',
          stories: [{ id: 'st-3', media: '', caption: 'كيكة العسل الروسية الطازجة من الفرن 🍯', minsAgo: 0, productId: 'pj-1' }],
          products: [
            { id: 'pj-1', name: 'كيكة العسل الروسية', price: 25, image: '', desc: 'طبقات رقيقة بكريمة العسل، تكفي 4 أشخاص.' },
            { id: 'pj-2', name: 'سينابون بالقرفة', price: 15, image: '', desc: 'حبتان بصوص الجبن الكريمي.' },
            { id: 'pj-3', name: 'تشيز كيك لوتس', price: 30, emoji: '🍰', desc: 'قاعدة لوتس مقرمشة وكريمة ناعمة.' },
            { id: 'pj-4', name: 'بسبوسة بالقشطة (علبة)', price: 20, emoji: '🍮', desc: '8 قطع بقشطة طازجة وقطر خفيف.' },
            { id: 'pj-5', name: 'كوكيز فستق وشوكولاتة (6)', price: 24, emoji: '🍪', desc: 'مخبوزة صباحاً، حجم كبير.' }
          ]
        },
        {
          id: 'fam-qahwa', offersDelivery: true, followers: 64, name: 'بنّ وهيل', subtitle: 'قهوة ومعمول تمر', category: 'sweets', emoji: '☕',
          verified: true, distanceKm: 4.5, ringColor: 'emerald', worldX: -95, worldY: 135,
          district: 'الرياض - المروج', phone: '966501110006',
          bio: 'قهوة سعودية محمّصة طازجة بالهيل والزعفران ومعمول تمر منزلي، مناسبة للضيافة والهدايا.',
          hours: { open: '06:00', close: '00:00' }, deliveryFee: 8, freeFrom: 70, minOrder: 20, prep: 'من 15 إلى 25 دقيقة',
          ratingBase: { avg: 4.5, n: 97 },
          reviews: [
            { name: 'تركي الرشيدي', stars: 5, text: 'القهوة عطرها يملأ البيت، ومعمول التمر طري.', minsAgo: 60 * 12 },
            { name: 'أمل البلوي', stars: 4, text: 'جودة ممتازة، أتمنى حجم أكبر لعلبة المعمول.', minsAgo: 60 * 24 * 7 }
          ],
          coupons: [],
          avatar: '',
          stories: [{ id: 'st-4', media: '', caption: 'قهوة سعودية محمصة بالهيل والزعفران ☕️', minsAgo: 45, productId: 'pq-1' }],
          products: [
            { id: 'pq-1', name: 'دلة قهوة + معمول تمر', price: 22, image: '', desc: 'دلة 1 لتر بالهيل مع 6 قطع معمول تمر.' },
            { id: 'pq-2', name: 'قهوة سعودية بالهيل (250 جم)', price: 40, emoji: '☕', desc: 'تحميص وسط، مطحونة طازجة، مع زعفران.' },
            { id: 'pq-3', name: 'تمر سكري فاخر (1 كجم)', price: 35, emoji: '🌴', desc: 'سكري القصيم طري وبحجم كبير.' },
            { id: 'pq-4', name: 'معمول تمر (علبة 12)', price: 28, emoji: '🥮', desc: 'حشوة تمر طبيعي بالسمن البلدي.' }
          ]
        },
        {
          id: 'fam-kabsa', offersDelivery: false, followers: 210, name: 'دار الكرم الشعبي', subtitle: 'جريش وقرصان ومأكولات', category: 'food', emoji: '🥘',
          verified: true, distanceKm: 7.4, ringColor: 'yellow', worldX: 210, worldY: -220,
          district: 'الرياض - الدرعية', phone: '966501110007',
          bio: 'أكلات نجدية أصيلة: جريش وقرصان ومطازيز بالسمن البري. نوصّل للمناسبات والعزائم.',
          hours: { open: '12:00', close: '01:00' }, deliveryFee: 15, freeFrom: 120, minOrder: 40, prep: 'من 45 إلى 60 دقيقة',
          ratingBase: { avg: 4.9, n: 143 },
          reviews: [
            { name: 'سلطان العجمي', stars: 5, text: 'جريش أحمر مثل أكل الجدّة، يستاهل المشوار.', minsAgo: 60 * 5 },
            { name: 'جواهر الدوسري', stars: 5, text: 'القرصان ممتاز والتغليف نظيف.', minsAgo: 60 * 24 * 2 }
          ],
          coupons: [],
          avatar: '',
          stories: [{ id: 'st-5', media: '', caption: 'جريش أحمر بالسمن البري جاهز للتوصيل 🔥', minsAgo: 60, productId: 'pk-1' }],
          products: [
            { id: 'pk-1', name: 'حافظة جريش بالسمن البري', price: 35, image: '', desc: 'جريش بلدي مع لحم وسمن بري، حافظة تكفي 2–3.' },
            { id: 'pk-2', name: 'قرصان بالسمن البري', price: 30, emoji: '🍲', desc: 'قرصان مرقوق بالخضار واللحم.' },
            { id: 'pk-3', name: 'مطازيز (يكفي 4)', price: 45, emoji: '🥣', desc: 'مطازيز باللحم والبصل المكرمل.' },
            { id: 'pk-4', name: 'سليق دجاج', price: 32, emoji: '🍚', desc: 'أرز حليب مع دجاج وسمن.' }
          ]
        }
      ].map((f) => {
        f.followed = false;
        f.avatar = IMG('av-' + f.id);
        f.products = f.products.map((p) => ({ ...p, image: IMG(p.id) }));
        f.stories = STORY_SEED[f.id] || f.stories;
        applySeedExtras(f);
        f.stories = f.stories.map((s) => ({ ...s, media: s.photo ? IMG(s.photo) : (s.productId ? IMG(s.productId) : IMG('cat-' + f.category)), ts: now - (s.minsAgo || 0) * MIN }));
        f.seedReviews = f.reviews.map((r, i) => ({ id: f.id + '-r' + i, name: r.name, stars: r.stars, text: r.text, ts: now - r.minsAgo * MIN }));
        f.products = f.products.map((p) => ({ available: true, ...p }));
        return f;
      });
    }

    // الإشعارات الافتراضية (تُنشأ مرة واحدة ثم تُحفظ)
    function seedNotifs() {
      const now = Date.now();
      return [
        { id: 'n-seed-0', type: 'system', title: 'أهلاً بك في أسر شات 🌷', planLabel: 'أسر شات', planId: 'free', message: 'استخدم كود OSAR15 على أول طلب لك واحصل على خصم 15%. جرّب أيضاً WELCOME10 و FREESHIP.', ts: now - 2 * MIN, icon: '🎁', unread: true },
        { id: 'n-seed-1', type: 'promo', famId: 'fam-warda', title: 'أسرة الوردة البيضاء (أسرة موثقة ✓)', planLabel: 'الباقة البرونزية', planId: 'bronze', message: 'نشرت حالة جديدة: مفارش ووسائد مطرزة يدوياً مع عرض خاص للمتابعين', ts: now - 5 * MIN, icon: '★', unread: true },
        { id: 'n-seed-2', type: 'promo', famId: 'fam-bait', title: 'مأكولات البيت (أسرة موثقة ✓)', planLabel: 'الباقة المميزة', planId: 'premium', message: 'وجبات غداء منزلية طازجة جاهزة للطلب الآن في حيك', ts: now - 18 * MIN, icon: '🍲', unread: false }
      ];
    }

    // كوبونات المنصة
    const GLOBAL_COUPONS = {
      OSAR15: { code: 'OSAR15', pct: 15, label: 'خصم 15% على جميع الطلبات' },
      WELCOME10: { code: 'WELCOME10', pct: 10, firstOnly: true, label: 'خصم 10% لأول طلب' },
      FREESHIP: { code: 'FREESHIP', freeShip: true, label: 'توصيل مجاني' }
    };

    // الاشتراكات (كما في النسخة الأصلية)
    const SUBSCRIPTION_TIERS = {
      free: { id: 'free', name: 'الباقة المجانية', price: 0, priceLabel: '0 ر.س / مجانية', maxProducts: 5, maxPinned: 0, priorityRank: 3, badge: 'باقة البداية',
        features: ['إضافة حتى 5 منتجات في متجرك', 'الظهور على الخريطة التفاعلية للحي', 'نشر حالات يومية لمدة 24 ساعة', 'شارة أسرة موثقة ✓ واستقبال الطلبات عبر واتساب'] },
      premium: { id: 'premium', name: 'الباقة المميزة', price: 49, priceLabel: '49 ر.س / شهرياً', maxProducts: 15, maxPinned: 3, priorityRank: 2, badge: 'الأكثر طلباً',
        features: ['إضافة حتى 15 منتج متنوع وتثبيت حتى 3 منتجات', 'أولوية متقدمة في شريط قصص الأسر وبطاقة زجاجية مميزة', 'إحصائيات حية للمشاهدات والطلبات وكوبونات خصم فعّالة', 'إرسال إشعارات فورية للمتابعين عند نشر جديد'] },
      bronze: { id: 'bronze', name: 'الباقة البرونزية', price: 89, priceLabel: '89 ر.س / شهرياً', maxProducts: 20, maxPinned: 3, priorityRank: 1, badge: 'احترافية متكاملة',
        features: ['إضافة حتى 20 منتج وتثبيت حتى 3 منتجات في الصدارة', 'دبوس ذهبي متوهج وأولوية قصوى في القصص والبطاقة العائمة', 'إحصائيات فورية شاملة وإدارة كاملة لكوبونات الخصم', 'بث إشعارات فورية للمتابعين بضغطة واحدة'] }
    };
