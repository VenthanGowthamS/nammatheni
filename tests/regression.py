#!/usr/bin/env python3
"""Regression tests for Namma Theni. Every bug that was fixed has a check here, so it cannot come back unseen.

    pip install playwright && playwright install chromium
    python3 tests/regression.py                              the files in this folder
    python3 tests/regression.py https://nammatheni.pages.dev  the live site
    python3 tests/regression.py --only reverse,screen         some groups

Ends with 0 when all pass and 1 when any fails. The player count is never touched: those calls are answered here.
"""
import argparse, functools, http.server, os, pathlib, sys, threading, time, traceback, urllib.error, urllib.request
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
ARG = argparse.ArgumentParser(); ARG.add_argument('url', nargs='?'); ARG.add_argument('--only', default=''); ARG = ARG.parse_args()
RESULT, GROUPS = [], []
PHONES = {'upright': (390, 844), 'small': (375, 667), 'sideways': (844, 390)}


def check(name, ok, seen=''):
    RESULT.append((name, bool(ok))); print(('  ok    ' if ok else '  FAIL  ') + name + (f'   [{seen}]' if seen != '' else ''), flush=True)


def group(f): GROUPS.append(f); return f


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Game:
    """One browser window with the game open and errors collected."""
    def __init__(self, browser, size=(390, 844), touch=True, keep=None):
        self.c = browser.new_context(viewport={'width': size[0], 'height': size[1]}, is_mobile=touch, has_touch=touch, ignore_https_errors=True)
        self.g = g = self.c.new_page(); g.set_default_timeout(150000); self.errors = []; self.size = size
        g.on('pageerror', lambda e: self.errors.append(str(e)[:200])); g.route('**/api/hit', lambda r: r.fulfill(json={'ok': True, 'players': 83})); g.route('**/*supabase.co/**', lambda r: r.abort()); self.sent, self.net = [], True; g.route('**/api/feedback', self.feedback)
        for k, v in (keep or {}).items(): g.add_init_script(f"try{{localStorage.getItem('namma-theni:{k}')??localStorage.setItem('namma-theni:{k}','{v}')}}catch{{}}")

    def feedback(self, r):
        """Answers the form here, so a test never lands among real messages."""
        self.sent.append(r.request.post_data_json); r.fulfill(json={'result': 'ok'}) if self.net else r.abort()

    def open(self): self.g.goto(URL, wait_until='domcontentloaded'); self.g.wait_for_selector('#start.on'); return self

    def skip(self):
        """Ends the opening view of an area, as a tap or a key does."""
        self.g.wait_for_timeout(300)
        if self.g.evaluate('!!__game.sight'): self.g.keyboard.press('Enter'); self.g.wait_for_function('!__game.sight')

    def go(self, zone='theni', ride='car'):
        self.g.evaluate(f"()=>{{window.__q=__game.begin({{zone:'{zone}',ride:'{ride}'}})}}")
        self.g.wait_for_function(f"__game.S.mode==='ride'&&__game.W?.id==='{zone}'&&document.querySelector('#veil').hidden")
        self.skip(); self.g.wait_for_timeout(1200); return self

    def js(self, code, arg=None): return self.g.evaluate(code, arg)
    def wait(self, ms): self.g.wait_for_timeout(ms)
    def until(self, code, secs=90):
        """Waits for something to come true, so a slow computer does not raise a false alarm."""
        try: self.g.wait_for_function(code, timeout=secs * 1000); return True
        except Exception: return False

    def close(self): self.c.close()


SEEN = {'steer': '"wheel"', 'tip-sound': '1', 'tip-auto': '1'}  # a player who has been here before
BUSY = "[...document.querySelectorAll('.pop')].filter(e=>!e.hidden).map(e=>e.id)"
OVERLAP = """()=>{const q=[...document.querySelectorAll('#hud button,#wheel,#dpad,#mini,#where,#guide,#card')].filter(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return r.width>4&&c.visibility!='hidden'}),o=[];
 for(let i=0;i<q.length;i++){const A=q[i].getBoundingClientRect();if(A.left<0||A.top<0||A.right>innerWidth||A.bottom>innerHeight)o.push(q[i].id+' is off the screen');for(let j=i+1;j<q.length;j++){if(q[i].contains(q[j])||q[j].contains(q[i]))continue;const B=q[j].getBoundingClientRect(),x=Math.min(A.right,B.right)-Math.max(A.left,B.left),y=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(x>2&&y>2)o.push(q[i].id+' over '+q[j].id)}}return o}"""


# ---------------------------------------------------------------- reverse, stuck, turning
@group
def reverse(b):
    t = Game(b, keep=SEEN).open().go(); g = t.g
    touch = t.c.new_cdp_session(g); send = lambda kind, pts: touch.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
    mid = lambda q, f=.5: (lambda B: (B['x'] + B['width'] / 2, B['y'] + B['height'] * f))(g.locator(q).bounding_box())
    for ride, mode in (('car', 'wheel'), ('car', 'arrows'), ('bike', 'wheel'), ('bcart', 'arrows')):
        t.js(f"()=>{{__game.setAuto(false);__game.setRide('{ride}');__game.setSteer({'true' if mode == 'wheel' else 'false'})}}"); t.wait(500); t.js("__game.toRoad()"); t.wait(200)
        go, br = mid('#pg') if mode == 'wheel' else mid('#dpad', .15), mid('#pb')
        send('touchStart', [go]); t.until('__game.p.v>1'); v1 = t.js("__game.p.v"); send('touchStart', [go, br]); t.until("__game.p.v<-1.5&&document.querySelector('#pb').dataset.k==='rev'"); v2 = t.js("__game.p.v"); lit = t.js("document.querySelector('#pb').dataset.k"); send('touchEnd', []); t.until('!__game.pad.go&&!__game.pad.br&&!__game.held', 3)
        check(f'{ride}, {mode}: Go moves it, and Brake / Reverse goes back even with a thumb still on Go', v1 > .25 and v2 < -.8, f'{v1:.1f} then {v2:.1f} m/s'); off = t.js("[__game.pad.go,__game.pad.br,__game.held]"); check(f'{ride}, {mode}: the button lights up Reverse, and lets go', lit == 'rev' and not any(off), [lit, off])
    r = t.js("""()=>{const G=__game,W=G.W,p=G.p,K=G.keys,O={};let s=5;const R=()=>(s=s*16807%2147483647)/2147483647;let soft=null;for(let i=0;i<9000&&!soft;i++){const x=p.x+(R()-.5)*900,z=p.z+(R()-.5)*900,r=W.road(x,z);if(r&&(r.o<9||r.o>40))continue;let ok=true;for(let a=0;a<6.28&&ok;a+=.5)for(const d of[0,5,10,15])if(W.blocked(x+Math.cos(a)*d,W.ground(x,z)+1,z+Math.sin(a)*d))ok=false;if(ok)soft=[x,z]}
     for(const r of['bus','car','bike','lorry','cycle']){G.setRide(r);p.x=soft[0];p.z=soft[1];p.h=1;p.v=0;p.y=W.drive(p.x,p.z).y;K.arrowdown=true;for(let i=0;i<118;i++)G.step(.034);K.arrowdown=false;O[r]=+Math.hypot(p.x-soft[0],p.z-soft[1]).toFixed(1)}return O}""")
    check('it reverses on soft ground beside the road', min(r.values()) > 4, r)
    r = t.js("""()=>{const G=__game,p=G.p,O=[];G.setRide('car');for(const st of[-1,1])for(const go of[1,-1]){G.toRoad();const h=p.h;for(let i=0;i<34;i++){G.pad.x=st;G.pad.go=go>0?1:0;G.hold(go<0);G.step(.034)}G.hold(false);G.pad.x=G.pad.go=0;O.push(+(p.h-h).toFixed(2))}return O}""")
    check('it turns both ways, forward and in reverse', r[0] > .12 and r[1] < -.03 and r[2] < -.12 and r[3] > .03, r); check('no errors', not t.errors, t.errors or ''); t.close()


