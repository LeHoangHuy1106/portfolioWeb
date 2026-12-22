'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),
 cfg=window.ROOM,A=window.ATLAS,bank={},canvas=$('#scene'),g=canvas.getContext('2d',{alpha:false}),
 stage=$('#stage'),home=$('#home'),page=$('#page'),dlg=$('#modal'),audio=$('#music');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let tall=false,mode='',layout,frame=0,wake=99,active='home',hover='',ready=false,muted=false;
let reduced=fx.motion.matches;
function load(id,ext='webp'){
 if(!bank[id]){let img=bank[id]=new Image();img.src='assets/'+id+'.'+ext}
 return bank[id].decode()
}
function sprite(id,key,x,y,w,h,context=g){
 let r=A[id].rects[key]
 context.drawImage(bank[id],...r,x,y,w||r[2],h||r[3])
}
function icon(key,cls='',sheet='interface'){
 const [x,y,w,h]=A[sheet].rects[key],[W,H]=A[sheet].size
 return '<span aria-hidden="true" class="sprite '+cls+'" style="aspect-ratio:'+w+'/'+h+';background-image:url(assets/'+sheet+'.webp);background-position:'+x/(W-w)*100+'% '+y/(H-h)*100+'%;background-size:'+W/w*100+'% '+H/h*100+'%"></span>'
}
let msgTimer
function notify(s){clearTimeout(msgTimer);$('#toast').textContent=s;$('#toast').classList.add('show');msgTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
let ac
function chime(pitch=550,sec=.12,vol=.025,delay=0){
 if(quietFX())return
 try{
 ac??=new (window.AudioContext||window.webkitAudioContext)()
 if(ac.state==='suspended')ac.resume()
 const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+delay
 o.type='triangle';o.frequency.value=pitch;v.gain.value=vol
 v.gain.exponentialRampToValueAtTime(.0001,t+sec);o.connect(v);v.connect(effectsBus());o.start(t);o.stop(t+sec)
 }catch{}
}
// Synthesized "mi-aa-o": a sawtooth through a sweeping band-pass filter, pitch 520 -> 820 -> 430 Hz.
// Quiet, silent when muted, at most one meow per 400 ms, pitch varies a little each time.
let lastMeow=0
function meow(){
 const now=performance.now();if(quietFX()||now-lastMeow<400)return;lastMeow=now
 try{
 ac??=new (window.AudioContext||window.webkitAudioContext)()
 if(ac.state==='suspended')ac.resume()
 const t=ac.currentTime,k=.92+Math.random()*.16,o=ac.createOscillator(),lfo=ac.createOscillator(),depth=ac.createGain(),f=ac.createBiquadFilter(),v=ac.createGain()
 o.type='sawtooth'
 o.frequency.setValueAtTime(520*k,t);o.frequency.linearRampToValueAtTime(820*k,t+.14);o.frequency.exponentialRampToValueAtTime(430*k,t+.48)
 lfo.frequency.value=7;depth.gain.value=14;lfo.connect(depth);depth.connect(o.frequency)
 f.type='bandpass';f.Q.value=2.6
 f.frequency.setValueAtTime(900,t);f.frequency.linearRampToValueAtTime(1900,t+.15);f.frequency.exponentialRampToValueAtTime(650,t+.48)
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.09,t+.05);v.gain.linearRampToValueAtTime(.07,t+.3);v.gain.exponentialRampToValueAtTime(.0001,t+.52)
 o.connect(f);f.connect(v);v.connect(effectsBus())
 o.start(t);lfo.start(t);o.stop(t+.55);lfo.stop(t+.55)
 }catch{}
}
function soundToggle(){
 muted=!muted;audio.muted=muted||musicMuted;$('#sound').classList.toggle('off',muted)
 $('#sound').title=muted?T('unmute'):T('mute');$('#sound').setAttribute('aria-pressed',String(muted))
 refreshFX();if(!muted)chime()
 updatePlayer()
}
$('#sound').onclick=soundToggle
$('#full').onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()
 }catch{notify(T('fullFail'))}
}
const points={
 arcade:['My Games','gamedesk'],codeScreen:['My Skill','skills'],gameScreen:['My Games','gamedesk'],board:['About Me','about'],mail:['Contact','contact'],
 radio:['Audio','radio'],cat:['Wake the cat','cat'],sword:['Painting','swing'],race:['Painting','swing'],jet:['Painting','swing'],developer:['About Me','about'],cupCoffee:['Coffee','coffee'],lamp:['Desk lamp','lamp'],figure:['Holy Sword of Kala','game:Holy Sword of Kala']
}
// Private build: no Contact spot and no About page; the cork board sways and the developer stretches instead.
if(cfg.privateMode){delete points.mail;points.board[1]='sway';points.developer[1]='stretch'}
const menu=$('#menu'),map=$('#map')
function toggleMenu(flag){map.hidden=!flag; menu.setAttribute('aria-expanded',String(flag))}
menu.onclick=()=>toggleMenu(map.hidden)
// Labels follow the language: room spots use DICT 'pt:<key>'; paintings with a new game say so.
function roomLabels(){
 for(const k in points)if(DICT.en['pt:'+k])points[k][0]=T('pt:'+k)
 for(const k of ['sword','race','jet'])points[k][0]=T('pt:painting')
 for(const n of cfg.newGames||[])if(points[n.painting])points[n.painting][0]=T('newGameLabel',n.game)
 if(cfg.privateMode){points.board[0]=T('pt:corkboard');points.developer[0]=T('pt:stretch')}
 map.innerHTML=['arcade','codeScreen','board','mail','radio','cat'].filter(k=>points[k]&&points[k][1]!=='sway').map(k=>'<button data-room="'+k+'">'+esc(points[k][0])+'</button>').join('')
}
roomLabels()
map.onclick=e=>{const k=e.target.dataset.room;if(k){toggleMenu(false);act(k)}}
home.addEventListener('pointerdown',e=>{if(!e.target.closest('#nav,#map'))toggleMenu(false)})
function act(key){
 if(fx.zooming)fx.settle()
 const cmd=points[key][1]
 if(cmd==='gamedesk'||cmd==='skills'){fx.enter(cmd,key==='arcade'?'arcadeScreen':key);return}
 if(cmd==='cat'){if(!reduced)wake=0;draw();meow();return}
 if(cmd==='lamp'){lit=!lit;draw();chime(lit?620:280);return}
 if(cmd==='stretch'){talkReset();if(!reduced)roomFx.stretchNow();chime(740,.12,.05);return}
 if(cmd==='sway'){if(!reduced)swingIt(key);else chime(196,.09,.02);return}
 if(key==='developer')talkReset()
 if(key==='developer'&&!reduced){hiUntil=frame+4;chime(740,.12,.05);draw();setTimeout(()=>{hiUntil=0;show(cmd)},520);return}
 if(cmd==='swing'){if(!reduced)swingIt(key);const ng=(cfg.newGames||[]).find(n=>n.painting===key);if(ng)setTimeout(()=>newGamePop(ng),reduced?0:380);return}
 if(cmd==='coffee'){if(!reduced)steamUntil=frame+12;chime(880);return}
 if(cmd.startsWith('game:')){openGameDesk(cmd.slice(5));return}
 show(cmd)
}
let lit=true,steamUntil=0,hiUntil=0
// Tap a wall painting: it swings from the nail at the top, damped.
const swings={}
const SWING={deg:6,ms:1200,period:560}
function swingIt(k){
 swings[k]=performance.now()
 chime(196,.09,.02)
 if(!swingRaf)swingRaf=requestAnimationFrame(swingLoop)
}
let swingRaf=0
function swingLoop(){
 const now=performance.now()
 for(const k in swings)if(now-swings[k]>SWING.ms)delete swings[k]
 draw()
 swingRaf=Object.keys(swings).length&&active==='home'?requestAnimationFrame(swingLoop):0
}
function swingAngle(k){
 const t0=swings[k];if(t0===undefined)return 0
 const s=SWING,t=performance.now()-t0;if(t>s.ms)return 0
 const deg=reduced?0:s.deg
 return deg*Math.PI/180*Math.exp(-3*t/s.ms)*Math.sin(2*Math.PI*t/s.period)
}
// Lamp off: the room goes dark, the three screens stay lit, and each gives off a gentle halo.
const SCREENS=[['codeScreen','170,205,255',0],['gameScreen','90,255,205',3.1],['arcadeScreen','255,120,170',5.3]]
const NIGHT='#020a1cb0'
// Gentle halo per screen: pre-blurred at quarter resolution once per layout, drawn scaled up; only alpha changes per frame.
let haloCache=null,haloKey='',halo=0
function halos(){
 const key=mode+'|'+layout.cam+'|'+layout.h
 if(haloKey===key)return haloCache
 haloKey=key;haloCache=[]
 const Q=4
 for(const [k,rgb,seed] of SCREENS){
  const q=layout.polygons[k];if(!q)continue
  const xs=q.filter((_,i)=>i%2===0),ys=q.filter((_,i)=>i%2===1)
  const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0,pad=Math.max(w,h)*.9
  const c=document.createElement('canvas');c.width=Math.ceil((w+pad*2)/Q);c.height=Math.ceil((h+pad*2)/Q)
  const d=c.getContext('2d');d.filter='blur('+Math.round(Math.max(w,h)*.28/Q)+'px)';d.fillStyle='rgb('+rgb+')'
  d.fillRect(pad/Q,(pad+h*.08)/Q,w/Q,h*1.1/Q) // a touch lower than the screen: light falls toward the desk
  haloCache.push({c,x:x0-pad,y:y0-pad,w:w+pad*2,h:h+pad*2,seed})
 }
 return haloCache
}
// Lamp off: the lamp's light is painted into the art (cone on the wall, warm pool on the desk, glowing bulb).
// A soft dark mask shaped like those areas is pre-blurred once per layout and faded in over them.
const LAMP_LIT={
 wide:{cone:[[536,392],[548,402],[545,566],[402,566],[395,520],[470,452]],pool:[560,662,300,48],bulb:[.76,.25,.24,.065]},
 tall:{cone:[[285,850],[372,858],[372,905],[292,905],[292,1090],[196,1090],[196,935]],pool:[440,1110,290,42],bulb:[.75,.22,.25,.06]}
}
let lampMaskCv=null,lampMaskKey='',lampDark=0
function lampMask(){
 const key=mode+'|'+layout.cam+'|'+layout.h+'|'+(layout.pos.lamp||'')
 if(lampMaskKey===key)return lampMaskCv
 lampMaskKey=key
 const L=LAMP_LIT[mode],c=lampMaskCv||=document.createElement('canvas'),Q=2
 c.width=Math.ceil(canvas.width/Q);c.height=Math.ceil((canvas.height+extra)/Q)
 const d=c.getContext('2d');d.setTransform(1,0,0,1,0,0);d.clearRect(0,0,c.width,c.height)
 d.filter='blur('+Math.round(18/Q)+'px)';d.scale(1/Q,1/Q);d.translate(0,extra);d.fillStyle='#020a1c'
 d.beginPath();L.cone.forEach(([x,y],i)=>i?d.lineTo(x,y):d.moveTo(x,y));d.closePath();d.fill()
 const [px,py,rx,ry]=L.pool;d.beginPath();d.ellipse(px,py,rx,ry,0,0,Math.PI*2);d.fill()
 const lp=layout.pos.lamp,lr=layout.rects.lamp
 if(lp&&lr){const sc=layout.sc?.lamp||1,w=lr[2]*sc,h=lr[3]*sc,[bx,by,bw,bh]=L.bulb
  d.filter='blur('+Math.round(5/Q)+'px)';d.fillStyle='#1a1608';d.beginPath();d.ellipse(lp[0]+w*bx,lp[1]+h*by,w*bw,h*bh,-.12,0,Math.PI*2);d.fill()}
 return c
}
function lampOff(){
 lampDark=lit?Math.max(0,lampDark-.5):Math.min(1,lampDark+.5)
 if(!lampDark)return
 g.save();g.globalAlpha=.72*lampDark;g.drawImage(lampMask(),0,-extra,canvas.width,canvas.height+extra);g.restore()
}
function screenHalo(f){
 halo=lit?Math.max(0,halo-.25):Math.min(1,halo+.5)
 if(!halo)return
 g.save();g.globalCompositeOperation='screen';g.imageSmoothingEnabled=true
 for(const {c,x,y,w,h,seed} of halos()){
  g.globalAlpha=halo*.2*(reduced?1:1+.1*Math.sin(f*.8+seed)*Math.sin(f*.37+seed*2))
  g.drawImage(c,x,y,w,h)
 }
 g.restore()
}
// Sprites drawn after a screen and overlapping it would show through the screen cut-outs undarkened,
// so they are drawn again on top with the night tint applied to their own pixels only.
let frontKeys=null,frontKey='',shadeCv=null
function traceScreens(){
 for(const [k] of SCREENS){
  const q=layout.polygons[k];if(!q)continue
  g.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)g.lineTo(q[i],q[i+1]);g.closePath()
 }
}
function redrawFront(f){
 const key=mode+'|'+layout.cam
 if(frontKey!==key){
  frontKey=key;frontKeys=[]
  // A sprite counts only if it is drawn after a screen it overlaps (i.e. it sits in front of that screen).
  const boxes=SCREENS.filter(([k])=>layout.polygons[k]).map(([k])=>{const q=layout.polygons[k],xs=q.filter((_,i)=>i%2===0),ys=q.filter((_,i)=>i%2===1);return [layout.order.indexOf(k),Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})
  layout.order.forEach((k,i)=>{
   if(SCREENS.some(([s])=>s===k)||!layout.rects[k]||!layout.pos[k])return
   const [x,y]=layout.pos[k],sc=layout.sc?.[k]||1,[,,w,h]=layout.rects[k]
   if(boxes.some(([o,a,b,c,d])=>i>o&&x<c&&x+w*sc>a&&y<d&&y+h*sc>b))frontKeys.push(k)
  })
 }
 shadeCv??=document.createElement('canvas')
 const t=shadeCv.getContext('2d')
 for(const k of frontKeys){
  let [x,y]=layout.pos[k],sc=layout.sc?.[k]||1
  const [img,r,dx,dy]=k==='developer'||k==='chair'?roomFx.developer(f,k):[bank[mode],A[mode].rects[k],0,0]
  if(!r)continue
  x+=dx;y+=dy
  const w=Math.ceil(r[2]*sc),h=Math.ceil(r[3]*sc)
  if(shadeCv.width<w||shadeCv.height<h){shadeCv.width=Math.max(w,shadeCv.width);shadeCv.height=Math.max(h,shadeCv.height)}
  t.globalCompositeOperation='source-over';t.clearRect(0,0,w,h);t.drawImage(img,...r,0,0,w,h)
  t.globalCompositeOperation='source-atop';t.fillStyle=NIGHT;t.fillRect(0,0,w,h)
  g.drawImage(shadeCv,0,0,w,h,x,y,w,h)
 }
}
function zones(){
 let root=$('#zones');hover='';root.replaceChildren()
 for(let [k,[title]] of Object.entries(points)){
  if(k!=='cat'&&!(layout.pos[k]&&layout.rects[k]))continue
  let [x,y]=layout.pos[k]||layout.polygons.cat, [,,w,h]=layout.rects[k]||layout.polygons.cat
  const zs=layout.sc?.[k];if(zs){w*=zs;h*=zs}
  if(k==='developer'){y+=h*.37;h*=.6}
  let b=document.createElement('button');b.className='zone';b.dataset.key=k;b.dataset.tip=title;b.setAttribute('aria-label',title)
  if(!['board','sword','race','jet'].includes(k))y+=extra
  b.style.cssText='left:'+(x+w/2)/layout.w*100+'%;top:'+(y+h/2)/layout.h*100+'%;width:'+w/layout.w*100+'%;height:'+h/layout.h*100+'%;'
  // Small objects sit above the big lamp/arcade boxes so they stay tappable.
  if(['sword','race','jet','cupCoffee','figure','mail'].includes(k))b.style.zIndex=2
  b.classList.toggle('right',x>layout.w*.72);b.classList.toggle('left',x<layout.w*.1)
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!fx.zooming){hover=k;soundFx('tick');draw()}}
  b.onpointerleave=b.onblur=()=>{hover='';draw()}
  b.onfocus=()=>{if(b.matches(':focus-visible')){hover=k;draw()}}
  b.onclick=e=>{
   if(!reduced&&e.pointerType==='touch'&&/Android/i.test(navigator.userAgent))navigator.vibrate?.(8)
   hover='';act(k)
  }
  root.append(b)
  if(k==='cat')roomFx.trackCat(b)
 }
}
stage.addEventListener('pointermove',roomFx.catNear)
stage.addEventListener('pointerleave',roomFx.catNear)
const vids={}
// Screen videos live in the page as 2 px, almost transparent boxes behind the room: a video that is
// detached or hidden can be throttled by the browser (stuttering frames on the canvas).
const vidHost=document.createElement('div');vidHost.setAttribute('aria-hidden','true')
vidHost.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:.01;pointer-events:none;z-index:-1'
document.body.append(vidHost)
for(let [key,path] of Object.entries(cfg.videos))if(path){
 let v=vids[key]=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.preload='auto'
 v.style.cssText='width:2px;height:2px';vidHost.append(v)
}
// Screen clips download only after the room is drawn (they would slow the first paint on a slow line).
// Loop from memory: each clip is fetched once and plays from a blob, so jumping back to the start never waits
// on the network (servers without range requests made it freeze at each loop). Plain URL if the fetch fails.
;(function startVids(){
 if(!ready)return setTimeout(startVids,300)
 for(let [key,path] of Object.entries(cfg.videos))if(path&&vids[key]){const v=vids[key]
  const go=src=>{v.src=src;if(!reduced&&active==='home')v.play().catch(()=>{})}
  fetch(path).then(r=>r.ok?r.blob():Promise.reject()).then(b=>go(URL.createObjectURL(b)),()=>go(path))}
})()
// Each draw copies the current video frame once into a small canvas, and the warp reads from that copy
// (the warp draws the picture in many small pieces; reading the video itself each time was the slow part).
const frameCopy={}
function videoFrame(v,k){
 let c=frameCopy[k];if(!c){c=frameCopy[k]=document.createElement('canvas');c.ctx=c.getContext('2d')}
 if(c.width!==v.videoWidth||c.height!==v.videoHeight){c.width=v.videoWidth;c.height=v.videoHeight}
 c.ctx.drawImage(v,0,0);return c
}
function screenVideo(k,v){
 if(!v||v.readyState<2||v.error)return
 let [x,y,u,t,r,s,l,b]=layout.polygons[k],w=u-x,h=b-y
 g.save();g.translate(0,extra);g.beginPath();g.moveTo(x,y);g.lineTo(u,t);g.lineTo(r,s);g.lineTo(l,b);g.closePath();g.clip()
 let scale=Math.max(w/v.videoWidth,h/v.videoHeight),sw=w/scale,sh=h/scale
 g.transform(1,(t-y)/w,(l-x)/h,1,x,y)
 g.drawImage(v,(v.videoWidth-sw)/2,(v.videoHeight-sh)/2,sw,sh,-5,-14,w+14,h+30)
 g.restore()
}
// The right monitor's screen is slightly skewed (perspective), so the video is warped into its four corners
// (measured on the art, relative to the gameScreen sprite) with a grid of affine-mapped triangles.
const PC_QUAD={wide:[[-1,7],[258,0],[258,163],[-1,159]],tall:[[0,4],[195,1],[195,126],[0,123]]}
function homo(q){ // unit square -> quad
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,d=dx1*dy2-dx2*dy1
 const g7=(sx*dy2-dx2*sy)/d,h8=(dx1*sy-sx*dy1)/d
 const a=x1-x0+g7*x1,b=x3-x0+h8*x3,c=y1-y0+g7*y1,e=y3-y0+h8*y3
 return (u,v)=>{const w=g7*u+h8*v+1;return [(a*u+b*v+x0)/w,(c*u+e*v+y0)/w]}
}
function warpTri(img,s0,s1,s2,d0,d1,d2){
 // grow the destination triangle a little so neighbouring cells overlap (no hairline seams)
 const cx=(d0[0]+d1[0]+d2[0])/3,cy=(d0[1]+d1[1]+d2[1])/3,gr=p=>{const dx=p[0]-cx,dy=p[1]-cy,l=Math.hypot(dx,dy)||1;return [p[0]+dx/l*.6,p[1]+dy/l*.6]}
 const [e0,e1,e2]=[gr(d0),gr(d1),gr(d2)]
 g.save();g.beginPath();g.moveTo(...e0);g.lineTo(...e1);g.lineTo(...e2);g.closePath();g.clip()
 const den=(s1[0]-s0[0])*(s2[1]-s0[1])-(s2[0]-s0[0])*(s1[1]-s0[1]);if(!den){g.restore();return}
 const a=((d1[0]-d0[0])*(s2[1]-s0[1])-(d2[0]-d0[0])*(s1[1]-s0[1]))/den,b=((d1[1]-d0[1])*(s2[1]-s0[1])-(d2[1]-d0[1])*(s1[1]-s0[1]))/den
 const c=((d2[0]-d0[0])*(s1[0]-s0[0])-(d1[0]-d0[0])*(s2[0]-s0[0]))/den,d=((d2[1]-d0[1])*(s1[0]-s0[0])-(d1[1]-d0[1])*(s2[0]-s0[0]))/den
 g.transform(a,b,c,d,d0[0]-a*s0[0]-c*s0[1],d0[1]-b*s0[0]-d*s0[1])
 g.drawImage(img,0,0);g.restore()
}
// The arcade screen's four corners are its polygon in the atlas (tilted, wider at the bottom).
let ARCADE_DX=4
const screenQuad={
 gameScreen:()=>{const L=layout.pos.gameScreen;return L&&PC_QUAD[mode].map(([x,y])=>[L[0]+x,L[1]+y+extra])},
 // Tall art: the painted glass sits a little right of the cut-out, so nudge the video to centre it in the bezel.
 arcadeScreen:()=>{const p=layout.polygons.arcadeScreen,dx=mode==='tall'?ARCADE_DX:0;return p&&[0,2,4,6].map(i=>[p[i]+dx,p[i+1]+extra])}
}
const warpCaches={}
function warpVideo(v,k='gameScreen',grow=3){
 if(!v||v.readyState<2||v.error)return false
 const key=mode+'|'+extra+'|'+(k==='gameScreen'?layout.pos.gameScreen:layout.polygons[k])
 let warpCache=warpCaches[k]
 if(warpCache?.key!==key){const q=screenQuad[k]();if(!q)return false;warpCache=warpCaches[k]={key,map:homo(q),q}}
 // Black glass first (a little larger than the video), so none of the old screen art shows at the edges,
 // nor while the video is loading or if it fails.
 const qb=warpCache.q,cx=(qb[0][0]+qb[2][0])/2,cy=(qb[0][1]+qb[2][1])/2
 g.save();g.fillStyle='#000';g.beginPath();qb.forEach(([x,y],i)=>{const dx=Math.sign(x-cx)*grow,dy=Math.sign(y-cy)*grow;i?g.lineTo(x+dx,y+dy):g.moveTo(x+dx,y+dy)});g.closePath();g.fill();g.restore()
 const map=warpCache.map,q=warpCache.q,vw=v.videoWidth,vh=v.videoHeight,img=videoFrame(v,k)
 // cover: crop the video to the screen's aspect
 const qa=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])/Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])
 let cw=vw,ch=vw/qa;if(ch>vh){ch=vh;cw=vh*qa}const ox=(vw-cw)/2,oy=(vh-ch)/2,N=fx.light?2:4
 g.save();g.beginPath();q.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();g.imageSmoothingEnabled=true
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u0=i/N,u1=(i+1)/N,v0=j/N,v1=(j+1)/N,S=(u,w)=>[ox+u*cw,oy+w*ch]
  const p00=map(u0,v0),p10=map(u1,v0),p11=map(u1,v1),p01=map(u0,v1)
  warpTri(img,S(u0,v0),S(u1,v0),S(u1,v1),p00,p10,p11)
  warpTri(img,S(u0,v0),S(u1,v1),S(u0,v1),p00,p11,p01)
 }
 g.restore();return true
}
// While a screen video plays, redraw the whole room at the video's pace (~30 fps) so things in front of the monitor stay in front.
let lastVid=0
function videoLoop(t){
 if(active==='home'&&!document.hidden&&ready&&!reduced&&t-lastVid>=(dlg.open?120:fx.light?47:32)){lastVid=t;draw()}
 requestAnimationFrame(videoLoop)
}
document.addEventListener('visibilitychange',()=>{
 Object.values(vids).forEach(v=>document.hidden||active!=='home'||reduced?v.pause():v.play().catch(()=>{}))
 if(!document.hidden&&active==='home')draw()
})
const hasVideo=Object.keys(vids).length>0
if(hasVideo){
 requestAnimationFrame(videoLoop)
 document.addEventListener('pointerdown',()=>{if(!reduced&&active==='home')Object.values(vids).forEach(v=>v.play().catch(()=>{}))})
}
const snippet=[
 '// Saigon • world.js','const scene = new World();','const hero = scene.player;','','function tick(dt) {','  hero.update(dt);','  if (hero.isReady) {','    hero.cast("light");','  }','  world.draw();','}','','const sky = new Sky();','sky.stars = 180;','sky.rain = true;','scene.add(sky);','engine.run(tick);','','// Level 02','const map = loadMap(2);','hero.moveTo(98, 24);','hero.jump();','spawn("golem");','map.render();'
].join('\n')+'\n'
function code(){
 const [x,y,w]=layout.pos.codeScreen;
 g.save();g.translate(x,y+extra+(tall?2:4));g.scale(tall?.73:1,tall?.78:1);g.transform(1,-.014,0,1,0,0)
 g.fillStyle='#101725';g.fillRect(0,0,308,137)
 g.fillStyle='#262d42';g.fillRect(0,0,308,11);g.fillRect(0,0,53,137)
 g.font='6px monospace';g.fillStyle='#ffca75';g.fillText('● ● ●     world.js',7,8)
 for(let i=0;i<13;i++){g.fillStyle=i%3?'#abc2c9':'#ffd38b';g.fillText(['▸ src','  game','  sky.js','  hero.js','  ui.js','  data','  audio','▸ assets','  music','  maps','  cat.png','  hero.png','▸ tools'][i],3,i*8+22)}
 let f=(frame*3+90)%snippet.length,lines=(snippet+snippet.slice(0,f)).split('\n').slice(-12)
 g.font='bold 8px monospace'
 lines.forEach((line,i)=>{
 let y=22+i*10;g.fillStyle='#7995ac';g.fillText(('0'+(i+1)).slice(-2),56,y)
 let x=71
 for(let s of line.split(/(const|function|true|if|new|\(.*?\)|\.[a-zA-Z]+)/g)){
 g.fillStyle=line.startsWith('//')?'#81bd9d':/^(const|function|true|if|new)$/.test(s)?'#ff83a6':s.startsWith('.')?'#8aeafc':s.startsWith('(')?'#ffcf73':'#cedbf7'
 g.fillText(s,x,y);x+=g.measureText(s).width
 }
 if(i===11&&frame%5!==4){g.fillStyle='#9dffec';g.fillRect(x,y-7,3,9)}
 })
 g.restore()
}
function glow(x,y,r,color){
 let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,'transparent');g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)
}
function weather(){
 g.save()
 if(tall){g.beginPath();g.moveTo(286,264);g.lineTo(678,192);g.lineTo(676,939+extra);g.lineTo(288,923+extra);g.clip()}
 else {g.beginPath();g.rect(530,0,624,439);g.clip()}
 const x=tall?286:530,y=tall?740+Math.round((layout.h-1672)*.54):319,w=tall?390:622;
 const rainSize=fx.light?232:160
 g.globalAlpha=fx.light?.55:.9
 for(let i=x;i<x+w;i+=rainSize)for(let j=tall?190:0;j<y+170;j+=rainSize)sprite('motion','rain'+(frame%20),i,j,rainSize,rainSize)
 // Hand-drawn drops in two layers: far (thin, short, slower) and near (2 px, longer, faster, brighter).
 g.fillStyle='#b2edff'
 const drops=fx.light?40:80
 for(let i=0;i<drops;i++){
  const near=i%2,len=near?12+i%8:8+i%5,px=x+(i*137)%w,py=(i*113+frame*(near?7:4))%(y+len)-len
  g.globalAlpha=near?.62:.42;g.fillRect(px,py,near?2:1,len);g.fillRect(px-1,py+len,near?3:2,2)
 }
 g.fillStyle='#ffde90'
 for(let i=0;i<(fx.light?22:50);i++){g.globalAlpha=.14+.21*Math.sin(i+frame/3);g.fillRect(x+((i*103)%w)+Math.sin(frame*.55+i)*4,y+7+i*31%54,5+i%7,1.6)}
 roomFx.street(x,y,w)
 g.restore()
 glow(tall?596:1012,tall?478+Math.round((layout.h-1672)*.54):28,6+Math.sin(frame*.55)*3,'#ff8366')
}
// Home logo: gamepad from the sprite, name and role drawn as text from config.js.
// cfg.name "Hoang Huy Le (BNA dev)" -> big "HOANG HUY LE", small "BNA DEV · GAME DEVELOPER".
function logo(x,y){
 const [rx,ry,,rh]=A[mode].rects.logo,pad=Math.round(rh*1.1)
 g.drawImage(bank[mode],rx,ry,pad,rh,x,y,pad,rh)
 const m=String(cfg.name).match(/^(.*?)\s*(?:\((.*)\))?$/),big=tall?40:43,small=tall?17:18,tx=x+pad+(tall?16:20)
 const sub=[m[2],cfg.title?.en??cfg.title].filter(Boolean).join(' · ').toUpperCase()
 g.save();g.fillStyle='#f2dbab';g.textBaseline='alphabetic'
 g.shadowColor='#0007';g.shadowOffsetY=2
 g.font=big+'px Jersey,monospace';if('letterSpacing'in g)g.letterSpacing='2px'
 g.fillText(m[1].toUpperCase(),tx,y+rh*.55)
 g.font=small+'px Jersey,monospace';if('letterSpacing'in g)g.letterSpacing='3px'
 g.fillText(sub,tx+2,y+rh*.93)
 g.restore()
}
// Speech bubbles drawn on the canvas use the page font (Vietnamese font when lang=vi); the logo keeps Jersey.
const canvasFont=()=>LANG==='vi'?"'SVN Determination',monospace":'Jersey,monospace'
let clockSecond=-1
function draw(){
 if(!ready)return
 clockSecond=Math.floor(Date.now()/1000)
 roomFx.update(performance.now())
 const f=frame,t=tall,breath=Math.round(Math.sin(f*.52)*1.4)
 g.drawImage(adaptiveBase||bank[mode+'-base'],0,0)
 weather()
 for(let k of layout.order){
  if(k==='sound'||k==='full')continue
  let [x,y]=layout.pos[k]
  if(!['cup','shelf','board','sword','race','jet','logo'].includes(k))y+=extra
  // Private build: the developer and the cork board get no glow or outline (they only stretch / sway).
  let hl=(k===hover||k===roomFx.hint)&&!(cfg.privateMode&&(k==='developer'||k==='board'))
  g.save()
  const sa=swingAngle(k)
  if(sa){const sc=layout.sc?.[k]||1,[,,w,h]=layout.rects[k],px=x+w*sc/2,py=y+2
   g.translate(px,py);g.rotate(sa);g.translate(-px,-py)}
  if(hl){g.shadowColor='#ffd777';g.shadowBlur=fx.light?7:14;if(!fx.light)g.filter='brightness(1.16)'}
  if(k==='developer'||k==='chair'){
    const [img,r,dx,dy]=roomFx.developer(f,k)
    g.drawImage(img,...r,x+dx,y+dy,r[2],r[3])
  }else if(k==='logo')logo(!tall&&artTop>40?x+478:x,y+(tall?0:artTop)) // cropped wide view: the wall corner is gone, so the logo moves onto the window's top-left
  else if(layout.sc?.[k])sprite(mode,k,x,y,layout.rects[k][2]*layout.sc[k],layout.rects[k][3]*layout.sc[k])
  else sprite(mode,k,x,y)
  g.restore()
  if(k==='keyboard')roomFx.keyboard()
  if(k==='board')roomFx.clock()
  if(k==='codeScreen'){roomFx.monitor();code()}
  if(k==='gameScreen'&&!warpVideo(vids.pc))screenVideo(k,vids.pc)
  if(hl&&layout.polygons[k]){const q=layout.polygons[k];g.save();if(!['board','sword','race','jet'].includes(k))g.translate(0,extra);g.beginPath();g.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)g.lineTo(q[i],q[i+1]);g.closePath();g.fillStyle='#ffd7771f';g.fill();g.lineWidth=4;g.strokeStyle='#ffd777';g.shadowColor='#ffd777';g.shadowBlur=14;g.stroke();g.restore()}
  if(k==='arcadeScreen'&&vids.arcade&&!warpVideo(vids.arcade,k,2))screenVideo(k,vids.arcade)
  if(k==='arcadeScreen'||k==='codeScreen'||k==='gameScreen')roomFx.screen(k)
 }
 g.save();g.translate(0,extra);g.save()
 const [bx,by]=roomFx.cat()
 if(wake<6){g.font='26px '+canvasFont();g.textAlign='center';g.fillStyle='#fff3d3';g.strokeStyle='#171c36';g.lineWidth=3
  g.beginPath();g.roundRect?g.roundRect(bx-44,by-34,88,38,10):g.rect(bx-44,by-34,88,38);g.moveTo(bx-10,by+4);g.lineTo(bx-18,by+16);g.lineTo(bx+2,by+4);g.fill();g.stroke()
  g.fillStyle='#171c36';g.fillText(T('meow'),bx,by-7);g.textAlign='start'}
 g.restore()
 g.save();g.globalAlpha=.72;sprite('motion','steam'+f%20,t?294:531,t?1006:528,t?54:68,t?61:76)
 if(f<steamUntil)sprite('motion','steam'+(f+8)%20,t?283:528,t?969:483,82,120)
 g.restore()
 if(frame<hiUntil||hiUntil&&reduced){const [dx,dy]=layout.pos.developer,bx=dx+(t?105:110),by=dy-(t?18:22);g.save();g.font='30px '+canvasFont();g.textAlign='center';g.fillStyle='#fff3d3';g.strokeStyle='#171c36';g.lineWidth=3
  g.beginPath();g.roundRect?g.roundRect(bx-46,by-38,92,42,10):g.rect(bx-46,by-38,92,42);g.moveTo(bx-10,by+4);g.lineTo(bx-20,by+18);g.lineTo(bx+4,by+4);g.fill();g.stroke();g.fillStyle='#171c36';g.fillText(T('hi'),bx,by-9);g.restore()}
 if(!lit){
  // Lamp off: a deep night tint over the room, with the three screens cut out so they stay bright.
  g.save();g.beginPath();g.rect(0,-extra,canvas.width,canvas.height)
  traceScreens()
  g.fillStyle=NIGHT;g.fill('evenodd');g.restore()
  // Relight only the holes cut out for the monitors. Otherwise the full body
  // would be painted a second time over the chair and its armrests.
  g.save();g.beginPath();traceScreens();g.clip();redrawFront(f);g.restore()
 }
 else glow(t?321:550,t?859:420,115+breath*4,'#ffac453d')
 roomFx.dust()
 lampOff()
 if(!fx.light||!lit)screenHalo(f)
 if(!roomFx.stretching)glow(t?493:793,(t?963:478)+breath,12+breath,'#54ffc683')
 glow(t?160:252,t?1139:619,6+Math.cos(f)*2,'#ff5555ce')
 if(f%40<20)sprite('motion','shine'+f%20,t?765:1270,t?383+Math.round((layout.h-1672)*.54)-extra:134,37,37)
 if(!audio.paused&&!muted){const rs=t?layout.sc?.radio||1:1;sprite('motion','eq'+f%20,t?layout.pos.radio[0]+137*rs:205,t?layout.pos.radio[1]+97*rs:843,t?81*rs:70,t?28*rs:19)}
 g.restore()
 roomFx.label()
}

