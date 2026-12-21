'use strict';
let selected=0,track=0,bootTimer,clockTimer,prevFocus,folder=-1;
const roomButton='<button class="btn back" data-go="home"><b>←</b> Room</button>'
const topbar=(title,right='')=>'<header>'+roomButton+'<h1>'+title+'</h1><aside>'+right+'</aside></header>'
const art=(key,cls='')=>icon(key,cls,'games')
function modal(html){
 dlg.innerHTML='<button aria-label="Close" class="close" data-close>×</button>'+html
 dlg.showModal()
}
function closeModal(){dlg.close();dlg.innerHTML=''}
dlg.addEventListener('click',e=>{if(e.target===dlg){let b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeModal()}})
dlg.oncancel=e=>{e.preventDefault();closeModal()}
function show(where){
 if(dlg.open)closeModal()
 toggleMenu(false)
 clearInterval(bootTimer);clearInterval(clockTimer)
 if(active==='home')prevFocus=document.activeElement
 hover='';active=where
 home.hidden=where!=='home';page.hidden=where==='home'
 page.className=where;page.innerHTML='';page.scrollTop=0
 Object.values(vids).forEach(v=>where==='home'?v.play().catch(()=>{}):v.pause())
 chime(where==='home'?345:535)
 if(where==='home'){draw();if(prevFocus?.isConnected)prevFocus.focus({preventScroll:true});return}
 const render={boot,games,skills,about,contact,radio,projects}[where]
 render()
 if(where!=='boot')page.querySelector('button')?.focus({preventScroll:true})
}
function boot(){
 page.innerHTML=roomButton+'<div class="bootpanel">'+icon('pad')+'<h1>HH ARCADE</h1><div class="meter"><i></i></div><p role="status"></p><button class="skip" data-go="games">Skip ▸</button></div>'
 const start=performance.now(),labels=['Power on','Checking controls','Loading games','Ready!']
 let last=-1
 function step(){
 const pct=Math.min(100,Math.floor((performance.now()-start)/(reduced?5:19))),t=pct<27?0:pct<57?1:pct<92?2:3
 if(last!==t){chime(270*2**(t/2),.22);last=t}
 $('.meter i').style.width=pct+'%';$('.bootpanel p').textContent=labels[t]+'   '+pct+'%'
 if(pct===100){clearInterval(bootTimer);show('games')}
 }
 bootTimer=setInterval(step,45);step()
}
function games(){
 page.innerHTML=topbar('MY GAMES','<span id="count"></span>')+'<div id="hero"></div><div id="choices" aria-label="Game list">'+cfg.games.map((v,i)=>'<button class="tile" data-game="'+i+'">'+art(v.art)+'<span>'+esc(v.name)+'</span></button>').join('')+'</div>'
 pick(selected)
}
function pick(i){
 const n=cfg.games.length;selected=(i+n)%n
 const v=cfg.games[selected],name=v.name.split(' '),last=name.pop()
 $('#count').textContent=String(selected+1).padStart(2,0)+' / '+String(n).padStart(2,0)
 $('#hero').innerHTML='<div class="artbox">'+art(v.art)+(v.video?'<video autoplay muted loop playsinline src="'+esc(v.video)+'"></video>':'')+'</div><div class="gamecopy"><h2>'+esc(name.join(' '))+' <em>'+esc(last)+'</em></h2><p>'+esc(v.genre)+'</p><div class="actions">'+(v.url?'<a target="_blank" rel="noopener" href="'+esc(v.url)+'" class="btn gold">▶ Play Demo</a>':'<button class="btn gold" data-preview>▸ Preview</button>')+'<button class="btn" data-details>Details</button></div></div>'
 const video=$('#hero video');if(video)video.onerror=()=>video.remove()
 $$('.tile').forEach((b,j)=>{b.setAttribute('aria-pressed',j===selected);if(j===selected){let row=$('#choices');row.scrollTo({left:b.offsetLeft-(row.clientWidth-b.clientWidth)/2,behavior:reduced?'instant':'smooth'})}})
}
function details(preview){
 let v=cfg.games[selected]
 modal('<div class="details'+(preview?' preview':'')+'">'+art(v.art)+'<h2>'+esc(v.name)+'</h2>'+(preview?'<p>'+esc(v.genre)+' · Concept art</p>':'<p>'+esc(v.description)+'</p><div class="stack">'+v.stack.map(s=>'<span>'+esc(s)+'</span>').join('')+'</div>')+'<div class="actions"><button class="btn" data-step="-1">← Prev</button><button class="btn gold" data-step="1">Next →</button></div></div>')
}
function projects(){
 page.innerHTML=topbar('PROJECTS')+'<div class="projectList">'+cfg.games.map((v,i)=>'<button data-project="'+i+'">'+art(v.art)+'<div><h2>'+esc(v.name)+'</h2><p>'+esc(v.genre)+'</p></div><b>→</b></button>').join('')+'</div>'
}
function skills(){
 page.innerHTML=topbar('Skills Desktop','<span id="time"></span>')+'<div class="workspace"><div class="folders">'+cfg.skills.map(([k,n],i)=>'<button data-folder="'+i+'">'+icon(k)+'<span>'+esc(n)+'</span></button>').join('')+'</div><div id="explorer" hidden></div></div><div class="taskbar">'+icon('pad')+'<button id="taskFolder">'+icon('folder')+'<span>Files</span></button><button data-go="radio">'+icon('tape')+' Radio</button><span>▂ ▄ ▆</span></div>'
 const clock=()=>$('#time').textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
 clock();clockTimer=setInterval(clock,15000)
 $('#taskFolder').onclick=()=>{if($('#explorer').hidden)openFolder(Math.max(0,folder));else $('#explorer').hidden=true}
 folder=-1
 if(innerWidth>innerHeight&&innerWidth>=750)openFolder(0)
}
function openFolder(i){
 folder=i;let [symbol,label,items]=cfg.skills[i],w=$('#explorer')
 $$('.folders button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 w.hidden=false;$('#taskFolder span:last-child').textContent=label
 w.innerHTML='<div class="titlebar">'+icon('folder')+esc(label)+'<span></span><button aria-label="Minimize" data-min>−</button><button aria-label="Maximize" data-max>□</button><button aria-label="Close" data-x>×</button></div><div class="apps">'+items.map(([name],j)=>'<button data-skill="'+j+'"><i style="--tone:'+['#70daca','#ffe071','#83bfff','#ff9488'][j%4]+'">'+esc(({Unity:'◈','Three.js':'△',JavaScript:'JS',HTML:'<>',CSS:'#',MongoDB:'M',Django:'dj','React Native':'⚛',Canvas:'▦','Node.js':'JS'})[name]||name.slice(0,2))+'</i>'+esc(name)+'</button>').join('')+'</div><div class="status">'+items.length+' items</div>'
}
function skill(j){
 const [name,note,game]=cfg.skills[folder][2][j]
 modal('<div class="info">'+icon(cfg.skills[folder][0])+'<h2>'+esc(name)+'</h2><p>'+esc(note)+'</p>'+(game!==undefined?'<button class="btn gold" data-project="'+game+'">'+esc(cfg.games[game].name)+' →</button>':'')+'</div>')
}
function about(){
 page.innerHTML=topbar('ABOUT ME')+'<div class="board"><figure class="polaroid">'+icon('portrait')+'<figcaption>'+esc(cfg.name)+'</figcaption><small>◆ '+esc(cfg.location)+'</small></figure><article class="note"><h2>Hi, I’m '+esc(cfg.name)+'!</h2><h3>'+esc(cfg.title)+'</h3><p>'+esc(cfg.bio)+'</p>'+icon('doodle')+'</article><div class="sketch"><button aria-label="Adrenaline Racing" data-project="0">'+icon('car')+'</button><button aria-label="Holy Sword of Kala" data-project="1">'+icon('island')+'</button></div></div><div class="actions">'+(cfg.cv?'<a class="btn gold" href="'+esc(cfg.cv)+'" download>↓ Download CV</a>':'<button class="btn gold" data-print>↓ Print profile</button>')+'<button class="btn" data-go="contact">✉ Contact Me</button></div>'
}
function printProfile(){
 let doc=document.createElement('section');doc.id='printable'
 doc.innerHTML='<h1>'+esc(cfg.name)+'</h1><h3>'+esc(cfg.title)+' · '+esc(cfg.location)+'</h3><p>'+esc(cfg.email)+'</p><p>'+esc(cfg.bio)+'</p><h2>Projects</h2>'+cfg.games.map(v=>'<h3>'+esc(v.name)+'</h3><p>'+esc(v.description)+'</p>').join('')+'<h2>Skills</h2>'+cfg.skills.map(([,title,items])=>'<p><strong>'+esc(title)+'</strong> · '+items.map(i=>esc(i[0])).join(', ')+'</p>').join('')
 document.body.append(doc);window.print();doc.remove()
}
let draft={name:'',email:'',message:''}
function contact(){
 page.innerHTML=topbar('CONTACT')+'<div class="letterbox"><div class="address">'+icon('box')+'<h2>Let’s make a game!</h2><p>'+esc(cfg.name)+' · '+esc(cfg.title)+'</p><div>'+(cfg.email?'<a href="mailto:'+esc(cfg.email)+'">'+esc(cfg.email)+'</a>':'Local draft · Delivery not configured')+'</div></div><form class="note" id="letter">'+icon('mail')+'<h2>New message</h2><label>Your name<input name="name" required maxlength="70" autocomplete="name"></label><label>Email<input type="email" required autocomplete="email" maxlength="160" name="email"></label><label>Message<textarea name="message" rows="4" maxlength="2000" required></textarea></label><div class="actions"><button class="btn gold" type="submit">'+(cfg.email?'Open mail app':'Save draft')+'</button><button class="btn" type="button" data-copy>Copy</button></div><output></output></form></div>'
 const form=$('#letter')
 for(let key in draft)form.elements[key].value=draft[key]
 form.oninput=()=>{draft=Object.fromEntries(new FormData(form));$('output').textContent=''}
 const text=()=>draft.name+' <'+draft.email+'>\n\n'+draft.message
 form.onsubmit=e=>{
   e.preventDefault();form.oninput()
   if(cfg.email){
    location.href='mailto:'+cfg.email+'?subject='+encodeURIComponent('Game project • '+draft.name)+'&body='+encodeURIComponent(text())
    $('output').textContent='Send from your email app.'
   }else{
    let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text()],{type:'text/plain;charset=utf-8'}));a.download='message.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    $('output').textContent='Draft only. No message sent.'
   }
 }
 $('[data-copy]').onclick=async()=>{
   form.oninput()
   if(!draft.message.trim()){$('textarea').focus();return}
   try{await navigator.clipboard.writeText(text());$('output').textContent='Message copied.'}
   catch{const tmp=document.createElement('textarea');tmp.value=text();form.append(tmp);tmp.select();let ok=document.execCommand('copy');tmp.remove();$('output').textContent=ok?'Message copied.':'Select the message to copy.'}
 }
}
const list=cfg.tracks
audio.volume=.6
if(list.length)audio.src=list[0].src
const fmt=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00'
function radio(){
 page.innerHTML=topbar('ROOM RADIO','<button data-mute></button>')+'<div class="deck"><div class="turntable"><div class="playerDisc">'+icon('vinyl')+'<i></i></div><h2 id="song"></h2><p id="artist"></p><div class="timeline"><span id="elapsed"></span><input aria-label="Seek" type="range" id="seek" min="0" max="1000"><span id="duration"></span></div><div class="transport"><button aria-label="Previous" data-track="-1">◀◀</button><button class="btn gold" id="play"></button><button aria-label="Next" data-track="1">▶▶</button></div></div><div class="playlist"><div>'+icon('tape')+'<h2>Playlist</h2><span>'+String(list.length).padStart(2,'0')+'</span></div><div id="tracks">'+list.map((entry,i)=>'<button data-index="'+i+'"><b>'+String(i+1).padStart(2,'0')+'</b><span>'+esc(entry.name)+'<small>'+esc(entry.artist)+'</small></span><i>▶</i></button>').join('')+'</div><label>Volume <input aria-label="Volume" id="volume" type="range" min="0" max="100" value="'+Math.round(audio.volume*100)+'"></label></div></div>'
 $('#volume').oninput=e=>{audio.volume=e.target.value/100;if(muted)soundToggle()}
 $('#seek').oninput=e=>{if(isFinite(audio.duration))audio.currentTime=e.target.value*audio.duration/1000}
 $('#play').onclick=togglePlay
 updatePlayer()
}
function updateTime(){
 if(active!=='radio')return
 $('#elapsed').textContent=fmt(audio.currentTime);$('#duration').textContent=fmt(audio.duration)
 $('#seek').value=audio.duration?1000*audio.currentTime/audio.duration:0
}
function updatePlayer(){
 if(active!=='radio')return
 $('#song').textContent=list[track]?.name||'Empty playlist';$('#artist').textContent=list[track]?.artist||''
 $('[data-mute]').textContent=muted?'Unmute':'Mute'
 $('.playerDisc').classList.toggle('playing',!audio.paused)
 $('#play').textContent=audio.paused?'▶ Play':'Ⅱ Pause'
 $$('#tracks button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===track);b.querySelector('i').textContent=i===track&&!audio.paused?'Ⅱ':'▶'})
 updateTime()
}
async function startTrack(i){
 if(!list.length)return
 i=(i+list.length)%list.length
 if(track!==i||audio.error){track=i;audio.src=list[i].src}
 if(muted)soundToggle()
 try{await audio.play()}catch(e){if(e.name!=='AbortError')notify('Unable to play this file. Check the path in config.js.')}
 updatePlayer()
}
function togglePlay(){if(audio.paused)startTrack(track);else audio.pause()}
audio.onloadedmetadata=audio.ontimeupdate=updateTime;audio.onplay=audio.onpause=updatePlayer;audio.onended=()=>startTrack(track+1)
document.addEventListener('click',e=>{
 let b=e.target.closest('button,a');if(!b)return
 let d=b.dataset
 if('go'in d)show(d.go)
 if('close'in d)closeModal()
 if('project'in d){selected=+d.project;show('games')}
 if('game'in d){pick(+d.game);chime(655)}
 if('preview'in d||'details'in d)details('preview'in d)
 if('step'in d){let preview=!!$('.preview');closeModal();pick(selected+Number(d.step));details(preview)}
 if('folder'in d){openFolder(+d.folder);chime(680)}
 if('skill'in d)skill(+d.skill)
 if('min'in d||'x'in d){$('#explorer').hidden=true;if('x'in d){$('#taskFolder span:last-child').textContent='Files';folder=-1;$$('.folders button').forEach(b=>b.setAttribute('aria-pressed','false'));$('#explorer').className=''}}
 if('max'in d)$('#explorer').classList.toggle('max')
 if('print'in d)printProfile()
 if('track'in d)startTrack(track+Number(d.track))
 if('index'in d){if(track===Number(d.index))togglePlay();else startTrack(+d.index)}
 if('mute'in d)soundToggle()
})
document.addEventListener('keydown',e=>{
 if(dlg.open)return
 if(e.key==='Escape'){
 if(!map.hidden)toggleMenu(false)
 else if(active==='skills'&&!$('#explorer').hidden)$('#explorer').hidden=true
 else if(active!=='home')show('home')
 }else if(active==='games'&&['ArrowLeft','ArrowRight'].includes(e.key)){
 e.preventDefault();pick(selected+(e.key==='ArrowRight'?1:-1));$$('.tile')[selected].focus({preventScroll:true})
 }else if(active==='radio'&&e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();togglePlay()}
})
