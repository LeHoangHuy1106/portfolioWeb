'use strict';
let track=0,bootTimer,clockTimer,prevFocus;
const roomButton=()=>'<button class="btn back" data-go="home"><b>←</b> '+T('room')+'</button>'
const topbar=(title,right='')=>'<header>'+roomButton()+'<h1>'+title+'</h1><aside>'+right+'</aside></header>'
const art=(key,cls='')=>icon(key,cls,'games')
// A game's picture: its cover image (lazy) if it has one, otherwise its sprite from games.webp.
// App icon when the game has one (assets/games/icons), else the cover crop.
const gicon=(v,lazy=true)=>v.icon?'<img class="cover appicon" src="'+esc(v.icon)+'" alt=""'+(lazy?' loading="lazy" decoding="async"':'')+'>':cover(v,'',lazy)
const cover=(v,cls='',lazy=true)=>v.cover?'<img class="cover '+cls+'" src="'+esc(v.cover)+'" alt=""'+(lazy?' loading="lazy" decoding="async"':'')+'>':art(v.art,cls)
const gameIndex=g=>typeof g==='string'?cfg.games.findIndex(v=>v.name===g):g
function modal(html){
 dlg.innerHTML='<button aria-label="'+T('close')+'" class="close" data-close>×</button>'+html
 dlg.showModal()
}
let closingModal
function clearModal(){
 closingModal=null
 if(dlg.onclosemodal){const f=dlg.onclosemodal;dlg.onclosemodal=null;f()}
 dlg.close();dlg.innerHTML='';dlg.className=''
 refreshFX()
}
function closeModal(immediate=false){
 if(!dlg.open)return
 if(immediate||reduced){closingModal?.cancel();clearModal();return}
 if(closingModal)return
 dlg.classList.add('closing')
 const end=innerWidth<700?'translateY(104%)':'scale(.84)'
 closingModal=fx.animate(dlg,[{transform:'none',opacity:1},{transform:end,opacity:0}],145,3,clearModal)
}
dlg.addEventListener('click',e=>{if(e.target===dlg){let b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeModal()}})
dlg.oncancel=e=>{e.preventDefault();if(!hideShot())closeModal()}
function show(where){
 fx.settle();hideShot()
 if(where==='radio'){toggleMenu(false);if(dlg.open)closeModal(true);radio();chime(535);return}
 if(where==='contact'){if(cfg.privateMode)return;toggleMenu(false);if(dlg.open)closeModal(true);contactPop();chime(535);return}
 if(where==='about'){if(cfg.privateMode)return;toggleMenu(false);if(dlg.open)closeModal(true);about();chime(535);return}
 if(dlg.open)closeModal(true)
 toggleMenu(false)
 clearInterval(bootTimer);clearInterval(clockTimer)
 if(active==='home')prevFocus=document.activeElement
 if(where==='games'||where==='boot')where='gamedesk' // old routes: the arcade now opens the desktop
 hover='';active=where
 home.hidden=where!=='home';page.hidden=where==='home'
 $$('#page .ngplayer').forEach(b=>b.stopTrailer?.())
 page.className=where;page.innerHTML='';page.scrollTop=0
 Object.values(vids).forEach(v=>where==='home'&&!reduced?v.play().catch(()=>{}):v.pause())
 chime(where==='home'?345:535)
 if(where==='home'){draw();fx.leave();if(prevFocus?.isConnected)prevFocus.focus({preventScroll:true});return}
 const render={gamedesk,skills,projects}[where]
 render()
 page.querySelector('button')?.focus({preventScroll:true})
}
// Shared game helpers (My Games desktop, Projects, lightbox).
let lastCard=-1,shotIndex=0,noBoot=false
// ---- Language switch (i18n.js): a small "VI | EN" button in the room bar and in each desktop's tray ----
// Switching redraws what is on screen in the new language, no reload: the room labels, an open desktop
// (its windows reopen where they were, without the boot screen) and an open popup.
let langRerender=false,lastNg=null
function langBtn(cls=''){return '<button type="button" class="langbtn '+cls+'" data-lang aria-label="'+T('language')+': '+T('switchLang')+'" title="'+T('switchLang')+'"><b class="lvi">VI</b><i aria-hidden="true">|</i><b class="len">EN</b></button>'}
function langStatic(){
 const set=(sel,attr,v)=>{const e=$(sel);if(e)attr?e.setAttribute(attr,v):e.textContent=v}
 set('#intro img','alt',T('introAlt'))
 set('#nav','aria-label',T('roomControls'));set('#menu','title',T('exploreRoom'));set('#menu','aria-label',T('exploreRoom'))
 set('#sound','aria-label',T('toggleAudio'));set('#full','aria-label',T('toggleFull'))
 const b=$('#lang');if(b)b.outerHTML=langBtn().replace('<button ','<button id="lang" ')
}
langStatic()
onLang(()=>{
 langStatic()
 if($('#desk')){
  const keep=wins.slice().sort((a,b)=>a.z-b.z).map(w=>({id:w.id,css:w.el.style.cssText,min:w.min,max:w.el.classList.contains('max')}))
  const start=startOpen
  clearInterval(bootTimer);clearInterval(clockTimer);$$('.skboot').forEach(e=>e.remove())
  langRerender=noBoot=true
  $$('#page .ngplayer').forEach(b=>b.stopTrailer?.())
  try{
   page.innerHTML='';({gamedesk,skills}[active])()
   wins.forEach(w=>w.el.remove());wins=[]
   for(const k of keep){
    const id=k.id,n=id.slice(1)
    if(id[0]==='f')openFolderWin(+n,false)
    else if(id[0]==='g')openGameWin(+n)
    else if(id[0]==='s'){const [f,j]=n.split('-').map(Number);openNote(f,j)}
    const w=getWin(id);if(!w)continue
    w.el.style.cssText=k.css;w.el.classList.toggle('max',k.max);if(k.min){w.min=true;w.el.hidden=true}
   }
  }finally{langRerender=noBoot=false}
  syncWins();if(start)toggleStart(true)
  page.querySelector('[data-lang]')?.focus({preventScroll:true})
 }else if(active==='projects')projects()
 if(dlg.open){
  const c=dlg.classList,top=sheetOrder[0]
  const again=c.contains('aboutpop')?()=>{about();if(top)frontSheet(top)}:c.contains('contactpop')?contactPop:c.contains('audiopop')?radio:c.contains('newgame')&&lastNg?()=>newGamePop(lastNg):null
  if(again){closeModal(true);again();dlg.querySelector('[data-lang]')?.focus()}
 }
})
const isSoon=v=>v.status==='coming'
const statusLabel=v=>v.status==='coming'?['soon',T('soon')]:v.status==='dev'?['dev',T('inDev')]:v.status==='concept'?['concept',T('concept')]:['out',T('released')]
// Window menu bar: each word with its first letter underlined.
const menubar=k=>'<div class="menubar" aria-hidden="true">'+T(k).map(w=>'<span><u>'+esc(w[0])+'</u>'+esc(w.slice(1))+'</span>').join('')+'</div>'
// Screenshot viewer: lives inside the game's own window (below its title bar), a see-through black layer over the
// window content with the picture in a pixel phone frame (portrait upright, landscape on its side).
function lightbox(){
 const win=getWin('g'+lastCard)?.el;if(!win)return null
 let lb=win.querySelector(':scope>.lightbox');if(lb)return lb
 win.insertAdjacentHTML('beforeend','<div class="lightbox" hidden role="dialog" aria-label="'+T('screenshots')+'"><div class="phone"><i class="pbtn" aria-hidden="true"></i><img class="shot" alt=""></div><b class="lbcount"></b><button class="lbprev" aria-label="'+T('prevShot')+'" data-shotstep="-1">‹</button><button class="lbnext" aria-label="'+T('nextShot')+'" data-shotstep="1">›</button><button class="lbclose" aria-label="'+T('closeShot')+'" data-lbclose>✕</button></div>')
 lb=win.querySelector(':scope>.lightbox');const img=lb.querySelector('.shot'),ph=lb.querySelector('.phone')
 // CSS phone: its screen takes the exact shape of the screenshot, so the image fills it edge to edge.
 // Side bezel = 4.5% and end bezel (speaker/camera) = 11% of the screen's short side.
 const fit=()=>{const w=img.naturalWidth,h=img.naturalHeight;if(!w||lb.hidden)return;lb.style.top=win.querySelector('.wbar').offsetHeight+'px'
  const land=w>h,a=w/h,A=lb.clientWidth*.84,B=lb.clientHeight*.86,SB=.045,EB=.11
  const s=land?Math.min(A/(a+2*EB),B/(1+2*SB)):Math.min(A/(1+2*SB),B/(1/a+2*EB))
  const sw=land?s*a:s,sh=land?s:s/a
  ph.classList.toggle('land',land);ph.style.setProperty('--sb',(s*SB).toFixed(1)+'px');ph.style.setProperty('--eb',(s*EB).toFixed(1)+'px');ph.style.setProperty('--s',s.toFixed(1)+'px')
  img.style.width=Math.round(sw)+'px';img.style.height=Math.round(sh)+'px';img.style.objectFit='fill'}
 lb.fit=fit;new ResizeObserver(fit).observe(win)
 lb.addEventListener('click',e=>{if(e.target===lb)hideShot()})
 let sx=null
 lb.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true})
 lb.addEventListener('touchend',e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>40)showShot(shotIndex+(dx<0?1:-1))})
 return lb
}
const openShot=()=>$('.win>.lightbox:not([hidden])')
function showShot(j){
 const v=cfg.games[lastCard],g=v?.gallery||[],n=g.length;if(!n)return
 const direction=Math.sign(j-shotIndex);shotIndex=(j+n)%n
 const lb=lightbox();if(!lb)return
 const img=lb.querySelector('.shot'),one=n<2
 const opening=lb.hidden,ph=lb.querySelector('.phone')
 const thumb=lb.parentNode.querySelector('[data-gshot="'+lastCard+'-'+shotIndex+'"]')
 lb.parentNode.querySelector('.gdshots .current')?.classList.remove('current')
 thumb?.classList.add('current')
 lb.hidden=false;lb.motion?.cancel()
 const reveal=()=>{
  if(lb.hidden||!img.naturalWidth)return
  img.onload=null;lb.fit()
  lb.motion=opening?fx.fly(ph,thumb,true):fx.animate(ph,[
   {transform:'translateX('+direction*13+'%)',opacity:.35},{transform:'none',opacity:1}
  ],135,3)
 }
 img.onload=reveal;img.src=g[shotIndex];if(img.complete)reveal()
 lb.querySelector('.lbcount').textContent=one?'':(shotIndex+1)+' / '+n
 lb.querySelector('.lbprev').hidden=lb.querySelector('.lbnext').hidden=one
 for(const k of [1,-1])new Image().src=g[(shotIndex+k+n)%n]
 lb.querySelector('.lbclose').focus({preventScroll:true})
}
function hideShot(){const lb=openShot();if(lb){lb.motion?.cancel();lb.hidden=true;return true}return false}
function projects(){
 page.innerHTML=topbar(T('projects'))+'<div class="projectList">'+cfg.games.map((v,i)=>'<button data-project="'+i+'">'+cover(v)+'<div><h2>'+esc(v.name)+'</h2><p>'+esc(G(v.genre))+'</p></div><b>→</b></button>').join('')+'</div>'
}
// ---- My Skill desktop: draggable windows, many open at once, taskbar, Notepad .txt per skill ----
let wins=[],winZ=10,startOpen=false,lastPtr='mouse'
const TONES=['#c9a26b','#ffe071','#e6cfa4','#ff9488']
const fileName=s=>L(s.name)
// Pixel skill icons live in assets/icons/skill-<name>.webp (e.g. "Node.js" -> skill-node-js.webp). Set icon:"" in config.js to use the text glyph instead.
const skillIcon=s=>s.icon??('assets/icons/skill-'+String(L(s.name)).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.webp')
const skillImg=(s,cls)=>skillIcon(s)?'<img class="'+cls+'" src="'+esc(skillIcon(s))+'" alt="" aria-hidden="true" draggable="false">':''
// Shared desktop shell for My Skill and the My Games desktop (inside the PC monitor on landscape).
function deskShell(title,listLabel,iconsHtml,menuHtml){
 return '<h1 class="vh">'+title+'</h1><div class="monwrap"><div class="monitor"><div class="screen"><div class="desktop" id="desk"><div class="dicons" role="list" aria-label="'+esc(listLabel)+'">'+iconsHtml+'</div></div><div class="taskbar"><button class="tpwr" data-off aria-label="'+T('shutDown')+'" title="'+T('backToRoom')+'"><i aria-hidden="true">⏻</i></button><button id="startBtn" class="start" aria-expanded="false" aria-controls="startMenu">'+icon('pad')+'<b>'+T('start')+'</b></button><div class="tasks" id="tasks" role="toolbar" aria-label="'+T('openWindows')+'"></div><span class="tray">'+langBtn('traylang')+'<i aria-hidden="true">▂▄▆</i><time id="time"></time></span><div id="startMenu" class="win startmenu" hidden><b class="smhead">'+esc(title)+'</b>'+menuHtml+'<hr><button data-go="radio">'+icon('tape')+'<span>'+T('audio')+'</span></button><button data-go="home"><i class="smglyph">←</i><span>'+T('backToRoom')+'</span></button></div></div></div><button class="pwr" data-off aria-label="'+T('shutDown')+'" title="'+T('backToRoom')+'"></button></div></div>'
}
// Pixel burst + tiny tick wherever the pointer presses, on every page (never blocks the click).
function tapFx(e,burst=false){
 if(e.button>0)return
 if(!burst)chime(1320,.025,.012)
 if(reduced)return
 const host=dlg.open?dlg:document.body,box=host===dlg?dlg.getBoundingClientRect():{left:0,top:0},fx=document.createElement('span');fx.className='tapfx'
 fx.style.left=(e.clientX-box.left+(host===dlg?dlg.scrollLeft:0))+'px';fx.style.top=(e.clientY-box.top+(host===dlg?dlg.scrollTop:0))+'px'
 fx.innerHTML='<b></b>'+Array.from({length:burst?16:8},(_,k)=>{const a=k*Math.PI/(burst?8:4),d=burst?(k%2?47:63):k%2?13:18;return '<i style="--x:'+Math.round(Math.cos(a)*d)+'px;--y:'+Math.round(Math.sin(a)*d)+'px;--c:'+(burst?'#ffe093':TONES[k%4])+'"></i>'}).join('')
 host.append(fx);setTimeout(()=>fx.remove(),360)
}
document.addEventListener('pointerdown',tapFx,true)
function deskInit(){
 wins=[];startOpen=false
 const clock=()=>{
  const t=$('#time'),now=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
  if(t&&t.textContent!==now)t.innerHTML=now.replace(':','<span>:</span>')
 }
 clock();clockTimer=setInterval(clock,1000)
 const desk=$('#desk')
 desk.addEventListener('pointerdown',e=>{if(startOpen)toggleStart(false);lastPtr=e.pointerType||'mouse';const w=e.target.closest('.win');if(w)focusWin(w.dataset.win)})
 desk.addEventListener('click',deskClick)
 desk.addEventListener('dblclick',e=>{
  const bar=e.target.closest('.wbar');if(bar&&!e.target.closest('button'))toggleMax(bar.closest('.win').dataset.win)})
 desk.addEventListener('keydown',e=>{const i=e.target.closest?.('.dicon,.file');if(i&&e.key==='Enter'){e.preventDefault();e.stopPropagation();openItem(i)}})
 desk.addEventListener('pointerdown',dragStart)
 $('#startBtn').onclick=()=>toggleStart()
 $('#tasks').onclick=e=>{const b=e.target.closest('[data-task]');if(!b)return;const w=getWin(b.dataset.task);if(!w)return
  if(!w.min&&topWin()===w)minWin(w.id);else restoreWin(w)}
 $('#startMenu').onclick=e=>{const b=e.target.closest('[data-dfolder],[data-dgame]');if(b){toggleStart(false);openItem(b)}}
}
function skills(){
 page.innerHTML=deskShell(T('mySkill'),T('skillFolders'),cfg.skills.map(([k,n],i)=>'<button class="dicon" role="listitem" data-dfolder="'+i+'">'+icon(k)+'<span>'+esc(L(n))+'</span></button>').join(''),cfg.skills.map(([k,n],i)=>'<button data-dfolder="'+i+'">'+icon(k)+'<span>'+esc(L(n))+'</span></button>').join(''))
 deskInit()
 promoReel() // same featured-games banner as My Games (phone: once per visit, shared with My Games)
 osBoot(T('mySkills'),'room.skillBoot',T('bootSkills'),()=>{if(active!=='skills')return;if(!langRerender&&innerWidth>innerHeight&&innerWidth>=750&&!wins.length)openFolderWin(0,false);promoOnce()})
}
// My Games as a desktop: the arcade, the right PC monitor and the menu all open it.
// Newest year first, in reading order (left to right, top to bottom); same year: config order.
const deskGames=()=>cfg.games.map((v,i)=>[v,i]).sort((a,b)=>(+b[0].year||0)-(+a[0].year||0)||a[1]-b[1])
function gamedesk(){
 page.classList.add('skills')
 page.innerHTML=deskShell(T('myGames'),T('games'),deskGames().map(([v,i])=>'<button class="dicon dgame" role="listitem" data-dgame="'+i+'"><span class="gthumb'+(v.icon?' app':'')+'">'+gicon(v)+deskBadges(v)+'</span><span>'+esc(v.name)+'</span></button>').join(''),deskGames().map(([v,i])=>'<button data-dgame="'+i+'"><span class="smthumb'+(v.icon?' app':'')+'">'+gicon(v)+'</span><span>'+esc(v.name)+'</span></button>').join(''))
 page.querySelector('.dicons')?.style.setProperty('--cols',Math.ceil(cfg.games.length/4))
 deskInit()
 promoReel()
 osBoot(T('myGames'),'room.gameDeskBoot',T('bootGames'),()=>{const i=pendingGame;pendingGame=-1;if(active==='gamedesk'&&i>=0)openGameWin(i);else if(active==='gamedesk')promoOnce()},'pad')
}
// Ad banners (cfg.promoBanners, each linked to a newGames entry).
// Light copies in assets/promo: 640 px for phones, 1024 px for PCs; WebP first, JPG if WebP is missing or fails.
const promoPhone=()=>matchMedia('(max-width:699px)').matches
const promoSrc=(base,ext)=>base+'-'+(promoPhone()?640:1024)+'.'+ext
function promoPic(base,alt=''){
 return '<img src="'+esc(promoSrc(base,'webp'))+'" data-jpg="'+esc(promoSrc(base,'jpg'))+'" alt="'+esc(alt)+'" width="960" height="720" draggable="false" decoding="async"'
  +' onload="this.parentNode.classList.add(\'promook\')" onerror="if(this.dataset.jpg&&!this.src.endsWith(\'.jpg\')){this.src=this.dataset.jpg}else{this.parentNode.classList.add(\'promook\',\'promofail\')}">'
}
const promoList=()=>(cfg.promoBanners||[]).map(a=>({...a,ng:(cfg.newGames||[]).find(n=>n.game===a.game)})).filter(a=>a.ng&&a.img)
const deskWide=()=>innerWidth>innerHeight&&innerWidth>=750
// PC: a looping carousel in the free space right of the icons; it stays on the desktop under any window.
function promoReel(){
 const desk=$('#desk'),list=promoList();if(!desk||list.length<1)return
 const el=document.createElement('div');el.className='promoreel';el.setAttribute('role','region');el.setAttribute('aria-label',T('promoLabel'))
 const slides=[...list,list[0]] // the copy of the first lets the loop wrap without a jump
 el.innerHTML='<div class="promoview"><div class="promotrack">'+slides.map((a,k)=>'<button class="promoslide" data-promo="'+(k%list.length)+'"'+(k>=list.length?' aria-hidden="true" tabindex="-1"':'')+' aria-label="'+esc(a.game)+'">'+promoPic(L(a.img))+'</button>').join('')+'</div>'
  +(list.length>1?'<button class="promonav prev" aria-label="‹">‹</button><button class="promonav next" aria-label="›">›</button>':'')+'</div>'
  +(list.length>1?'<div class="promodots">'+list.map((_,k)=>'<i data-dot="'+k+'"></i>').join('')+'</div>':'')
 desk.querySelector('.dicons').after(el)
 const track=el.querySelector('.promotrack');let i=0,hover=false,timer
 const dots=()=>el.querySelectorAll('[data-dot]').forEach((d,k)=>d.classList.toggle('on',k===i%list.length))
 const go=(n,anim=true)=>{track.style.transition=anim?'':'none';i=n;track.style.transform='translateX('+(-i*100)+'%)';dots()}
 track.addEventListener('transitionend',()=>{if(i>=list.length)go(0,false);if(i<0)go(list.length-1,false)})
 const snap=n=>{go(n,false);void track.offsetWidth} // jump without animating, then let the next move animate
 const next=()=>{if(i>=list.length)snap(0);go(i+1)}
 const prev=()=>{if(i<=0)snap(list.length);go(i-1)}
 const tick=()=>{if(!el.isConnected){clearInterval(timer);ro.disconnect();removeEventListener('keydown',onKey);return}if(!reduced&&!hover&&!document.hidden&&list.length>1)next()}
 const restart=()=>{clearInterval(timer);timer=setInterval(tick,5000)} // manual moves get a full 5 s before the next auto move
 restart()
 const nav=f=>{f();restart()}
 el.addEventListener('pointerenter',()=>hover=true);el.addEventListener('pointerleave',()=>hover=false)
 // React on press, not on click: a click is lost if the pointer drifts off the arrow before release.
 el.addEventListener('pointerdown',e=>{if(e.button>0)return;const n=e.target.closest('.promonav');if(!n)return;e.preventDefault();e.stopPropagation();nav(n.classList.contains('next')?next:prev)})
 el.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();nav(next)}else if(e.key==='ArrowLeft'){e.preventDefault();nav(prev)}})
 const onKey=e=>{if(!el.isConnected){removeEventListener('keydown',onKey);return}if(!hover||e.target.closest?.('input,textarea')||el.contains(e.target))return;if(e.key==='ArrowRight')nav(next);else if(e.key==='ArrowLeft')nav(prev)}
 addEventListener('keydown',onKey)
 el.addEventListener('click',e=>{e.stopPropagation()
  const an=e.target.closest('.promonav');if(an){if(!e.detail)nav(an.classList.contains('next')?next:prev);return} // mouse handled on pointerdown; keyboard Enter/Space clicks with detail 0
  const d=e.target.closest('[data-dot]');if(d)return nav(()=>go(+d.dataset.dot))
  const s=e.target.closest('[data-promo]');if(s)newGamePop(list[+s.dataset.promo].ng)})
 // Size: fill the space right of the icons (4:3), centred, but never further left than ~11% from the right edge (My Skill has one narrow icon column); hidden on narrow or portrait screens.
 const fit=()=>{const ic=desk.querySelector('.dicons');if(!ic)return
  const W=desk.clientWidth,H=desk.clientHeight,dr=desk.getBoundingClientRect(),x0=Math.max(0,...[...ic.children].map(c=>c.getBoundingClientRect().right-dr.left))+32,fw=W-x0-32,fh=H-64
  const w=Math.min(fw*.9,(fh-30)*4/3*.7,innerWidth*.3,560);el.hidden=!deskWide()||w<220
  if(el.hidden)return
  el.style.width=Math.round(w)+'px';el.style.left=Math.round(Math.max(x0+(fw-w)/2,W-w-W*.11))+'px';el.style.top=Math.round(Math.max(ic.offsetTop+12,(H-w*3/4-40)*.3))+'px'} // a little above centre
 const ro=new ResizeObserver(fit);ro.observe(desk);fit();dots()
}
// Phone: the banners once per visit, one after the other (no sliding), then gone.
let promoShown=false
function promoOnce(){
 if(promoShown||deskWide()||dlg.open)return
 const list=promoList(),desk=$('#desk');if(!list.length||!desk)return
 promoShown=true
 const el=document.createElement('div');el.className='promoonce';let k=0,t
 const show=()=>{if(k>=list.length||!el.isConnected){end();return}
  el.innerHTML='<div class="promocard"><button class="promox" aria-label="'+T('skip')+'">✕</button><button class="promoimg" aria-label="'+esc(list[k].game)+'">'+promoPic(L(list[k].img))+'</button>'
   +'<div class="promoprog">'+list.map((_,j)=>'<i class="'+(j<k?'done':j===k?'on':'')+'"></i>').join('')+'</div></div>'
  clearTimeout(t);t=setTimeout(()=>{k++;show()},3000)}
 const end=()=>{clearTimeout(t);el.remove()}
 el.addEventListener('click',e=>{e.stopPropagation()
  if(e.target.closest('.promox')){end();return}
  const im=e.target.closest('.promoimg');if(im){const n=list[k].ng;end();newGamePop(n);return}
  k++;show()})
 desk.append(el);show()
}
// Open the My Games desktop straight on one game's info window (room paintings, Projects, skill links).
// Every way into My Games goes through its loading screen; a specific game opens once loading is done.
let pendingGame=-1
function openGameDesk(i){
 pendingGame=gameIndex(i)
 show('gamedesk')
}
// Game window: banner at its own aspect ratio (only its width follows the window, never cropped or stretched),
// then a header (icon, name, tags, status, links), About, Key features, Screenshots and the Trailer.
// Data per game in config.js: banner, about, features[{icon,title,text}], links[{label,url}], url, gallery;
// a game listed in newGames also gets its trailer, release month and demo link from there.
// Link type from the URL: an .apk file, a store page (Google Play / App Store) or a web build.
const linkKind=u=>/\.apk(\?|#|$)/i.test(u)?'apk':/play\.google\.com|apps\.apple\.com|itunes\.apple\.com/i.test(u)?'store':'web'
const linkLabel=(u,k=linkKind(u))=>{return k==='web'?'🌐 '+T('visitWeb'):k==='apk'?'⬇ '+T('getApk'):/apple\.com/i.test(u)?T('getAppStore'):T('getPlay')}
const linkTag=k=>({web:'WEB',store:'STORE',apk:'APK'})[k]
const LK_ORDER={web:0,store:1,apk:2}
// Corner badges on a desktop icon, stacked at the top-right: NEW, then link types, then BLOCKCHAIN.
const deskBadges=v=>{const b=[...(v.isNew?['<b class="newb">'+T('isNew')+'</b>']:[]),...linkTypes(v).map(k=>'<b class="lkb '+k+'">'+linkTag(k)+'</b>'),...(v.blockchain?['<b class="lkb chain">BLOCKCHAIN</b>']:[])];return b.length?'<span class="gbadges">'+b.join('')+'</span>':''}
// All of a game's links (config links[] plus the legacy url field), typed and ordered web, store, apk.
const gameLinks=v=>[...(v.url?[{url:v.url}]:[]),...(v.links||[])].filter(x=>x&&x.url).map(x=>({...x,type:LK_ORDER[x.type]!==undefined?x.type:linkKind(x.url)})).sort((p,q)=>LK_ORDER[p.type]-LK_ORDER[q.type])
const linkTypes=v=>[...new Set(gameLinks(v).map(x=>x.type))]
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
function openGameWin(i){
 const v=cfg.games[i];if(!v)return
 const [cls,label]=statusLabel(v),ng=(cfg.newGames||[]).find(n=>n.game===v.name)||{}
 const banner=v.banner||'assets/games/banner/'+slug(v.name)+'.webp'
 const release=L(v.release||ng.release)
 const links=[...gameLinks(v).map((x,j)=>({label:x.label?L(x.label):linkLabel(x.url,x.type),url:x.url,main:!j})),...(ng.demoUrl?[{label:'▶ '+T('playDemo'),url:ng.demoUrl,main:1}]:[])]
 const linkHtml=links.length?links.map(x=>'<a class="btn '+(x.main?'gold ':'')+'gdlink" target="_blank" rel="noopener" href="'+esc(x.url)+'">'+esc(x.label)+'</a>').join(''):isSoon(v)?'<button class="btn gdlink soon" data-demosoon>▶ '+T('playDemo')+'<small>'+T('demoSoon')+'</small></button>':''
 const tags=[G(v.genre),...(v.stack||[]).filter(t=>t!==v.genre)].filter(Boolean),lks=linkTypes(v)
 const sec=(t,h)=>'<section class="gdsec"><h3>'+t+'</h3>'+h+'</section>'
 const about=L(v.about)||L(v.description)
 const body='<div class="ginfo gdetail">'
  +'<div class="gdhero" style="--hero:url(\''+esc(banner)+'\')"><figure class="gdbanner"><img src="'+esc(banner)+'" alt="'+esc(v.name)+'" width="832" height="466" decoding="async" onerror="this.parentNode.hidden=true"></figure>'
  +'<header class="gdhead">'+(v.icon?'<img class="gdicon" src="'+esc(v.icon)+'" alt="" draggable="false">':'')
  +'<div class="gdtitle"><h2>'+esc(v.name)+'</h2>'+(v.summary?'<p class="gdlead">'+esc(L(v.summary))+'</p>':'')
  +'<p class="gdtags">'+lks.map(k=>'<i class="chip lk '+k+'">'+linkTag(k)+'</i>').join('')+(v.blockchain?'<i class="chip lk chain">BLOCKCHAIN</i>':'')+tags.map(t=>'<i class="chip">'+esc(t)+'</i>').join('')+'<i class="status '+cls+'">'+label+'</i></p>'
  +(release&&isSoon(v)?'<p class="gdrel">'+T('expected')+' <b>'+esc(release)+'</b></p>':'')+'</div>'
  +(linkHtml?'<div class="gdlinks">'+linkHtml+'</div>':'')+'</header>'+'</div><div class="gdwrap">'
  +sec(T('aboutGame'),String(about).split(/\n\s*\n/).map(t=>'<p class="gdabout">'+esc(t)+'</p>').join(''))
  +sec(T('genreH'),'<p class="gdgenres">'+(v.genres?.length?v.genres.map(L):[G(v.genre)]).filter(Boolean).map(t=>'<i class="chip">'+esc(t)+'</i>').join('')+'</p>'
   +(v.platform||v.engine||v.year?'<dl class="gdmeta">'+(v.year?'<dt>'+T('yearH')+'</dt><dd>'+esc(v.year)+'</dd>':'')+(v.platform?'<dt>'+T('platformH')+'</dt><dd>'+esc(L(v.platform))+'</dd>':'')+(v.engine?'<dt>'+T('engineH')+'</dt><dd>'+esc(v.engine)+'</dd>':'')+'</dl>':''))
  +(v.features?.length?sec(T('features'),'<ul class="gdfeat">'+v.features.map(f=>'<li><i aria-hidden="true">'+esc(f.icon||'◆')+'</i><div><b>'+esc(L(f.title))+'</b><span>'+esc(L(f.text))+'</span></div></li>').join('')+'</ul>'):'')
  +(v.gallery?.length?sec(T('screenshots'),'<div class="gdshots">'+v.gallery.map((src,j)=>'<button data-gshot="'+i+'-'+j+'" aria-label="'+T('screenshotN',j+1)+'"><img src="'+esc(src)+'" alt="" loading="lazy" decoding="async" onload="this.parentNode.classList.toggle(\'land\',this.naturalWidth>this.naturalHeight)"></button>').join('')+'</div>'):'')
  +(ng.trailer||v.trailer?sec(T('trailer'),trailerHtml(v.trailer||ng.trailer,v.poster||ng.poster)):'')
  +'</div></div>'
 const w=openWin('g'+i,v.name,'<span class="wthumb'+(v.icon?' app':'')+'">'+gicon(v,false)+'</span>',body,'game',[.62,.9,600,420])
 const gd=w.el.querySelector('.gdetail');if(gd)gd.scrollTop=0
 const box=w.el.querySelector('.ngplayer');if(box&&!box.stopTrailer)wireTrailer(box)
 w.el.querySelector('[data-demosoon]')?.addEventListener('click',e=>demoSoonHint(e.currentTarget))
}
// Boot screen shown the first time a desktop opens in this tab (sessionStorage, like the intro).
function osBoot(title,key,steps,done,ico='folder'){
 // First time in this tab: 2 s. Every later time: a quicker 1 s boot.
 if(noBoot||reduced){done();return}
 let seen=false;try{seen=sessionStorage.getItem(key)==='1'}catch{}
 try{sessionStorage.setItem(key,'1')}catch{}
 const el=document.createElement('div');el.className='skboot';el.setAttribute('role','status');el.setAttribute('aria-label',T('isStarting',title))
 el.innerHTML='<div class="skcrt"><div class="skbody">'+icon(ico)+'<h2>'+esc(title)+'</h2><small>HHL-OS · BNA dev</small><div class="skbar">'+'<i></i>'.repeat(20)+'</div><p>&nbsp;</p></div></div>' // no skip: the boot always runs its full (short) length
 $('.screen').append(el);startupSound(seen)
 const bars=[...el.querySelectorAll('.skbar i')],p=el.querySelector('p'),dur=reduced?700:seen?750:1650,fade=reduced?0:seen?250:350,t0=performance.now()
 let over=false
 const finish=()=>{if(over)return;over=true;clearInterval(bootTimer);document.removeEventListener('keydown',onKey,true);el.classList.add('out');el.style.animationDuration=fade+'ms';setTimeout(()=>{el.remove();done()},fade)}
 const onKey=e=>{if(!el.isConnected){document.removeEventListener('keydown',onKey,true);return}if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation()}} // swallowed so they don't act on the page behind; they don't skip
 document.addEventListener('keydown',onKey,true)
 const tick=()=>{if(!el.isConnected){clearInterval(bootTimer);document.removeEventListener('keydown',onKey,true);return}
  const k=Math.min(1,(performance.now()-t0)/dur),n=Math.floor(k*20)
  bars.forEach((b,i)=>b.classList.toggle('on',i<n))
  const end=Math.min(steps.length,1+Math.floor(k*steps.length))
  p.textContent=steps.slice(Math.max(0,end-3),end).map(line=>'> '+line+'…').join('\n')
  if(k>=1)finish()}
 clearInterval(bootTimer);bootTimer=setInterval(tick,50);tick()
 el.tabIndex=-1;el.focus({preventScroll:true}) // keep keyboard focus off the desktop behind while it boots
}
// An original soft startup chime: rising 4-note arpeggio over a pad, with a short echo tail.
function startupSound(quick){
 if(quietFX())return
 try{
  ac??=new (window.AudioContext||window.webkitAudioContext)()
  if(ac.state==='suspended')ac.resume()
  soundFx('boot')
  const t=ac.currentTime+.05,out=ac.createGain(),echo=ac.createDelay(),fb=ac.createGain(),lp=ac.createBiquadFilter()
  out.gain.value=.9;echo.delayTime.value=.19;fb.gain.value=.32;lp.type='lowpass';lp.frequency.value=2400
  out.connect(effectsBus());out.connect(echo);echo.connect(lp);lp.connect(fb);fb.connect(echo);lp.connect(effectsBus())
  const note=(f,at,len,vol,type)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.03);g.gain.exponentialRampToValueAtTime(.0001,at+len)
   o.connect(g);g.connect(out);o.start(at);o.stop(at+len+.05)}
  ;const step=quick?.07:.13,len=quick?.7:1.1 // the quick boot plays the same chime, a little faster
  ;[349.23,440,523.25,698.46].forEach((f,i)=>{note(f,t+i*step,len,.045,'triangle');note(f*2,t+i*step,.5,.008,'sine')})
  ;[174.61,261.63,329.63].forEach(f=>note(f,t+step*2.3,quick?.9:1.4,.02,'sine'))
  setTimeout(()=>{try{out.disconnect();lp.disconnect()}catch{}},3500)
 }catch{}
}
// Power button (monitor frame, or the taskbar on phones): a short CRT switch-off, then back to the room.
function shutDown(){
 const sc=$('.screen')||$('#page');if(!sc||sc.classList.contains('crtoff'))return
 chime(300,.1,.03)
 if(reduced){show('home');return}
 sc.classList.add('crtoff');setTimeout(()=>{if(active!=='home')show('home')},320)
}
function toggleStart(flag=!startOpen){startOpen=flag;const m=$('#startMenu');if(!m)return;m.hidden=!flag;$('#startBtn').setAttribute('aria-expanded',String(flag));if(flag)m.querySelector('button').focus()}
function deskClick(e){
 const i=e.target.closest('.dicon,.file')
 if(i){$$('.dicon.sel,.file.sel').forEach(x=>x!==i&&x.classList.remove('sel'));openItem(i);return}
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.gshot){const [g,j]=b.dataset.gshot.split('-').map(Number);lastCard=g;showShot(j);return}
 const w=b.closest('.win')?.dataset.win;if(!w)return
 if('wmin'in b.dataset)minWin(w)
 else if('wmax'in b.dataset)toggleMax(w)
 else if('wx'in b.dataset)closeWin(w)
}
function openItem(i){
 i.classList.remove('sel');fx.label(i)
 if(i.querySelector('.newb')){
  const b=i.getBoundingClientRect()
  tapFx({clientX:b.left+b.width/2,clientY:b.top+b.height*.34},true)
 }
 if(i.dataset.dgame!==undefined)openGameWin(+i.dataset.dgame)
 else if(i.dataset.dfolder!==undefined)openFolderWin(+i.dataset.dfolder)
 else{const [f,j]=i.dataset.file.split('-').map(Number);openNote(f,j)}
}
const getWin=id=>wins.find(w=>w.id===id)
const topWin=()=>wins.filter(w=>!w.min).sort((a,b)=>b.z-a.z)[0]
function focusWin(id){
 const w=getWin(id);if(!w)return
 if(topWin()!==w||w.z<winZ)w.z=++winZ
 w.el.style.zIndex=w.z;syncWins()
}
function syncWins(){
 const t=topWin()
 wins.forEach(w=>w.el.classList.toggle('active',w===t))
 const bar=$('#tasks');if(!bar)return
 bar.innerHTML=wins.map(w=>'<button data-task="'+w.id+'" aria-pressed="'+(w===t)+'" class="'+(w.min?'min':'')+'" title="'+esc(w.title)+'">'+w.icon+'<span>'+esc(w.title)+'</span></button>').join('')
}
function openWin(id,title,iconHtml,body,kind,size){
 let w=getWin(id)
 if(w){restoreWin(w);return w}
 const desk=$('#desk'),D=desk.getBoundingClientRect(),narrow=D.width<640||D.height>D.width,n=wins.length%8
 const el=document.createElement('section')
 el.className='win w'+kind;el.dataset.win=id;el.setAttribute('role','dialog');el.setAttribute('aria-label',title)
 el.innerHTML='<div class="wbar">'+iconHtml+'<b>'+esc(title)+'</b><button data-wmin aria-label="'+T('minimize')+'"><i>▁</i></button><button data-wmax aria-label="'+T('maximize')+'"><i>▢</i></button><button data-wx aria-label="'+T('close')+'"><i>✕</i></button></div>'+body+'<i class="grip" aria-hidden="true"></i>'
 let ww,hh,x,y
 if(narrow&&kind==='game'&&$('.gamedesk')){
  // Phone My Games: a game opens like an app sheet over the home screen (the grid keeps its scroll position underneath).
  ww=D.width-8;hh=D.height-8;el.classList.add('appsheet')
  el.style.cssText='left:4px;top:4px;width:'+ww+'px;height:'+hh+'px';desk.append(el)
 }else if(narrow){
  // Portrait: keep the folder icons visible; windows sit below them and stay compact.
  const note=kind!=='folder',k=n%4,top=$('.dicons').offsetHeight+4,maxH=Math.round(kind==='game'?Math.min(D.height-6,Math.max(D.height*.55,D.height-top-6)):D.height*(note?.55:.5))
  ww=Math.round(D.width*(note?.92:.9));x=Math.round((D.width-ww)/2)+k*6-9
  el.style.cssText='left:'+x+'px;top:0;width:'+ww+'px;max-height:'+maxH+'px;height:'+(note?maxH+'px':'auto')
  desk.append(el);hh=el.offsetHeight;y=Math.max(0,Math.min(top+k*12,D.height-hh-6));el.style.top=y+'px'
 }else{ww=Math.min(Math.max(size[0]*D.width,size[2]),D.width-16);hh=Math.min(Math.max(size[1]*D.height,size[3]),D.height-16);const left=Math.min(D.width*.3,$('.dicons').offsetWidth+16);x=left+n*24;y=12+n*24
  // Game windows keep one shape (WIN_RATIO): the largest size that fits the asked share of the desk.
  if(kind==='game'){el.dataset.ratio=WIN_RATIO;ww=Math.min(size[0]*D.width,(D.height-16)*size[1]*WIN_RATIO,D.width-16);hh=ww/WIN_RATIO;x=Math.max(8,Math.min(x,(D.width-ww)/2+n*24));y=Math.max(6,Math.min(y,(D.height-hh)/2))}
  if(x+ww>D.width)x=Math.max(0,D.width-ww-8);if(y+hh>D.height)y=Math.max(0,D.height-hh-4)
  el.style.cssText='left:'+x+'px;top:'+y+'px;width:'+ww+'px;height:'+hh+'px';desk.append(el)}
 w={id,el,title,icon:iconHtml,min:false,z:++winZ};wins.push(w);el.style.zIndex=w.z
 const attr={g:'dgame',f:'dfolder',s:'file'}[id[0]]
 w.origin=desk.querySelector('[data-'+attr+'="'+id.slice(1)+'"]')
 syncWins()
 if(!langRerender){w.motion=fx.fly(el,w.origin,true);soundFx('open')}
 return w
}
function closeWin(id){
 const w=getWin(id);if(!w)return
 w.el.querySelector('.ngplayer')?.stopTrailer?.()
 w.motion?.cancel();w.el.inert=true
 wins=wins.filter(v=>v!==w);syncWins()
 if(w.min)w.el.remove()
 else fx.fly(w.el,w.origin,false,()=>w.el.remove())
 soundFx('close')
 const target=topWin()?.el.querySelector('.wbar button')||(w.origin?.isConnected?w.origin:$('.dicon'))
 target?.focus({preventScroll:true})
}
function minWin(id){
 const w=getWin(id);if(!w||w.min)return
 w.motion?.cancel();w.min=true;w.el.inert=true;syncWins()
 w.el.querySelector('.ngplayer video')?.pause()
 w.motion=fx.fly(w.el,$('[data-task="'+id+'"]'),false,()=>{if(w.min)w.el.hidden=true})
 chime(500,.05)
}
function restoreWin(w){
 const minimized=w.min
 w.min=false;w.el.hidden=false;w.el.inert=false;focusWin(w.id)
 if(minimized){w.motion?.cancel();w.motion=fx.fly(w.el,$('[data-task="'+w.id+'"]'),true)}
 chime(620,.05)
}
const WIN_RATIO=1.6 // 16:10
// Maximize fills the whole desk; only dragging the corner keeps a game window at 16:10.
function toggleMax(id){const w=getWin(id);if(w){w.el.classList.toggle('max');focusWin(id)}}
function openFolderWin(i,focus=true){
 const [k,lbl,items]=cfg.skills[i],label=L(lbl)
 const body='<div class="addr"><span>'+T('address')+'</span><b>'+esc(T('skillPath')+label)+'</b></div><div class="files" role="list">'+items.map((s,j)=>'<button class="file" role="listitem" data-file="'+i+'-'+j+'" title="'+esc(fileName(s))+'">'+(skillIcon(s)?skillImg(s,'skimg'):'<i style="--tone:'+TONES[j%4]+'">'+esc(s.glyph||s.name.slice(0,2))+'</i>')+'<span>'+esc(fileName(s))+'</span></button>').join('')+'</div><div class="status"><span>'+T(items.length>1?'itemsN':'items1',items.length)+'</span><span>'+T('clickOpen')+'</span></div>'
 const w=openWin('f'+i,label,icon(k),body,'folder',[.5,.6,520,360])
 if(focus)w.el.querySelector('.file')?.focus({preventScroll:true})
}
function openNote(f,j){
 const s=cfg.skills[f][2][j],lines=L(s.text).map(esc)
 const body='<div class="paper" tabindex="0" aria-label="'+esc(fileName(s))+'"><pre>'+lines.join('\n')+'</pre></div><div class="status"><span>'+T('lnCol')+'</span><span>UTF-8</span></div>'
 const w=openWin('s'+f+'-'+j,fileName(s)+' — '+T('notepad'),skillImg(s,'wico')||'<i class="noteico" aria-hidden="true"></i>',body,'note',[.42,.7,480,360])
 w.el.querySelector('.paper').focus({preventScroll:true})
}
function dragStart(e){
 const grip=e.target.closest('.grip')
 if(grip&&e.button<=0){const el=grip.closest('.win');if(el.classList.contains('max'))return;el.style.maxHeight=''
  const D=$('#desk').getBoundingClientRect(),sx=e.clientX,sy=e.clientY,ow=el.offsetWidth,oh=el.offsetHeight
  try{grip.setPointerCapture(e.pointerId)}catch{};e.preventDefault()
  const r=+el.dataset.ratio
  const mv=r?ev=>{const d=Math.abs(ev.clientX-sx)>Math.abs(ev.clientY-sy)*r?ev.clientX-sx:(ev.clientY-sy)*r
    const w=Math.max(Math.min(ow+d,D.width-el.offsetLeft,(D.height-el.offsetTop)*r),Math.min(560,D.width-el.offsetLeft));el.style.width=w+'px';el.style.height=w/r+'px'}
   :ev=>{el.style.width=Math.min(Math.max(ow+ev.clientX-sx,320),D.width-el.offsetLeft)+'px';el.style.height=Math.min(Math.max(oh+ev.clientY-sy,220),D.height-el.offsetTop)+'px'}
  const up=()=>{grip.removeEventListener('pointermove',mv);grip.removeEventListener('pointerup',up);grip.removeEventListener('pointercancel',up)}
  grip.addEventListener('pointermove',mv);grip.addEventListener('pointerup',up);grip.addEventListener('pointercancel',up);return}
 const bar=e.target.closest('.wbar');if(!bar||e.target.closest('button')||e.button>0)return
 const el=bar.closest('.win');if(el.classList.contains('max'))return
 const desk=$('#desk'),D=desk.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,ox=el.offsetLeft,oy=el.offsetTop,bh=bar.offsetHeight
 try{bar.setPointerCapture(e.pointerId)}catch{};el.classList.add('dragging');e.preventDefault()
 const move=ev=>{let x=ox+ev.clientX-sx,y=oy+ev.clientY-sy
  x=Math.min(Math.max(x,80-el.offsetWidth),D.width-80);y=Math.min(Math.max(y,0),D.height-bh)
  el.style.left=x+'px';el.style.top=y+'px'}
 const up=()=>{el.classList.remove('dragging');bar.removeEventListener('pointermove',move);bar.removeEventListener('pointerup',up);bar.removeEventListener('pointercancel',up)}
 bar.addEventListener('pointermove',move);bar.addEventListener('pointerup',up);bar.addEventListener('pointercancel',up)
}
// The About page. The private build (tools/build-private.mjs) cuts everything between the two markers.
//#about-start
// "Hoang Huy Le (BNA dev)" -> ["Hoang Huy Le","BNA dev"]
const nameParts=()=>{const m=String(cfg.name).match(/^(.*?)\s*(?:\((.*)\))?$/);return [m[1],m[2]||'']}
let sheetOrder=[0,1,2]
function about(){
 const [short,tag]=nameParts()
 const sheets=[
  [T('aboutMe'),'<h2>'+esc(short)+'</h2><h3>'+esc(L(cfg.headline||cfg.title))+'</h3>'+(cfg.stackLine?'<p class="stackline">'+esc(L(cfg.stackLine))+'</p>':'')+(L(cfg.lead)?'<p class="lead">'+esc(L(cfg.lead))+'</p>':'')+'<h4>'+T('summaryH')+'</h4><p>'+esc(L(cfg.bio))+'</p>'+(L(cfg.strengths)?.length?'<h4>'+T('strengthsH')+'</h4><ul class="jobpts">'+L(cfg.strengths).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+(L(cfg.goals)?.length?'<h4>'+T('goalsH')+'</h4><ul class="jobpts">'+L(cfg.goals).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+''],
  [T('experience'),'<ol class="jobs">'+(cfg.experience||[]).map(x=>'<li><small>'+esc(L(x.period))+'</small><h3>'+esc(L(x.role))+'</h3><b>'+esc(L(x.company))+'</b>'+(x.description?'<p>'+esc(L(x.description))+'</p>':'')+(x.groups||[]).map(g=>(L(g.title)?'<h4>'+esc(L(g.title))+'</h4>':'')+'<ul class="jobpts">'+L(g.items).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>').join('')+'</li>').join('')+'</ol>'],
  [T('education'),'<ol class="jobs">'+(cfg.education||[]).map(x=>'<li><small>'+esc(L(x.years))+'</small><h3>'+esc(L(x.degree))+'</h3><b>'+esc(L(x.school))+'</b>'+(x.note?'<p>'+esc(L(x.note))+'</p>':'')+'</li>').join('')+'</ol>']
 ]
const infoCard=cfg.privateMode?'<ul class="infocard"><li>◆ '+esc(L(cfg.headline||cfg.title))+'</li>'+(cfg.stackLine?'<li>◆ '+esc(L(cfg.stackLine))+'</li>':'')+'</ul>':contactCard()
 sheetOrder=[0,1,2]
 dlg.classList.add('aboutpop')
 modal('<div class="pinboard"><h2 class="vh">'+T('aboutMe')+'</h2><div class="board"><figure class="polaroid"><img class="portrait" src="assets/about/portrait.webp" alt="'+esc(T('portraitAlt',short))+'" draggable="false"><figcaption>'+esc(short)+'</figcaption></figure><div class="pile"><div class="tabs" role="tablist" aria-label="'+T('aboutSections')+'">'+sheets.map(([t],i)=>'<button role="tab" id="tab'+i+'" aria-controls="sheet'+i+'" data-sheet="'+i+'" style="--n:'+i+'">'+t+'</button>').join('')+'</div>'+sheets.map(([t,html],i)=>'<article class="sheet" id="sheet'+i+'" role="tabpanel" aria-labelledby="tab'+i+'" data-sheet="'+i+'" style="--n:'+i+'"><div class="body">'+html+'</div></article>').join('')+'</div><div class="actions">'+infoCard+'<div class="btnrow">'+(cfg.privateMode?'<button class="btn" data-go="gamedesk">'+T('pt:arcade')+'</button><button class="btn" data-go="skills">'+T('pt:codeScreen')+'</button>':'<button class="btn" data-go="contact">'+T('contactMe')+'</button>')+cvButton()+'</div></div></div></div>')
 layoutSheets()
}
// Bring sheet i to the front of the pile; the others keep their relative order behind it.
function frontSheet(i,focus){
 if(sheetOrder[0]===i)return
 sheetOrder=[i,...sheetOrder.filter(j=>j!==i)]
 layoutSheets(i)
 chime(620,.09)
 if(focus)$('#tab'+i).focus()
}
function layoutSheets(lifted){
 sheetOrder.forEach((s,pos)=>{
  const el=$('#sheet'+s),tab=$('#tab'+s)
  el.dataset.pos=pos;tab.dataset.pos=pos
  tab.setAttribute('aria-selected',pos===0);tab.tabIndex=pos===0?0:-1
  el.inert=pos!==0;el.querySelector('.body').scrollTop=pos===0?el.querySelector('.body').scrollTop:0
 })
 if(lifted!==undefined){const el=$('#sheet'+lifted);el.classList.remove('lift');void el.offsetWidth;el.classList.add('lift')}
}
function printProfile(){
 let doc=document.createElement('section');doc.id='printable'
 doc.innerHTML='<h1>'+esc(cfg.name)+'</h1><h3>'+esc(L(cfg.title))+' · '+esc(L(cfg.location))+'</h3><p>'+esc(cfg.contactEmail||'')+'</p><p>'+esc(L(cfg.bio))+'</p><h2>Projects</h2>'+cfg.games.map(v=>'<h3>'+esc(v.name)+'</h3><p>'+esc(L(v.description))+'</p>').join('')+'<h2>Skills</h2>'+cfg.skills.map(([,title,items])=>'<p><strong>'+esc(L(title))+'</strong> · '+items.map(i=>esc(L(i.name))).join(', ')+'</p>').join('')
 document.body.append(doc);window.print();doc.remove()
}
//#about-end
// Contact popup: the five ways to reach me, each with a link and a Copy button.
// The private build (tools/build-private.mjs) cuts everything between the two markers.
//#contact-start
function contactCard(){return '<ul class="infocard"><li>◆ '+esc(L(cfg.location))+'</li>'+(cfg.aboutEmail?'<li>◆ '+T('email')+': <a href="mailto:'+esc(cfg.aboutEmail)+'">'+esc(cfg.aboutEmail)+'</a></li>':'')+(cfg.phone?'<li>◆ '+T('phone')+': <a href="tel:+84'+esc(cfg.phone.replace(/\D/g,'').replace(/^0/,''))+'">'+esc(cfg.phone)+'</a></li>':'')+(cfg.born?'<li>◆ '+T('born')+': '+esc(cfg.born)+'</li>':'')+'</ul>'}
function cvButton(){return (cfg.cv?'<a class="btn cvbtn" href="'+esc(cfg.cv)+'" target="_blank" rel="noopener" download="Le-Hoang-Huy-Game-Developer-CV.pdf">⬇ '+T('downloadCv')+'</a>':'')}
function contactLinks(){
 const phone=cfg.contactPhone||''
 const rows=[
  ['email',T('email'),cfg.contactEmail&&'mailto:'+cfg.contactEmail,cfg.contactEmail,cfg.contactEmail],
  ['website',T('website'),cfg.website,cfg.website?cfg.website.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''):'',cfg.website],
  ['facebook','Facebook',cfg.facebookUrl,cfg.facebookUrl?cfg.facebookUrl.replace(/^https?:\/\/(www\.)?/,''):'',cfg.facebookUrl],
  ['telegram','Telegram',cfg.telegram&&'https://t.me/'+cfg.telegram,cfg.telegram&&'@'+cfg.telegram,cfg.telegram&&'@'+cfg.telegram],
  ['whatsapp','WhatsApp',cfg.whatsapp&&'https://wa.me/'+cfg.whatsapp,phone,cfg.whatsapp&&'+'+cfg.whatsapp],
  ['zalo','Zalo',cfg.zalo&&'https://zalo.me/'+cfg.zalo,phone,cfg.zalo]
 ]
 return '<ul class="clinks">'+rows.map(([k,label,href,shown,copy])=>'<li'+(href?'':' class="off"')+'><img src="assets/icons/contact-'+k+'.webp" alt="" aria-hidden="true" draggable="false"><span><small>'+esc(label)+'</small>'+(href?'<a href="'+esc(href)+'"'+(href.startsWith('http')?' target="_blank" rel="noopener"':'')+'>'+esc(shown)+'</a>':'<i>'+T('comingSoon')+'</i>')+'</span>'+(href?'<button type="button" data-ccopy="'+esc(copy)+'" aria-label="'+esc(T('copyX',label))+'">'+T('copy')+'</button>':'')+'</li>').join('')+'</ul>'
}
function contactPop(){
 dlg.classList.add('contactpop')
 modal('<div class="audiohead"><span class="letterFx" aria-hidden="true">'+icon('mail')+'<span>'+icon('mail')+'</span></span><h2>'+T('contact')+'</h2></div><div class="cbody"><p>'+T('letsMake')+' · '+esc(cfg.name)+'</p>'+contactLinks()+'</div>')
}
//#contact-end
const list=cfg.tracks
audio.volume=.25 // background music starts at 25% (no saved volume: every visit starts here)
// The first track is attached only once the room is up, so it doesn't compete with the room's pictures.
const musicSrc=()=>{if(list.length&&!audio.getAttribute('src'))audio.src=list[track].src}
const fmt=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00'
// Audio player: a popup over whatever is on screen (room or desktop). Music keeps playing when it closes.
// The popup's Mute and volume touch only the music; effects keep their own level. The room speaker mutes everything.
let musicMuted=false
function musicMute(flag=!musicMuted){musicMuted=flag;audio.muted=muted||musicMuted;updatePlayer()}
function radio(){
 dlg.classList.add('audiopop')
 modal('<div class="audiohead">'+icon('tape')+'<h2>'+T('audioTitle')+'</h2><button data-mute></button></div><div class="deck"><div class="turntable"><div class="playerDisc">'+icon('vinyl')+'<i></i></div><div class="levelsFx" aria-hidden="true">'+'<i></i>'.repeat(8)+'</div><h2 id="song"></h2><p id="artist"></p><div class="timeline"><span id="elapsed"></span><input aria-label="'+T('seek')+'" type="range" id="seek" min="0" max="1000"><span id="duration"></span></div><div class="transport"><button aria-label="'+T('previous')+'" data-track="-1">◀◀</button><button class="btn gold" id="play"></button><button aria-label="'+T('next')+'" data-track="1">▶▶</button></div></div><div class="playlist"><div>'+icon('tape')+'<h2>'+T('playlist')+'</h2><span>'+String(list.length).padStart(2,'0')+'</span></div><div id="tracks">'+list.map((entry,i)=>'<button data-index="'+i+'"><b>'+String(i+1).padStart(2,'0')+'</b><span>'+(entry.lang?'<em lang="'+esc(entry.lang)+'">'+esc(entry.name)+'</em>':esc(entry.name))+'<small>'+esc(entry.artist)+'</small></span><i>▶</i></button>').join('')+'</div><label>'+T('volume')+' <input aria-label="'+T('volume')+'" id="volume" type="range" min="0" max="100" value="'+Math.round(audio.volume*100)+'"></label></div></div>')
 $('#volume').oninput=e=>{audio.volume=e.target.value/100;if(musicMuted)musicMute(false)}
 $('#seek').oninput=e=>{if(isFinite(audio.duration))audio.currentTime=e.target.value*audio.duration/1000}
 $('#play').onclick=togglePlay
 updatePlayer()
}
function updateTime(){
 if(!dlg.classList.contains('audiopop'))return
 $('#elapsed').textContent=fmt(audio.currentTime);$('#duration').textContent=fmt(audio.duration)
 $('#seek').value=audio.duration?1000*audio.currentTime/audio.duration:0
}
function updatePlayer(){
 if(!dlg.classList.contains('audiopop'))return
 $('#song').textContent=list[track]?.name||T('emptyPlaylist');$('#song').lang=list[track]?.lang||'';$('#artist').textContent=list[track]?.artist||''
 $('[data-mute]').textContent=musicMuted?T('unmuteMusic'):T('muteMusic')
 $('.playerDisc').classList.toggle('playing',!audio.paused)
 $('#play').textContent=audio.paused?T('playBtn'):T('pauseBtn')
 $$('#tracks button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===track);b.querySelector('i').textContent=i===track&&!audio.paused?'Ⅱ':'▶'})
 updateTime()
}
async function startTrack(i){
 if(!list.length)return
 i=(i+list.length)%list.length
 if(track!==i||audio.error||!audio.getAttribute('src')){track=i;audio.src=list[i].src}
 if(musicMuted)musicMute(false)
 try{await audio.play()}catch(e){if(e.name!=='AbortError')notify(T('playFail'))}
 updatePlayer()
}
function togglePlay(){if(audio.paused)startTrack(track);else audio.pause()}
audio.onloadedmetadata=audio.ontimeupdate=updateTime;audio.onplay=audio.onpause=updatePlayer;audio.onended=()=>startTrack(track+1)
document.addEventListener('click',e=>{
 let b=e.target.closest('button,a');if(!b)return
 let d=b.dataset
 if('off'in d){shutDown();return}
 if('go'in d)show(d.go)
 if('close'in d)closeModal()
 if('project'in d){const i=+d.project;if(dlg.open)closeModal(true);openGameDesk(i)}
 if('shotstep'in d)showShot(shotIndex+Number(d.shotstep))
 if('lbclose'in d)hideShot()
 if('print'in d)printProfile()
 if('track'in d)startTrack(track+Number(d.track))
 if('index'in d){if(track===Number(d.index))togglePlay();else startTrack(+d.index)}
 if('mute'in d)musicMute()
 if('lang'in d){setLang(LANG==='vi'?'en':'vi');chime(620,.06)}
 if('ccopy'in d){const v=d.ccopy,done=ok=>{if(ok)fx.copied(b);b.textContent=ok?T('copied'):T('copy');setTimeout(()=>{if(b.isConnected)b.textContent=T('copy')},1400)};navigator.clipboard?.writeText(v).then(()=>done(true),()=>done(false))??done(false)}
})
document.addEventListener('click',e=>{const s=e.target.closest?.('.pile [data-sheet]');if(s)frontSheet(+s.dataset.sheet)})
document.addEventListener('keydown',e=>{
 const lb=openShot()
 if(lb){if(e.key==='Escape'){e.preventDefault();hideShot()}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showShot(shotIndex+(e.key==='ArrowRight'?1:-1))}return}
 if(dlg.open){if(dlg.classList.contains('audiopop')&&e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();togglePlay()}return}
 if(e.key==='Escape'){
 if(!map.hidden)toggleMenu(false)
 else if($('#desk')&&(startOpen||topWin()))startOpen?toggleStart(false):closeWin(topWin().id)
 else if(active!=='home')show('home')
 }else if(dlg.classList.contains('aboutpop')&&e.target.closest?.('[role=tab]')&&['ArrowLeft','ArrowRight'].includes(e.key)){
 e.preventDefault();const n=3,cur=+e.target.dataset.sheet;frontSheet((cur+(e.key==='ArrowRight'?1:n-1))%n,true)
 }
})
// Autoplay music: try on load; if the browser blocks it, start on the first user gesture.
// A visitor who turns music off (speaker, Mute or Pause) is remembered and not auto-started again.
// v2: the old key could hold a false "off" saved by the trailer pausing the music, so every visitor starts fresh once.
const OFF_KEY='room.musicOff.v2';try{localStorage.removeItem('room.musicOff')}catch{}
const musicOff=()=>{try{return localStorage.getItem(OFF_KEY)==='1'}catch{return false}}
function rememberMusic(off){try{off?localStorage.setItem(OFF_KEY,'1'):localStorage.removeItem(OFF_KEY)}catch{}}
audio.addEventListener('play',()=>{if(!muted)rememberMusic(false)})
audio.addEventListener('pause',()=>{if(!audio.ended&&!autoStarting&&!musicHold)rememberMusic(true)}) // a trailer pausing the music is not the visitor turning it off
let autoStarting=false
$('#sound').addEventListener('click',()=>rememberMusic(muted))
document.addEventListener('click',e=>{if(e.target.closest('[data-mute]'))rememberMusic(musicMuted)})
const gestures=['pointerdown','pointerup','touchend','keydown']
function stopWaiting(){gestures.forEach(t=>document.removeEventListener(t,onGesture,true))}
async function autoStart(){
 if(!list.length||musicOff()||muted||!audio.paused)return stopWaiting(),true
 if(!ready)return false
 musicSrc()
 try{autoStarting=true;await audio.play();stopWaiting();updatePlayer();return true}
 catch{return false}
 finally{autoStarting=false}
}
function onGesture(e){
 // Controls that already handle music themselves keep their own behaviour.
 if(e.target.closest?.('#sound,[data-mute],#play,[data-index],[data-track],#volume'))return stopWaiting()
 autoStart()
}
gestures.forEach(t=>document.addEventListener(t,onGesture,true))
;(function first(){ready?autoStart():setTimeout(first,300)})()
// Intro overlay (index.html #intro): plays in full (~4 s) on every visit and reload; it cannot be skipped.
;(()=>{
 const intro=document.getElementById('intro');if(!intro)return
 let done=false,leaving=false
 const t0=performance.now(),MIN=reduced?3400:4000,bar=intro.querySelector('.introLoad')
 const finish=()=>{if(done)return;done=true;intro.remove();document.removeEventListener('keydown',onKey,true)}
 function onKey(e){if(e.key==='Tab'||e.key==='Enter'||e.key===' '||e.key==='Escape')e.preventDefault();e.stopPropagation()} // keys do nothing until the room shows
 const leave=()=>{if(leaving)return;leaving=true;intro.classList.add('out')
  intro.addEventListener('animationend',e=>{if(e.target===intro)finish()});setTimeout(finish,900)}
 // The intro plays its 4 s, then waits (with a loading bar) until the room has drawn; on a slow line a reload button shows after 25 s.
 ;(function check(){
  if(leaving)return
  const t=performance.now()-t0
  try{if(bar){const imgs=Object.values(bank),n=imgs.length||1,ok=imgs.filter(i=>i.complete&&i.naturalWidth).length
   bar.style.setProperty('--p',Math.max(8,Math.round((ready?1:ok/(n+1))*100))+'%');if(t>25000)bar.classList.add('slow')}}catch{}
  if(t>=MIN&&ready&&document.visibilityState==='visible')leave();else setTimeout(check,200)
 })()
 document.addEventListener('keydown',onKey,true)
})()

// Mouse hover moves the console cursor (no focus steal, no scroll).

// "New game" popup: icon, name, release month, one screenshot on the left; the trailer on the right.
// The trailer only plays when clicked (with sound); the room music pauses meanwhile and comes back after.
let musicHold=false,musicHeldOff=false
audio.addEventListener('play',()=>{if(musicHold){musicHeldOff=true;audio.pause()}})
// Trailer player (new-game popup and game windows): big ▶ first, then seek, time, pop-up volume, full screen.
function trailerHtml(src,poster){
 return '<div class="ngplayer"><video preload="none" playsinline'+(poster?' poster="'+esc(poster)+'"':'')+' src="'+esc(src)+'"></video>'
  +'<button class="ngbig" aria-label="'+T('playTrailer')+'"><i>▶</i><span>'+T('watchTrailer')+'</span></button><button class="ngunmute">🔊 '+T('unmuteTrailer')+'</button>'
  +'<div class="ngctl"><button class="ngpp" aria-label="'+T('playV')+'">▶</button><input class="ngseek" type="range" min="0" max="1000" value="0" aria-label="'+T('seek')+'">'
  +'<span class="ngtime">0:00</span><span class="ngvolwrap"><span class="ngvolpop"><input class="ngvol" type="range" min="0" max="100" value="25" aria-label="'+T('trailerVol')+'"></span><button class="ngmute" aria-label="'+T('muteV')+'">🔉</button></span><button class="ngfs" aria-label="'+T('fullScreen')+'">⛶</button></div></div>'
}
// Wires one player. Background music stays off from its first ▶ until box.stopTrailer() (popup closed, window closed,
// desktop left), also if the room's autoplay tries to start it meanwhile.
function wireTrailer(box){
 if(box.closest('.ngvid'))box.insertAdjacentHTML('beforeend','<span class="marqueeFx" aria-hidden="true"><i></i><i></i><i></i><i></i></span>')
 const vid=box.querySelector('video'),pp=box.querySelector('.ngpp'),seek=box.querySelector('.ngseek'),time=box.querySelector('.ngtime'),mute=box.querySelector('.ngmute'),vol=box.querySelector('.ngvol')
 let musicWas=false,seeking=false,held=false
 const sync=()=>{box.classList.toggle('playing',!vid.paused);pp.textContent=vid.paused?'▶':'Ⅱ';pp.ariaLabel=vid.paused?T('playV'):T('pauseV')
  if(!seeking&&vid.duration)seek.value=Math.round(vid.currentTime/vid.duration*1000);time.textContent=fmt(vid.currentTime)+' / '+fmt(vid.duration)
  const lv=vid.muted?0:vid.volume;mute.textContent=lv===0?'🔇':lv<.5?'🔉':'🔊';mute.ariaLabel=vid.muted?T('unmuteV'):T('muteV');if(!vid.muted)vol.value=Math.round(vid.volume*100)}
 const hold=()=>{if(!held){held=true;musicHold=true;if(!audio.paused){musicWas=true;audio.pause()}}} // the trailer's sound replaces the music until the popup closes
 const play=()=>{box.classList.add('started');hold();vid.play().catch(()=>{})}
 // Auto-play when the popup opens: with sound at 25% if the browser allows it (the visitor has clicked something),
 // else muted with an "Unmute" button; while muted the music is left alone. Nothing about this is stored.
 const unmute=()=>{if(!box.classList.contains('autoMuted'))return false;box.classList.remove('autoMuted');vid.volume=.25;vid.muted=false;hold();if(vid.paused)vid.play().catch(()=>{});sync();return true}
 box.autoplay=()=>{
  vid.addEventListener('playing',()=>box.classList.add('started'),{once:true}) // poster and big ▶ stay until the first frame
  vid.muted=false;vid.volume=.25
  vid.play().then(hold,()=>{if(!vid.isConnected)return;vid.muted=true;box.classList.add('autoMuted');vid.play().catch(()=>{box.classList.remove('autoMuted');vid.muted=false})})}
 box.querySelector('.ngunmute').onclick=e=>{e.stopPropagation();unmute()}
 // While auto-muted, the first click on the player (or on empty space in the popup) turns the sound on instead of pausing.
 dlg.addEventListener('click',e=>{if(!box.classList.contains('autoMuted')||!box.isConnected)return
  if(box.contains(e.target)){e.stopPropagation();e.preventDefault();unmute()}else if(!e.target.closest('a,button,input'))unmute()},true)
 box.querySelector('.ngbig').onclick=play
 pp.onclick=()=>vid.paused?play():vid.pause()
 vid.onclick=()=>vid.paused?play():vid.pause()
 // Trailer starts at 25% volume; the slider sets it, the speaker toggles mute.
 // Volume pops up above the speaker: on hover (mouse), or on the first tap (touch); tapping the speaker again mutes.
 const wrap=box.querySelector('.ngvolwrap');let touchTap=false
 mute.onpointerdown=e=>{touchTap=e.pointerType!=='mouse'}
 mute.onclick=()=>{
  if(touchTap&&!vol.hidden&&!wrap.classList.contains('open')){wrap.classList.add('open');return}
  if(vid.muted&&vid.volume===0)vid.volume=.25;vid.muted=!vid.muted;sync()}
 box.addEventListener('pointerdown',e=>{if(!wrap.contains(e.target))wrap.classList.remove('open')})
 wrap.addEventListener('wheel',e=>{if(vol.hidden)return;e.preventDefault();vol.value=Math.max(0,Math.min(100,+vol.value-Math.sign(e.deltaY)*5));vol.oninput()},{passive:false})
 vol.oninput=()=>{vid.volume=vol.value/100;vid.muted=vol.value==0;sync()}
 // iOS ignores video.volume (hardware buttons only): hide the slider there.
 vid.volume=.24;if(vid.volume!==.24)vol.hidden=true;vid.volume=.25
 seek.oninput=()=>{seeking=true;if(vid.duration)vid.currentTime=seek.value/1000*vid.duration}
 seek.onchange=()=>{seeking=false}
 box.querySelector('.ngfs').onclick=()=>{
  if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  if(box.requestFullscreen)box.requestFullscreen().catch(()=>vid.webkitEnterFullscreen?.())
  else if(box.webkitRequestFullscreen)box.webkitRequestFullscreen()
  else vid.webkitEnterFullscreen?.()
  if(vid.paused)play()
 }
 for(const e of ['play','pause','ended','timeupdate','loadedmetadata','volumechange'])vid.addEventListener(e,sync)
 vid.addEventListener('ended',()=>{box.classList.remove('started');vid.currentTime=0})
 box.stopTrailer=()=>{if(document.fullscreenElement===box)document.exitFullscreen?.().catch(()=>{});vid.pause();vid.removeAttribute('src');vid.load();refreshFX()
  if(held){held=false;musicHold=false;if(musicWas||musicHeldOff){musicHeldOff=false;musicWas=false;audio.play().catch(()=>{})}}}
}
// "Play Demo" with no link yet: a hint right below the button (a toast would sit under a modal).
function demoSoonHint(b){soundFx('error');let h=b.nextElementSibling;if(!h?.classList.contains('demohint')){h=document.createElement('p');h.className='demohint';h.setAttribute('role','status');b.after(h)}h.textContent=T('demoHint')}
function newGamePop(n){
 lastNg=n
 const v=cfg.games.find(x=>x.name===n.game);if(!v)return
 // Main button: the demo link, else the game's own first link (APK download or website), else "demo coming soon".
 const gl=gameLinks(v)[0],play=n.demoUrl||gl?.url
 const playLbl=n.demoUrl?'<i>▶</i> '+T('playDemo'):gl?.type==='apk'?'<i>⬇</i> '+T('getApk'):gl?.type==='web'?'<i>🌐</i> '+T('visitWeb'):esc(gl?linkLabel(gl.url,gl.type):'')
 if(dlg.open)closeModal(true)
 toggleMenu(false)
 dlg.classList.add('newgame')
 modal('<div class="nghead"><h2>'+T('spotlight')+'</h2></div><div class="ngbody">'
  +'<div class="nginfo"><div class="ngtitle"><img class="ngicon" src="'+esc(v.icon||'')+'" alt="" draggable="false"><div><h3>'+esc(v.name)+'</h3>'
  +'<p class="ngrel">'+T('expected')+' <b>'+esc(L(n.release)||T('tba'))+'</b></p><p class="nggenre">'+esc(G(v.genre||''))+'</p></div></div>'
  +'<p class="ngdesc">'+esc(L(v.description||v.summary||''))+'</p>'
  +(play?'<a class="btn ngdemo" href="'+esc(play)+'" target="_blank" rel="noopener">'+playLbl+'</a>':'<button class="btn ngdemo soon" data-demosoon><i>▶</i> '+T('playDemo')+'<small>'+T('demoSoon')+'</small></button>')+'<button class="btn ngdemo nginfo2" data-nginfo><i>ℹ</i> '+T('gameInfo')+'</button></div>'
  +'<div class="ngvid">'+trailerHtml(n.trailer,n.poster)+'<p class="ngcap">'+T('officialTrailer')+'</p></div></div>')
 const box=dlg.querySelector('.ngplayer');wireTrailer(box);box.autoplay()
 dlg.querySelector('[data-demosoon]')?.addEventListener('click',e=>demoSoonHint(e.currentTarget))
 // Game info: straight to this game's window in My Games (through its loading screen when coming from the room).
 dlg.querySelector('[data-nginfo]')?.addEventListener('click',()=>{const i=cfg.games.indexOf(v);closeModal(true);if(active==='gamedesk'&&$('#desk'))openGameWin(i);else openGameDesk(i)})
 dlg.onclosemodal=()=>box.stopTrailer()
 chime(535)
}
// Ad popup: only the game's banner picture over the dark backdrop. ✕ or the backdrop closes it;
// the banner itself opens the game's "new game" popup (trailer, APK, game info).
function promoPop(n){
 const b=(cfg.promoBanners||[]).find(x=>x.game===n.game);if(!b)return newGamePop(n)
 if(dlg.open)closeModal(true)
 toggleMenu(false)
 dlg.classList.add('promopop')
 modal('<button class="promopopimg" data-promoopen aria-label="'+esc(n.game)+'">'+promoPic(L(b.img),n.game)+'</button>')
 dlg.querySelector('[data-promoopen]').addEventListener('click',()=>{closeModal(true);newGamePop(n)})
 chime(535)
}
// Auto-show on every page load, as soon as the room is visible (right after the intro), unless something else is open.
;(()=>{
 const n=(cfg.newGames||[]).find(x=>x.autoShow);if(!n)return
 // Fetch the banner as soon as the room is drawn (while the intro fades), so it is ready when the popup opens.
 const b=(cfg.promoBanners||[]).find(x=>x.game===n.game)
 ;(function pre(){if(!ready)return setTimeout(pre,150);if(b){const im=new Image();im.onerror=()=>{new Image().src=promoSrc(L(b.img),'jpg')};im.src=promoSrc(L(b.img),'webp')}})()
 const wait=()=>{if($('#intro')||!ready){setTimeout(wait,50);return}if(active==='home'&&!dlg.open)promoPop(n)}
 wait()
})()
// Device / browser Back steps back through the site instead of leaving it.
// While anything is open (screenshot viewer, popup, room menu, start menu, a window, a desktop) one "guard" history
// entry sits on top. Back pops it: the topmost layer closes (viewer → popup → menus → window → desktop → room) and the
// guard comes back if something is still open. When the last layer is closed by its own button, the guard is
// removed again, so at the room with nothing open, Back leaves the site as usual.
;(()=>{
 let guarded=history.state?.bnaGuard===1,dropping=false
 const layer=()=>!!(openShot()||(dlg.open&&!closingModal)||!map.hidden||($('#desk')&&(startOpen||topWin()))||(active!=='home'&&!$('.crtoff')))
 const sync=()=>{
  if(dropping||$('#intro'))return
  const on=layer()
  if(on&&!guarded){history.pushState({bnaGuard:1},'',location.href);guarded=true}
  else if(!on&&guarded&&history.state?.bnaGuard===1){dropping=true;history.back()}
 }
 function closeTop(){
  if(hideShot())return
  if(dlg.open){closeModal();return}
  if(!map.hidden){toggleMenu(false);return}
  if($('#desk')&&startOpen){toggleStart(false);return}
  if($('#desk')&&topWin()){closeWin(topWin().id);return}
  if(active!=='home')shutDown()
 }
 addEventListener('popstate',()=>{
  if(dropping){dropping=false;guarded=history.state?.bnaGuard===1;return}
  guarded=history.state?.bnaGuard===1
  if(layer())closeTop()
  setTimeout(sync,420) // after the close animations (popup 145 ms, power-off 320 ms)
 })
 // Layers open and close from many places; a light check keeps the guard in step, and the main entry points sync at once.
 setInterval(sync,250)
 const wrap=(name,f)=>function(...a){const r=f.apply(this,a);setTimeout(sync,0);return r}
 modal=wrap('modal',modal);show=wrap('show',show);showShot=wrap('showShot',showShot)
})()
