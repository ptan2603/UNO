"""Run after npm run build with Playwright and Chromium on PATH."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright


def exercise(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(Path('Sac-Den-2.0.0.html').resolve().as_uri())
    page.get_by_role('button', name='Đấu với máy', exact=True).first.click()
    page.locator('#setup button.gold').click()
    page.evaluate("""() => {
        clearTimeout(timer)
        document.body.classList.add('theme14')
        document.body.dataset.bundle='1'
        document.body.style.setProperty('--ink14','#ff9fc4')
        game=deal(who,{mode:'grand',seconds:0})
        game.topCard={n:5,c:0}
        game.color=0
        game.turn=0
        game.hands[0]=[{n:7,c:2},{n:'⇄',c:3},{n:5,c:1},{n:9,c:0},
                       {n:'⊘',c:0},{n:'+2',c:2},{n:'◈',c:0}]
        state=view(game,0)
        previous=state
        render()
        castSpell(state,0)
    }""")
    assert page.locator('#arena').evaluate('e=>getComputedStyle(e).outlineStyle') == 'none'
    assert page.locator('.felt').evaluate("e=>getComputedStyle(e,':before').borderColor") == 'rgb(255, 159, 196)'
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    assert page.locator('.flying,.impact20,.spark20').count() == 0
    page.keyboard.press('Tab')
    page.locator('footer button.card:enabled').first.focus()
    assert page.evaluate("getComputedStyle(document.activeElement).outlineStyle!='none'")
    page.emulate_media(reduced_motion='no-preference')
    page.evaluate("""() => {
        window.graphics15='normal'
        castSpell(state,0)
        fly([45,45],[190,200],0,state.topCard)
    }""")
    assert page.locator('.impact20').count() == 1
    assert page.locator('.flying').count() == 1
    page.evaluate('clearFlight()')
    page.wait_for_function("!document.querySelector('.flying,.impact20,.spark20')")
    assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width, height in [(1366,768), (390,844), (1024,576), (844,390)]:
        tab = browser.new_page(viewport=dict(width=width,height=height), reduced_motion='reduce')
        tab.set_default_timeout(5500)
        exercise(tab)
        tab.close()
    browser.close()
