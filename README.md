# أسر شات 🌷

منصة تفاعلية للأسر المنتجة: اكتشف الأسر القريبة، تابع قصصها، وراسلها مباشرة. الطلب يتم عبر واتساب فقط.

- **النسخة المنشورة (GitHub Pages):** https://somily88.github.io/asr-chat/
- **النسخة على Netlify:** https://zingy-lolly-e2bd00.netlify.app

## المحتويات
- `index.html` — التطبيق كاملاً في ملف واحد (يُولَّد من `src/`).
- `sw.js` — Service Worker للتثبيت والعمل بلا اتصال (لا يخزّن طلبات Supabase).
- `manifest.webmanifest` — ملف التثبيت (مسارات نسبية لتعمل على `/asr-chat/`).
- `images/` `icons/` `sounds/` — الصور والأيقونات وصوت الإشعارات.
- `src/` + `build.py` — المصدر والبناء: `cd src && python3 build.py`.
- `supabase/` — ملفات مخطط قاعدة البيانات (migrations) ودالة التسجيل `functions/register`.

## الخادم
البيانات والحسابات والرسائل على Supabase. الواجهة تستخدم المفتاح العام (publishable) فقط، والحماية عبر RLS.
الحساب التجريبي للتاجر: 0500000000 / 123456
