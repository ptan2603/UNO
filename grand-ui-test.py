"""Playwright checks for the optional rules, off-screen hand and replay."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=which('chromium'))
    for width in (360, 1440):
        p = b.new_page(viewport={'width': width, 'height': 740 if width == 360 else 900},
                       has_touch=width == 360, reduced_motion='reduce')
        p.set_default_timeout(4500)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        url = 'http://localhost/grand-test'
        p.route(url, lambda route: route.fulfill(path=Path(__file__).with_name('Sac-Den-2.0.0.html')))
        p.goto(url)
        def click(el):
            el.tap() if width == 360 else el.click()
        def label(t):
            return p.get_by_role('button', name=t, exact=True).first
        click(label('Chợ Đêm'))
        click(label('🌸 Mùa Hoa Giấy'))
        assert p.locator('body').get_attribute('data-bundle') == '1'
        p.keyboard.press('Escape')
        click(label('Đấu với máy'))
        p.locator('#localMode').select_option('grand')
        click(p.locator('#setup button.gold'))
        p.wait_for_timeout(1600)
        assert p.evaluate("game.rules.expansion && game.deck.length===125-who.length*7")
        p.evaluate("""() => {
          clearTimeout(timer)
          game=deal(who,{mode:'grand',seconds:0})
          game.topCard={n:9,c:0};game.color=0
          game.hands[0]=Array.from({length:30},(_,i)=>({c:i===29?0:1,n:i%8+1}))
          state=view(game,0);previous=state;render()
        }""")
        p.wait_for_timeout(400)
        assert p.locator('.jump14.east').is_visible()
        click(p.locator('.jump14.east'))
        p.wait_for_timeout(500)
        assert p.locator('footer').evaluate('el=>el.scrollLeft>0')
        click(p.locator('#smart14'))
        assert p.locator('footer .card:visible').count()==30
        assert p.locator('footer .card').first.is_enabled()
        click(p.locator('#smart14'))
        click(p.locator('#extra14'))
        click(p.locator('.switch14').first)
        click(p.locator('.switch14').nth(1))
        p.keyboard.press('Escape')
        p.wait_for_timeout(350)
        assert p.locator('footer').evaluate('e=>e.children[1].offsetTop>e.children[0].offsetTop')
        p.evaluate("""() => {
          game.hands[0]=[{n:'+4',c:0}]
          state=view(game,0);previous=state;render()
        }""")
        assert p.locator('footer .card').is_disabled()
        p.evaluate("game.hands[0]=[{n:7,c:0}];state=view(game,0);render()")
        click(p.locator('footer .card'))
        click(label('Xem lại & chia sẻ'))
        with p.expect_download() as download:
            click(label('Tải ảnh thành tích'))
        assert download.value.path().stat().st_size>1000
        assert not errors, errors
        print(width, 'theme, deck, arrows, filter, two rows, preview, replay and PNG OK')
        p.close()
    b.close()
