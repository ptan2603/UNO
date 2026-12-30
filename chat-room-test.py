"""Exercise table chat with two local clients. Optional argument saves screenshots."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess
import sys
from contextlib import contextmanager
from shutil import which

@contextmanager
def local_server():
 server=subprocess.Popen(['node','-e',
   "const app=require('./server');app.listen(0,'127.0.0.1',()=>console.log(app.address().port))"],
   cwd=Path(__file__).resolve().parent,stdout=subprocess.PIPE,text=True)
 try:
  yield int(server.stdout.readline())
 finally:
  server.terminate()
  server.wait(timeout=5)

with local_server() as port, sync_playwright() as w:
 b=w.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
 errors=[]
 def page(width,height):
  p=b.new_page(viewport=dict(width=width,height=height),service_workers='block',reduced_motion='reduce')
  p.set_default_timeout(30000)
  p.on('pageerror',lambda e:(errors.append(str(e)),print('ERR',str(e)[:145])))
  p.goto('http://127.0.0.1:'+str(port)+'/')
  return p
 p=page(1440,900)
 p.evaluate("connect({op:'create',listed:false,watchable:false,street:true,avatar:0,name:'An',limit:10})")
 p.wait_for_selector('#hall')
 code=p.inner_text('#invite')
 print('lobby')
 q=page(390,844)
 q.evaluate("code=>connect({op:'join',street:true,avatar:1,name:'Mai',code})",code)
 q.wait_for_selector('#hall')
 p.wait_for_function('who.length===2')
 def send(p,text):
  p.fill('#liveText',text)
  p.press('#liveText','Enter')
 p.click('#chatToggle')
 send(p,'Chào Mai, cùng chơi nhé!')
 q.wait_for_function("document.querySelector('#chatToggle').textContent.includes('(1)')")
 q.click('#chatToggle')
 assert q.locator('#feed .chatLine').count()==1
 send(q,'Chờ mình thêm máy nhé.')
 p.wait_for_function("chatLines.length===2")
 print('lobby chat OK')
 p.keyboard.press('Escape')
 q.click('#streetSocial .chatHead button')
 for k in range(3,11):
  p.evaluate("requestGame('bot')")
  p.wait_for_function('who.length==='+str(k))
 q.wait_for_function('who.length===10')
 q.click('#begin')
 p.wait_for_function('roster.ready[1]')
 p.click('#begin')
 p.wait_for_function('!!state')
 q.wait_for_function('!!state')
 p.wait_for_function('document.querySelectorAll(".seat canvas").length===10')
 print('10 seats OK')
 assert q.locator('#streetSocial').is_hidden()
 assert p.locator('#streetSocial').is_visible()
 send(p,'Mèo tam thể đã vào bàn 🐾')
 q.wait_for_function("document.querySelector('#chatToggle').textContent.includes('(1)')")
 q.click('#chatToggle')
 send(q,'Lần này đừng đánh +6 nha 😅')
 p.wait_for_function('chatLines.length===4')
 assert p.locator('#feed .chatLine').count()==4
 assert q.locator('#feed .chatLine').count()==4
 for pg,file in [(p,'chat-pc'),(q,'chat-mobile')]:
  pg.mouse.move(0,0)
  if len(sys.argv)>1:pg.screenshot(path=str(Path(sys.argv[1])/(file+'.png')))
  print(file,pg.locator('#streetSocial').bounding_box(),pg.locator('#handRail').bounding_box())
 q.fill('#liveText','Tin nhắn đang viết')
 q.keyboard.press('Escape')
 assert q.locator('#streetSocial').is_hidden()
 q.click('#chatToggle')
 assert q.input_value('#liveText')=='Tin nhắn đang viết'
 # A local-only synthetic backlog exercises clipping, scroll retention and text escaping.
 assert p.evaluate("""()=>{
  const lines=Array.from({length:30},(_,i)=>({id:i+6,name:'Mai',text:'Xin chào <b>abc</b> '+i+' '+'b'.repeat(90)}))
  liveChat(lines)
  const f=document.querySelector('#feed')
  f.scrollTop=f.scrollHeight/2;f.dispatchEvent(new Event('scroll'))
  const row=f.children[16],pos=row.getBoundingClientRect().top
  liveChat([...lines.slice(2),{id:36,name:'Mai',text:'ok'},{id:37,name:'Mai',text:'ok'}])
  return f.children.length===30&&!f.querySelector('span b')&&f.scrollWidth===f.clientWidth&&row.isConnected&&Math.abs(row.getBoundingClientRect().top-pos)<2&&!document.querySelector('#latest16').hidden
 }""")
 p.click('#latest16')
 assert p.locator('#latest16').is_hidden()
 print('scroll, unread, draft, escaping OK')
 # A catch/UNO window must stay accessible even with a mobile keyboard open.
 q.evaluate("""()=>{
  const live={...state,uno:{p:state.me,called:false,until:Date.now()+4000}}
  state=live;render()
 }""")
 assert q.locator('#streetSocial').is_hidden()
 assert q.locator('#actions .unoRace').is_visible()
 assert q.input_value('#liveText')=='Tin nhắn đang viết'
 assert not errors,errors
 b.close()
