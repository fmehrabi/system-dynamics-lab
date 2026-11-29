from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
html=(root/'index.html').read_text().replace('<link rel="stylesheet" href="../../shared/style.css">','<style>'+(root.parents[1]/'shared/style.css').read_text()+'</style>').replace('<link rel="stylesheet" href="lab.css">','<style>'+(root/'lab.css').read_text()+'</style>')
for name in ['engine.js','app.js']:
    html=html.replace(f'<script defer src="{name}"></script>','<script>'+(root/name).read_text()+'</script>') if False else html
# Serve actual files to preserve defer semantics and CSS paths.
import functools, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root.parents[1])))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for width in [1366,390]:
            page=browser.new_page(viewport={'width':width,'height':900})
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_port}/experiments/scenario-reduction/')
            assert page.get_by_text('Initialize centroids',exact=True).is_visible()
            page.locator('#step').click()
            assert page.get_by_text('Assign nearest centroid',exact=True).is_visible()
            page.locator('#play').click()
            page.wait_for_timeout(1000)
            page.locator('#pause').click()
            page.locator('[data-tab=screen]').click()
            assert page.get_by_text('Probability screening',exact=True).is_visible()
            page.locator('#protect').uncheck()
            page.locator('[data-tab=sensitivity]').click()
            page.locator('#sens').select_option('morris')
            assert page.get_by_text('Morris elementary effects',exact=True).is_visible()
            page.locator('[data-tab=pca]').click()
            assert page.get_by_text('Eigenvalues and loadings',exact=True).is_visible()
            page.locator('[data-tab=pipeline]').click()
            page.locator('#n').select_option('250')
            page.locator('#runPipeline').click()
            assert page.get_by_text('Representative scenarios',exact=True).is_visible()
            assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
            page.locator('#themeToggle').click()
            assert page.locator('html').get_attribute('data-theme')=='dark'
            assert not errors,errors
            page.close()
        browser.close()
finally:
    server.shutdown()
print('PASS: five independent method tabs, controls, animation, responsive layout and theme.')