ROBOT = """async([rides,secs,seed])=>{const G=__game,W=G.W,p=G.p,P=G.pad;let s=seed;const R=()=>(s=s*16807%2147483647)/2147483647,O={hits:0,freed:0,lost:0},q=W.places.filter(q=>q.road);G.setAuto(false);
 for(const r of rides){G.setRide(r);for(let part=0;part<3;part++){G.jump(q[Math.floor(R()*q.length)]);let st=0,still=0,ax=p.x,az=p.z;for(let i=0;i<secs*10;i++){if(G.S.fall)G.upAgain();if(i%25==0)st=R()<.45?0:R()*2-1;P.go=1;P.x=st;G.step(.0334);if(!isFinite(p.x+p.y+p.z+p.h))O.lost++;
  if(Math.hypot(p.x-ax,p.z-az)>1){ax=p.x;az=p.z;still=0}else still++;if(still>26){O.hits++;const x0=p.x,z0=p.z,d=R()<.5?-1:1;let far=0;for(let k=0;k<100;k++){P.x=d*.8;P.go=1;G.bk.s=0;G.bk.t=0;G.hold(true);G.step(.0334);far=Math.max(far,Math.hypot(p.x-x0,p.z-z0))}G.hold(false);if(far>1.5)O.freed++;still=0;ax=p.x;az=p.z}}await new Promise(r=>setTimeout(r))}}P.go=P.x=0;return O}"""


@group
def areas(b):
    """A robot rides like a thumb on glass in all seven areas. Reverse must free it wherever it gets stuck."""
    t = Game(b, (400, 240), False).open(); hits = freed = 0
    for z in ('theni', 'ghat', 'munnar', 'veerapandi', 'suruli', 'dam', 'periyar'):
        t.go(z, 'car'); r = t.js(ROBOT, [['car', 'bus', 'bike', 'auto'], 45, 7]); hits += r['hits']; freed += r['freed']; check(f'{z} opens and can be ridden', r['lost'] == 0, f"stuck {r['hits']}, freed {r['freed']}")
    check('reverse frees it from at least 97 of 100 stuck places', hits > 30 and freed >= .97 * hits, f'{freed} of {hits}'); check('no errors', not t.errors, t.errors or ''); t.close()


@group
def stuck(b):
    t = Game(b, keep=SEEN).open().go(); g = t.g
    NOSE = """const G=__game,W=G.W,p=G.p,B=[...W.bchunks.values()].flat().filter(b=>b.shop),nose=(b,r,d)=>{const f=b.front,vx=-b.uz*f,vz=b.ux*f,x=b.x+vx*(b.d/2+d),z=b.z+vz*(b.d/2+d);if(W.blocked(x,W.drive(x,z).y+1,z))return false;G.setAuto(false);G.setRide(r);p.x=x;p.z=z;p.h=Math.atan2(-vx,-vz);p.v=0;p.y=W.drive(x,z).y;G.bk.n=G.bk.s=0;return true};"""
    r = t.js("async()=>{" + NOSE + """const x0=p.x,z0=p.z;B.sort((a,b)=>Math.hypot(a.x-x0,a.z-z0)-Math.hypot(b.x-x0,b.z-z0));for(const b of B.slice(0,30)){if(!nose(b,'car',1.6))continue;const x=p.x,z=p.z;let far=0;G.keys.w=true;for(let i=0;i<110;i++){G.bk.t=G.bk.s=0;G.step(.034);far=Math.max(far,Math.hypot(p.x-x,p.z-z))}G.keys.w=false;if(far<1.2){nose(b,'car',1.6);break}}/* a shop front that holds the car: past some it slides along the wall */let was=performance.now(),s=0,x=G.p.x,z=G.p.z;const t=was;while(document.querySelector('#bstuck').hidden&&s<9&&was-t<90000){if(Math.hypot(G.p.x-x,G.p.z-z)>1.5){x=G.p.x;z=G.p.z;s=0}G.pad.go=1;G.bk.t=G.bk.s=0;const now=await new Promise(r=>requestAnimationFrame(()=>r(performance.now())));s+=Math.min(.1,(now-was)/1000);was=now}G.pad.go=0;return document.querySelector('#bstuck').hidden?99:s}""")  # counted from where it stops getting anywhere, in the game's own seconds: a picture never counts for more than a tenth
    check('"Bring to road" shows soon after getting stuck', r < 5, f'{r:.1f} s'); check('it is written in Tamil and English', 'ரோட்டுக்கு கொண்டு வா' in t.js("document.querySelector('#bstuck').innerText") and 'Bring to road' in t.js("document.querySelector('#bstuck').innerText")); check('nothing overlaps while it shows', not t.js(OVERLAP), t.js(OVERLAP) or '')
    t.js("document.querySelector('#bstuck').click()"); t.wait(400); r = t.js("[__game.W.road(__game.p.x,__game.p.z).o,document.querySelector('#bstuck').hidden]"); check('one tap puts it on the road, and the button goes', r[0] < 0 and r[1], r)
    t.js("()=>{" + NOSE + "nose(B[20],'car',1.6)||nose(B[24],'car',1.6)}"); t.js("document.querySelector('#broad').click()"); check('the Menu has it too', t.js("__game.W.road(__game.p.x,__game.p.z).o") < 0)
    r = t.js("()=>{" + NOSE + """let n=0,ok=0;for(const b of B){if(!nose(b,'bus',6))continue;n++;G.keys.w=true;const x=p.x,z=p.z;let far=0;for(let i=0;i<530;i++){G.step(.034);far=Math.max(far,Math.hypot(p.x-x,p.z-z))}G.keys.w=false;if(far>10)ok++;if(n>=8)break}return[ok,n]}"""); check('holding only Go against a wall, it backs off by itself and gets away', r[0] >= r[1] - 1, r)
    r = t.js("()=>{" + NOSE + """let n=0,ok=0;const T=W.places.filter(q=>q.road);for(const b of B.slice(20)){if(!nose(b,'bus',2.5))continue;const q=T.find(q=>Math.hypot(q.road[0]-p.x,q.road[1]-p.z)>250);G.goTo(q.road[0],q.road[1],q.name);G.setAuto(true);if(!G.auto)continue;n++;const x=p.x,z=p.z;let far=0;for(let i=0;i<900&&G.auto;i++){G.step(.034);if(i%4==0)G.follow();far=Math.max(far,Math.hypot(p.x-x,p.z-z))}if(far>40)ok++;if(n>=5)break}G.setAuto(false);return[ok,n]}"""); check('auto ride frees itself too', r[0] >= r[1] - 1 and r[1] > 2, r)
    check('no errors', not t.errors, t.errors or ''); t.close()


