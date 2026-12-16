# الرأس + الشريط السفلي + المقاطع + المتابعة (تصميم d1v2)
from playwright.sync_api import sync_playwright
errs=[]; results=[]
def ok(name, cond, extra=''):
    results.append((name, bool(cond))); print(('PASS' if cond else 'FAIL'), name, extra)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},locale='ar-SA',timezone_id='Asia/Riyadh')
    pg=ctx.new_page(); pg.set_default_timeout(8000)
    pg.on('console',lambda m: errs.append((m.type,m.text)) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append(('pageerror',str(e))))
    pg.add_init_script("window.__opened=[]; window.open=(u,t,f)=>{window.__opened.push(u); return null;};")
    pg.goto('file:///workspace/asr-chat/index.html?local=1'); pg.wait_for_timeout(900)
    ok('opens on اليوم', pg.locator('#view-home.active').count()==1 and pg.locator('.nav-tab[data-tab="home"].active').count()==1)
    nav=[t.strip() for t in pg.locator('.bottom-nav .nav-tab .nl').all_inner_texts()]
    ok('bottom nav = اليوم/الخريطة/الكاميرا/الرسائل/حسابي', nav==['اليوم','الخريطة','الكاميرا','الرسائل','حسابي'], str(nav))
    ok('no camera button in nav', pg.locator('.camera-trigger-wrap').count()==0)
    ok('header logo = yellow dot + name, no app icon', pg.locator('.top-header .brand-dot').count()==1 and pg.locator('.top-header img[src*="icon"]').count()==0)
    ok('greeting + title', 'الخير' in pg.inner_text('#d1-hello-text') and pg.inner_text('#d1-title').strip()=='وش يطلع اليوم؟')
    ok('bell in header + messages badge in nav', pg.locator('.top-header #notif-btn').count()==1 and pg.locator('.bottom-nav #msg-nav-badge').count()==1)
    ok('location pill shows district + radius', 'كم' in pg.inner_text('#loc-line'), pg.inner_text('#loc-line'))
    segs=[t.strip() for t in pg.locator('#view-home .d1-seg').all_inner_texts()]
    ok('segments قريبة منك/أتابعهم/السلة', [s.split('\n')[0] for s in segs]==['قريبة منك','أتابعهم','السلة'], str(segs))
    ok('stories block heading', 'قصص الأسر' in pg.inner_text('#d1-stories-block') and pg.locator('#d1-new-count').is_visible())
    ok('قصتك card first', 'قصتك' in pg.inner_text('#stories-rail .me-story'))
    ok('unseen cards saffron, none seen', pg.locator('#stories-rail .ring-yellow').count()>=6 and pg.locator('#stories-rail .ring-seen').count()==0)
    pg.click('#stories-rail .story-item[data-fam="fam-jouri"]'); pg.wait_for_timeout(300)
    ok('story viewer open from rail', pg.locator('#stories-viewer.open').count()==1 and pg.locator('#sv-bars .sv-bar').count()==4)
    ok('product card with WhatsApp order', pg.locator('#sv-wa').is_visible() and 'واتساب' in pg.inner_text('#sv-wa'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    pg.evaluate("const j=getFam('fam-jouri'); liveStories(j).forEach(s=>{ if(!isSeen(s.id)) S.seen.push(s.id)}); renderStoriesRail()")
    ok('fully seen store greyed in rail', pg.locator('#stories-rail .story-item.ring-seen[data-fam="fam-jouri"]').count()==1)
    # follow: favs segment
    pg.click('#seg-favs'); pg.wait_for_timeout(200)
    ok('أتابعهم segment active', pg.locator('#seg-favs.active').count()==1)
    ok('followed stores list', 'المتاجر التي أتابعها (1)' in pg.inner_text('#home-panel') and 'مطبخ الجوري' in pg.inner_text('#home-panel'))
    pg.click('#seg-near'); pg.wait_for_timeout(150)
    pg.evaluate("toggleFollowFamily('fam-warda')"); pg.wait_for_timeout(150)
    pg.click('#seg-favs'); pg.wait_for_timeout(200)
    r=pg.evaluate("[...document.querySelectorAll('#stories-rail .story-item[data-fam]')].map(e=>e.dataset.fam)")
    ok('rail shows followed stores', sorted(r)==['fam-jouri','fam-warda'], str(r))
    ok('segment unseen count badge', pg.locator('#seg-favs .d1-seg-n').count()==1, pg.inner_text('#seg-favs'))
    pg.evaluate("S.follows.slice().forEach(id=>toggleFollowFamily(id))"); pg.wait_for_timeout(200)
    t=pg.inner_text('#home-panel')
    ok('empty state when following nobody', 'تابع أسرك المفضلة' in t or 'لا تتابع' in t, t[:120])
    # product page follow
    pg.evaluate("openProduct('fam-mandi','pm-1')"); pg.wait_for_timeout(200)
    pg.click('#product-sheet .pd-follow'); pg.wait_for_timeout(150)
    ok('follow from product page', pg.evaluate("S.follows.includes('fam-mandi')") and 'متابَع' in pg.inner_text('#product-sheet .pd-follow'))
    pg.click('#product-sheet .pd-back'); pg.wait_for_timeout(150)
    # header titles per tab
    for t,title in [('messages','الرسائل'),('profile','حسابي'),('map',None),('home','وش يطلع اليوم؟')]:
        pg.click(f'.nav-tab[data-tab="{t}"]'); pg.wait_for_timeout(200)
        if title: ok(f'title on {t}', pg.inner_text('#d1-title').strip()==title, pg.inner_text('#d1-title'))
    ok('tabs switch back home', pg.locator('#view-home.active').count()==1)
    b.close()
print('console errors:', errs)
fails=[n for n,c in results if not c]
print(f'{len(results)-len(fails)}/{len(results)} passed', 'FAILS:', fails)