let extra=0,adaptiveBase=null,req=0,cam=null
// Tall (phone) moves: radio up, cat toward the middle of the rug (deltas in art pixels).
const TALL_MOVE={radio:[45,-50],cat:[-180,50]}
function extendPortrait(source,free){
 // Reflow only unoccupied stretches of window, wall and floor on tall devices.
 const m=JSON.parse(JSON.stringify(source)),c=document.createElement('canvas')
 c.width=m.w;c.height=m.h+free;m.h=c.height
 const d=c.getContext('2d'),bg=bank['tall-base'],a=Math.round(free*.54),b=Math.round(free*.23)
 let offset=0
 for(const [start,end,more] of [[0,255,0],[255,440,a],[440,755,0],[755,850,b],[850,1585,0],[1585,1672,free-a-b]]){
  d.drawImage(bg,0,start,m.w,end-start,0,start+offset,m.w,end-start+more)
  offset+=more
 }
 for(const key of ['shelf','cup','board','sword','race','jet']){
   const shift=['cup','shelf','board'].includes(key)?a:Math.round(a*.39)
   m.pos[key][1]+=shift
 }
 adaptiveBase=c
 return [m,a+b]
}
function arrangeTall(m){
 const {L,R,top,bot}=cam;m.cam=L+','+R+','+top;m.sc={}
 const right=m.w-R
 // Move (and optionally shrink) a sprite; its hover polygon follows.
 const put=(k,x,y,sc=1)=>{const [ox,oy]=m.pos[k];m.pos[k]=[Math.round(x),Math.round(y)];if(sc!==1)m.sc[k]=sc;const q=m.polygons[k];if(q)m.polygons[k]=q.map((v,i)=>i%2?Math.round((v-oy)*sc+y):Math.round((v-ox)*sc+x))}
 const W=k=>m.rects[k][2]*(m.sc[k]||1),H=k=>m.rects[k][3]*(m.sc[k]||1)
 m.pos.logo=[L+22,top+20];m.polygons.logo=[L+22,top+20,m.polygons.logo[2],m.polygons.logo[3]]
 // Three paintings stacked down the left wall, between the logo and the arcade.
 const keys=['sword','race','jet'],total=keys.reduce((a,k)=>a+m.rects[k][3],0)
 const from=top+100,to=m.pos.arcade[1]+extra-12,ps=Math.min(.85,(to-from-24)/total,(270-L-12)/Math.max(...keys.map(k=>m.rects[k][2])))
 const gap=Math.max(8,Math.min(30,(to-from-total*ps)/2))
 let y=from+Math.max(0,(to-from-total*ps-gap*2)/2)
 const wallMid=(L+270)/2
 keys.forEach(k=>{const w=m.rects[k][2]*ps;put(k,Math.max(L+6,wallMid-w/2),y,ps);y+=m.rects[k][3]*ps+gap})
 // Right brick wall: shelf + trophy, corkboard, mailbox, plant, shrunk to fit beside the window.
 const fit=(k,sc,x)=>put(k,Math.min(x??m.pos[k][0],right-8-m.rects[k][2]*sc),m.pos[k][1],sc)
 fit('shelf',.75);fit('cup',1);fit('mail',.9,m.pos.mail[0]-40);fit('plantRight',R<70?1:.8)
 // Radio raised onto the floor in view; cat toward the middle of the rug.
 put('radio',L+10,bot-14-m.rects.radio[3]*.78,.78)
 m.polygons.cat=[m.polygons.cat[0]+TALL_MOVE.cat[0],m.polygons.cat[1]+TALL_MOVE.cat[1],m.polygons.cat[2],m.polygons.cat[3]]
 return m
}
// On the first load the intro picture goes first (the room downloads while the intro plays), at most 4 s.
const introFirst=new Promise(r=>{const i=document.querySelector('#intro img');if(!i||i.complete)return r()
 i.addEventListener('load',r,{once:true});i.addEventListener('error',r,{once:true});setTimeout(r,4000)})
