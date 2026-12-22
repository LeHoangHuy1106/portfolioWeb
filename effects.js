'use strict'
// Small one-shot UI effects. Room animations are sampled by the existing draw() loop.
const fx=(()=>{
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const light=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4
 const touch=matchMedia('(hover: none)')
 if(light)document.documentElement.classList.add('lightFx')
 const running=new Set()
 motion.addEventListener('change',e=>{
  reduced=e.matches
  if(reduced)for(const a of running)a.finish()
  Object.values(vids).forEach(v=>reduced||active!=='home'?v.pause():v.play().catch(()=>{}))
  draw()
 })
 function animate(el,frames,ms,steps,done){
  if(!el||motion.matches||!el.animate){done?.();return}
  const a=el.animate(frames,{duration:ms,easing:'steps('+steps+',end)'})
  running.add(a)
  a.onfinish=()=>{running.delete(a);done?.()}
  a.oncancel=()=>running.delete(a)
  return a
 }
 // Move between measured DOM positions. The desktop itself clips at the monitor bezel.
 function fly(el,target,opening,done){
  if(motion.matches||!el.animate){done?.();return}
  const r=el.getBoundingClientRect(),b=target?.getBoundingClientRect()
  const visible=b?.width&&b.right>0&&b.left<innerWidth&&b.top<innerHeight&&b.bottom>0
  const x=visible?b.left+b.width/2-r.left-r.width/2:0
  const y=visible?b.top+b.height/2-r.top-r.height/2:0
  const scale=visible?Math.min(.65,b.width/r.width,b.height/r.height):.65
  const small={transform:'translate('+x+'px,'+y+'px) scale('+scale+')',opacity:.12}
  const full={transform:'none',opacity:1}
  return animate(el,opening?[small,full]:[full,small],opening?205:145,opening?4:3,done)
 }
 function label(el){
  if(!el||reduced)return
  const name=el.querySelector(':scope>span:last-child')
  if(!name)return
  name.classList.remove('inverting')
  void name.offsetWidth
  name.classList.add('inverting')
 }
 function copied(b){
  if(reduced||!b.isConnected)return
  const t=document.createElement('span'),r=b.getBoundingClientRect(),d=dlg.getBoundingClientRect()
  t.textContent=T('copied');t.className='copiedFx';t.ariaHidden='true'
  t.style.cssText='top:'+(r.top-d.top+dlg.scrollTop)+'px;left:'+(r.left-d.left)+'px'
  dlg.append(t)
  animate(t,[{transform:'translateY(-55%)'},{transform:'translateY(-180%)',opacity:0}],720,8,()=>t.remove())
 }
 // A brief, dim sweep of CRT static, generated only once per visit.
 let grain
 function noise(){
  if(reduced)return
  if(!grain){
   grain=document.createElement('canvas');grain.width=144;grain.height=90
   grain.className='staticFx';grain.ariaHidden='true'
   const c=grain.getContext('2d'),img=c.createImageData(144,90)
   for(let i=0;i<img.data.length;i+=4){
    const v=Math.random()*210
    img.data.set([v,v+14,v+24,255],i)
   }
   c.putImageData(img,0,0)
  }
  document.body.append(grain)
  animate(grain,[{transform:'translate(0,0)',opacity:.16},{transform:'translate(-12%,-8%)',opacity:0}],115,3,()=>grain.remove())
 }
 // Do not change the stage's own transform: it already includes portrait and wide camera crops.
 let camera=null,lastScreen='arcadeScreen'
 function zoom(key,enter,done){
  camera?.cancel();camera=null
  if(!ready||reduced||!layout.polygons[key]){done?.();return}
  lastScreen=key
  const q=layout.polygons[key],b=stage.getBoundingClientRect()
  const x=b.left+(q[0]+q[4])*.5*b.width/layout.w,y=b.top+((q[1]+q[5])*.5+extra)*b.height/layout.h
  const sc=light?2.35:3.45
  const inRoom={transform:'none'}
  const close={transform:'scale('+sc+') translate('+(innerWidth/2-x)+'px,'+(innerHeight/2-y)+'px)'}
  camera=animate(home,enter?[inRoom,close]:[close,inRoom],enter?345:310,6,()=>{
   camera=null
   if(enter)noise()
   done?.()
  })
 }
 function enter(where,key){
  if(!camera){hover='';draw();zoom(key,true,()=>show(where))}
 }
 function settle(){camera?.cancel();camera=null}
 function leave(){
  noise();zoom(lastScreen,false)
 }
 return {motion,light,touch,animate,fly,label,copied,enter,leave,settle,get zooming(){return !!camera}}
})()

