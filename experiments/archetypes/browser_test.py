from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import functools,threading
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for width in [1440,1366,390]:
            page=browser.new_page(viewport={'width':width,'height':900})
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_port}/')
            page.get_by_role('link',name='Fixes That Fail',exact=False).click()
            assert page.url.endswith('/experiments/archetypes/fixes-that-fail.html')
            assert page.locator('#pValue').inner_text()=='60.00'
            assert page.locator('#cld .causal').count()==4
            page.locator('[data-loop=B]').click()
            assert page.locator('#cld .link.dimmed').count()==2
            page.locator('[data-loop=all]').click()
            page.locator('#step').click()
            assert page.locator('#time').inner_text().startswith('0.05')
            page.locator('#save').click()
            value=page.locator('#problemChart [data-series^=saved-]').get_attribute('data-end')
            page.locator('#preset').select_option('structural')
            assert page.locator('#time').inner_text().startswith('0.00')
            assert page.locator('#problemChart [data-series^=saved-]').get_attribute('data-end')==value
            assert page.locator('#rateChart [data-series^=saved-]').count()==2
            page.locator('#play').click()
            assert page.locator('#cld .motion').first.evaluate('(e)=>getComputedStyle(e).animationName')=='travel'
            page.wait_for_timeout(200)
            page.locator('#pause').click()
            assert page.locator('#cld .motion').first.evaluate('(e)=>getComputedStyle(e).animationName')=='none'
            page.locator('#inspect').fill('0')
            assert page.locator('#pValue').inner_text()=='60.00'
            page.locator('#live').click()
            page.locator('#guide').click()
            assert page.locator('#equationGuide').is_visible()
            page.locator('#closeGuide').click()
            page.locator('#themeToggle').click()
            assert page.locator('html').get_attribute('data-theme')=='dark'
            assert page.evaluate("localStorage.getItem('sdexplorer-theme')")=='dark'
            assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
            assert not errors,errors
            page.close()
        browser.close()
finally:
    server.shutdown()
print('PASS: archetype catalogue, controls, animation, saved runs, inspector, equation guide, theme and responsive layout.')