// Wide art rows that must stay visible when the room is cropped to fill a wide window.
const WIDE_KEEP=[92,912]
let artTop=0
async function resize(){
 const id=++req,portrait=innerWidth<innerHeight,next=portrait?'tall':'wide',l=A[next]
 // Keep the old stage at its own aspect ratio while the other orientation decodes.
 if(mode!==next){
  if(!mode)await introFirst
  await Promise.all([load(next),load('developer-'+next,'webp'),load(next+'-base','webp'),load('motion'),load('cat')])
  if(req!==id)return
 }
 let scale,free=0,width,height
 if(portrait){
  // Phone camera: crop the roof, the bottom table edge and a little of each side so the
  // interactive part of the room fills the screen. Very tall phones get a stretched window band.
  const r=innerWidth/innerHeight,BOT=1515
  // Visible art: ~600-680px wide (1.4-1.55x the full 941px room), about 1300px tall on tall phones.
  // A tablet needs more of the art width to keep the shelf, clock and rug in view together.
  const vw=Math.max(600,Math.min(680,1300*r),Math.min(l.w,1200*r))
  const vh=Math.max(1200,vw/r)
  let top=BOT-vh
  if(top<0){free=Math.min(440,Math.round(-top));top=0}
  const L=Math.round((l.w-vw)*.57),R=Math.round(l.w-vw-L)
  scale=innerHeight/vh;width=l.w*scale;height=(l.h+free)*scale
  cam={L,R,c:L-Math.max(0,(innerWidth-width)/scale/2),top:Math.round(top),bot:BOT}
 }else{
  // Landscape: fill the width. On screens wider than the art, crop the top/bottom, but never past
  // WIDE_KEEP (paintings' tops down to the rug/cat); beyond that, thin side bars. Narrower screens keep the whole art.
  const sW=innerWidth/l.w,visH=innerHeight/sW,[Y0,Y1]=WIDE_KEEP
  if(visH>=l.h){scale=Math.min(sW,innerHeight/l.h);artTop=0}
  else{
   scale=visH>=Y1-Y0?sW:innerHeight/(Y1-Y0)
   const vh=innerHeight/scale;artTop=Math.round(Math.min(Y0,Math.max(Y1-vh,(l.h-vh)/2)))
  }
  width=l.w*scale;height=l.h*scale;cam=null
 }
 stage.style.width=width+'px';stage.style.height=height+'px'
 // Pin the stage to the top-left and slide it so the camera window fills the screen.
 const wideCrop=!cam&&artTop>0
 stage.style.placeSelf=cam||wideCrop?'start':''
 stage.style.transform=cam?'translate('+(-cam.c*scale)+'px,'+(-cam.top*scale)+'px)':wideCrop?'translate('+Math.round((innerWidth-width)/2)+'px,'+Math.round(-artTop*scale)+'px)':''
 home.style.setProperty('--bg','url(assets/'+next+'-base.webp)')
 home.style.setProperty('--top',cam||wideCrop?'0px':Math.max(0,(innerHeight-height)/2)+'px')
 home.style.setProperty('--right',Math.max(0,(innerWidth-width)/2)+'px')
 roomFx.setScale(scale)
 if(!portrait&&mode===next&&ready)draw() // the logo follows the crop
 if(mode===next&&ready&&layout.h===l.h+free&&(!cam||layout.cam===cam.L+','+cam.R+','+cam.top))return
 ready=false
 mode=next;layout=l;tall=portrait;extra=0;adaptiveBase=null;if(free>0)[layout,extra]=extendPortrait(l,free)
 if(layout===l)layout=JSON.parse(JSON.stringify(l))
 layout=roomFx.fitWall(portrait?arrangeTall(layout):layout)
 canvas.width=l.w;canvas.height=layout.h;zones()
 $('#sound').innerHTML=icon('sound','',mode);$('#full').innerHTML=icon('full','',mode)
 ready=true;draw()
}
window.addEventListener('resize',resize)
resize().catch(()=>notify(T('zipFail')))
setInterval(()=>{
 if(document.hidden)return
 if(active==='home'){
  if(!reduced)frame++
  if(wake<20)wake++
  if(!hasVideo&&!reduced||reduced&&clockSecond!==Math.floor(Date.now()/1000))draw()
 }
},200)

