(()=>{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)],vault=window.reels,film=[
['Motor commands','One input, three responses','Follow the soft spring on the right. The arm lags behind the motor.'],
['Swing-up','Watch the center arm','All three start together. Only the policy with 100 rounds of pretraining stays upright in this trial.'],
['Stamping','Compare the two prints','Alignment survives the longer pretraining. These are individual rollouts.'],
['Cable','Watch the load after braking','The top row shows the training model. The bottom row transfers each policy to the same detailed cable.'],
['Bowl','Count the balls after the stop','A solid mass hides the motion of the contents. In high fidelity, 16 balls can move independently.'],
['Hopper','Look at the landing','Compare no practice, 200,000 steps and three million steps in the rigid simulator.']
],docs=window.notes,qs=Object.keys(docs),lite=window.inReader;
const style=document.createElement('style');style.textContent="#suite{position:fixed;bottom:22px;left:32px;z-index:9;display:flex;gap:20px;align-items:center}\n#suite button,#screen button,#story button{border:none;color:inherit;font:inherit;letter-spacing:inherit;background:none;cursor:pointer}\n#suite button{font:11px var(--mono);letter-spacing:.1em;color:#bdd0d4;text-transform:uppercase;padding:6px 0}\n#suite span{color:var(--orange);font-size:14px}\n#suite button:hover,#screen button:hover,#story button:hover{color:var(--orange)}\n#screen{position:fixed;top:0;left:0;width:100%;max-width:none;max-height:none;height:100dvh;margin:0;overflow:auto;border:0;background:radial-gradient(80% 110% at 30% 75%,#122636,#050b12);color:var(--paper);padding:0 4vw}\n#screen::backdrop{background:#070d13}\n#screen[open]{animation:viewIn .42s cubic-bezier(.16,.85,.27,1) both}\n@keyframes viewIn{from{opacity:0;transform:translateY(18px) scale(.978)}}\n#screen header,#story header,#story label,#story footer,#orbit b{font:12px var(--mono);text-transform:uppercase;letter-spacing:.1em;color:var(--mut)}\n#screen header{display:flex;height:10vh;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line)}\n#wall{display:grid;grid-template-columns:1fr min(25vw,340px);gap:4vw;align-items:center;min-height:87vh}\n#screen video,#screen img{max-width:100%;width:auto;max-height:80vh;margin:auto;box-shadow:0 20px 60px #0006}\n#screen h3{font-size:clamp(26px,3.1vw,60px);line-height:1.03;letter-spacing:-.035em}\n#screen p{color:#a9bbbf;font:400 clamp(15px,1.16vw,20px)/1.5 var(--sans);margin:18px 0 32px}\n#screen nav{display:grid;grid-template-columns:1fr;align-items:start}\n#screen button{padding:12px 0;color:var(--paper)}\n#screen nav button{font:14px/1.4 var(--mono);border-top:1px solid var(--line);text-align:left}\n#screen button.lit{color:var(--teal)}\n#screen.fig nav{grid-template-columns:repeat(6,1fr)}\n#screenInner{min-width:0}\nbody.lite>:is(#curtain,#stage,#track,#drawer,#zoom,#nogl){display:none!important}\nbody.lite{background:radial-gradient(70% 50vh at 88% 15vh,#123139,transparent),#070d13;overflow:auto}\nbody.lite #suite{inset:auto 0 0 0;height:55px;padding:0 6%;justify-content:space-around;background:#070d13f2;border-top:1px solid var(--line)}\n#story{width:min(88vw,800px);margin:auto;padding:2em 0 6em}\n#story h1,#story h2{letter-spacing:-.045em;line-height:1.02;text-wrap:balance;font-stretch:100%;font-size:clamp(34px,9vw,78px)}\n#story h2{font-size:clamp(32px,7vw,50px);margin:17px 0}\n#story p{font:390 clamp(18px,2vw,23px)/1.5 var(--sans);margin:20px 0;color:#c7d4d6}\n#story section{margin:44px 0}\n#story strong,#story label{color:#65dcce}\n#story button{display:block;text-align:left;line-height:1.35;border-top:1px solid var(--line);width:100%;padding:18px 0}\n#story video{display:block;max-width:100%;width:100%;margin-bottom:18px}\n#story footer{line-height:1.7}\n#orbit{text-align:center;background:radial-gradient(ellipse at center,#46281760,transparent 69%);margin-top:-30px}\n#orbit canvas{display:block;width:100%;height:clamp(190px,32vh,350px)}\n#orbit b{font-size:10px}\n@media(max-width:990px),(orientation:portrait){#wall{display:block}#screenInner{margin:4vh auto}#screen video,#screen img{max-height:55vh}#screen aside{padding:0 0 40px}#screen h3{font-size:25px}#screen p{margin:12px 0 18px}#screen header{height:65px}#screen header,#screen button{font-size:10px}}\n@media(prefers-reduced-motion:reduce){#screen[open]{animation:none}}\n#suite #direct{border-left:1px solid #526a78;padding-left:18px;transition:color .25s;color:#e4ebee}\n#suite #direct:hover,#suite #direct i{color:#6ce6d2;font-style:normal}\n#suite button:focus-visible{outline-offset:4px}\n#zoom img{cursor:zoom-out}\n.closeLayer{border:1px solid #526a78;padding:8px 14px;background:var(--ink);color:var(--paper);font:13px var(--mono);cursor:pointer;position:sticky;float:right;top:0;z-index:1}\n#drawer:not(.on) *{visibility:hidden}\n#drawer.on *{visibility:visible}\n@media(max-width:1340px){#scrollhint{display:none}#suite{gap:14px}#suite button{letter-spacing:0.02em}#stage #keys{letter-spacing:.02em}}\n@media(max-width:1190px){#stage #keys{max-width:44%;line-height:2;text-align:right;bottom:12px}#suite{left:22px}}\n@media(max-height:675px){#suite{bottom:11px}#stage #keys{bottom:15px}}\n";document.head.append(style)
const tools=document.createElement('div');tools.id='suite'
tools.innerHTML='<button id="showFilms" title="V · All six films"><span>▷</span> Films</button><button id="showGraphs">Figures</button><button id="readMode">'+(lite?'3D tour':'Guide')+'</button>'
const viewer=document.createElement('dialog');viewer.id='screen';viewer.innerHTML='<header><b id="screenTag">NTU / GROUP 09</b><button id="closeScreen">Close &nbsp; ×</button></header><div id="wall"><div id="screenInner"><video playsinline controls loop muted></video><img alt=""></div><aside><h3></h3><p></p><nav></nav></aside></div>'
document.body.append(tools,viewer)
const vp=$('#screen video'),im=$('#screen img'),nav=$('#screen nav')
let cur=0,media=true,old=[],top;
function open(n,v=true){
 media=v;const list=v?film:qs;cur=(n+list.length)%list.length;n=cur;
 if(!viewer.open){old=$$('#stage video,#story video').filter(x=>!x.paused);old.forEach(x=>x.pause());viewer.showModal();document.documentElement.style.overflow='hidden'}
 viewer.classList.toggle('fig',!v)
 $('#screenTag').textContent=(v?'Simulation films':'Research figures')+'   /   '+String(n+1).padStart(2,'0')+' of '+list.length
 $('#screen h3').textContent=v?film[n][1]:docs[qs[n]].q_en
 $('#screen p').textContent=v?film[n][2]:docs[qs[n]].answer
 vp.pause();vp.style.display=v?'block':'none';im.style.display=v?'none':'block'
 if(v){vp.src=vault['media/v0'+(n+1)+'.mp4'];vp.play().catch(()=>{})}
 else{im.src=vault['cards/'+qs[n].toLowerCase()+'.png'];im.alt=docs[qs[n]].q_en}
 nav.innerHTML=list.map((x,i)=>'<button class="'+(n===i?'lit':'')+'">'+(v?'0'+(i+1)+'  '+x[0]:x)+'</button>').join('')
 ;[...nav.children].forEach((b,i)=>b.onclick=()=>open(i,v))
}
viewer.onclose=()=>{document.documentElement.style.overflow='';vp.pause();vp.removeAttribute('src');vp.load();old.forEach(x=>x.play().catch(()=>{}));old=[];document.activeElement?.blur()}
$('#closeScreen').onclick=()=>viewer.close()
$('#showFilms').onclick=()=>open(1)
$('#showGraphs').onclick=()=>{$('#showGraphs').blur();if(lite)open(0,false);else window.dispatchEvent(new KeyboardEvent('keydown',{key:'q',code:'KeyQ',bubbles:true}))}
$('#readMode').onclick=()=>{if(lite&&(innerWidth<950||innerWidth<innerHeight)){document.querySelector('#orbit').scrollIntoView({behavior:'smooth',block:'center'});return}location.hash=lite?'tour':'guide';location.reload()}
if(lite&&(innerWidth<950||innerWidth<innerHeight))$('#readMode').textContent='Spring'
if(lite&&location.hash==='#tour'){$('#readMode').textContent='Top';$('#readMode').onclick=()=>scrollTo(0,0)}
window.addEventListener('keydown',e=>{
 if(viewer.open){e.stopImmediatePropagation();if(['Escape','v','V'].includes(e.key)){e.preventDefault();viewer.close()}else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();open(cur+(e.key==='ArrowRight'?1:-1),media)}else if(e.key===' '&&media){e.preventDefault();vp.paused?vp.play():vp.pause()}else if(media&&/^[1-6]$/.test(e.key)){e.preventDefault();open(+e.key-1)}}
 else if(!$('#drawer.on')&&!$('#zoom.on')&&/^[vV]$/.test(e.key)){e.stopImmediatePropagation();open(1)}
 else if(lite&&e.key.toLowerCase()==='q')open(0,false)
},true)
window.showMedia=open;
if(!lite){
 for(let v of $$('#stage video')){
  v.style.pointerEvents='auto';v.style.cursor='zoom-in';v.title='Enlarge film'
  v.addEventListener('click',()=>{let key=Object.keys(vault).find(k=>vault[k]===v.src);if(key)open(parseInt(key.slice(-5,-4))-1)})
 }
 return
}

