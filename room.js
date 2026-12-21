'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),
 cfg=window.ROOM,A=window.ATLAS,bank={},canvas=$('#scene'),g=canvas.getContext('2d',{alpha:false}),
 stage=$('#stage'),home=$('#home'),page=$('#page'),dlg=$('#modal'),audio=$('#music');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let tall=false,mode='',layout,frame=0,wake=99,active='home',hover='',ready=false,muted=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function load(id,ext='png'){
 if(!bank[id]){let img=bank[id]=new Image();img.src='assets/'+id+'.'+ext}
 return bank[id].decode()
}
function sprite(id,key,x,y,w,h,context=g){
 let r=A[id].rects[key]
 context.drawImage(bank[id],...r,x,y,w||r[2],h||r[3])
}
function icon(key,cls='',sheet='interface'){
 const [x,y,w,h]=A[sheet].rects[key],[W,H]=A[sheet].size
 return '<span aria-hidden="true" class="sprite '+cls+'" style="aspect-ratio:'+w+'/'+h+';background-image:url(assets/'+sheet+'.png);background-position:'+x/(W-w)*100+'% '+y/(H-h)*100+'%;background-size:'+W/w*100+'% '+H/h*100+'%"></span>'
}
let msgTimer
function notify(s){clearTimeout(msgTimer);$('#toast').textContent=s;$('#toast').classList.add('show');msgTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
let ac
function chime(pitch=550,sec=.12,vol=.025){
 if(muted)return
 try{
 ac??=new (window.AudioContext||window.webkitAudioContext)()
 if(ac.state==='suspended')ac.resume()
 const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime
 o.type='triangle';o.frequency.value=pitch;v.gain.value=vol
 v.gain.exponentialRampToValueAtTime(.0001,t+sec);o.connect(v);v.connect(ac.destination);o.start();o.stop(t+sec)
 }catch{}
}
function soundToggle(){
 muted=!muted;audio.muted=muted;$('#sound').classList.toggle('off',muted)
 $('#sound').title=muted?'Unmute':'Mute';$('#sound').setAttribute('aria-pressed',String(muted))
 if(!muted)chime()
 updatePlayer()
}
$('#sound').onclick=soundToggle
$('#full').onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()
 }catch{notify('Full screen is unavailable in this browser.')}
}
const points={
 arcade:['My Games','games'],pc:['Skills','skills'],board:['About Me','about'],mail:['Contact','contact'],
 radio:['Room Radio','radio'],cat:['Wake the cat','cat'],cup:['Projects','projects'],sword:['Holy Sword of Kala','game1'],race:['Adrenaline Racing','game0'],jet:['Sky Hunters','game2'],developer:['About Me','about'],cupCoffee:['Coffee','coffee'],lamp:['Desk lamp','lamp'],figure:['Holy Sword of Kala','game1']
}
const menu=$('#menu'),map=$('#map')
function toggleMenu(flag){map.hidden=!flag; menu.setAttribute('aria-expanded',String(flag))}
menu.onclick=()=>toggleMenu(map.hidden)
map.innerHTML=Object.keys(points).slice(0,7).map(k=>'<button data-room="'+k+'">'+points[k][0]+'</button>').join('')
map.onclick=e=>{const k=e.target.dataset.room;if(k){toggleMenu(false);act(k)}}
home.addEventListener('pointerdown',e=>{if(!e.target.closest('#nav,#map'))toggleMenu(false)})
function act(key){
 const cmd=points[key][1]
 if(cmd==='cat'){wake=0;draw();chime(760,.22);setTimeout(()=>chime(1030,.3),110);return}
 if(cmd==='lamp'){lit=!lit;draw();chime(lit?620:280);return}
 if(cmd==='coffee'){steamUntil=frame+12;chime(880);return}
 if(cmd.startsWith('game')&&cmd!=='games'){selected=+cmd[4];show('games');return}
 if(cmd==='games'){selected=0;show('boot');return}
 show(cmd)
}
let lit=true,steamUntil=0
function zones(){
 let root=$('#zones');root.replaceChildren()
 for(let [k,[title]] of Object.entries(points)){
  let [x,y]=layout.pos[k]||layout.polygons.cat, [,,w,h]=layout.rects[k]||layout.polygons.cat
  if(k==='developer'){y+=h*.37;h*=.6}
  let b=document.createElement('button');b.className='zone';b.dataset.key=k;b.dataset.tip=title;b.setAttribute('aria-label',title)
  if(!['cup','board','sword','race','jet'].includes(k))y+=extra
  b.style.cssText='left:'+(x+w/2)/layout.w*100+'%;top:'+(y+h/2)/layout.h*100+'%;width:'+w/layout.w*100+'%;height:'+h/layout.h*100+'%;'
  b.classList.toggle('right',x>layout.w*.72);b.classList.toggle('left',x<layout.w*.1)
  b.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=k;draw()}}
  b.onpointerleave=b.onblur=()=>{hover='';draw()}
  b.onfocus=()=>{if(b.matches(':focus-visible')){hover=k;draw()}}
  b.onclick=()=>{hover='';act(k)};root.append(b)
 }
}
const vids={}
for(let [key,path] of Object.entries(cfg.videos))if(path){
 let v=vids[key]=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.src=path;v.play().catch(()=>{})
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
function videoLoop(){
 if(active==='home'&&!document.hidden&&ready)for(let k in vids)screenVideo(k==='pc'?'gameScreen':'arcadeScreen',vids[k])
 requestAnimationFrame(videoLoop)
}
if(Object.keys(vids).length){
 requestAnimationFrame(videoLoop)
 document.addEventListener('pointerdown',()=>{if(active==='home')Object.values(vids).forEach(v=>v.play().catch(()=>{}))})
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
 g.globalAlpha=.75
 for(let i=x;i<x+w;i+=160)for(let j=tall?190:0;j<y+170;j+=160)sprite('motion','rain'+(frame%20),i,j)
 g.globalAlpha=.45
 for(let i=0;i<39;i++){
 let px=x+(i*137)%w,py=(i*113+frame*2)%y
 g.fillStyle='#b2edff';g.fillRect(px,py,1,5+i%6);g.fillRect(px-1,py+5+i%6,2,2)
 }
 g.fillStyle='#ffde90'
 for(let i=0;i<50;i++){g.globalAlpha=.14+.21*Math.sin(i+frame/3);g.fillRect(x+((i*103)%w)+Math.sin(frame*.55+i)*4,y+7+i*31%54,5+i%7,1.6)}
 g.restore()
 glow(tall?596:1012,tall?478+Math.round((layout.h-1672)*.54):28,6+Math.sin(frame*.55)*3,'#ff8366')
}
function draw(){
 if(!ready)return
 const f=frame,t=tall,breath=Math.round(Math.sin(f*.52)*1.4)
 g.drawImage(adaptiveBase||bank[mode+'-base'],0,0)
 weather()
 for(let k of layout.order){
  if(k==='sound'||k==='full')continue
  let [x,y]=layout.pos[k]
  if(!['cup','shelf','board','sword','race','jet','logo'].includes(k))y+=extra
  let hl=k===hover&&k!=='developer'
  g.save()
  if(hl){g.shadowColor='#ffd777';g.shadowBlur=14;g.filter='brightness(1.16)'}
  if(k==='developer'){
    sprite(mode+'-type','type'+f%10,x-4,y-4)
  }else sprite(mode,k,x,y)
  g.restore()
  if(k==='codeScreen')code()
  if(k==='gameScreen')screenVideo(k,vids.pc)
  if(k==='arcadeScreen')screenVideo(k,vids.arcade)
 }
 let cat=wake<20?'wake'+String(wake).padStart(2,'0'):'sleep0'+f%10
 g.save();g.translate(0,extra);g.save();g.fillStyle='#110d1799';g.beginPath();g.ellipse(t?789:1424,t?1425:849,106,19,0,0,7);g.fill()
 if(hover==='cat'){g.shadowColor='#ffe598';g.shadowBlur=14}
 sprite('cat',cat,t?667:1285,t?1312:750,t?248:249,t?140:131)
 g.restore()
 g.save();g.globalAlpha=.72;sprite('motion','steam'+f%20,t?294:531,t?1006:528,t?54:68,t?61:76)
 if(f<steamUntil)sprite('motion','steam'+(f+8)%20,t?283:528,t?969:483,82,120)
 g.restore()
 if(!lit){g.fillStyle='#05153270';g.fillRect(0,-extra,canvas.width,canvas.height)}
 else glow(t?321:550,t?859:420,115+breath*4,'#ffac453d')
 glow(t?498:793,(t?963:478)+breath,12+breath,'#54ffc683')
 glow(t?160:252,t?1139:619,6+Math.cos(f)*2,'#ff5555ce')
 if(f%40<20)sprite('motion','shine'+f%20,t?765:1270,t?383+Math.round((layout.h-1672)*.54)-extra:134,37,37)
 if(!audio.paused&&!muted)sprite('motion','eq'+f%20,t?150:205,t?1468:843,t?81:70,t?28:19)
 g.restore()
}

let extra=0,adaptiveBase=null,req=0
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
async function resize(){
 const id=++req,portrait=innerWidth<innerHeight,next=portrait?'tall':'wide',l=A[next]
 // Preserve the art's aspect ratio. Spare space gets a softly extended backdrop.
 let scale=Math.min(innerWidth/l.w,innerHeight/l.h)
 const free=portrait?Math.min(440,Math.round(innerHeight/scale-l.h)):0
 const width=l.w*scale,height=(l.h+free)*scale
 stage.style.width=width+'px';stage.style.height=height+'px'
 home.style.setProperty('--bg','url(assets/'+next+'-base.webp)')
 home.style.setProperty('--top',Math.max(0,(innerHeight-height)/2)+'px')
 home.style.setProperty('--right',Math.max(0,(innerWidth-width)/2)+'px')
 if(mode===next&&ready&&layout.h===l.h+free)return
 ready=false
 await Promise.all([load(next),load(next+'-type'),load(next+'-base','webp'),load('motion'),load('cat')])
 if(req!==id)return
 mode=next;layout=l;tall=portrait;extra=0;adaptiveBase=null;if(free>0)[layout,extra]=extendPortrait(l,free)
 canvas.width=l.w;canvas.height=layout.h;zones()
 $('#sound').innerHTML=icon('sound','',mode);$('#full').innerHTML=icon('full','',mode)
 ready=true;draw()
}
window.addEventListener('resize',resize)
resize().catch(()=>notify('Please extract the entire ZIP before opening index.html.'))
setInterval(()=>{
 if(document.hidden)return
 if(active==='home'){
  if(!reduced)frame++
  if(wake<20)wake++
  if(!reduced||wake<=20)draw()
 }
},200)
