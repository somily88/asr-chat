import re
orig=open('../original.html',encoding='utf8').read()
head=orig[:orig.index('<style>')]
# شارة Netlify تظهر فقط على *.netlify.app → المسافة السفلية تُفعّل هناك فقط (سكربت صغير في <head> قبل الرسم)
head=head.replace('<meta charset="UTF-8" />','<meta charset="UTF-8" />\n  <script>if(/\\.netlify\\.app$/i.test(location.hostname))document.documentElement.classList.add(\'netlify-badge\');</script>',1)
head=head.replace('<html lang="ar" dir="rtl">','<html lang="ar" dir="rtl" data-theme="light">')
head=head.replace('width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover','width=device-width, initial-scale=1.0, viewport-fit=cover')
head=head.replace('<title>','<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png" />\n  <link rel="apple-touch-icon" sizes="180x180" href="icons/apple-touch-icon.png" />\n  <link rel="manifest" href="manifest.webmanifest" />\n  <meta name="apple-mobile-web-app-title" content="أسر شات" />\n  <title>')
head=head.replace('<title>','<meta name="description" content="أسر شات: منصة تفاعلية للأسر المنتجة — اكتشف الأسر القريبة واطلب مباشرة." />\n  <title>')
css=open('css-vars.css',encoding='utf8').read()+open('orig-css.css',encoding='utf8').read()+open('css-add.css',encoding='utf8').read()+open('css-d1.css',encoding='utf8').read()
vc=open('viewer-camera.html',encoding='utf8').read()
js=''.join(open(f,encoding='utf8').read() for f in ['js1-core.js','js2-data.js','js3-model.js','js4-map.js','js5-stories.js','js6-views.js','js7-cart.js','js8-account.js','js9-home.js','js10-messages.js','js11-cloud.js','js12-pwa.js','js13-d1.js','js14-map.js','js15-occasions.js'])
body_open='<body>\n\n'
out=head+'<style>\n'+css+'\n  </style>\n</head>\n'+body_open+open('body-a.html',encoding='utf8').read()+vc+open('body-c.html',encoding='utf8').read()+'\n  <script>\n'+js+'\n  </script>\n</body>\n</html>\n'
open('../index.html','w',encoding='utf8').write(out)
# لوحة الإدارة: صفحة مستقلة (لا رابط لها داخل التطبيق)
adm=open('admin.html',encoding='utf8').read()
open('../admin.html','w',encoding='utf8').write(adm)
print(len(out))

# service worker: إصدار = بصمة محتوى البناء + الأصول الثابتة (يتغيّر تلقائياً مع أي تغيير)
import hashlib, glob
hh = hashlib.sha1(out.encode('utf8')); hh.update(adm.encode('utf8'))
for f in sorted(glob.glob('../icons/*') + glob.glob('../images/splash-*.png') + glob.glob('../sounds/notify.mp3') + glob.glob('../fonts/*.woff2') + ['../manifest.webmanifest']):
    hh.update(open(f, 'rb').read())
ver = hh.hexdigest()[:10]
sw = open('../sw.template.js', encoding='utf8').read().replace('__SW_VERSION__', ver)
open('../sw.js', 'w', encoding='utf8').write(sw)
print('sw version', ver)