document.body.classList.add('lite')
const el=document.createElement('main');el.id='story'
el.innerHTML='<header>RPL <i>/</i> GROUP 09 &nbsp; · &nbsp; NTU</header><section><h1>When should a robot <em>switch simulators?</em></h1><p>Practicing in a cheaper simulator saves time. Practicing too long can leave a robot worse off than skipping that practice entirely.</p></section><div id="orbit"><canvas></canvas><b>Motor &nbsp; / &nbsp; torsion spring &nbsp; / &nbsp; arm</b></div>'
function chapter(id,title,body,links,vid){
 el.innerHTML+='<section><label>'+id+'</label><h2>'+title+'</h2><p>'+body+'</p>'+(vid?'<video controls muted playsinline loop preload="metadata" src="'+vault['media/v0'+vid+'.mp4']+'"></video>':'')+links.map(k=>'<button data-asset="'+k+'">'+k+' &nbsp; / &nbsp; '+(k[0]==='V'?film[Number(k.slice(1))-1][0]:docs[k].q_en)+' ↗</button>').join('')+'</section>'
}
chapter('01   /   SWING-UP','The middle arm <em>stays up.</em>','Low fidelity (LF) locks the arm to the motor. High fidelity (HF) adds a spring. The same commands now produce different motions. With 250 HF training rounds, success averaged <strong>17.4%</strong> with no LF practice, <strong>46.4%</strong> after 100 LF rounds and <strong>11.8%</strong> after 800. The film shows one start from the 21-seed comparison.',['V01','Q01','Q02','S2'],2)
chapter('02   /   STAMPING','A different <em>outcome.</em>','The cheap model already teaches the stamp to align and press. Switching at rounds 180 and 1,000 gives mean print scores of 92.4 and 92.8 out of 100.',['Q03'],3)
chapter('03   /   INDICATOR A','Does a value update <em>carry over?</em>','We measure how strongly the critic couples LF and HF states. At A ≥ 0.9 we use the full LF budget. Below that threshold, timing matters. Across 24 swing-up settings, alignment and the penalty for waiting have a rank correlation of −0.88.',['Q04','Q05','Q06'])
chapter('04   /   INDICATOR B','Follow <em>each policy.</em>','Learning is fastest at 50% LF success. By 85%, the remaining gain balances the cost in our development data. Each policy switches when its own LF success first reaches 85%. This yields 49.7% HF success versus 42.7% for a fixed round on eight held-out seeds.',['S1','S4','Q07','Q08','Q09','Q12'])
chapter('05   /   MECHANISM','What goes <em>wrong?</em>','A policy can specialize in the cheap physics and lose the ability to adapt. With extended practice, exploration shrinks and 35% of the hidden units saturate.',['S3','Q10'])
chapter('06   /   TRANSFER','Three more <em>robot tasks.</em>','Across four settings, earlier policy-specific switches solved 16 of 18 runs versus 9 at round 200. A retrospective check found that 17 of 18 had reached 85% of their attainable LF success by the switch.',['V04','V05','V06','Q13','Q14'])
el.innerHTML+='<footer>National Taiwan University · RPL Group 9<br>Cheng-Hsuan Lee · Chih-Hsiang Liao<br>Yi-Cheng Wang · En-Hsin Tsai</footer>'
if(location.hash==='#slow'||window.graphicsMissing){
 const msg=document.createElement('div')
 msg.style.cssText='border-left:2px solid #f17a39;padding:8px 12px;margin:22px 0;color:#c6d6dd;font:15px/1.5 var(--sans)'
 msg.textContent=window.graphicsMissing?'WebGL is unavailable. Films and figures are ready in the reading view.':'We switched to the reading view for smoother playback. Select 3D tour to retry.'
 el.querySelector('header').after(msg)
}
document.body.append(el)
$$('#story [data-asset]').forEach(x=>{let k=x.dataset.asset;x.onclick=()=>k.startsWith('V')?open(+k.slice(1)-1):open(qs.indexOf(k),false)})
const c=$('#orbit canvas'),g=c.getContext('2d')
let progress=0,visible=true
new IntersectionObserver(x=>{visible=x[0].isIntersecting}).observe(c)
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
function frame(t){
 requestAnimationFrame(frame);if(!visible||document.hidden||viewer.open)return
 let w=c.clientWidth,h=c.clientHeight,s=Math.min(devicePixelRatio,2);if(c.width!==Math.round(w*s)||c.height!==Math.round(h*s)){c.width=w*s;c.height=h*s}
 progress+=((reduce?0:Math.min(1,scrollY/innerHeight))-progress)*.085
 t=reduce?0:t/1600
 g.setTransform(s,0,0,s,w*.5,h*.5);g.clearRect(-w/2,-h/2,w,h)
 const az=.4+progress*1.05+.09*Math.sin(t),sin=Math.sin,cos=Math.cos,r=Math.min(w/6.7,h/3.2),gap=1.29+.3*sin(t+progress*3)
 function P(x,y,z){let q=z*cos(az)-x*sin(az),sc=r*8/(8-q);return [(x*cos(az)+z*sin(az))*sc,(y+.14*q)*sc,q,sc]}
 function line(a,b,rad,color){g.lineWidth=rad;g.strokeStyle=color;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
 g.lineCap='round'
 let parts=[]
 for(let i=0;i<660;i++){let f=i/660;function pos(u){let a=48*u+2*t+progress*7;return P(gap*(u*2-1),.59*cos(a),.59*sin(a))}
 let a=pos(f),b=pos(f+1/660);parts.push([a,b,1])}
 for(let side of [-1,1])for(let i=0;i<55;i++){let a=P(side*(gap+i*.01),0,0),b=P(side*(gap+(i+1)*.01),0,0);parts.push([a,b,0])}
 for(let [a,b,coil] of parts.sort((a,b)=>a[0][2]-b[0][2])){let R=a[3]*(coil?.123:1.4),l=coil?50+32*cos(a[1]/r*3+.7):24+18*sin(a[0]/r*20);g.shadowBlur=coil?6:0;g.shadowColor='#ff632343';line(a,b,R,coil?'hsl(19 92% '+l+'%)':'hsl(202 22% '+l+'%)');g.shadowBlur=0;if(coil)line([a[0],a[1]-R*.25],[b[0],b[1]-R*.25],R*.18,'#fff9')}
}
requestAnimationFrame(frame)
})();

