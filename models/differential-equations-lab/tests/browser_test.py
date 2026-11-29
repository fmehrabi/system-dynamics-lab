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
            assert page.locator('#systemCld .cld-link').count()>=2
            assert page.locator('#systemCld .cld-variable').count()>=2
            assert page.locator('#systemCld .cld-loop').count()>=1
            assert page.locator('#systemCld .cld-number').count()==0
            assert page.locator('#stockLiveState').is_visible()
            geometry=page.locator('#systemCld').evaluate("""svg=>{
                const boxes=[...svg.querySelectorAll('.cld-variable text')].map(e=>{const b=e.getBBox();return {x:b.x,y:b.y,w:b.width,h:b.height}});
                const inside=(p,b,pad=0)=>p.x>b.x-pad&&p.x<b.x+b.w+pad&&p.y>b.y-pad&&p.y<b.y+b.h+pad;
                const clashes=[];
                for(let i=0;i<boxes.length;i++){
                    const a=boxes[i];
                    if(a.x<0||a.y<0||a.x+a.w>680||a.y+a.h>344)clashes.push(['bounds',a]);
                    for(const b of boxes.slice(i+1))if(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y)clashes.push(['labels',a,b]);
                }
                for(const path of svg.querySelectorAll('.cld-link')){
                    const len=path.getTotalLength();
                    for(let i=0;i<=100;i++){const pt=path.getPointAtLength(len*i/100);if(boxes.some(b=>inside(pt,b,1))){clashes.push(['path crosses label',path.parentNode.dataset.from,path.parentNode.dataset.to]);break;}}
                }
                return {clashes,edges:[...svg.querySelectorAll('.cld-link-group')].map(e=>e.dataset.from+'>'+e.dataset.to+':'+e.dataset.sign)}
            }""")
            assert not geometry['clashes'], (mode,geometry)
            expected={'growth':2,'goal':4,'logistic':6,'oscillation':5,'growthOsc':6,'collapse':9}
            assert len(geometry['edges'])==expected[mode], (mode,geometry)
            assert page.locator('#systemCld .cld-variable rect').count()==0
            assert page.locator('#systemCld .cld-delay').count()==({'oscillation':2,'growthOsc':2}.get(mode,0))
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
            assert page.locator('#systemCld .pilot-motion').first.evaluate('(e)=>getComputedStyle(e).animationName')=='cld-travel'
            page.wait_for_timeout(250)
            page.locator('#pause').click()
            assert page.locator('#systemCld .pilot-motion').first.evaluate('(e)=>getComputedStyle(e).animationName')=='none'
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
    # Route each dedicated card to the same workspace with its own query parameter.
    for mode,title in [["growth","Exponential Growth"],["goal","Goal-Seeking"],["logistic","S-Shaped Growth"],["oscillation","Oscillation"],["growthOsc","Growth with Oscillation"],["collapse","Overshoot and Collapse"]]:
        page=browser.new_page(viewport={'width':1366,'height':768})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://lab.test/**',lambda route:route.fulfill(content_type='text/html',body=html))
        page.goto('https://lab.test/?behavior='+mode)
        assert page.locator('#mode').input_value()==mode
        assert page.locator('#mode').is_disabled()
        assert page.locator('#workspaceTitle').inner_text()==title
        assert page.locator('#systemCld').get_attribute('data-mode')==mode
        page.locator('#step').click()
        assert page.locator('#time').inner_text().startswith('0.05')
        assert not errors,errors
        page.close()
    browser.close()
print('PASS: six CLD-only behaviors, no SFD markup, scenario comparison, equations, layout, history, theme and animation.')