@group
def fall(b):
    t = Game(b, keep=SEEN).open().go('ghat', 'bus'); t.js("()=>{__game.p.v=14;__game.goOver();for(let i=0;i<400&&!__game.tumble.done;i++)__game.step(.034)}"); t.g.wait_for_selector('#fell', state='visible'); check('over the edge: "Try again" shows', True); t.g.tap('#fell button'); t.wait(900)
    check('Try again puts the ride back on the road', t.js("!__game.S.fall&&document.querySelector('#fell').hidden&&__game.W.road(__game.p.x,__game.p.z).o<1.5")); check('no errors', not t.errors, t.errors or ''); t.close()


@group
def feet(b):
    # walk three seconds in eight directions; the soles must stay on top of the floor that is drawn, never inside it
    WALK = """([key,x,z])=>{const G=__game,W=G.W,p=G.p,q=W.places.find(q=>q.key===key);if(x==null){x=q.x+2;z=q.z+4}for(let i=0;i<30;i++)W.stream(x,z,8);if(!G.S.foot)G.feet();let deep=0;const stand=(X,Z)=>{W.treads(X,Z);p.x=X;p.z=Z;p.y=W.floor(X,Z,1e4);p.v=0;G.walker.reset()};stand(x,z);const up=p.y-Math.min(W.ground(x,z),p.y);for(let a=0;a<8;a++){stand(x,z);p.h=a*Math.PI/4;G.keys.w=true;let was=0;for(let i=0;i<90;i++){G.step(1/30);const d=G.walker.st==='walk'?W.floor(p.x,p.z,p.y+.55)-p.y:0;if(d>.06&&was>.06)deep=Math.max(deep,Math.min(d,was));was=d}G.keys.w=false}return[+up.toFixed(2),+deep.toFixed(2)]}"""
    t = Game(b, keep=SEEN).open()
    for zone, name, at, least in (('theni', 'railway station', ['station', -466, -449], .15), ('theni', 'New Bus Stand', ['newbus', 1750, -23], .1), ('suruli', 'Velappar temple', ['velappar', None, None], .5)):
        t.go(zone, 'cycle'); t.js("__game.S.foot&&__game.feet()"); up, deep = t.js(WALK, at); check(f'{name}: feet stand on the floor that is drawn', up >= least, up); check(f'{name}: feet do not sink while walking', deep < .3, deep)
    check('no errors', not t.errors, t.errors or ''); t.close()


# ---------------------------------------------------------------- the screen
@group
def screen(b):
    for n, size in PHONES.items():
        t = Game(b, size).open(); g = t.g; g.tap('#go'); g.wait_for_function("__game.S.mode==='ride'&&document.querySelector('#veil').hidden"); t.skip(); t.until(BUSY + ".length>0", 60)
        check(f'{n}: the first ride asks: wheel or arrows?', t.js(BUSY) == ['how'], t.js(BUSY)); g.tap('[data-how=arrows]'); t.wait(300); check(f'{n}: arrows chosen, and kept', t.js("!document.body.classList.contains('wheel')&&localStorage.getItem('namma-theni:steer')==='\"arrows\"'")); bad = []
        for m in ('true', 'false'):
            for r in ('car', 'bus', 'cycle', 'bcart'): t.js(f"()=>{{__game.setRide('{r}');__game.setSteer({m})}}"); t.wait(450); bad += [f'{r} {o}' for o in t.js(OVERLAP)]
        check(f'{n}: no button lies over another or off the screen', not bad, bad or ''); check(f'{n}: speed dial and small map are there', t.js("['#mm','#dial','#speed b'].every(q=>document.querySelector(q).getClientRects().length)"))
        nav = t.js("(()=>{const r=document.querySelector('#hud nav').getBoundingClientRect();return[r.width*r.height/innerWidth/innerHeight,[...document.querySelectorAll('#hud nav button')].filter(b=>b.offsetHeight).map(b=>b.id)]})()"); check(f'{n}: the button bar is small, with Auto and Sound in sight', nav[0] < .05 and {'bmenu', 'bauto', 'bsound'} <= set(nav[1]), f'{nav[0]:.1%} of the screen')
        g.tap('#bfold'); t.wait(150); check(f'{n}: one tap folds the bar away', t.js("[...document.querySelectorAll('#hud nav button')].filter(b=>b.offsetHeight).map(b=>b.id)") == ['bfold']); g.tap('#bfold')
        c = t.js("()=>{const c=document.querySelector('#card');c.children[1].textContent='Try auto ride';c.children[2].textContent='Tap Auto and the ride drives itself to the next stop.';c.hidden=false;const r=c.getBoundingClientRect(),top=document.elementFromPoint(r.right-12,r.top+12).closest('#card');top?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));return[r.width*r.height/innerWidth/innerHeight,!!top,c.hidden]}"); check(f'{n}: a message is small and closes at a touch', c[0] < .08 and c[1] and c[2], f'{c[0]:.1%} of the screen')
        g.tap('#bmenu'); t.wait(200); g.tap('#more .x'); a = t.js(BUSY); g.tap('#bmenu'); t.wait(200); g.touchscreen.tap(5, size[1] / 2); t.wait(200); check(f'{n}: the Menu closes with the cross, or a touch outside', a == [] and t.js(BUSY) == []); check(f'{n}: Map, area, ride, view and music are in the Menu', t.js("['bmap','barea','bswap','bview','bmusic'].every(k=>document.querySelector('#more [data-do='+k+']'))")); check(f'{n}: no errors', not t.errors, t.errors or ''); t.close()
    t = Game(b, (390, 844), keep=SEEN).open().go(); check('a player who has chosen is not asked again', t.js(BUSY) == []); t.g.tap('#mm'); t.wait(500); check('a tap on the small map opens the big map', t.js("!document.querySelector('#map').hidden")); t.close()
    t = Game(b, (1280, 720), False).open().go(); check('computer: all seven buttons stay, and no question is asked', t.js("[...document.querySelectorAll('#hud nav button')].filter(b=>b.offsetHeight&&b.id!=='bmenu').length") >= 6 and t.js(BUSY) == []); check('computer: the phone-only parts are hidden', t.js("['#bfold','#pg','#wheel','#dial','.pop .x'].every(q=>!document.querySelector(q)?.offsetHeight)")); t.close()


