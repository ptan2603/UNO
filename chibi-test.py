"""Exercise the built game's hero picker, ten seats, event poses and mobile layout."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import sys

def check(p, folder=None):
    p.set_default_timeout(30000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def shot(name):
        if folder:
            p.screenshot(path=str(Path(folder)/(name+'.png')))
    p.emulate_media(reduced_motion='reduce')
    p.click('#homeHero')
    assert p.locator('#avatars button').count()==10
    p.click('#avatars button:nth-child(10)')
    p.wait_for_selector('#heroSample canvas')
    p.click('#heroTests button:last-child')
    assert p.locator('#heroSample .portrait.cheer').count()==1
    p.click('#confirmHero')
    assert 'Tiên hoa' in p.inner_text('#homeHero')
    p.reload()
    assert 'Tiên hoa' in p.inner_text('#homeHero')
    p.get_by_role('button',name='Chơi cùng bạn',exact=True).click()
    p.fill('#nickname','Chibi')
    p.click('#petChoice')
    p.click('#avatars button:nth-child(9)')
    p.click('#confirmHero')
    assert p.input_value('#nickname')=='Chibi'
    assert 'Mai đèn lồng' in p.inner_text('#petChoice')
    p.click('#net .dismiss')
    p.get_by_role('button',name='Đấu với máy',exact=True).click()
    p.click('#localHero')
    p.click('#avatars button:nth-child(4)')
    p.mouse.move(4,4)
    shot('chon-nhan-vat')
    p.click('#confirmHero')
    p.locator('input[name=opponents][value="9"]').check()
    p.get_by_role('button',name='Chia bài',exact=True).click()
    p.mouse.move(3,3)
    p.wait_for_timeout(240)
    assert p.locator('#seat0 [data-hero="3"]').count()==1
    p.wait_for_function("document.querySelectorAll('.seat .chibi canvas').length===10")
    assert p.evaluate("""()=>[...document.querySelectorAll('.seat .chibi canvas')].every(cv=>
        cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data.some((n,i)=>i%4===3&&n>0))""")
    assert p.evaluate('new Set([...document.querySelectorAll(".seat .portrait")].map(el=>el.dataset.hero)).size')==10
    shot('ban-10-nguoi')
    print('Pick, cancel room, save, reload and unique bot characters OK')
    p.evaluate('clearTimeout(timer);game.rules.seconds=0;game.deadline=0;state=view(game,0);render()')
    for width,height in [(390,844),(844,390),(320,640),(1366,768),(1440,900)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(250)
        assert p.evaluate('''()=>[...document.querySelectorAll(".seat .chibi,.seat .tag")].every(e=>{
            const r=e.getBoundingClientRect()
            return r.width>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>0&&r.bottom<=innerHeight
        })'''),width
        if width==390:shot('dien-thoai')
    print('Desktop and narrow seats fit')
    # Force deterministic events only in an isolated local match.
    p.emulate_media(reduced_motion='no-preference')
    p.evaluate("""()=>{
      game.hands[0]=[{c:0,n:1},{c:2,n:2}];game.turn=0;game.topCard={c:0,n:9};game.color=0
      state=view(game,0);previous=state;render()
    }""")
    # Run both clicks within one event loop task so a bot timer cannot win
    # while Playwright is waiting for the board to settle.
    assert p.evaluate("""()=>{
      document.querySelector('footer .card').click()
      if(!document.querySelector('#seat0 .race16'))return false
      document.querySelector('.unoRace').click()
      clearTimeout(timer)
      return !!document.querySelector('#seat0 .portrait.cheer canvas')
    }""")
    assert p.evaluate("""()=>{
      clearTimeout(timer);game.turn=1;game.debt=4
      if(!play(game,who,1,-1))throw Error('draw failed')
      afterMove(1);clearTimeout(timer)
      const actor=document.querySelector('#seat1 .portrait')
      clearTimeout(actor.moodTimer)
      seats({...state,turn:3,counts:state.counts.map((n,i)=>i===2?1:n)})
      const stable=actor===document.querySelector('#seat1 .portrait')
        &&document.querySelector('#seat3.live')&&document.querySelector('#seat2.critical .cardsLeft').textContent.includes('1')
      seats(state)
      return !!stable&&actor.classList.contains('dismay')&&!!actor.querySelector('canvas')
    }""")
    shot('boc-phat')
    p.evaluate("""()=>{
      clearTimeout(timer);game.turn=0;game.color=2;game.debt=0
      if(!play(game,who,0,0))throw Error('finish failed')
      afterMove(0)
    }""")
    assert p.locator('#podium .cheer').count()
    assert not errors,errors
    print('Call, penalty and win poses OK')

if __name__=='__main__':
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
        p=b.new_page(viewport=dict(width=1440,height=900))
        url='http://localhost/characters'
        p.route(url,lambda r:r.fulfill(path=Path(__file__).with_name('Sac-Den-2.0.0.html')))
        p.goto(url)
        check(p,sys.argv[1] if len(sys.argv)>1 else None)
        b.close()
