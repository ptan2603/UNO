"""Browser regression checks against a local build. Optional screenshot folder as argv[1]."""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    p=b.new_page(viewport=dict(width=1440,height=900),reduced_motion='reduce')
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.set_default_timeout(12000)
    url="http://localhost/extended-test"
    p.route(url,lambda route:route.fulfill(path=Path(__file__).with_name('Sac-Den-2.0.0.html')))
    p.goto(url)
    p.get_by_text("Đấu máy 1–1",exact=True).click()
    def shot(name):
        if len(sys.argv)>1:
            p.screenshot(path=str(Path(sys.argv[1])/(name+'.png')))
    def deal(count):
        p.evaluate("""n=>{
          clearTimeout(timer);sortMode=''
          game=deal(who,{mode:'grand',seconds:0})
          game.color=0;game.topCard={c:0,n:9}
          game.hands[0]=Array.from({length:n},(_,i)=>({c:i%4,n:i===n-1?9:i%7===6?'+2':i%8+1}))
          state=view(game,0);previous=state;render()
          document.querySelector('footer').scrollLeft=0
        }""",count)
        p.wait_for_timeout(300)
    for width,height in [(1440,900),(390,844),(844,390),(320,640)]:
        p.set_viewport_size(dict(width=width,height=height))
        for n in [40,100]:
            deal(n)
            if n==40:shot('tay-bai-'+str(width))
            assert p.locator('footer .card:visible').count()==n
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert p.locator('#handRail .east').is_enabled()
            assert p.evaluate("document.querySelector('footer').scrollHeight<=document.querySelector('footer').clientHeight+1")
            p.click('#handRail .east')
            p.wait_for_timeout(200)
            print(width,n,p.inner_text('#handTips'),flush=True)
            assert p.evaluate("document.querySelector('footer').scrollLeft>0")
            p.click('#smart14')
            p.wait_for_timeout(200)
            assert p.locator('footer .card:visible').count()==n
            assert p.locator('footer .card').first.is_enabled()
            p.click('#smart14')
            p.locator('#cards').press('End')
            p.wait_for_timeout(260)
            assert p.locator('#handRail .east').is_disabled()
            assert ('–'+str(n)+' / '+str(n)) in p.inner_text('#handTips')
            p.locator('footer .card').last.click()
            assert p.evaluate('game.topCard.n===9 && game.hands[0].length')==n-1
    p.set_viewport_size(dict(width=1280,height=840))
    deal(2)
    assert not p.locator('.unoRace, [onclick="toggleCall()"]').count()
    p.keyboard.press('u')
    p.locator('footer .card').first.click()
    assert p.locator('.unoRace').is_enabled()
    p.keyboard.press('u')
    assert p.evaluate("game.uno.called")
    deal(2)
    p.evaluate("""()=>{
      game.turn=1;game.hands[1]=[{c:0,n:1},{c:1,n:2}]
      play(game,who,1,0,{call:true});afterMove(1)
    }""")
    assert p.locator('.unoRace').is_enabled()
    p.click('.unoRace')
    assert p.evaluate('game.catches[0]===1 && game.hands[1].length===3')
    deal(1)
    p.evaluate("game.hands[0]=[{n:'+4',c:-1}];state=view(game,0);render()")
    assert p.locator('footer .card').is_disabled()
    assert p.locator('section .back').is_enabled()
    shot('chi-la-so')
    assert not errors,errors
    print('Hand, sort, final index, post-play call, immediate catch and last card OK')
    b.close()