# ---------------------------------------------------------------- sound
@group
def sound(b):
    t = Game(b, (360, 640), keep={**SEEN, 'song': '""'}).open(); g = t.g; g.tap('#go'); g.wait_for_function("__game.S.mode==='ride'&&document.querySelector('#veil').hidden"); t.skip(); g.wait_for_function("__game.en.A.buf.street&&__game.en.D.buf&&__game.en.D.crash&&__game.en.C.buf"); t.wait(1200)
    ST = "[__game.S.sound,__game.en.C.AC.state]"; check('sound starts with the first tap', t.js(ST) == [True, 'running'], t.js(ST))
    for kind in ('kothu', 'stand'):
        r = t.js("""async kind=>{const G=__game,W=G.W,R=G.en.R,s=R.spots.find(q=>q.kind===kind),O=[];for(const way of[0,Math.PI]){const q=W.road(s.x,s.z);G.p.x=q.s.ax+q.s.dx*q.t;G.p.z=q.s.az+q.s.dz*q.t;G.p.h=Math.atan2(q.s.dx,q.s.dz)+way;for(let i=0;i<40;i++){G.p.v=0;await new Promise(r=>setTimeout(r,60))}const v=G.cam.position.clone().set(s.x,G.p.y+1,s.z).applyMatrix4(G.cam.matrixWorldInverse),l=R.loops[kind];O.push([v.x>0?1:-1,l?.pan.pan.value,l?.g.gain.value])}return O}""", kind)
        check(f'{kind}: heard on the side it stands on', all(q[1] and q[0] * q[1] > .2 and q[2] > .15 for q in r) and r[0][0] != r[1][0], [[q[0], round(q[1] or 0, 2)] for q in r])
    r = t.js("""()=>{const R=__game.en.R,b=__game.en.A.buf.street,d=b.getChannelData(0),sr=b.sampleRate,L=R.loops.kothu||__game.en.A.voice('kothu',true),a=L.s.loopStart*sr|0,z=L.s.loopEnd*sr|0,h=sr/200|0,e=[];for(let i=a;i<z;i+=h){let s=0;for(let k=0;k<h;k++)s+=d[i+k]**2;e.push(Math.sqrt(s/h))}const m=Math.max(...e);let n=0,last=-9;for(let i=1;i<e.length;i++)if(Math.log(e[i]+.003)-Math.log(e[i-1]+.003)>.4&&e[i]>.1*m&&i-last>8){n++;last=i}return{perSec:n/((z-a)/sr),secs:(z-a)/sr,end:L.s.loopEnd<b.duration}}""")
    check('the kothu beat is fast: 8 or more strokes a second', r['perSec'] >= 8 and r['end'], f"{r['perSec']:.1f} a second")
    g.tap('#bmenu'); t.until('Object.values(__game.en.R.loops).every(l=>l.g.gain.value<.03)', 15); q = t.js("Object.values(__game.en.R.loops).every(l=>l.g.gain.value<.03)"); g.tap('#more .x'); check('the street goes quiet while the Menu is open', q)
    r = t.js("async()=>{const G=__game,q=G.W.places.find(q=>q.key==='collector');G.p.x=q.road[0];G.p.z=q.road[1];G.p.v=0;G.setAuto(false)}"); t.until('!Object.keys(__game.en.R.loops).length'); r = t.js('Object.keys(__game.en.R.loops)'); check('far away, the stall and the stand are silent', r == [], r)
    t.js("__game.en.C.AC.suspend()"); t.wait(300); t.until("__game.en.C.AC.state==='running'", 20); check('sound comes back by itself after a phone call or alert', t.js(ST) == [True, 'running'], t.js(ST))
    t.js("()=>{const A=__game.en.C.AC;window.__old=A;A.suspend();A.resume=()=>Promise.reject(Error('no'))}"); t.wait(1200)
    for _ in range(4): g.touchscreen.tap(180, 330); t.wait(700)
    g.wait_for_function("__game.en.C.buf&&__game.en.D.buf"); t.wait(500); check('when it cannot come back, it starts afresh', t.js("__game.en.C.AC!==__old&&__game.en.C.AC.state==='running'"))
    g.tap('#bsound'); t.wait(700); a = t.js(ST); g.touchscreen.tap(180, 330); t.wait(600); check('Sound off stays off', a[0] is False and t.js(ST)[0] is False); g.tap('#bsound'); t.wait(700); check('Sound on works again', t.js(ST) == [True, 'running'])
    r = t.js("""()=>{const G=__game,p=G.p,D=G.en.D;let got=0,n=0;const o=D.hit.bind(D);D.hit=(...a)=>{got++;return o(...a)};G.setRide('car');for(const a of G.agents.filter(a=>!a.foot&&a.on&&a.x!=null&&a.k!=='cow').slice(0,6)){const was=got;n++;for(let k=0;k<40&&got===was;k++){p.h=a.h;p.x=a.x-Math.sin(a.h)*(3.4-k*.1);p.z=a.z-Math.cos(a.h)*(3.4-k*.1);p.y=a.y;p.v=12;G.step(.034)}if(got===was)n+=100}return[got,n]}"""); check('hitting a vehicle: டிஷ்யூம்!', r[0] >= 3, r)
    r = t.js("""()=>{const G=__game,W=G.W,p=G.p,D=G.en.D;let v=0;const o=D.wall.bind(D);D.wall=(a,b)=>{v=a;return o(a,b)};for(const b of[...W.bchunks.values()].flat().filter(b=>b.shop)){const f=b.front,vx=-b.uz*f,vz=b.ux*f,x=b.x+vx*(b.d/2+8),z=b.z+vz*(b.d/2+8);if(W.blocked(x,W.drive(x,z).y+1,z))continue;G.setRide('car');p.x=x;p.z=z;p.h=Math.atan2(-vx,-vz);p.v=10;p.y=W.drive(x,z).y;for(let i=0;i<60&&!v;i++){p.v=Math.max(p.v,9);G.step(.034)}if(v)return v}return 0}"""); check('hitting a wall: the crash sound', r > 3, f'{r:.1f} m/s')
    t.js("__game.setSong('naraina')"); t.until('__game.en.M.el.currentTime>.3'); a = t.js("[!__game.en.M.el.paused,__game.en.M.el.currentTime]"); t.js("__game.setSong('')"); t.until('__game.en.M.el.paused', 10); check('music plays, and rests when turned off', a[0] and a[1] > .3 and t.js("__game.en.M.el.paused"), a); check('no errors', not t.errors, t.errors or ''); t.close()