(()=>{
 if(window.inReader)return
 const $=s=>document.querySelector(s)
 const links=[
 ['Q02','Equal compute'],['V01','Recorded motion'],['S2','Measured twist'],['Q05','Repair the joint'],['Q01','All 21 seeds'],['Q01','Group means'],['Q03','Print scores'],['Q04','Critic kernel'],['Q05','Change only LF'],['Q05','Spring controls'],['S1','Theory vs. data'],['S4','All 84 policies'],['S3','Measured costs'],['Q13','Task results'],['Q14','Decision rule']]
 const jump=document.createElement('button')
 jump.id='direct'
 $('#suite').append(jump)
 let prev=-1
 function loop(){
  requestAnimationFrame(loop)
  if(!window.__site)return
  let p=window.__site.p,k=Math.max(0,Math.min(14,Math.round(p)))
  if(k!==prev){
   let x=links[k];jump.innerHTML='<i>'+x[0]+'</i> &nbsp;'+x[1]+' ↗'
   jump.onclick=()=>{let video=x[0].startsWith('V');window.showMedia(video?0:Object.keys(notes).indexOf(x[0]),video)}
   prev=k
  }
  jump.style.opacity=Math.max(.04,Math.min(1,1.4-Math.abs(p-k)*3)).toFixed(2)
 }
 loop()
 const close=document.createElement('button');close.className='closeLayer';close.textContent='Close ×';$('#drawer').prepend(close)
 close.onclick=()=>$('#drawer').classList.remove('on')
 $('#zoom img').addEventListener('click',()=>$('#zoom').classList.remove('on'))
 $('#zoom').addEventListener('wheel',e=>e.preventDefault(),{passive:false})
 document.querySelectorAll('#grid a').forEach(a=>{a.tabIndex=0;a.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();a.click()}}})
})()
