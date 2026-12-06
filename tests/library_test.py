from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import functools
import threading
import json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
registry = json.loads((root / 'models' / 'registry.json').read_text(encoding='utf-8'))
server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SimpleHTTPRequestHandler, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()

def rgb(hex_value):
    return 'rgb(' + ', '.join(str(int(hex_value[i:i+2],16)) for i in (0,2,4)) + ')'

def luminance(hex_value):
    channels = [int(hex_value[i:i+2],16)/255 for i in (0,2,4)]
    linear = [v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in channels]
    return sum(a*b for a,b in zip(linear,(.2126,.7152,.0722)))

def contrast(a,b):
    v,w=sorted((luminance(a),luminance(b)))
    return (w+.05)/(v+.05)

palettes = {
    'light': {
        'foundations': ('E3F2F7','A5D2E3','28667D',6),
        'archetypes': ('FCEBDD','EBC29E','955E2D',8),
        'market': ('EEE8F8','CBBCE7','70549C',1),
    },
    'dark': {
        'foundations': ('20383F','426775','9BD1E3',6),
        'archetypes': ('3D3025','76583F','EDBE96',8),
        'market': ('342B43','625479','CBBCE7',1),
    },
}

def check_palette(page,theme):
    page.mouse.move(0,0)
    page.locator('#modelSearch').blur()
    assert page.locator('html').get_attribute('data-theme') == theme
    layer=page.evaluate("""()=>{const s=getComputedStyle(document.body,'::before');return {image:s.backgroundImage,position:s.position,pointer:s.pointerEvents,z:s.zIndex,size:s.backgroundSize}}""")
    assert 'lab-background2.webp' in layer['image']
    assert layer['position']=='fixed' and layer['pointer']=='none' and layer['z']=='-1'
    viewport=page.viewport_size
    assert layer['size']==('contain' if viewport['height']>viewport['width'] else 'cover')
    assert ('linear-gradient' in layer['image']) == (theme=='dark')
    if theme=='dark':
        assert 'rgba(17, 20, 22, 0.9)' in layer['image']

    for key,(bg,border,ink,count) in palettes[theme].items():
        cards=page.locator(f'.model-card[data-category="{key}"]')
        assert cards.count() == count
        assert contrast(bg,ink) >= 4.5
        assert contrast('FFFFFF' if theme=='light' else '181C1F',ink) >= 4.5
        for card in cards.all():
            style=card.evaluate("""e=>({
              border:getComputedStyle(e).borderTopColor,
              width:getComputedStyle(e).borderTopWidth,
              body:getComputedStyle(e).backgroundColor,
              frame:getComputedStyle(e.querySelector('.model-image')).backgroundColor,
              padding:getComputedStyle(e.querySelector('.model-image')).paddingLeft,
              label:getComputedStyle(e.querySelector('.category')).color,
              chip:getComputedStyle(e.querySelector('.category')).backgroundColor,
              action:getComputedStyle(e.querySelector('.open-model')).color,
              imageFit:getComputedStyle(e.querySelector('img')).objectFit,
              imageFilter:getComputedStyle(e.querySelector('img')).filter
            })""")
            assert style['border']==rgb(border) and style['width']=='3px',style
            assert style['body']==rgb('FFFFFF' if theme=='light' else '181C1F'),style
            assert style['frame']==rgb(bg) and float(style['padding'].removesuffix('px'))>=9,style
            assert style['label']==rgb(ink) and style['chip']==rgb(bg),style
            assert style['action']==rgb(ink) and style['imageFit']=='contain' and style['imageFilter']=='none',style
    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
        page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/', wait_until='load')
        page.wait_for_selector('.model-card')
        assert page.title() == 'System Dynamics Lab | Model Library'
        assert page.locator('.model-card').count() == 15
        variants = next(m['variants'] for m in registry['models'] if m['id']=='differential-equations-lab')
        assert page.locator('.model-card img').count() == 15
        check_palette(page,'light')
        assert page.locator('#about').count()==0
        assert page.locator('header a[href="#about"]').count()==0
        assert page.get_by_text('One lab. Independent model packages.',exact=True).count()==0
        brand=page.locator('.brand img')
        assert brand.get_attribute('src')=='./assets/favicon.svg'
        assert brand.evaluate('(e)=>e.complete && e.naturalWidth>0')
        assert page.evaluate("""async()=>{const im=new Image();im.src='./assets/lab-background2.webp';await im.decode();return im.naturalWidth===7680&&im.naturalHeight===4322}""")
        asset=page.request.get(f'http://127.0.0.1:{server.server_port}/assets/lab-background2.webp')
        assert asset.ok
        import hashlib
        assert hashlib.sha1(b'blob '+str(len(asset.body())).encode()+b'\0'+asset.body()).hexdigest()=='a6805a2f5fd5b3622c0127f120126477f7c8d7d0'

        assert page.locator('.model-card[data-category="market"] img').get_attribute('src')=='./assets/model-previews/demand-supply-delay.svg'
        for image in page.locator('.model-card img').all():
            image.scroll_into_view_if_needed()
            page.wait_for_function('(img)=>img.complete && img.naturalWidth>0',arg=image.element_handle())
        market=page.locator('.model-card[data-category="market"] img')
        assert market.evaluate('(e)=>e.naturalWidth/e.naturalHeight')>1.8
        assert market.evaluate('(e)=>e.clientWidth/e.clientHeight')>1.4
        page.locator('#themeToggle').click()
        check_palette(page,'dark')
        page.reload(wait_until='load')
        page.wait_for_selector('.model-card')
        check_palette(page,'dark')
        page.locator('#themeToggle').click()
        check_palette(page,'light')
        # Mobile: the same category mapping and readable, uncolored scientific previews.
        page.set_viewport_size({'width':390,'height':844})
        check_palette(page,'light')
        assert brand.evaluate('(e)=>e.getBoundingClientRect().width>=40')
        assert market.evaluate('(e)=>e.naturalWidth/e.naturalHeight')>1.8
        page.locator('#themeToggle').click()
        check_palette(page,'dark')
        page.locator('#themeToggle').click()
        page.set_viewport_size({'width':1440,'height':900})
        page.keyboard.press('Tab')
        page.locator('.model-card[data-category="archetypes"]').first.focus()
        assert page.locator('.model-card[data-category="archetypes"]').first.evaluate('(e)=>e.matches(":focus-visible")')
        assert page.locator('.model-card[data-category="archetypes"]').first.evaluate(
            "(e)=>getComputedStyle(e).outlineColor") == rgb('955E2D')
        page.locator('#modelSearch').focus()

        for v in variants:
            card = page.locator('.model-card').filter(has=page.get_by_role('heading',name=v['title'],exact=True))
            assert card.count()==1 and card.get_attribute('href')==v['path']
        assert '15' in page.locator('#modelCount').inner_text()
        assert page.locator('.model-card').first.get_attribute('href') == './models/demand-supply-delay/'
        page.locator('#modelSearch').fill('demand')
        assert page.locator('.model-card').filter(has=page.get_by_role('heading', name='Demand, Supply & Adjustment Delay', exact=True)).count() == 1
        page.locator('#modelSearch').fill('differential equations')
        assert page.locator('.model-card').count() == 6
        page.locator('#modelSearch').fill('')
        page.locator('#categoryFilter').select_option('Foundations of System Dynamics')
        assert page.locator('.model-card').count() == 6
        page.locator('#categoryFilter').select_option('all')
        page.locator('#categoryFilter').select_option('System Archetypes')
        assert page.locator('.model-card').count() == 8
        for model in registry['models']:
            if model.get('category') == 'System Archetypes':
                c = page.locator('.model-card').filter(has=page.get_by_role('heading', name=model['title'], exact=True))
                assert c.count() == 1 and c.get_attribute('href') == model['path']
        card = page.locator('.model-card').first
        assert card.get_by_role('heading', name='Fixes That Fail', exact=True).is_visible()
        assert card.get_attribute('href') == './experiments/archetypes/fixes-that-fail.html'
        assert card.locator('img').get_attribute('src') == './assets/model-previews/fixes-that-fail.svg'
        assert page.locator('header nav a[href="./experiments/archetypes/"]').count() == 0
        assert page.locator('header nav a[href*="scenario-reduction"]').count() == 0
        page.locator('#categoryFilter').select_option('all')
        page.locator('#modelSearch').fill('fixes that fail')
        assert page.locator('.model-card').count() == 1
        page.locator('#modelSearch').fill('does-not-exist')
        assert page.locator('.model-card').count() == 0
        assert not page.locator('#emptyState').is_hidden()
        assert not errors, errors
        for route in ['models/demand-supply-delay/','models/differential-equations-lab/?behavior=growth','experiments/archetypes/fixes-that-fail.html']:
            page.goto(f'http://127.0.0.1:{server.server_port}/'+route)
            assert page.evaluate("()=>getComputedStyle(document.body,'::before').backgroundImage.includes('/assets/lab-background2.webp')")
            assert page.evaluate("()=>getComputedStyle(document.body,'::before').pointerEvents")=='none'
            # Existing time-inspector panels use --surface instead of --page-bg.
            assert page.locator('.panel').first.evaluate("(e)=>getComputedStyle(e).backgroundColor") in ('rgb(255, 255, 255)','rgb(250, 250, 250)')
            assert page.locator('html').get_attribute('data-theme')=='light'
        assert not errors, errors
        browser.close()
    
finally:
    server.shutdown()
print('PASS: all 15 cards, pastel categories, image loading, contrast, light/dark theme, mobile layout, search and filters.')