# ---------------------------------------------------------------- opening view, one-tap spots, the meal, places
@group
def visit(b):
    t = Game(b, keep=SEEN).open(); g = t.g; g.evaluate("()=>{window.__q=__game.begin({zone:'dam',ride:'bike'})}"); g.wait_for_function("__game.S.mode==='ride'&&__game.W?.id==='dam'&&document.querySelector('#veil').hidden&&!!__game.sight")
    check('an area opens with its best view, and the buttons wait', t.js("document.body.classList.contains('arrive')")); g.keyboard.press('Enter'); check('a key goes straight to the road', t.until('!__game.sight', 8) and not t.js("document.body.classList.contains('arrive')"))
    for zone, key in (('dam', 'boats'), ('ghat', 'pillaiyar'), ('suruli', 'sfalls'), ('veerapandi', 'snaanam')):
        if zone != 'dam': t.go(zone, 'bike')
        t.js("k=>{const G=__game;G.jump(G.W.places.find(q=>q.key===k))}", key); a = t.until("(()=>{const e=document.querySelector('#bspot');return !e.hidden&&e.offsetParent})()", 90); t.wait(600)
        if a: g.tap('#bspot')
        off = t.until("__game.S.foot||__game.S.ride==='pedal'", 90); t.wait(900); back = t.until("(()=>{const e=document.querySelector('#bhome');return !e.hidden&&e.offsetParent})()", 90); check(f'{key}: one tap takes you to it, and there is a way back', a and off and back, [a, off, back])
        if back:
            g.tap('#bhome'); t.wait(900)
            if t.js("__game.S.foot"): g.tap('#bhome')
            check(f'{key}: the way back ends on the bike', t.until("!__game.S.foot&&__game.S.ride==='bike'", 90), t.js("[__game.S.foot,__game.S.ride]"))
    n = t.js("(async()=>{await __game.travel('ghat',null);return __game.W.turns.H.length})()"); check('the hill road has its 17 numbered hairpin bends', n == 17, n)
    gone = t.js("""async()=>{const o=[];for(const f of['js/pooja.js','js/gods.js','js/melam.js','audio/temple.mp3','img/a-aarti.webp']){const r=await fetch('/'+f+'?gone='+Date.now());if(r.ok&&/javascript|audio|image/.test(r.headers.get('content-type')||''))o.push(f)}return o}"""); check('temples are there to see only: nothing of a prayer is in the game', gone == [], gone)
    t.go('theni', 'bike')
    for shop in ('naagar', 'everest'):
        t.js("k=>{__game.dine(k)}", shop); check(f'{shop}: the parotta meal opens', t.until("__game.meal&&document.querySelectorAll('#eat .go button').length>1", 150)); t.js("()=>{const m=__game.meal;for(let i=0;i<30&&!m.over_;i++)m.frame(1/30)}"); t.js("document.querySelector('#eat .out, #eat [data-out]')?.click()"); t.until("__game.S.mode==='ride'&&!__game.meal", 90); check(f'{shop}: Leave goes back to the road', t.js("__game.S.mode==='ride'&&!__game.meal"))
    t.close(); t = Game(b).open(); t.g.evaluate("()=>{window.__q=__game.begin({zone:'theni',ride:'car'})}"); t.g.wait_for_function("__game.S.mode==='ride'&&__game.W?.id==='theni'&&document.querySelector('#veil').hidden&&!!__game.sight")
    t.js("()=>{window.__n=0;const slow=()=>{const t0=performance.now();while(performance.now()-t0<400);if(__game.sight){__n++;requestAnimationFrame(slow)}};requestAnimationFrame(slow)}"); t.wait(1500); n0 = t.js("()=>{dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));return __n}"); ended = t.until('!__game.sight', 120); n = t.js('__n') - n0; check('the opening view gives way soon, even when every picture takes half a second', ended and n <= 10, f'{n} pictures')
    t.until("!!document.querySelector('[data-how]')?.offsetParent", 60); a = t.js("[!!document.querySelector('[data-how]')?.offsetParent,__game.R.info.render.frame]"); t.wait(400); q = t.js("__game.R.info.render.frame"); t.js("(()=>{const c=__game.R.domElement;c.style.width='70%'})()"); t.until(f'__game.R.info.render.frame>{q}', 20); z = t.js("__game.R.info.render.frame"); check('the picture is drawn again when the screen changes size behind a card', a[0] and z > q, [a, q, z]); check('no errors', not t.errors, t.errors or ''); t.close()


# ---------------------------------------------------------------- the vehicles, and the recorded sounds
@group
def fleet(b):
    t = Game(b, keep=SEEN).open().go(); t.go('theni', 'bike')
    r = t.js("""async()=>{const G=__game,O={},V=await import('/js/vehicles.js');for(const k in V.SPEC){if(V.SPEC[k].boat||k==='boat'||k==='pedal')continue;G.setRide(k);const w=G.P.wheels||[];O[k]=w.length?Math.max(...w.map(m=>Math.abs(m.position.y-m.userData.r))):9}return O}"""); check('every vehicle has its wheels on the ground', len(r) > 18 and all(v < .02 for v in r.values()), {k: v for k, v in r.items() if v >= .02} or len(r))
    r = t.js("""async()=>{const G=__game,O=[];for(const k of['car','maruti','indica','innova','jeep','auto','lorry','tractor','mini']){G.setRide(k);G.setView(1);await new Promise(r=>setTimeout(r,250));const a=G.P.g.visible&&G.P.who.every(m=>!m.layers.test(G.cam.layers));G.setView(0);await new Promise(r=>setTimeout(r,250));if(!a||!G.P.who.every(m=>m.layers.test(G.cam.layers)))O.push(k)}return O}"""); check("the driver's view shows the inside, without the driver's own head", r == [], r)
    r = t.js("""()=>{const T=__game.W.TG,n=g=>g?.attributes?(g.index?g.index.count:g.attributes.position.count)/3:0,O={};for(const k in T){const q=T[k],s=['t','b','h','g'].reduce((s,c)=>s+n(q[c]),0)+n(q.s?.geo);if(s>36000)O[k]=Math.round(s)}return O}"""); check('passing traffic stays light enough for phones', r == {}, r)
    r = t.js("""async()=>{const {FILES}=await import('/js/clips.js'),A=new OfflineAudioContext(1,8000,8000),O=[];for(const f in FILES){const q=await fetch('audio/'+f+'.mp3');if(!q.ok){O.push(f);continue}const b=await A.decodeAudioData(await q.arrayBuffer());for(const k in FILES[f])if(FILES[f][k][1]>b.duration+.1)O.push(k)}return O}"""); check('every recorded sound is in its file', r == [], r)
    check('no errors', not t.errors, t.errors); t.close()


