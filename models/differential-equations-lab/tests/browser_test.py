from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text()
for name,path in [('engine.js',root/'engine.js'),('app.js',root/'app.js')]:
    html=html.replace(f'<script defer src="./{name}"></script>','<script>'+path.read_text()+'</script>')
html=html.replace('<link rel="stylesheet" href="../../shared/style.css">','<style>'+(root.parents[1]/'shared/style.css').read_text()+'</style>')
html=html.replace('<link rel="stylesheet" href="./lab.css">','<style>'+(root/'lab.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), args=['--no-sandbox','--disable-dev-shm-usage'])
    for width,height in [(1440,900),(1366,768),(1024,900),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html)
        assert page.locator('#xValue').inner_text()=='20.00'
        assert page.locator('#growthSfd').is_visible()
        assert page.locator('#growthCld').is_visible()
        assert page.locator('#simulationSidebar #mode').count()==1
        assert page.locator('#simulationSidebar #parameters').count()==1
        assert page.locator('#toggleControls').get_attribute('aria-expanded')=='false'
        assert not page.locator('#parameters').is_visible()
        assert page.locator('#play').is_visible() and page.locator('#reset').is_visible()
        assert page.locator('header.topnav').evaluate('(e)=>getComputedStyle(e).position')=='static'
        assert page.locator('#prediction, #description, #explanation, #mechanism, #feedback, #cldTag').count()==0
        assert page.locator('#equation math mfrac').count()==1
        assert page.locator('#substitution math mfrac').count()==1
        assert page.locator('#stockFlowPanel #stockLiveState #xValue').count()==1
        assert page.locator('#stockFlowPanel #stockLiveState #fValue').count()==1
        assert page.locator('#nextEquation, #challenges, #experiments, #pin').count()==0
        assert page.locator('#simulationSidebar #csv').count()==1
        def check_layout():
            s,c,e,b,d=[page.locator('#'+i).bounding_box() for i in ['stockFlowPanel','cldPanel','equationPanel','stockPanel','ratePanel']]
            if width>=1366:
                assert max(x['y'] for x in [s,c,e])-min(x['y'] for x in [s,c,e])<3
                assert s['x']<c['x']<e['x']
                assert abs(b['y']-d['y'])<3 and b['x']<d['x']
                assert b['y']>=max(x['y']+x['height'] for x in [s,c,e])
                for box in [s,c,e,b,d]:
                    assert box['y']>=0 and box['y']+box['height']<=height, (width,height,box)
            if width==390:
                assert s['y']<c['y']<e['y']<b['y']<d['y']
        check_layout()
        page.locator('#play').click()
        assert page.locator('body').evaluate('(e)=>e.classList.contains("simulation-running")')
        page.locator('#pause').click()
        assert not page.locator('body').evaluate('(e)=>e.classList.contains("simulation-running")')
        page.locator('#reset').click()
        page.locator('#toggleControls').click()
        assert page.locator('#toggleControls').get_attribute('aria-expanded')=='true'
        assert page.locator('#parameters').is_visible()
        assert page.locator('#sidebarExtra').evaluate('(e)=>getComputedStyle(e).overflowY')=='auto'
        if width>=1366:
            check_layout()
            sidebar=page.locator('#simulationSidebar')
            assert sidebar.evaluate('(e)=>getComputedStyle(e).position')=='sticky'
            page.evaluate('document.documentElement.style.scrollBehavior="auto"; document.querySelector(".dashboard-main").style.minHeight="1800px"; window.scrollTo(0,350)')
            page.wait_for_timeout(100)
            assert page.locator('header.topnav').bounding_box()['y']<0
            assert 0<=sidebar.bounding_box()['y']<=15
            page.evaluate('window.scrollTo(0,0); document.querySelector(".dashboard-main").style.minHeight=""')
        page.locator('#toggleControls').click()
        assert not page.locator('#parameters').is_visible()
        assert page.locator('#play').is_visible() and page.locator('#reset').is_visible()
        page.locator('#toggleControls').click()
        page.locator('#mode').select_option('goal')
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
        page.locator('#reset').click()
        assert page.locator('#time').inner_text().startswith('0.00')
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
print('PASS: floating controls, scrolling header, five-panel dashboard, simulations and themes.')