// All room audio goes through the same gain, including effects that are still ringing
// when a trailer starts. Music has its own controls.
let sfxBus
function quietFX(){
 return muted||document.hidden||Array.from(document.querySelectorAll('.ngplayer video')).some(v=>!v.paused&&!v.ended&&!v.muted&&v.volume>0)
}
function refreshFX(){
 if(!sfxBus)return
 const t=ac.currentTime
 sfxBus.gain.cancelScheduledValues(t)
 sfxBus.gain.setTargetAtTime(quietFX()?0:1,t,.008)
}
function effectsBus(){
 if(!sfxBus){
  sfxBus=ac.createGain();sfxBus.connect(ac.destination)
  sfxBus.gain.value=quietFX()?0:1
 }
 return sfxBus
}
for(const event of ['play','pause','volumechange','ended','emptied']){
 document.addEventListener(event,e=>{if(e.target.closest?.('.ngplayer'))refreshFX()},true)
}
document.addEventListener('visibilitychange',refreshFX)
function soundFx(type){
 if(reduced||quietFX())return
 if(type==='tick'){
  const now=performance.now()
  if(!navigator.userActivation?.hasBeenActive||now-(soundFx.last||0)<165)return
  soundFx.last=now;chime(880,.045,.006);return
 }
 if(type==='error'){chime(147,.22,.035);return}
 if(type==='open'||type==='close'){
  const open=type==='open'
  chime(open?392:587,.15,.028)
  chime(open?587:392,.2,.024,.068)
  return
 }
 if(!ac||ac.state!=='running')return
 const storm=type==='thunder',seconds=storm?1.6:.135
 const n=ac.createBufferSource(),buf=ac.createBuffer(1,Math.ceil(seconds*ac.sampleRate),ac.sampleRate)
 const samples=buf.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 n.buffer=buf
 const low=ac.createBiquadFilter(),amp=ac.createGain(),t=ac.currentTime
 low.type='lowpass';low.frequency.value=storm?145:1050
 amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(storm ? .32 : .045,t+(storm ? .17 : .009))
 amp.gain.exponentialRampToValueAtTime(.0001,t+seconds)
 n.connect(low);low.connect(amp);amp.connect(effectsBus());n.start()
}