# ---------------------------------------------------------------- first page, posts, weather, files
@group
def front(b):
    """The first page: pictures, the video, and making your own parotta."""
    for name, size, touch in (('phone', (390, 844), True), ('small phone', (360, 640), True), ('phone on its side', (844, 390), True), ('tablet', (820, 1180), True), ('computer', (1366, 768), False)):
        t = Game(b, size, touch); far = []; t.g.on('request', lambda r: far.append(r.url) if 'youtube' in r.url or 'ytimg' in r.url else None); t.open(); t.until("!document.querySelector('#go').disabled")
        r = t.js("""async()=>{const $=q=>document.querySelector(q),R=q=>$(q).getBoundingClientRect(),hit=(a,b)=>a.width&&b.width&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,S=$('#start'),n=['#watch','#down','#pick','.by a','#tries','#played'],over=[];{const e=$('#played');e.querySelector('b').textContent='1,234';document.body.classList.add('counted');const s=$('.name .sub'),l=s.offsetHeight?s:$('.by');e.style.setProperty('--nb',$('.name').offsetTop+l.offsetTop+l.offsetHeight+'px');e.hidden=false;e.style.animation='none';await new Promise(r=>setTimeout(r,2500))}for(const q of document.querySelectorAll('.pin')){const r=q.getBoundingClientRect();for(const c of['#played','#tries'])if(hit(r,R(c)))over.push(c+' under the sign '+q.lastChild.textContent)}{const r=R('#played');if(r.left<0||r.right>innerWidth)over.push('the count is cut off')}n.forEach((a,i)=>n.slice(i+1).forEach(c=>{if(hit(R(a),R(c)))over.push(a+c)}));
          const wide=[...S.querySelectorAll('.body *')].filter(e=>{const q=e.getBoundingClientRect(),row=e.closest('.rrow,.chips');return q.width&&(row&&row!==e&&getComputedStyle(row).overflowX==='auto'?false:q.right>innerWidth+1||q.left<-1)}).length,I=[...S.querySelectorAll('.body img')],bad=[];for(const i of I){i.loading='eager';await i.decode().catch(()=>bad.push(i.src))}return{over,wide,pics:I.length,bad}}""")
        check(f'{name}: the first page fits, with every picture', not r['over'] and not r['wide'] and r['pics'] > 30 and not r['bad'], r)
        if name == 'phone':
            q = t.js("(()=>{const s=document.querySelector('.strip .soon'),p=document.querySelector('#film .play');return s?s.disabled&&/Coming soon/.test(s.textContent)&&!!p:!!p})()"); check('the next video shows as coming soon and cannot be tapped, and another one plays', q)
            for i, want in ((2, 'periyar'), (3, 'ghat'), (4, 'ghat')):
                t.js(f"document.querySelector('#tries button:nth-child({i})').click()"); t.until(f"__game.S.mode==='ride'&&__game.W.id==='{want}'&&document.querySelector('#veil').hidden"); r = t.js("()=>{const G=__game;for(let i=0;i<30;i++){G.step(1/30);G.camera(1/30)}return[G.S.ride,!!G.S.foot,G.inside]}")
                check(f'picture {i} on the first screen starts what it shows', {2: r[0] == 'boat', 3: r[0] == 'town' and not r[1], 4: r[2]}[i], r); t.js("document.querySelector('#bfront').click()"); t.until("__game.S.mode==='menu'&&!document.querySelector('#go').disabled")
            t.close(); t = Game(b, size, touch); far = []; t.g.on('request', lambda r: far.append(r.url) if 'youtube' in r.url or 'ytimg' in r.url else None); t.open(); t.until("!document.querySelector('#go').disabled")
        if name in ('phone', 'computer'):
            early = list(far); t.js("document.querySelector('#film .play').click()"); q = t.js("document.querySelector('#film iframe')?.src||''"); check(f'{name}: YouTube is loaded only after a tap on the video', not early and '/embed/' in q, early or q)
            t.close(); t = Game(b, size, touch).open(); t.until("!document.querySelector('#go').disabled"); t.js("document.querySelector('#mkp').click()"); t.until("__game.meal&&__game.S.mode==='meal'")
            # the steps are walked through by hand, without drawing, so a slow computer gets there too
            r = t.js("""()=>{const m=__game.meal,R=m.o.R,draw=R.render;R.render=()=>{};const L=[],B=()=>[...document.querySelectorAll('#eat .go button')];let end='';for(let i=0;i<9000&&!m.over_;i++){m.frame(1/30);const b=B();if(!m.cur?.ask||!b.length)continue;const c=document.querySelector('#eat .cap b').textContent,w=b.map(q=>q.lastChild.textContent);if(w.includes('Back to the road')){end=c;b[0].click();break}L.push(w[0]);(b.find(q=>/No, I am full/.test(q.textContent))||b[0]).click()}let again='';for(let i=0;i<200&&!again;i++){m.frame(1/30);if(m.cur?.ask)again=B().map(q=>q.lastChild.textContent).join()}R.render=draw;return{L,end,again}}""")
            check(f'{name}: you can make a parotta from the first page, step by step', r['L'][:2] == ['Knead the dough', 'Throw it'] and 'Clap it' in r['L'] and r['end'].startswith('You made it yourself'), r['end'] or r['L'])
            check(f'{name}: "Eat again" brings a new order', 'Parotta and salna' in r['again'], r['again'])
        t.close()


@group
def street(b):
    """People on foot, and being hit."""
    for z in ('theni', 'suruli'):
        t = Game(b, keep=SEEN).open().go(z, 'car'); r = t.js("""()=>{const G=__game,W=G.W,bad=[];let seen=0;for(let i=0;i<600;i++){G.step(1/30);if(i%30)continue;for(const a of G.agents){if(!a.on||a.x==null||!a.foot||a.fall||a.k==='cow')continue;seen++;const r=W.road(a.x,a.z);if(!r||r.o>-.9||r.s.nb)continue;const n=Math.min(...[a.a,a.b].filter(k=>k!=null).map(k=>Math.hypot(W.nx[k]-a.x,W.nz[k]-a.z)));if(n>9)bad.push(a.k+' '+r.o.toFixed(1))}}return{seen,bad}}""")
        check(f'{z}: people walk beside the road, not along the middle of it', r['seen'] > 20 and len(r['bad']) <= r['seen'] * .02, [r['seen'], len(r['bad']), r['bad'][:6]])
        r = t.js("""()=>{const G=__game,o=[];for(const[ride,v]of[['car',11],['town',9],['cycle',4]]){G.setRide(ride);const L=G.agents.filter(a=>a.on&&a.x!=null&&a.foot&&a.k!=='cow'&&!a.fall).slice(0,6);let won=null;for(const a of L){if(won||a.fall)continue;const h=a.h;a.hail=4;a.v=0;G.p.h=h;const d=(ride==='town'?4.7:2.2)+2.5;G.p.x=a.x-Math.sin(h)*d;G.p.z=a.z-Math.cos(h)*d;G.p.y=a.y;G.p.v=v;const n=G.hits.n;let down=0;for(let i=0;i<120;i++){G.keys.w=i<50;G.step(1/30);if(a.fall)down+=1/30}G.keys.w=false;if(down)won=[ride,G.hits.n-n,+down.toFixed(1),!a.fall]}o.push(won||[ride,0,0,false])}return o}""")
        check(f'{z}: somebody who is hit cries out, falls or stumbles, and gets up', len(r) == 3 and all(x[1] >= 1 and .5 < x[2] < 3.6 and x[3] for x in r), r); check('no errors', not t.errors, t.errors or ''); t.close()


