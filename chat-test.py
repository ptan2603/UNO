"""Run with Playwright and Chromium on PATH after npm run build."""
from pathlib import Path
from shutil import which
from subprocess import Popen
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
server = Popen(['node','server.js'],cwd=root,env={**os.environ,'PORT':'31974'})
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        errors = []
        a,b = [browser.new_page(viewport=dict(width=1220,height=783),reduced_motion='reduce') for _ in range(2)]
        for p in (a,b):
            p.set_default_timeout(30000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto('http://127.0.0.1:31974/')
            assert p.locator('#home .menu button').count()==2
        a.evaluate("connect({op:'create',name:'Linh',limit:2,title:'Đêm Hội An'})")
        a.wait_for_function('()=>!!session')
        b.evaluate("code=>connect({op:'join',name:'Minh',code})",a.evaluate('session.code'))
        b.wait_for_function('()=>!!session')
        b.evaluate("requestGame('ready')")
        a.wait_for_function('()=>roster.ready[1]')
        a.evaluate("requestGame('start')")
        for p in (a,b):
            p.locator('#streetSocial').wait_for()
        for sender,receiver,msg in [(a,b,'Chào Minh!'),(b,a,'Chào Linh, chơi thôi!')]:
            sender.fill('#liveText',msg)
            sender.press('#liveText','Enter')
            receiver.locator('#feed').get_by_text(msg,exact=False).first.wait_for()
        for w,h in [(1220,783),(1440,900),(1920,1080),(1050,700),(390,844)]:
            a.set_viewport_size(dict(width=w,height=h))
            a.wait_for_timeout(300)
            if w<1050:
                assert a.locator('#streetSocial').is_hidden()
                a.click('#chatToggle')
            box=a.locator('#streetSocial').bounding_box()
            hand=a.locator('footer').bounding_box()
            assert box['x']+box['width']<=w+1
            if w>=1050:
                assert box['x']>=w*.72 and box['y']>h*.48,box
                assert hand['x']+hand['width']<=box['x'],(hand,box)
            assert a.locator('#liveText').is_visible()
        a.click('#chatToggle')
        assert a.locator('#streetSocial').is_hidden()
        a.click('#chatToggle')
        assert 'Chào Minh!' in a.inner_text('#feed')
        assert not errors,errors
        browser.close()
finally:
    server.terminate()
    server.wait()