// ---- Keyboard ambience: the owner's recording (media/keyboard.mp3, looped) while the room itself is on screen.
// If it cannot be decoded, synthesized key clicks play instead.
// Effects have their own fixed level; only the room speaker (master mute) silences them. ----
let keyBus=null,keyNoise=null,keyNext=0,keyLeft=0,keyLive=false,keyBuf=null,keyLoad=null,keySrc=null,keyLp=null
const KEY_LEVEL={rec:.35,synth:.1} // fixed effect levels, independent of the music volume
function keysAudible(){return !muted&&!roomFx.stretching&&active==='home'&&!dlg.open&&!document.hidden&&!document.getElementById('intro')&&ac&&ac.state==='running'}
function keyChain(){
 if(keyBus)return
 keyBus=ac.createGain();keyBus.gain.value=0
 const lp=keyLp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;keyBus.connect(lp);lp.connect(effectsBus())
 keyLoad=fetch('media/keyboard.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(b=>{keyBuf=b;keyLp.frequency.value=14000}).catch(()=>{keyBuf=false})
 keyNoise=ac.createBuffer(1,Math.round(ac.sampleRate*.08),ac.sampleRate)
 const d=keyNoise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
}
function keyHit(t,big){
 const v=(big?1.5:1)*(.75+Math.random()*.5)
 const n=ac.createBufferSource();n.buffer=keyNoise;n.playbackRate.value=.85+Math.random()*.3
 const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=(big?1400:1800)+Math.random()*1000;bp.Q.value=1.2
 const ng=ac.createGain();ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(.5*v,t+.002);ng.gain.exponentialRampToValueAtTime(.001,t+(big?.07:.04+Math.random()*.02))
 n.connect(bp);bp.connect(ng);ng.connect(keyBus);n.start(t);n.stop(t+.09)
 const o=ac.createOscillator();o.type='sine';o.frequency.setValueAtTime((big?150:180)+Math.random()*60,t);o.frequency.exponentialRampToValueAtTime(90,t+.06)
 const og=ac.createGain();og.gain.setValueAtTime(.35*v,t);og.gain.exponentialRampToValueAtTime(.001,t+(big?.09:.06))
 o.connect(og);og.connect(keyBus);o.start(t);o.stop(t+.1)
}
function keyTick(){
 const on=keysAudible()
 if(!ac||!keyBus&&!on)return
 keyChain()
 if(keyBuf===null)return // recording still loading
 const now=ac.currentTime,level=on?(keyBuf?KEY_LEVEL.rec:KEY_LEVEL.synth):0
 if(on!==keyLive){keyLive=on;keyBus.gain.cancelScheduledValues(now);keyBus.gain.setValueAtTime(keyBus.gain.value,now);keyBus.gain.linearRampToValueAtTime(level,now+.2)}
 else if(on)keyBus.gain.setTargetAtTime(level,now,.1)
 if(!on)return
 if(keyBuf){
  if(!keySrc){keySrc=ac.createBufferSource();keySrc.buffer=keyBuf;keySrc.loop=true;keySrc.loopStart=.05;keySrc.loopEnd=keyBuf.duration-.05;keySrc.connect(keyBus);keySrc.start(now,Math.random()*(keyBuf.duration-1))}
  return
 }
 if(keyNext<now)keyNext=now+.08
 while(keyNext<now+.35){
  if(keyLeft<=0){keyLeft=3+Math.floor(Math.random()*10);keyNext+=.6+Math.random()*1.9;continue}
  keyLeft--
  const big=keyLeft===0&&Math.random()<.35
  keyHit(keyNext,big)
  keyNext+=big?.22:.07+Math.random()*.09
 }
}
setInterval(keyTick,120)
document.addEventListener('visibilitychange',keyTick)

// The developer talks now and then: a speech bubble above him on Home, shown 5 s, then 10–15 s of quiet,
// shuffled so no line repeats until all have been said. Waits while the room is covered or the tab is hidden.
let talkLines=(L(cfg.talk)||[]).filter(Boolean)
let talkBag=[],talkTimer=0,talkHide=0,talkEl=null,talkLast=-1
const TALK_SHOW=5000,talkGap=()=>10000+Math.random()*5000 // each bubble stays 5 s, then 10–15 s of quiet
function talkVisible(){return active==='home'&&!dlg.open&&!document.hidden&&!$('#intro')&&ready}
function talkNext(){
 if(!talkBag.length){ // shuffle all lines (Fisher–Yates); a new round never starts with the line just shown
  talkBag=talkLines.map((_,i)=>i);for(let i=talkBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[talkBag[i],talkBag[j]]=[talkBag[j],talkBag[i]]}
  if(talkBag.length>1&&talkBag[talkBag.length-1]===talkLast)[talkBag[0],talkBag[talkBag.length-1]]=[talkBag[talkBag.length-1],talkBag[0]]}
 talkLast=talkBag.pop();return talkLines[talkLast]
}
function talkSchedule(ms){clearTimeout(talkTimer);if(talkLines.length)talkTimer=setTimeout(talkSay,ms)}
function talkSay(){
 if(!talkVisible()){talkSchedule(2000);return}
 if(roomFx.stretching){talkSchedule(1500);return} // no bubble mid-stretch
 const text=talkNext(),pos=layout.pos.developer;if(!pos)return talkSchedule(10000)
 talkEl??=Object.assign(document.createElement('div'),{className:'talk'})
 talkEl.setAttribute('role','status');talkEl.innerHTML='<span></span>';talkEl.firstChild.textContent=text;$('#zones').append(talkEl)
 const z=$('#zones').getBoundingClientRect(),k=z.width/layout.w,[,,w]=layout.rects.developer||[0,0,220]
 talkEl.style.fontSize=Math.max(13,Math.round(25*k*(tall?1.2:1)))+'px'
 talkEl.style.left=(pos[0]+w*.5)/layout.w*100+'%';talkEl.style.top=(pos[1]+extra+(tall?-10:-14))/layout.h*100+'%'
 talkEl.style.translate='-50% -100%';talkEl.classList.remove('out');talkEl.hidden=false
 // keep it inside the visible screen
 const r=talkEl.getBoundingClientRect(),vw=innerWidth,pad=8
 let dx=r.left<pad?pad-r.left:r.right>vw-pad?vw-pad-r.right:0
 talkEl.style.translate='calc(-50% + '+dx+'px) -100%'
 talkEl.style.setProperty('--tail',Math.round(-dx)+'px')
 clearTimeout(talkHide);talkHide=setTimeout(talkOut,TALK_SHOW)
 talkSchedule(TALK_SHOW+talkGap())
}
function talkOut(){if(talkEl){talkEl.classList.add('out');setTimeout(()=>{if(talkEl.classList.contains('out'))talkEl.hidden=true},250)}}
function talkReset(){clearTimeout(talkHide);talkOut();talkSchedule(talkGap())}
document.addEventListener('visibilitychange',()=>{if(document.hidden)talkOut()})
talkSchedule(4000)

// Language switch: new labels on the room spots, talk lines in the new language.
onLang(()=>{
 roomLabels();if(layout)zones()
 $('#sound').title=muted?T('unmute'):T('mute')
 talkLines=(L(cfg.talk)||[]).filter(Boolean);talkBag=[];clearTimeout(talkHide);talkOut()
 draw()
})
