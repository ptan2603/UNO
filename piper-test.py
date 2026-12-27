"""Play the actual MP3s in Chromium without an OS speech service or network."""
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
lines = json.loads((root / "voices/lines.json").read_text())
probe = """
Object.defineProperty(window,'speechSynthesis',{value:undefined})
window.plays=[]
const voices=new Set(),clipURLs=new Set()
let maxVoices=0
window.singleVoiceIdle=()=>maxVoices===1 && voices.size===0 && clipURLs.size===0
function track(source){
 voices.add(source)
 maxVoices=Math.max(maxVoices,voices.size)
 source.addEventListener('ended',()=>voices.delete(source),{once:true})
}
const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL)
URL.createObjectURL=file=>{
 const url=create(file)
 if(file.type==='audio/mpeg')clipURLs.add(url)
 return url
}
URL.revokeObjectURL=url=>{clipURLs.delete(url);revoke(url)}
const stopClip=AudioBufferSourceNode.prototype.stop,pauseClip=HTMLMediaElement.prototype.pause
AudioBufferSourceNode.prototype.stop=function(...args){voices.delete(this);return stopClip.apply(this,args)}
HTMLMediaElement.prototype.pause=function(){voices.delete(this);return pauseClip.call(this)}
const start=AudioBufferSourceNode.prototype.start
AudioBufferSourceNode.prototype.start=function(...args){
 if(this.buffer.duration>.65)track(this)
 const data=this.buffer.getChannelData(0)
 const peak=data.reduce((m,x)=>Math.max(m,Math.abs(x)),0)
 const entry={duration:this.buffer.duration,peak}
 this.addEventListener('ended',()=>entry.ended=true)
 const result=start.apply(this,args)
 plays.push(entry)
 return result
}
const play=HTMLMediaElement.prototype.play
HTMLMediaElement.prototype.play=function(...args){
 if(this.src.startsWith('blob:')){
  const entry={}
  this.addEventListener('playing',()=>{if(!this.paused)track(this);entry.duration=this.duration;plays.push(entry)},{once:true})
  this.addEventListener('ended',()=>entry.ended=true)
 }
 return play.apply(this,args)
}
"""

def test(browser, width, fallback=False):
    mobile = width < 600
    page = browser.new_page(viewport={"width":width,"height":844 if mobile else 900},
                            has_touch=mobile, is_mobile=mobile, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    page.add_init_script(probe + ("window.AudioContext=window.webkitAudioContext=undefined" if fallback else ""))
    url = "http://localhost/sac-den-test"
    page.route(url, lambda r:r.fulfill(path=root / "Sac-Den-2.0.0.html"))
    page.goto(url)
    page.context.set_offline(True)
    f = page
    def click(selector):
        loc = f.locator(selector).first if isinstance(selector, str) else selector
        if mobile:
            loc.tap()
        else:
            loc.click()
    def count():
        return f.evaluate("plays.length")
    def hear(locator, wait_end=False):
        before = count()
        click(locator)
        f.wait_for_function("n=>plays.length>n", arg=before)
        if wait_end:
            f.wait_for_function("()=>plays.at(-1).ended")
        item = f.evaluate("plays.at(-1)")
        assert 0.7 < item["duration"] < 3, item
        if not fallback:
            assert item["peak"] > 0.05, item
    click("#optionsBtn")
    assert f.locator("#voiceTry").is_disabled()
    hear("#piperTry", True)
    click("#muteOption")
    click("#piperTry")
    page.wait_for_timeout(200)
    assert count()==1
    click("#muteOption")
    click("#preferences .prefHead button")
    click('[onclick="hub15()"]')
    click(f.locator("#panel15 button").filter(has_text="Giọng nhân vật").first)
    buttons = f.locator("#panel15 .line15")
    assert buttons.count()==len(lines)==14
    for index, (role,text) in enumerate(lines):
        assert role+" · "+text in buttons.nth(index).inner_text()
        hear(buttons.nth(index), index==13)
    assert count()==15
    assert len(set(f.evaluate("plays.map(x=>x.duration)"))) >= 10
    click("#duel15 .dismiss")
    click('[onclick="newTable()"]')
    click("#setup .gold")
    f.locator("footer button").first.wait_for()
    click('[onclick="partyMenu()"]')
    hear(f.locator("#partyList button").filter(has_text="Cay chưa").first, True)
    # Rapid replacement should stop the preceding clip and release media resources.
    page.evaluate('''async () => {
      for(let i=0;i<6;i++){
        await sacVoice.character(i)
        await new Promise(resolve=>setTimeout(resolve,70))
      }
      sacVoice.stop()
    }''')
    page.wait_for_timeout(250)
    assert page.evaluate("singleVoiceIdle()")
    assert not errors,errors
    print("PASS",width,"media fallback" if fallback else "Web Audio",count(),"plays",flush=True)
    page.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which("chromium"))
        test(browser,390)
        test(browser,1440)
        test(browser,390,True)
        browser.close()
