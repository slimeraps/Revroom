"""Optional integration check. Run with Python Playwright and Chromium installed."""
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

app = Path(__file__).resolve().parents[1] / 'outputs' / 'Revroom.html'


def exercise(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(15000)
    # Keep persistent storage in an isolated test origin. Never touch actual saves.
    page.route('http://localhost/Revroom.html',
               lambda route: route.fulfill(path=app, content_type='text/html'))
    page.goto('http://localhost/Revroom.html')
    page.wait_for_function('!resolving && curve.length === 32')
    page.click('a[href="#builder"]')
    page.fill('#buildName', '')
    page.locator('#buildName').press_sequentially('West End')
    assert not page.evaluate('on'), 'driving shortcut triggered while naming a build'

    def edit(selector, value):
        box = page.locator(selector).first
        box.fill(str(value))
        box.press('Tab')

    def slider(selector, value):
        page.eval_on_selector(selector, """(el,v)=>{
          el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}))
        }""", value)

    page.click('[data-page="crankPage"]')
    page.click('#crankAlternate')
    page.select_option('#crankRows tr:first-child select', '2')
    edit('#crankRows tr:first-child td:nth-child(4) input', 12)
    page.click('[data-page="ecuPage"]')
    page.click('#camChoices button:last-child')
    slider('#cam-spring', 143)
    edit('#fuelGrid input', 7)
    edit('#sparkGrid input', -3)
    page.click('[data-page="turboPage"]')
    slider('#cap0', 6)
    slider('#intercooler', 83)
    page.click('#saveTune')
    assert page.text_content('#garage').startswith('Saved'), page.text_content('#garage')
    saved = page.evaluate('captureBuild()')
    assert saved['name'] == 'West End'
    assert saved['crank']['angles'] == [0, 270, 450, 540]
    assert saved['crank']['order'][0] == 2 and saved['crank']['fuel'][1] == 12
    assert saved['ecu']['spring'] == 143 and saved['ecu']['fuel'][0] == 7
    assert saved['ecu']['spark'][0] == -3
    assert saved['turbo']['caps'][0] == 6 and saved['turbo']['cooling'] == 83
    with page.expect_download() as downloading:
        page.click('#exportTune')
    content = downloading.value.path().read_bytes()
    assert json.loads(content) == saved
    page.click('#factory')
    page.fill('#buildName', 'Second build')
    page.click('#saveTune')
    assert page.locator('#buildList option').count() == 2
    page.reload()
    page.select_option('#buildList', label='SR20DET · West End')
    page.click('#loadTune')
    assert page.evaluate('captureBuild()') == saved
    page.locator('#engines button').nth(5).click()
    assert page.evaluate('voice') == 5
    page.set_input_files('#engineFile', {'name': 'engine.json', 'mimeType': 'application/json',
                                        'buffer': content})
    page.wait_for_function("$('garage').textContent.startsWith('Imported')")
    assert page.evaluate('captureBuild()') == saved
    page.wait_for_function('!resolving && curve.length===32 && curve.every(v=>Number.isFinite(v.h))')
    page.click('#start')
    page.wait_for_function('live?.ready && live.cylinders.length===4 && live.crankKey===e.crankKey')
    page.set_input_files('#engineFile', {'name': 'broken.json', 'mimeType': 'application/json',
                                        'buffer': b'{"format":"revroom.engine"}'})
    page.wait_for_function("$('garage').dataset.error==='true'")
    assert page.evaluate('captureBuild()') == saved and page.evaluate('on')
    page.click('#start')
    page.evaluate("""()=>{
      for(const mutate of [
        b=>b.crank.order.fill(1), b=>b.crank.angles[2]=271, b=>b.ecu.fuel.pop(),
        b=>b.turbo.caps[0]=-1, b=>b.systems.cooling='300', b=>b.tune[0]=400,
        b=>b.ecu.spark[0]=null, b=>b.version=300, b=>b.route=0
      ]){
        const b=captureBuild(),copy=structuredClone(b)
        mutate(copy)
        let rejected=false
        try{applyBuild(copy)}catch{rejected=true}
        if(!rejected||JSON.stringify(b)!==JSON.stringify(captureBuild()))throw Error('Invalid import accepted')
      }
      for(const button of $('engines').children){
        button.click()
        const b=captureBuild()
        if(validateBuild(decodeBuild(JSON.stringify(b)))!==voice)throw Error(b.engine)
      }
      const old=captureBuild()
      old.systems.missCylinder='2'
      for(const k of ['crank','ecu','turbo','name','format','version','engine'])delete old[k]
      localStorage.setItem('revroom.build.v1.F140',JSON.stringify(old))
    }""")
    page.reload()
    page.select_option('#buildList', value='revroom.build.v1.F140')
    page.click('#loadTune')
    assert page.evaluate("voice===5 && e.missCylinder===e.crank.order[1]")
    assert not errors, errors
    print('Validated named builds, export, cross-engine import, safe rejection and v1.1 migration.')


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which('chromium'), args=['--mute-audio'])
        exercise(browser.new_page())
        browser.close()
