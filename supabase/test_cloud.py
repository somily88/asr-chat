# اختبار عبر جهازين (سياقان منفصلان): مشتري + تاجر على خادم Supabase الحقيقي
import random, time, sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
results = []
def ok(n, c, extra=''):
    results.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, extra)
# على Netlify: شارة «Powered by Netlify» تغطي زاوية الشريط السفلي — نحجب سكربتها في الاختبار فقط (route)
MOCK = "window.__plays=0; HTMLMediaElement.prototype.play=function(){window.__plays++; return Promise.resolve();};"
phone = '059' + ''.join(random.choice('0123456789') for _ in range(7))
stamp = str(int(time.time()))[-5:]
msg_text = f'مرحباً، هل الكيكة متوفرة؟ #{stamp}'
reply_text = f'نعم متوفرة اليوم 🌸 #{stamp}'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    errs = {'buyer': [], 'merchant': []}
    def mk(role):
        ctx = b.new_context(viewport={'width': 430, 'height': 900})
        ctx.add_init_script(MOCK); ctx.route('**/.netlify/scripts/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
        pg = ctx.new_page()
        pg.on('console', lambda m: errs[role].append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs[role].append(str(e)))
        pg.goto(URL); pg.wait_for_selector('body[data-cloud="1"]', timeout=25000)
        return ctx, pg
    bctx, B = mk('buyer'); mctx, M = mk('merchant')
    ok('both devices loaded cloud data', B.evaluate('familiesData.length') >= 8 and M.evaluate('familiesData.length') >= 8)
    ok('stories rail from server', B.locator('.story-item[data-fam]').count() >= 5)
    ok('mp3 asset + icon in header', B.locator('.brand-icon').count() == 1)

    # ---- التاجر: دخول بالحساب التجريبي ----
    M.click('.nav-tab[data-tab="profile"]'); M.wait_for_timeout(300)
    M.click('.auth-tab-btn:has-text("دخول متجري")')
    M.fill('#login-phone', '0500000000'); M.fill('#login-password', '123456')
    M.click('button:has-text("دخول إلى لوحة متجري")')
    M.wait_for_function("currentAccount && currentAccount.familyId==='fam-user-demo' && currentAccount.cloud", timeout=20000)
    ok('merchant logged in via Supabase (0500000000/123456)', True)
    # تنظيف بقايا تشغيل سابق (يختبر أيضاً مزامنة الحذف)
    M.evaluate("(()=>{const a=currentAccount; a.stories=a.stories.filter(s=>!(s.text||'').includes('اختبار')); a.products=a.products.filter(p=>!p.name.includes('اختبار')); persistAccount();})()")
    M.wait_for_timeout(2500)
    M.click('.nav-tab[data-tab="messages"]'); M.wait_for_timeout(1500)
    ok('merchant sees seeded customer convos from server', M.locator('.msg-row').count() >= 2, M.locator('.msg-row').count())

    # ---- المشتري: تسجيل حساب ----
    B.click('.nav-tab[data-tab="profile"]'); B.wait_for_timeout(300)
    B.fill('#ba-name', 'مشتري اختبار'); B.fill('#ba-phone', phone); B.fill('#ba-pass', 'test1234')
    B.click('#ba-submit')
    B.wait_for_function('!!cloudUser', timeout=20000)
    B.wait_for_selector('#buyer-name', timeout=10000)
    ok('buyer registered + signed in', B.locator('#buyer-name').inner_text().strip() == 'مشتري اختبار')

    # ---- متابعة متجر التاجر ----
    B.click('.nav-tab[data-tab="home"]'); B.wait_for_timeout(300)
    B.evaluate("openFamily('fam-user-demo')"); B.wait_for_timeout(500)
    fb = B.locator('#family-modal button[aria-pressed]').first
    if fb.get_attribute('aria-pressed') != 'true': fb.click()
    B.wait_for_timeout(1500)
    fol = B.evaluate("sb.from('follows').select('store_id').then(r=>r.data.map(x=>x.store_id))")
    ok('follow saved on server', 'fam-user-demo' in fol, fol)

    # ---- رسالة من المشتري ----
    B.click('#family-modal .msg-btn'); B.wait_for_selector('#chat-modal.open')
    B.fill('#chat-input', msg_text); B.click('#chat-send')
    B.wait_for_timeout(2500)
    ok('buyer message synced to server', B.evaluate(f"sb.from('messages').select('body').eq('body', {msg_text!r}).then(r=>r.data.length)") == 1)

    # ---- التاجر يستقبلها لحظياً (بدون إعادة تحميل) ----
    M.wait_for_selector(f'.msg-row:has-text("مشتري اختبار")', timeout=15000)
    ok('merchant received message live (realtime)', True)
    ok('merchant unread badge', M.locator('#msg-nav-badge').is_visible())
    ok('notification sound played on merchant (mocked play)', M.evaluate('window.__plays') >= 1, M.evaluate('window.__plays'))
    M.click('.msg-row:has-text("مشتري اختبار")'); M.wait_for_selector('#chat-modal.open')
    ok('merchant sees message text', M.locator('#chat-msgs', has_text=msg_text).count() == 1)
    M.fill('#chat-input', reply_text); M.click('#chat-send')

    # ---- المشتري يستلم الرد لحظياً + علامة القراءة ----
    B.wait_for_selector(f'.bubble.theirs:has-text("{reply_text}")', timeout=15000)
    ok('buyer received reply live in open chat', True)
    B.wait_for_selector('.bubble.mine .tick.read', timeout=10000)
    ok('read ticks ✓✓ after merchant opened', True)
    ok('buyer heard sound for reply', B.evaluate('window.__plays') >= 1)

    # ---- التاجر ينشر منتجاً ----
    M.click('.chat-back'); M.click('.nav-tab[data-tab="profile"]'); M.wait_for_timeout(500)
    M.click('button:has-text("+ منتج")'); M.wait_for_selector('#pe-name', timeout=5000)
    pname = f'منتج اختبار {stamp}'
    M.fill('#pe-name', pname); M.fill('#pe-price', '33'); M.fill('#pe-desc', 'وصف تجريبي')
    M.locator('#product-edit-modal button[type=submit], form:has(#pe-name) button[type=submit]').first.click()
    B.wait_for_function(f"(getFam('fam-user-demo')?.products||[]).some(p=>p.name==={pname!r})", timeout=15000)
    ok('buyer sees merchant new product (live)', True)

    # ---- التاجر ينشر قصة بصورة مرفوعة إلى Storage ----
    plays_before = B.evaluate('window.__plays')
    M.evaluate('openLiveCamera()'); M.wait_for_timeout(800)
    M.evaluate("""(()=>{useDemoCameraShot(); const c=document.createElement('canvas'); c.width=360;c.height=640; const x=c.getContext('2d'); const g=x.createLinearGradient(0,0,0,640); g.addColorStop(0,'#10b981'); g.addColorStop(1,'#facc15'); x.fillStyle=g; x.fillRect(0,0,360,640); SC.image=c.toDataURL('image/jpeg',0.8); scRender && scRender();})()""")
    M.fill('#snap-caption-input', f'قصة اختبار {stamp}'); M.evaluate(f"scSet('text', 'قصة اختبار {stamp}')")
    M.fill('#sc-caption', f'وصف قصة الاختبار {stamp}')
    M.click('#sc-publish')
    B.wait_for_function(f"(getFam('fam-user-demo')?.stories||[]).some(s=>(s.text||'').includes('{stamp}'))", timeout=20000)
    ok('buyer sees merchant new story (live)', True)
    media = B.evaluate(f"getFam('fam-user-demo').stories.find(s=>(s.text||'').includes('{stamp}')).media")
    ok('story image uploaded to Supabase Storage', '/storage/v1/object/public/media/' in media, media[:90])
    ok('story appears in buyer rail', B.locator('.story-item[data-fam="fam-user-demo"]').count() == 1)
    B.wait_for_function(f"(S.notifs||[]).some(n=>(n.title||'').includes('نشرت قصة جديدة'))", timeout=15000)
    ok('follower got live notification for new story', True)
    ok('notification sound for follower', B.evaluate('window.__plays') > plays_before)
    B.evaluate("closeChat(); switchTab('home'); document.querySelectorAll('.toast').forEach(t=>t.remove())"); B.wait_for_timeout(400)
    B.screenshot(path='screens/c1-buyer-home.png')

    # ---- صوت الإشعارات: الإيقاف من التفضيلات ----
    B.click('.nav-tab[data-tab="profile"]'); B.wait_for_timeout(300)
    B.click('#sound-switch'); B.wait_for_timeout(200)
    p0 = B.evaluate('window.__plays'); B.evaluate("addNotif({title:'اختبار',message:'x'})")
    ok('sound toggle off silences', B.evaluate('window.__plays') == p0 and B.evaluate('S.soundOn') is False)
    B.click('#sound-switch'); B.wait_for_timeout(200)
    ok('sound toggle back on persisted', B.evaluate("JSON.parse(localStorage.getItem('osar_v3_state')).soundOn") is True)

    # ---- الاستمرارية: جهاز ثالث بنفس حساب المشتري يرى المتابعة والمحادثة ----
    tctx = b.new_context(viewport={'width': 430, 'height': 900}); tctx.add_init_script(MOCK); tctx.route('**/.netlify/scripts/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body='')); T = tctx.new_page()
    T.on('pageerror', lambda e: errs['buyer'].append(str(e)))
    T.goto(URL); T.wait_for_selector('body[data-cloud="1"]', timeout=25000)
    T.click('.nav-tab[data-tab="profile"]'); T.click('#buyer-panel .auth-tab-btn:has-text("لدي حساب")')
    T.fill('#ba-phone', phone); T.fill('#ba-pass', 'test1234'); T.click('#ba-submit')
    T.wait_for_function("!!cloudUser && S.follows.includes('fam-user-demo')", timeout=20000)
    T.click('.nav-tab[data-tab="messages"]'); T.wait_for_timeout(800)
    ok('3rd device: same follows + conversation', T.locator('.msg-row:has-text("حلويات أم ريم")').count() == 1)

    # متجر تجريبي يرد آلياً (من الخادم) + ضيف يُطلب منه التسجيل
    T.evaluate("openChatWith('fam-jouri')"); T.wait_for_selector('#chat-modal.open')
    T.fill('#chat-input', 'هل يوجد توصيل؟'); T.click('#chat-send')
    T.wait_for_selector('.bubble.theirs:has-text("نوصّل")', timeout=15000)
    ok('seeded demo store auto-replies (server trigger, demo only)', True)
    gctx = b.new_context(viewport={'width': 430, 'height': 900}); gctx.add_init_script(MOCK); gctx.route('**/.netlify/scripts/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body='')); G = gctx.new_page()
    G.on('pageerror', lambda e: errs['buyer'].append(str(e)))
    G.goto(URL); G.wait_for_selector('body[data-cloud="1"]', timeout=25000)
    G.evaluate("openChatWith('fam-warda')"); G.wait_for_selector('#chat-modal.open')
    G.fill('#chat-input', 'سلام'); G.click('#chat-send')
    G.wait_for_selector('#auth-modal.open', timeout=5000)
    ok('guest is asked to sign up before messaging', G.locator('#auth-name').count() == 1)
    G.screenshot(path='screens/c4-guest-signup-prompt.png')

    # screenshots
    M.click('.nav-tab[data-tab="messages"]'); M.wait_for_timeout(500); M.screenshot(path='screens/c2-merchant-inbox-live.png')
    B.click('.nav-tab[data-tab="messages"]'); B.wait_for_timeout(300); B.click('.msg-row:has-text("حلويات أم ريم")'); B.wait_for_timeout(500)
    B.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())"); B.screenshot(path='screens/c3-buyer-chat-live.png')

    # تنظيف: حذف منتج وقصة الاختبار
    M.evaluate(f"(()=>{{const a=currentAccount; a.stories=a.stories.filter(s=>!(s.text||'').includes('{stamp}')); a.products=a.products.filter(p=>!p.name.includes('{stamp}')); persistAccount();}})()")
    M.wait_for_timeout(2500)
    print('buyer errors:', errs['buyer']); print('merchant errors:', errs['merchant'])
    ok('no console errors (both devices)', not errs['buyer'] and not errs['merchant'])
    print('TEST_PHONE', phone)
    b.close()
fails = [n for n, c in results if not c]
print(f'{len(results)-len(fails)}/{len(results)} passed', 'FAILS:', fails)
