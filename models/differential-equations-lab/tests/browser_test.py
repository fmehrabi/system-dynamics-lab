from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text()
for name,path in [('engine.js',root/'engine.js'),('app.js',root/'app.js')]:
    html=html.replace(f'<script defer src="./{name}"></script>','<script>'+path.read_text()+'</script>')
html=html.replace('<link rel="stylesheet" href="../../shared/style.css">','<style>'+(root.parents[1]/'shared/style.css').read_text()+'</style>')
html=html.replace('<link rel="stylesheet" href="./lab.css">','<style>'+(root/'lab.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [1440,1024,390]:
        page=browser.new_page(viewport={'width':width,'height':900})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html)
        assert page.locator('#xValue').inner_text()=='20.00'
        assert page.locator('#equation math mfrac').count()==1
        assert page.locator('#substitution math mfrac').count()==1
        panels=[page.locator('#'+id).bounding_box() for id in ['stockFlowPanel','stockPanel','ratePanel']]
        if width==1440:
            assert max(b['y'] for b in panels)-min(b['y'] for b in panels)<3
            assert panels[0]['x']<panels[1]['x']<panels[2]['x']
        if width==390:
            assert panels[0]['y']<panels[1]['y']<panels[2]['y']
        page.locator('#step').click()
        assert page.locator('#time').inner_text().startswith('0.05')
        before=page.locator('#xValue').inner_text()
        page.locator('#p-target').fill('20')
        assert page.locator('#xValue').inner_text()==before
        assert float(page.locator('#fValue').inner_text())<0
        page.locator('#play').click()
        page.wait_for_timeout(400)
        page.locator('#pause').click()
        assert float(page.locator('#time').inner_text().split('/')[0])>.05
        end=page.locator('#time').inner_text()
        page.locator('#inspectTime').fill('0')
        assert page.locator('#xValue').inner_text()=='20.00'
        assert page.locator('#p-target').is_disabled()
        page.locator('#returnLive').click()
        assert page.locator('#time').inner_text()==end
        assert not page.locator('#p-target').is_disabled()
        page.locator('#pin').click()
        page.locator('#reset').click()
        assert page.locator('#pinStatus').inner_text().startswith('Pinned')
        for mode in ['linear','growth','decay','logistic','goal']:
            page.locator('#mode').select_option(mode)
            page.locator('#step').click()
            assert page.locator('#time').inner_text().startswith('0.05')
            assert page.locator('#equation math').count()==1
            if mode=='logistic':
                assert page.locator('#equation math mfrac').count()==2
        old=page.locator('html').get_attribute('data-theme')
        page.locator('#themeToggle').click()
        assert page.locator('html').get_attribute('data-theme')!=old
        page.locator('#restoreDefaults').click()
        assert page.locator('#time').inner_text().startswith('0.00')
        assert page.locator('#xValue').inner_text()=='20.00'
        assert not page.evaluate('document.documentElement.scrollWidth > window.innerWidth')
        assert not errors,errors
        page.close()
    browser.close()
print('PASS: live simulation, intervention, comparison, themes and responsive layouts.')