@group
def drive(b):
    """Auto ride with people in the way, the government bus, the indicators, and the handlebar."""
    t = Game(b, keep=SEEN).open().go('theni', 'town'); r = t.js("""()=>{const G=__game,o=[];const q=G.W.places.find(q=>q.key==='nehru');for(let n=0;n<4;n++){G.goTo(q.road[0],q.road[1],q.name);G.setAuto(true);for(let i=0;i<60;i++){G.step(1/30);if(i%5===0)G.tick()}const a=G.agents.find(a=>a.on&&a.x!=null&&a.foot&&a.k==='man'&&!a.fall);if(!a)continue;const h=G.p.h;a.x=G.p.x+Math.sin(h)*(8+G.p.v*1.5);a.z=G.p.z+Math.cos(h)*(8+G.p.v*1.5);a.hail=5;a.v=0;const k=G.hits.n;let fell=0;for(let i=0;i<150;i++){a.x+=0;G.step(1/30);if(G.hits.n>k)fell=1;/* our ride, not a bus passing by */if(i%5===0)G.tick()}o.push(fell)}return o}"""); check('auto ride stops or goes round when somebody stands in the way', len(r) >= 3 and sum(r) == 0, r)
    r = t.js("""()=>{const G=__game,o=[];for(const gas of[false,true]){let got=null;const Q=G.W.places.filter(q=>q.road).map(q=>[Math.hypot(q.road[0]-G.p.x,q.road[1]-G.p.z),q]).filter(q=>q[0]>70).sort((a,b)=>a[0]-b[0]).slice(0,5);for(const [,q] of Q){G.goTo(q.road[0],q.road[1],q.name);G.setAuto(true);for(let i=0;i<1500&&G.route;i++){G.step(1/30);if(i%5===0)G.tick()}if(G.route)continue;G.p.v=Math.max(G.p.v,7);G.keys.w=gas;for(let i=0;i<(gas?30:90);i++)G.step(1/30);G.keys.w=false;got=+G.p.v.toFixed(1);break}o.push(got)}return o}"""); check('auto ride stops when it arrives', r[0] is not None and abs(r[0]) < .5, r); check('with Go pressed it drives on after arriving', r[1] is not None and r[1] > 5, r); t.close()
    t = Game(b, keep=SEEN).open().go('ghat', 'town'); r = [t.js("()=>__game.P.hill")]; t.js("()=>{__game.travel('theni')}"); t.g.wait_for_function("()=>__game.S.mode==='ride'&&__game.W.id==='theni'"); r.append(t.js("()=>__game.P.hill")); check('the government bus is green in the hills and yellow again in town', r == [True, False], r); t.close()
    t = Game(b, keep=SEEN).open().go('theni', 'car'); r = t.js("""()=>{const G=__game,o=[];for(const k of['a','d']){G.toRoad();G.p.v=7;let on=0;const L=new Set;for(let i=0;i<40;i++){G.keys.w=true;G.keys[k]=i<30;G.p.v=Math.max(G.p.v,5);G.step(1/30);if(G.mySide)on=G.mySide;if(document.querySelector('#tl').className)L.add('left');if(document.querySelector('#tr').className)L.add('right')}G.keys.w=G.keys[k]=false;for(let i=0;i<60;i++)G.step(1/30);o.push(on,G.mySide,[...L].join())}return o}"""); check('the indicators, and the arrow beside the speed, blink on the side you turn to, and go off after it', r == [1, 0, 'left', -1, 0, 'right'], r); t.close()
    t = Game(b, (390, 844), True, keep=SEEN).open().go('veerapandi', 'cycle'); r = t.js("""()=>{const G=__game,R=document.querySelector('#wheel'),q=R.getBoundingClientRect(),ev=(n,x)=>R.dispatchEvent(new PointerEvent(n,{pointerId:7,bubbles:true,clientX:x,clientY:q.top+q.height/2})),cx=q.left+q.width/2,o={w:q.width};const at=f=>{ev('pointerdown',cx+f*q.width/2);const v=G.pad.x;ev('pointerup',cx);return v};o.left=at(-.9);o.mid=at(0);o.right=at(.9);ev('pointerdown',cx);ev('pointermove',cx+400);ev('pointermove',cx);o.back=G.pad.x;ev('pointerup',cx);G.toRoad();G.p.v=3;G.p.h+=.2;G.pad.go=1;let off=0;for(let i=0;i<240;i++){G.step(1/30);const r=G.W.road(G.p.x,G.p.z);if(r&&r.o>.8)off++}G.pad.go=0;o.off=off;return o}""")
    check('the handlebar: thumb right turns right, left turns left, the middle is straight at once', r['w'] > 150 and r['left'] < -.8 and r['right'] > .8 and r['mid'] == 0 and r['back'] == 0, r); check('a cycle stays on the road by itself when nobody steers', r['off'] < 20, r['off']); t.close()