// Room props and the cat live on the lofi sheet. Each orientation has a second
// sheet for the seated character, independent chair and clean monitor background.
const roomFx=(()=>{
 const sheet=new Image()
 sheet.src='assets/lofi.webp?v=2'
 const loaded=()=>sheet.complete&&sheet.naturalWidth>0
 const hints=['arcade','codeScreen','gameScreen','board','mail','radio','cat'].filter(k=>!window.ROOM?.privateMode||(k!=='mail'&&k!=='board'))
 let elapsed=0,last=0,hint='',stormAt=35000+Math.random()*20000,lightning=0
 let walkAt=11500,stretchAt=21500,stretch=-1,cycle=0,pet=null,walking=false,near=false
 let zone=null,zoneX=0,zoneY=0,artScale=1
 const jitter=()=>Math.random()*16000
 function update(now){
  const dt=Math.min(220,Math.max(0,now-last));last=now
  hint='';lightning=0
  if(reduced){
   if(walking)walkAt=elapsed+11500
   pet=null;walking=false;stretch=-1;resetZone();return
  }
  if(!talkVisible()||fx.zooming)return
  elapsed+=dt
  const age=elapsed-350
  if(age>=0&&!hover){
   const n=Math.floor(age/195)
   if(n<hints.length)hint=hints[n]
   else if(fx.touch.matches&&age%8000<490)hint=hints[(Math.floor(age/8000)-1)%hints.length]
  }
  if(elapsed>=stormAt){
   if(elapsed-stormAt<110)lightning=elapsed-stormAt<38 ? .32 : .13
   else{
    stormAt=elapsed+31000+Math.random()*28000
    soundFx('thunder')
   }
  }
  if(!loaded())return
  stretch=-1
  const s=elapsed-stretchAt
  // Stretch about every 25–30 s (start to start). It waits while a speech bubble is up, so the two don't overlap.
  if(s>=0&&s<dt+1&&talkEl&&!talkEl.hidden&&!talkEl.classList.contains('out'))stretchAt=elapsed+1500
  else if(s>=0){
   if(s>3850){stretchAt=elapsed+21150+Math.random()*5000;cycle++}
   else stretch=s<510||s>=3380?0:s<1040||s>=2780?1:2
  }
  if(!walking&&elapsed>=walkAt){
   if(wake<20||hover==='cat'||near)walkAt=elapsed+1800
   else{walking=true;walkAt=elapsed}
  }
  if(walking)walk(elapsed-walkAt)
 }
 // Art coordinates are independent of the crop and display scale. Keep feet on the rug.
 function walk(t){
  const dist=tall?98:252,leg=tall?1480:2960,turn=1530
  const stand=[0,1,1,2,3],pause=[3,4,4,5,6,7,6,6,5,4,3]
  const span=stand.length*155
  let x=0,i=0,row=1,flip=false
  if(t<span)i=stand[Math.floor(t/155)]
  else if((t-=span)<leg){x=t/leg;row=0;i=Math.floor(t/140)%8}
  else if((t-=leg)<turn){x=1;i=pause[Math.floor(t/turn*pause.length)];flip=t>turn*.67}
  else if((t-=turn)<leg){x=1-t/leg;row=0;flip=true;i=Math.floor(t/140)%8}
  else if((t-=leg)<turn){i=pause[Math.floor(t/turn*pause.length)];flip=t<turn*.45}
  else if((t-=turn)<span)i=stand[stand.length-1-Math.floor(t/155)]
  else{pet=null;walking=false;walkAt=elapsed+27000+jitter();resetZone();return}
  pet={dx:Math.round(-dist*x),dy:Math.round(x*(tall?-6:20)),i,row,flip}
  if(!zone?.isConnected){zone=zoneCat;zoneX=zoneY=0}
  if(zone&&(zoneX!==pet.dx||zoneY!==pet.dy)){
   zoneX=pet.dx;zoneY=pet.dy
   zone.style.transform='translate(-50%,-50%) translate('+(zoneX/layout.polygons.cat[2]*100)+'%,'+(zoneY/layout.polygons.cat[3]*100)+'%)'
  }
 }
 function resetZone(){
  if(zone){zone.style.transform='';zone=null}
 }
 function catNear(e){
  if(e.type==='pointerleave'){near=false;return}
  if(e.pointerType!=='mouse'||!zoneCat||!ready||reduced)return
  const r=zoneCat.getBoundingClientRect()
  near=e.clientX>=r.left-22&&e.clientX<=r.right+22&&e.clientY>=r.top-25&&e.clientY<=r.bottom+18
 }
 let zoneCat
 function trackCat(b){zoneCat=b;near=false}
 function cat(){
  const dy=pet?.dy||0,x=(tall?667+TALL_MOVE.cat[0]:1285)+(pet?.dx||0),y=(tall?1312+TALL_MOVE.cat[1]:750)+dy
  const bottom=y+(tall?132:124)
  g.save();g.fillStyle='#110d1766';g.beginPath();g.ellipse(x+127,bottom-6,pet?94:108,14,0,0,7);g.fill()
  if(hover==='cat'||hint==='cat'){g.shadowColor='#ffdb83';g.shadowBlur=14}
  if(pet){
   const {i,row,flip}=pet
   g.translate(x+124,bottom);if(flip)g.scale(-1,1)
   g.drawImage(sheet,row*896+i%4*224,(i>>2)*144,224,144,-119,-145,238,153)
  }else{
   const peek=!reduced&&(near||hover==='cat')
   const key=!reduced&&wake<20?'wake'+String(wake).padStart(2,'0'):peek?'wake0'+(frame%11===0?2:3):'sleep0'+frame%10
   sprite('cat',key,x,y,tall?248:249,tall?140:131)
  }
  g.restore()
  return [x+124,y-(pet?40:20)]
 }
 // Four columns of unoccluded poses. Slots 0–9 type, 10–12 stretch,
 // 13 is the foreground chair, 14 the monitor and keyboard, 15 the floor.
 function developer(f,k){
  const img=bank['developer-'+mode]
  const w=tall?336:416,h=tall?524:624
  if(k==='chair')return [img,[w,3*h,...layout.rects.chair.slice(2)],0,0]
  const i=stretch<0?f%10:10+stretch
  return [img,[i%4*w,Math.floor(i/4)*h,w,h],tall?-28:-36,tall?-86:-104]
 }
 function monitor(){
  const img=bank['developer-'+mode]
  if(tall)g.drawImage(img,672,1572,175,135,376,889+extra,175,135)
  else g.drawImage(img,832,1872,230,174,640,386,230,174)
 }
 function keyboard(){
  const img=bank['developer-'+mode]
  if(tall)g.drawImage(img,1008,1572,309,225,336,1140+extra,309,225)
  else g.drawImage(img,1248,1872,400,240,584,700+extra,400,240)
  if(tall)g.drawImage(img,672,1752,307,116,337,1024+extra,307,116)
  else g.drawImage(img,832,2052,410,140,592,560,410,140)
 }
 function fitWall(m){
  const small=!!cam,s=small ? .58 : .74
  const [ox,oy]=m.pos.board,[,,w,h]=m.rects.board
  const x=small?Math.min(748,m.w-cam.R-9-Math.round(w*s)):Math.round(ox+w*(1-s)/2)
  const y=small?m.pos.shelf[1]+167:Math.round(oy+h*(1-s)+8)
  m.pos.board=[x,y];m.sc={...m.sc,board:s}
  // Use the original, unscaled pinboard polygon for both layouts.
  const source=A[small?'tall':'wide'],[bx,by]=source.pos.board
  m.polygons.board=source.polygons.board.map((v,i)=>Math.round(i%2?y+(v-by)*s:x+(v-bx)*s))
  return m
 }
 // Read wall time, not the animation counter. A hidden tab never introduces drift.
 function clock(){
  if(!loaded())return
  const [bx,by]=layout.pos.board,cx=Math.round(bx+layout.rects.board[2]*layout.sc.board/2)
  // Allow for the fixed controls even when the landscape artwork is cropped.
  const headroom=Math.max(78,Math.ceil(42/artScale))
  const size=tall?103:Math.min(139,Math.max(64,by-artTop-headroom-13))
  const y=by-size-(tall?14:13)
  const now=new Date(),sec=now.getSeconds(),min=now.getMinutes()+sec/60,hour=now.getHours()%12+min/60
  g.save();g.translate(cx,Math.round(y+size/2))
  g.shadowColor='#150716aa';g.shadowBlur=5;g.shadowOffsetY=4
  g.drawImage(sheet,1792,0,160,160,-size/2,-size/2,size,size)
  g.shadowColor='transparent'
  const hand=(angle,length,width,color,tail)=>{
   g.save();g.rotate(angle*Math.PI*2);g.fillStyle=color
   g.fillRect(-width/2,-size*length,width,size*(length+tail));g.restore()
  }
  hand(hour/12,.18,6,'#17192a',.026)
  hand(min/60,.28,4,'#11263b',.036)
  hand(sec/60,.334,2.1,'#d33223',.075)
  g.fillStyle='#2b1824';g.fillRect(-4,-4,8,8);g.fillStyle='#ffc34b';g.fillRect(-2,-2,4,4)
  g.restore()
 }
 function street(x,y,w){
  if(reduced)return
  const p=(elapsed%16700)/6300
  if(p<1){
   const u=Math.round(x+p*w),v=y+11+Math.round(Math.sin(3*p)*3)
   g.globalAlpha=.7;g.fillStyle='#ffceb0'
   g.fillRect(u,v,5,3);g.fillRect(u+10,v,5,3)
   g.globalAlpha=.22;g.fillRect(u-4,v+5,16,2)
  }
  if(lightning){g.globalAlpha=lightning;g.fillStyle='#d4e8ff';g.fillRect(x,0,w,canvas.height)}
 }
 function dust(){
  if(reduced||!lit)return
  g.save()
  const x=tall?313:529,y=tall?872:425
  for(let i=0;i<(fx.light?5:14);i++){
   const a=elapsed/3500+i*9,h=(i*33+elapsed*.009)%153
   g.globalAlpha=(.33+.23*Math.sin(a*1.5))*Math.sin(h/153*Math.PI)
   g.fillStyle='#fff2b2'
   const s=i%4?2:3
   g.fillRect(Math.round(x-32-i*37%53+h*.18+Math.sin(a)*15),Math.round(y+157-h),s,s)
  }
  g.restore()
 }
 function screen(k){
  if(reduced)return
  const q=layout.polygons[k]
  const y0=Math.min(q[1],q[3]),y1=Math.max(q[5],q[7])
  g.save();g.translate(0,extra);g.beginPath()
  for(let j=0;j<8;j+=2)g.lineTo(q[j],q[j+1])
  g.closePath();g.clip();g.fillStyle='#010923';g.globalAlpha=.115
  for(let y=y0;y<y1;y+=5)g.fillRect(q[0],y,q[4]-q[0]+8,1)
  if((frame+q[0])%97===0){g.fillStyle='#d9ffff';g.globalAlpha=.075;g.fillRect(q[0],y0,q[4]-q[0]+8,y1-y0)}
  g.restore()
 }
 function label(){
  if(!hover||!points[hover]||dlg.open||fx.zooming)return
  const k=hover,txt=points[k][0],pos=k==='cat'?layout.polygons.cat:layout.pos[k]
  if(!pos)return
  const rect=k==='cat'?pos:layout.rects[k],sc=layout.sc?.[k]||1
  const left=cam?.L||0,right=layout.w-(cam?.R||0),top=tall?cam.top:artTop
  const x=pos[0]+rect[2]*sc/2+(k==='cat'?pet?.dx||0:0)
  const y=pos[1]+(['board','sword','race','jet'].includes(k)?0:extra)+(k==='cat'?(pet?.dy||0)-20:0)
  g.save()
  const size=tall?31:Math.min(k==='board'?28:44,Math.max(26,Math.round(16/artScale)))
  g.font=size+'px '+canvasFont();g.textAlign='center';g.textBaseline='middle'
  const w=Math.min(right-left-24,Math.ceil(g.measureText(txt).width)+32),h=size+13
  const mid=Math.round(Math.max(left+w/2+10,Math.min(right-w/2-10,x)))
  const flip=k==='board'||y-top<h+40
  const bottom=Math.round(flip?y+rect[3]*sc+h+23:y-23)
  g.fillStyle='#091729';g.fillRect(mid-w/2-3,bottom-h-3,w+6,h+7)
  g.fillStyle='#e4bc78';g.fillRect(mid-w/2,bottom-h,w,h)
  g.fillStyle='#091729';g.fillRect(mid-w/2+2,bottom-h+2,w-4,h-4)
  g.fillStyle='#fff1cb';g.fillText(txt,mid,bottom-h/2+2,w-22)
  const bob=reduced?0:Math.round(3*Math.sin(elapsed/360))
  g.translate(Math.round(Math.min(right-13,Math.max(left+13,x))),flip?bottom-h-7+bob:bottom+7+bob)
  if(flip)g.scale(1,-1)
  for(let i=0;i<4;i++){
   const n=12-i*3
   g.fillStyle='#101628';g.fillRect(-n-2,i*3-2,n*2+4,7)
  }
  g.fillStyle='#ffda82'
  for(let i=0;i<4;i++)g.fillRect(-12+i*3,i*3,24-i*6,3)
  g.restore()
 }
 // Start a stretch right away (private build: tapping the developer). The 25–30 s rhythm continues after it.
 function stretchNow(){if(stretch<0)stretchAt=elapsed}
 return {update,stretchNow,setScale(value){artScale=value},developer,monitor,keyboard,fitWall,clock,street,dust,screen,cat,trackCat,catNear,label,
  get stretching(){return stretch>=0},get hint(){return hint},get walking(){return walking}}
})()
