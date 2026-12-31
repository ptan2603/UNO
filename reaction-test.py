"""Run after node build.js. Exercise ten seats with simultaneous room reactions."""
from pathlib import Path
from shutil import which
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright
import sys

root = Path(__file__).resolve().parent
server = Popen(['node','-e',
    "const s=require('./server');s.listen(0,'127.0.0.1',()=>console.log(s.address().port))"],
    cwd=root,stdout=PIPE,text=True)
port = int(server.stdout.readline())
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport=dict(width=1280,height=800))
        errors = []
        page.on('pageerror', lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{port}/')
        page.evaluate("connect({op:'create',listed:false,watchable:false,street:true,avatar:0,name:'Mèo',limit:10})")
        page.wait_for_selector('#hall')
        for count in range(2,11):
            page.evaluate("requestGame('bot')")
            page.wait_for_function(f'who.length==={count}')
        page.click('#begin')
        page.wait_for_function('document.querySelectorAll(".seat canvas").length===10')
        page.wait_for_timeout(1700)
        page.fill('#liveText','Chào cả bàn! 🐾')
        page.press('#liveText','Enter')
        page.wait_for_function('chatLines.length>0')
        for w,h in [(1280,800),(320,640),(390,844),(852,393),(667,375),(1050,640),(1440,900)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.wait_for_timeout(260)
            if page.locator('#streetSocial').is_hidden():
                page.click('#chatToggle')
            page.mouse.move(0,0)
            page.evaluate('()=>[6,7,2,19,3,1,13,0,2,22].forEach((id,i)=>bubble(i,id))')
            page.wait_for_timeout(230)
            data = page.evaluate("""()=>{
              const rect=e=>e.getBoundingClientRect()
              const obstacles=[...document.querySelectorAll('.speech16,#streetSocial,#reactionRail:not(:empty)')]
                 .filter(e=>getComputedStyle(e).visibility!=='hidden' && rect(e).width)
              const hits=[]
              for(const f of document.querySelectorAll('.seat .portrait')){
                const a=rect(f)
                for(const e of obstacles){
                  const r=rect(e)
                  if(r.left<a.right-a.width*.08 && r.right>a.left+a.width*.08 &&
                     r.top<a.top+a.height*.72 && r.bottom>a.top+a.height*.04)
                    hits.push([f.parentNode.id,e.id||e.textContent])
                }
              }
              const n=obstacles.filter(e=>e.matches('.speech16')).length
              const notes=document.querySelectorAll('#reactionRail span').length
              const input=rect(document.querySelector('#liveText'))
              return {hits,n,notes,input:input.width>50&&input.right<=innerWidth+1}
            }""")
            print(w,h,data)
            if len(sys.argv)>1:
                page.screenshot(path=str(Path(sys.argv[1])/f'ban-{w}.png'))
            assert not data['hits'] and data['input'] and data['n']+data['notes']==10, data
        page.wait_for_timeout(3400)
        assert not page.locator('#reactionRail span,.speech16').count()
        assert not errors, errors
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=5)
