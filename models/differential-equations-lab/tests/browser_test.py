from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text()
for n in ['engine.js','app.js']:
    html=html.replace(f'<script defer src="./{n}"></script>','<script>'+(root/n).read_text()+'</script>')
html=html.replace('<link rel="stylesheet" href="../../shared/style.css">','<style>'+(root.parents[1]/'shared/style.css').read_text()+'</style>')
html=html.replace('<link rel="stylesheet" href="./lab.css">','<style>'+(root/'lab.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width,height in [(1440,900),(1366,768),(1024,900),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html)
        assert page.locator('#mode option').count()==6
        assert page.locator('#parameters').is_visible()
        assert page.locator('#toggleControls').count()==0
        assert page.locator('#simulationSidebar').evaluate('(e)=>getComputedStyle(e).position')=='static'
        assert page.locator('header.topnav').evaluate('(e)=>getComputedStyle(e).position')=='static'
        for mode in ['growth','goal','logistic','oscillation','growthOsc','collapse']:
            page.locator('#mode').select_option(mode)
            assert page.locator('#systemSfd').count()==0
            assert page.locator('#stockFlowPanel').count()==0
            assert page.locator('#systemCld .cld-link').count()>=3
            assert page.locator('#systemCld .cld-variable').count()>=2
            assert page.locator('#systemCld .cld-loop').count()>=1
            assert page.locator('#systemCld .cld-number').count()==0
            assert page.locator('#stockLiveState').is_visible()
            boxes=page.locator('#systemCld .cld-variable rect').evaluate_all("els=>els.map(e=>{const b=e.getBBox();return {x:b.x,y:b.y,w:b.width,h:b.height}})")
            for i,a in enumerate(boxes):
                assert a['x']>=0 and a['y']>=0 and a['x']+a['w']<=760 and a['y']+a['h']<=460,(mode,a)
                for b in boxes[i+1:]:
                    overlap=a['x']<b['x']+b['w'] and a['x']+a['w']>b['x'] and a['y']<b['y']+b['h'] and a['y']+a['h']>b['y']
                    assert not overlap,(mode,a,b)
            markers=page.locator('#systemCld .cld-polarity circle, #systemCld .cld-delay rect, #systemCld .cld-loop circle').evaluate_all("els=>els.map(e=>{const b=e.getBBox();return {x:b.x,y:b.y,w:b.width,h:b.height}})")
            for marker in markers:
                for node in boxes:
                    overlap=marker['x']<node['x']+node['w'] and marker['x']+marker['w']>node['x'] and marker['y']<node['y']+node['h'] and marker['y']+marker['h']>node['y']
                    assert not overlap,(mode,marker,node)
            assert page.locator('#equation math mfrac').count()>=1
            assert page.locator('#systemCld .cld-loop').count()>=1
            page.locator('#openGuide').click()
            assert page.locator('#equationGuide').is_visible()
            assert page.locator('#guideTerms .guide-term').count()>=5
            page.locator('#closeGuide').click()
            assert not page.locator('#equationGuide').is_visible()
            page.locator('#step').click()
            assert page.locator('#time').inner_text().startswith('0.05')
            page.locator('#saveScenario').click()
            assert page.locator('#stockChart .saved-curve').count()==1
            assert page.locator('#rateChart .saved-curve').count()==1
            baseline_x=page.locator('#stockChart .saved-curve').first.get_attribute('data-end-value')
            baseline_f=page.locator('#rateChart .saved-curve').first.get_attribute('data-end-value')
            page.locator('#newScenario').click()
            assert page.locator('#stockChart .saved-curve').count()==1
            page.locator('#p-rate').fill('0.35')
            page.locator('#step').click()
            page.locator('#saveScenario').click()
            assert page.locator('#stockChart .saved-curve').count()==2
            assert page.locator('#rateChart .saved-curve').count()==2
            assert page.locator('#stockChart .saved-curve').first.get_attribute('data-end-value')==baseline_x
            assert page.locator('#rateChart .saved-curve').first.get_attribute('data-end-value')==baseline_f
            assert page.locator('#stockChart .saved-curve').first.get_attribute('data-end-time')=='0.05'
            page.locator('#savedScenarios input').first.uncheck()
            assert page.locator('#stockChart .saved-curve').count()==1
            page.locator('#savedScenarios input').first.check()
            assert page.locator('#rateChart .saved-curve').count()==2
            page.locator('#play').click()
            assert page.locator('body').evaluate('(e)=>e.classList.contains("simulation-running")')
            page.wait_for_timeout(250)
            page.locator('#pause').click()
            assert not page.locator('body').evaluate('(e)=>e.classList.contains("simulation-running")')
            assert not page.evaluate('document.documentElement.scrollWidth>window.innerWidth')
            page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
            if width>=1366:
                c,e,b,d=[page.locator('#'+i).bounding_box() for i in ['cldPanel','equationPanel','stockPanel','ratePanel']]
                assert c['x']<e['x'] and abs(c['y']-e['y'])<3
                assert b['x']<d['x'] and abs(b['y']-d['y'])<3
                assert b['y']>c['y']
                for box in [c,e,b,d]:
                    assert box['y']>=0 and box['y']+box['height']<=height, (mode,width,height,box)
            page.locator('#reset').click()
            assert page.locator('#time').inner_text().startswith('0.00')
            assert page.locator('#stockChart .saved-curve').count()==2
            page.locator('#savedScenarios .run-remove').first.click()
            assert page.locator('#stockChart .saved-curve').count()==1
            page.locator('#clearScenarios').click()
            assert page.locator('#rateChart .saved-curve').count()==0
        page.locator('#mode').select_option('goal')
        page.locator('#step').click()
        x=page.locator('#xValue').inner_text()
        page.locator('#p-target').fill('20')
        assert page.locator('#xValue').inner_text()==x
        assert float(page.locator('#fValue').inner_text())<0
        page.locator('#inspectTime').fill('0')
        assert page.locator('#p-target').is_disabled()
        page.locator('#returnLive').click()
        assert not page.locator('#p-target').is_disabled()
        old=page.locator('html').get_attribute('data-theme')
        page.locator('#themeToggle').click()
        assert page.locator('html').get_attribute('data-theme')!=old
        assert not errors,errors
        page.close()
    browser.close()
print('PASS: six CLD-only behaviors, no SFD markup, scenario comparison, equations, layout, history, theme and animation.')
