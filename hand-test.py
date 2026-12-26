"""Regression test for the built HTML. Requires Python Playwright and Chromium."""
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright


def prepare(page, count):
    # A playable number immediately followed by a disabled card, as on a real turn.
    page.evaluate("""count => {
      clearTimeout(timer)
      game=deal(who,{mode:'street',seconds:0})
      game.color=0
      game.topCard={c:0,n:9}
      game.hands[0]=Array.from({length:count},(_,i)=>({c:i%2,n:i%8+1}))
      state=view(game,0)
      previous=state
      render()
      document.querySelector('footer').scrollLeft=0
    }""", count)
    page.wait_for_timeout(260)
    page.locator("footer").evaluate("el=>el.scrollIntoView({block: 'end'})")


def test_hand(browser, width, height, touch):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=touch, reduced_motion='reduce')
    page.set_default_timeout(4000)
    url = 'http://localhost/test-hand'
    page.route(url, lambda route: route.fulfill(path=Path(__file__).with_name('Sac-Den-1.6.0.html')))
    page.goto(url)
    page.get_by_text('Đấu nhanh 1–1', exact=True).click()
    cards = page.locator('footer button')
    for n in (7, 18, 30):
        prepare(page, n)
        bounds = cards.evaluate_all("""els => {
          const row=els[0].parentElement.getBoundingClientRect()
          const boxes=els.map(el=>el.getBoundingClientRect())
          return [Math.min(...boxes.map(r=>r.width)),
                  Math.min(...boxes.slice(1).map((r,i)=>r.left-boxes[i].right)),
                  boxes.filter(r=>r.left>=row.left&&r.right<=row.right).every(r=>
                    document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===els[boxes.indexOf(r)])]
        }""")
        print(width, n, 'min width, gap, centers:', bounds, flush=True)
        assert bounds[0] >= (44 if n<=7 else 48) and bounds[1] >= 0 and bounds[2], bounds
        target = cards.nth(n-2 if n%2==0 else 2)
        if touch:
            target.tap()
        else:
            target.click()
        assert page.evaluate("game.hands[0].length") == n-1
        assert page.evaluate("game.topCard.n") == ((n-2 if n%2==0 else 2)%8+1)
    if touch:
        cdp = page.context.new_cdp_session(page)
        def swipe(x, y, dx, dy):
            for step in range(11):
                cdp.send('Input.dispatchTouchEvent',dict(
                    type='touchStart' if not step else 'touchMove',
                    touchPoints=[dict(x=x+dx*step/10,y=y+dy*step/10)]))
            cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        prepare(page, 18)
        rect = cards.nth(2).bounding_box()
        x, y = rect['x']+rect['width']/2, rect['y']+rect['height']/2
        swipe(x,y,-115,0)
        page.wait_for_timeout(600)
        assert page.locator('footer').evaluate('el=>el.scrollLeft') > 0
        assert cards.count()==18
        prepare(page, 18)
        page.locator('footer').evaluate('e=>e.scrollLeft=0')
        page.wait_for_timeout(250)
        index = 0 if width>height else 2
        rect = cards.nth(index).bounding_box()
        x, y = rect['x']+rect['width']/2, rect['y']+rect['height']/2
        arena=page.locator('#arena').bounding_box()
        # Landscape puts the arena left of the hand. Drag up and left.
        dx = min(0, arena['x']+arena['width']-20-x)
        swipe(x,y,dx,arena['y']+40-y)
        assert page.evaluate("game.topCard.n") == index%8+1
        assert page.evaluate("game.hands[0].length") == 17
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for viewport in [(390,844,True),(360,740,True),(844,390,True),(1440,900,False)]:
            test_hand(browser,*viewport)
        browser.close()