@group
def rest(b):
    t = Game(b, keep=SEEN).open(); check('the name is on the first page, white on red', t.js("(()=>{const e=document.querySelector('.by'),b=e.querySelector('b');return /Venthan Gowtham/.test(e.innerText)&&b.getClientRects().length>0&&e.querySelector('a').href.includes('github.com/VenthanGowthamS')})()")); check('no name screen before the first page', not t.js("!!document.querySelector('#intro')")); line = t.js("(()=>{const e=document.querySelector('.credit');return e.textContent+[...e.querySelectorAll('a')].map(a=>a.href)})()"); check('one small credits line, with links', 'OpenStreetMap contributors' in line and 'openstreetmap.org/copyright' in line and 'nammatheni#credits' in line, line)
    credits = (ROOT / 'README.md').read_text(encoding='utf8').split('## Credits')[1]; check('the README credits everybody whose work is used', all(k in credits for k in ('Venthan Gowtham', 'ElevenLabs', 'Kevin MacLeod', 'CC BY 4.0', 'OpenStreetMap', 'three.js', 'HYD Overdrive')))
    t.go(); r = t.js("()=>{const G=__game,O=[];for(const k of['rain','mist','clear']){G.weather(k);G.rain.visible;O.push(G.S.wx)}for(const v of[0,1,2,3])G.setView(v);G.setView(0);return O}"); check('weather and views change', r == ['rain', 'mist', 'clear'], r)
    r = t.js("""()=>{const G=__game,W=G.W,p=G.p;G.setRide('lorry');for(const c of W.chunks.values())for(const e of c.s.pole||[]){const q=W.road(e[0],e[2]);if(!q||q.o>1.5)continue;const h=Math.atan2(q.s.dx,q.s.dz);p.h=h;p.x=e[0]-Math.sin(h)*7;p.z=e[2]-Math.cos(h)*7;p.y=W.drive(p.x,p.z).y;const n=G.smash.L.length;for(let k=0;k<60&&G.smash.L.length===n;k++){p.v=14;p.h=h;G.step(.034)}if(G.smash.L.length>n)return true}return false}"""); check('a lorry knocks a post over', r); check('no errors', not t.errors, t.errors or ''); t.close()
    miss = []
    for f in sorted(p for d in ('js', 'audio', 'music', 'img', 'data') for p in (ROOT / d).iterdir()):
        q = f.relative_to(ROOT).as_posix()
        try: same = urllib.request.urlopen(urllib.request.Request(URL + q, headers={'User-Agent': 'namma-theni-tests'}), timeout=60).read() == f.read_bytes()
        except Exception: same = False
        if not same: miss.append(q)
    check('every file is served, and is the same as here', not miss, miss or '')
    if ARG.url:
        try: code = urllib.request.urlopen(urllib.request.Request(URL + 'api/hit', b'{"id":"x"}', {'content-type': 'application/json', 'User-Agent': 'namma-theni-tests'}), timeout=30).status
        except urllib.error.HTTPError as e: code = e.code
        check('live: the player count answers, and turns away a wrong id', code == 400, code)
        try: code = urllib.request.urlopen(urllib.request.Request(URL + 'api/feedback', b'{"id":"x","message":"x"}', {'content-type': 'application/json', 'User-Agent': 'namma-theni-tests'}), timeout=30).status
        except urllib.error.HTTPError as e: code = e.code
        check('live: the message form answers, and turns away a wrong id', code == 400, code)


# ---------------------------------------------------------------- the message form
@group
def feedback(b):
    """The form on the first page and during a ride: what is sent, no internet, and typing that must not drive the ride."""
    sent = "document.querySelector('#tell').classList.contains('sent')"
    for name, size, touch in (('PC', (1280, 720), False), ('phone', (390, 844), True), ('sideways', (844, 390), True)):
        t = Game(b, size, touch, keep=SEEN).open(); g = t.g; up = "!document.querySelector('#tell').hidden"
        g.click('#voice button'); t.until(up, 20); g.click('#tell [type=submit]'); check(f'{name}: an empty message is not sent', t.sent == [] and g.is_visible('#tell .err'))
        t.net = False; g.fill('#tellm', 'எங்க தெரு வேணும்'); g.click('#tell [type=submit]'); t.until("!document.querySelector('#tell .err').hidden", 30); check(f'{name}: without internet the text is kept', g.input_value('#tellm') == 'எங்க தெரு வேணும்' and not t.js(sent))
        t.net = True; t.sent.clear(); g.click('#tell [type=submit]'); t.until(sent, 30); m = (t.sent or [{'info': {}}])[0]; check(f'{name}: the message arrives, from the first page', m.get('message') == 'எங்க தெரு வேணும்' and m.get('kind') == 'idea' and m['info'].get('area') == 'first page', m)
        g.click('#tell .thanks button'); t.go('veerapandi', 'bike')
        if touch: g.click('#bmenu'); g.click('#more [data-tell]')
        else: g.click('#btell')
        at = '[__game.p.x,__game.p.z,__game.camV,__game.S.ride,document.querySelector("#map").hidden]'
        t.until(up, 20); g.click('[data-kind=problem]'); g.click('#tellm'); a = t.js(at); g.keyboard.type('www dvgmc gate'); t.wait(500); z = t.js(at); check(f'{name}: typing writes and does not drive', g.input_value('#tellm') == 'www dvgmc gate' and a == z, [g.input_value('#tellm'), a, z])
        q = t.js("(()=>{const r=document.querySelector('#tell').getBoundingClientRect();return [r.left,r.top,innerWidth-r.right,innerHeight-r.bottom].map(Math.round)})()"); check(f'{name}: the form is inside the screen', min(q) >= 0, q)
        t.sent.clear(); g.click('#tell [type=submit]'); t.until(sent, 30); m = (t.sent or [{'info': {}}])[0]; check(f'{name}: a problem is sent with the area and the ride', m.get('kind') == 'problem' and m['info'].get('area') == 'veerapandi' and m['info'].get('ride') == 'bike' and len(m['info'].get('at', [])) == 2, m)
        g.click('#tell .thanks button'); check(f'{name}: closed, and no errors', t.js("document.querySelector('#tell').hidden") and not t.errors, t.errors); t.close()
    # a key pressed in the form while the opening view of an area is still playing
    t = Game(b, (1280, 720), False, keep=SEEN).open(); g = t.g; g.evaluate("()=>{__game.begin({zone:'theni',ride:'bike'})}"); g.wait_for_function("__game.S.mode==='ride'&&document.querySelector('#veil').hidden"); g.click('#btell'); t.until("!document.querySelector('#tell').hidden", 20); g.click('#tellm'); g.keyboard.type('gate'); check('typing works during the opening view too', g.input_value('#tellm') == 'gate', g.input_value('#tellm')); t.close()


if ARG.url: URL = ARG.url.rstrip('/') + '/'
else:
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://localhost:{srv.server_port}/'
only = [k for k in ARG.only.split(',') if k]; T0 = time.time(); print('Testing', URL)
with sync_playwright() as pw:
    exe = os.environ.get('CHROME') or next((p for p in ('/usr/bin/google-chrome',) if os.path.exists(p)), None)
    for f in GROUPS:
        if only and f.__name__ not in only: continue
        print(f'\n{f.__name__}', flush=True); br = pw.chromium.launch(executable_path=exe, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        try: f(br)
        except Exception as e: check(f'{f.__name__} ran to the end', False, str(e).split('\n')[0][:300]); traceback.print_exc(limit=1)
        finally: br.close()
bad = [n for n, ok in RESULT if not ok]; print(f'\n{len(RESULT) - len(bad)} of {len(RESULT)} passed in {time.time() - T0:.0f} s'); [print('  FAILED:', n) for n in bad]; sys.exit(1 if bad or not RESULT else 0)
