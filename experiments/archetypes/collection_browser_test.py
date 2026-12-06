from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import functools,threading,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
models=[m for m in json.loads((root/'models/registry.json').read_text())['models'] if m.get('category')=='System Archetypes' and m['id']!='fixes-that-fail']
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for width in [1440,390]:
            for model in models:
                page=browser.new_page(viewport={'width':width,'height':900})
                errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                card=page.locator('.model-card').filter(has=page.get_by_role('heading',name=model['title'],exact=True))
                card.click()
                assert page.url.endswith(model['path'].removeprefix('.'))
                assert page.locator('#metric0').inner_text()!='—'
                assert page.locator('#cld .causal').count()>=4
                loop=page.locator('[data-loop]').nth(1)
                loop.click()
                assert loop.get_attribute('aria-pressed')=='true'
                assert page.locator('#cld .dimmed').count()>0
                page.locator('[data-loop=all]').click()
                page.locator('#step').click()
                assert page.locator('#time').inner_text().startswith('0.05')
                page.locator('#save').click()
                value=page.locator('#problemChart [data-series^=saved-]').first.get_attribute('data-end')
                page.locator('#preset').select_option('2')
                assert page.locator('#time').inner_text().startswith('0.00')
                assert page.locator('#problemChart [data-series^=saved-]').first.get_attribute('data-end')==value
                page.locator('#play').click()
                assert page.locator('#cld .motion').first.evaluate('(e)=>getComputedStyle(e).animationName')=='travel'
                page.wait_for_timeout(150)
                page.locator('#pause').click()
                assert page.locator('#cld .motion').first.evaluate('(e)=>getComputedStyle(e).animationName')=='none'
                page.locator('#inspect').fill('0')
                assert 'Historical' in page.locator('#inspectLabel').inner_text()
                page.locator('#live').click()
                page.locator('#guide').click()
                assert page.locator('#equationGuide').is_visible()
                page.locator('#closeGuide').click()
                page.locator('#themeToggle').click()
                assert page.locator('html').get_attribute('data-theme')=='dark'
                assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),model['id']
                assert not errors,errors
                page.close()
        browser.close()
finally:
    server.shutdown()
print('PASS: all seven added archetypes through main catalogue at desktop and mobile widths; policy controls, saved runs, animation, inspector and theme.')
