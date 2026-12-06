from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
css = (root / 'assets' / 'library.css').read_text(encoding='utf-8')
js = (root / 'assets' / 'library.js').read_text(encoding='utf-8')
registry = json.loads((root / 'models' / 'registry.json').read_text(encoding='utf-8'))
html = html.replace('<link rel="stylesheet" href="./assets/library.css">', '<style>' + css + '</style>')
html = html.replace('<script defer src="./assets/library.js"></script>', '')
mock = '<script>window.fetch=async()=>({ok:true,json:async()=>(' + json.dumps(registry) + ')});</script>'
html = html.replace('</head>', mock + '</head>')
html = html.replace('</body>', '<script>' + js + '</script></body>')

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(html, wait_until='load')
    page.wait_for_selector('.model-card')
    assert page.title() == 'System Dynamics Lab | Model Library'
    assert page.locator('.model-card').count() == 15
    variants = next(m['variants'] for m in registry['models'] if m['id']=='differential-equations-lab')
    assert page.locator('.model-card img').count() == 15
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
    browser.close()
print('PASS: registry rendering, model count, search and empty state.')
