"""Real touch events, isolated browser data and fixed hands for v1.6 regressions."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for width in (360, 1440):
        page = browser.new_page(viewport={"width":width,"height":740 if width==360 else 900},
                                has_touch=width==360, reduced_motion="reduce")
        page.set_default_timeout(6500)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        url="http://localhost/sac-den-test"
        page.route(url,lambda r:r.fulfill(path=Path(__file__).with_name("Sac-Den-1.6.0.html")))
        page.goto(url)
        def click(selector):
            el=page.locator(selector).first
            el.tap() if width==360 else el.click()
        click('.progress16')
        assert 'Đấu hạng' in page.inner_text('#panel15')
        click('#duel15 .dismiss')
        click('[onclick="newTable()"]')
        page.select_option('#localMode','grand')
        click('#setup .gold')
        page.wait_for_selector('footer button')
        first=page.evaluate('state.matchId')
        page.reload()
        click('#auto16')
        assert page.evaluate('state.matchId')==first
        if width==360:
            assert page.evaluate("Array.from(document.querySelectorAll('#tools button:enabled,#reactions button')).filter(x=>x.offsetWidth).every(x=>x.offsetHeight>=44&&x.offsetWidth>=44)")
        click('[onclick="partyMenu()"]')
        assert page.locator('#partyList button').count()>=14
        assert 'Tao nhớ mặt mày rồi đấy!' in page.inner_text('#partyList')
        click('#partyList button')
        page.evaluate("""() => {
          clearTimeout(timer)
          game.hands[0]=[{n:'⬡',c:1},{n:'↩',c:0},{n:3,c:1}]
          game.debt=6;game.chain=[{n:'+6',p:3}];game.topCard={n:'+6',c:0}
          state=view(game,0);render()
        }""")
        assert page.locator('#smart14').is_hidden()
        click('#actions button')
        assert 'Xóa phạt' in page.inner_text('#body14')
        assert 'Trả' in page.inner_text('#body14')
        click('#body14 button')
        assert page.evaluate('!game.debt')
        page.evaluate("""() => {
          clearTimeout(timer)
          game.turn=0;game.hands[0]=[{n:5,c:game.color}];game.drawn=-1
          game.rules.rank=false;state=view(game,0);render()
        }""")
        click('footer button:enabled')
        page.wait_for_selector('#again')
        assert page.inner_text('#again')=='Chơi tiếp'
        assert not errors,errors
        print(width,'progress, recovery, voices, counter previews, result OK')
        page.close()
    browser.close()
