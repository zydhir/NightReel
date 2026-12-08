// Nightreel V2 · "Signal" motion (pairs with css/v2.css)
// Kinetic letter titles, wiping hero slides with a counter, progress line and spinning trailer badge,
// crossing ticker bands, numbered rows, drag-to-scroll rows, scroll skew, magnetic buttons,
// a custom cursor, page-change wipes and the footer sign-off. Only transforms and classes change at runtime.
(()=>{
const D=document,H=D.documentElement,pad=n=>String(n).padStart(2,'0');
const still=()=>D.body.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;

// Split a heading into masked words of letters; screen readers get the plain text.
function split(el){if(!el||el.dataset.vs)return;const t=el.textContent.replace(/\s+/g,' ').trim();if(!t)return;
  el.dataset.vs=1;el.setAttribute('aria-label',t);el.style.setProperty('--len',t.length);el.textContent='';let i=0;
  t.split(' ').forEach((w,k)=>{if(k)el.append(' ');const ws=D.createElement('span');ws.className='v-w';ws.setAttribute('aria-hidden','true');
    for(const ch of w){const l=D.createElement('span');l.className='v-l';l.style.setProperty('--i',i++);l.textContent=ch;ws.append(l)}el.append(ws)})}

// Text that rolls up on hover (nav links).
function roll(a){if(a.dataset.vr||a.children.length)return;const t=a.textContent.trim();if(!t)return;a.dataset.vr=1;
  const o=D.createElement('span'),i=D.createElement('span');o.className='v-roll';i.textContent=t;i.dataset.t=t;o.append(i);a.textContent='';a.append(o);a.setAttribute('aria-label',t)}

// ---------- hero ----------
function band(cls,words){const b=D.createElement('div');b.className='v-band '+cls;const tr=D.createElement('div');tr.className='v-trk';
  for(let r=0;r<2;r++)words.forEach(w=>{const s=D.createElement('span');s.textContent=w;if(w==='✦')s.className='s';tr.append(s)});b.append(tr);return b}
function dressHero(){const h=D.getElementById('hero');if(!h||h.classList.contains('hsk')||h.dataset.v)return;h.dataset.v=1;const n=FEAT.length;
  h.querySelectorAll('.sl h1').forEach(split);
  h.querySelectorAll('.dots button').forEach((b,k)=>{b.textContent=pad(k+1)});
  const c=D.createElement('div');c.className='v-count';c.setAttribute('aria-hidden','true');c.innerHTML='<b id="v-cn">01</b><span>/ '+pad(n)+'</span>';
  const p=D.createElement('div');p.className='v-prog';p.setAttribute('aria-hidden','true');p.innerHTML='<i></i>';
  const g=D.createElement('button');g.className='v-badge';g.type='button';g.dataset.a='trailer';g.setAttribute('aria-label','Play trailer');
  g.innerHTML='<svg viewBox="0 0 128 128" aria-hidden="true"><defs><path id="v-circ" d="M64,64 m-50,0 a50,50 0 1,1 100,0 a50,50 0 1,1 -100,0"/></defs><text><textPath href="#v-circ" textLength="312" lengthAdjust="spacing">Play trailer ✦ Play trailer ✦ </textPath></text></svg><span>'+I('play')+'</span>';
  h.append(c,p,g);
  // a 3D fan of the featured posters; the front one is the slide on screen
  const st=D.createElement('div');st.className='v-stack';const si=D.createElement('div');si.className='v-stack-in';
  FEAT.forEach((f,k)=>{const b=D.createElement('button');b.type='button';b.dataset.a='slide';b.dataset.n=k;b.setAttribute('aria-label','Show '+f.t);
    if(f.p)b.style.backgroundImage="url('https://image.tmdb.org/t/p/w342"+f.p+"')";si.append(b)});
  const cap=D.createElement('div');cap.className='v-stack-cap';cap.innerHTML='<span>Up next</span><b></b>';st.append(si,cap);h.append(st);
  let pf=0;h.addEventListener('pointermove',e=>{if(pf||still())return;pf=requestAnimationFrame(()=>{pf=0;const r=h.getBoundingClientRect();
    h.style.setProperty('--hx',(((e.clientX-r.left)/r.width-.5)*2).toFixed(3));h.style.setProperty('--hy',(((e.clientY-r.top)/r.height-.5)*2).toFixed(3))})},{passive:true});
  h.addEventListener('pointerleave',()=>{h.style.setProperty('--hx',0);h.style.setProperty('--hy',0)});
  // two ticker bands cross just under the hero
  const m=D.createElement('div');m.className='v-marq';m.setAttribute('aria-hidden','true');
  const titles=[];FEAT.forEach(f=>titles.push(f.t,'✦'));
  m.append(band('a',['Now showing','✦',...titles]),band('b',['Find tonight’s watch','✦','Movies','✦','Series','✦','Anime','✦','Coming soon','✦']));
  h.after(m);sync()}
function sync(){const h=D.getElementById('hero');if(!h)return;const s=[...h.querySelectorAll('.sl')],i=s.findIndex(x=>x.classList.contains('on'));if(i<0)return;
  const cn=D.getElementById('v-cn');if(cn)cn.textContent=pad(i+1);
  const g=h.querySelector('.v-badge');if(g&&FEAT[i])g.dataset.id=FEAT[i].i;
  const p=h.querySelector('.v-prog i');if(p){p.style.animation='none';void p.offsetWidth;p.style.animation=''}
  const bs=h.querySelectorAll('.v-stack button'),n=bs.length;bs.forEach((b,k)=>{const o=(k-i+n)%n,v=b.style;b.classList.toggle('on',!o);
    v.setProperty('--x',(-o*78)+'px');v.setProperty('--z',(-o*70)+'px');v.setProperty('--r',(o*5)+'deg');v.setProperty('--s',(1-o*.05).toFixed(2));
    v.setProperty('--op',o>3?0:(1-o*.16).toFixed(2));v.setProperty('--zi',n-o);v.setProperty('--br',o?'.5':'1');v.setProperty('--sa',o?'.6':'1')});
  const cap=h.querySelector('.v-stack-cap b'),nx=FEAT[(i+1)%Math.max(1,FEAT.length)];if(cap&&nx)cap.textContent=nx.t;
  if(FEAT[i])amb(FEAT[i].i,1)}
const _slide=slide;slide=function(){const h=D.getElementById('hero'),prev=h&&h.querySelector('.sl.on');const out=_slide.apply(this,arguments);const now=h&&h.querySelector('.sl.on');
  if(prev&&now&&prev!==now&&!still()){h.querySelectorAll('.sl.v-prev').forEach(x=>{x.classList.remove('v-prev');clearTimeout(x._vt)});prev.classList.add('v-prev');prev._vt=setTimeout(()=>prev.classList.remove('v-prev'),1250)}
  sync();return out};

// ---------- rows: numbers, drag to scroll, skew with scroll speed ----------
const ACC=['#D4FF3F','#FF4F1F','#8B5CFF','#22D3EE','#FF3D8B'];
function rows(){let n=0;D.querySelectorAll('#app .row>h2').forEach(h=>{const r=h.parentNode;h.dataset.vN=pad(n+1);r.style.setProperty('--acc',ACC[n%ACC.length]);n++;
    r.dataset.vT=[...h.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join('').trim()});
  vis.clear();sio.disconnect();D.querySelectorAll('#app .sc').forEach(s=>sio.observe(s))}
const vis=new Set(),sio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)vis.add(e.target);else{vis.delete(e.target);e.target.style.transform=''}}));
let ly=scrollY,vel=0,sk=0;
addEventListener('scroll',()=>{const y=scrollY;vel+=y-ly;ly=y;if(!sk&&!still())sk=requestAnimationFrame(skew)},{passive:true});
function skew(){vel*=.82;const k=Math.max(-4,Math.min(4,vel*.05));
  if(Math.abs(vel)>.4){vis.forEach(el=>el.style.transform='skewY('+k.toFixed(2)+'deg)');sk=requestAnimationFrame(skew)}else{vel=0;sk=0;vis.forEach(el=>el.style.transform='')}}
let dg=null;
D.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;const sc=e.target.closest&&e.target.closest('.sc');if(sc)dg={sc,x:e.clientX,l:sc.scrollLeft,m:0}},{passive:true});
addEventListener('pointermove',e=>{if(!dg)return;const dx=e.clientX-dg.x;if(!dg.m&&Math.abs(dx)>6){dg.m=1;dg.sc.classList.add('v-drag')}if(dg.m)dg.sc.scrollLeft=dg.l-dx},{passive:true});
function drop(){if(!dg)return;const moved=dg.m;dg.sc.classList.remove('v-drag');dg=null;
  if(moved){const kill=ev=>{ev.stopImmediatePropagation();ev.preventDefault()};addEventListener('click',kill,{capture:true,once:true});setTimeout(()=>removeEventListener('click',kill,{capture:true}),0)}}
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);

// ---------- magnetic buttons ----------
let mg=null;
if(fine){D.addEventListener('pointermove',e=>{const t=e.target.closest&&e.target.closest('.v-badge,.hc .btn,.ar,nav .rnd,nav .v4bell,#pf');
  if(mg&&mg!==t){mg.style.translate='';mg=null}if(!t||still())return;mg=t;const r=t.getBoundingClientRect();
  t.style.translate=((e.clientX-r.left-r.width/2)*.28).toFixed(1)+'px '+((e.clientY-r.top-r.height/2)*.28).toFixed(1)+'px'},{passive:true})}

// ---------- custom cursor ----------
if(fine){const dot=D.createElement('div'),ring=D.createElement('div');dot.id='v-dot';ring.id='v-ring';ring.innerHTML='<i></i><b></b>';
  dot.setAttribute('aria-hidden','true');ring.setAttribute('aria-hidden','true');D.body.append(dot,ring);H.classList.add('v-cur-on');
  const lab=ring.querySelector('b');let x=-99,y=-99,rx=-99,ry=-99,raf=0,st='';
  const loop=()=>{rx+=(x-rx)*.2;ry+=(y-ry)*.2;ring.style.transform='translate3d('+rx.toFixed(1)+'px,'+ry.toFixed(1)+'px,0)';raf=Math.abs(x-rx)+Math.abs(y-ry)>.2?requestAnimationFrame(loop):0};
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;x=e.clientX;y=e.clientY;dot.style.transform='translate3d('+x+'px,'+y+'px,0)';
    dot.classList.remove('off');ring.classList.remove('off');if(!raf)raf=requestAnimationFrame(loop);
    state(e.target)},{passive:true});
  const state=t=>{const s=!t||!t.closest?'':t.closest('input,textarea,[contenteditable="true"]')?'text':t.closest('.card,.tile,.nrf-hub-t')?'view':(dg&&dg.m)||t.closest('.sc')?'drag':t.closest('a,button,[role="button"],select,label,.nrsel-b,summary')?'link':'';
    if(s!==st){st=s;ring.dataset.s=s;lab.textContent=s==='view'?'View':s==='drag'?'Drag':''}};
  // content moves under a still pointer while scrolling, so re-check what it is over
  let sq=0;addEventListener('scroll',()=>{if(sq||x<0)return;sq=requestAnimationFrame(()=>{sq=0;state(D.elementFromPoint(x,y))})},{passive:true});
  D.addEventListener('pointerdown',()=>ring.classList.add('dn'),{passive:true});addEventListener('pointerup',()=>ring.classList.remove('dn'),{passive:true});
  D.documentElement.addEventListener('mouseleave',()=>{dot.classList.add('off');ring.classList.add('off')});
  addEventListener('blur',()=>{dot.classList.add('off');ring.classList.add('off')})}

// ---------- page change wipe ----------
const MAIN={home:'Home',movies:'Movies',series:'Series',anime:'Anime',soon:'Soon',discover:'Discover',list:'My list',stats:'Stats',history:'History',profile:'Profile',download:'Apps',about:'About',privacy:'Privacy',terms:'Terms',dmca:'DMCA',contact:'Contact'};
const wipe=D.createElement('div');wipe.id='v-wipe';wipe.setAttribute('aria-hidden','true');wipe.innerHTML='<b></b>';D.body.append(wipe);let busy=0;
D.addEventListener('click',e=>{if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||busy||still())return;
  const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||a.dataset.a||a.target)return;
  const r=a.getAttribute('href').slice(1)||'home',cur=location.hash.slice(1)||'home';if(!MAIN[r]||r===cur)return;
  e.preventDefault();busy=1;wipe.querySelector('b').textContent=MAIN[r];wipe.className='in';
  setTimeout(()=>{location.hash=r;scrollTo({top:0,behavior:'instant'});requestAnimationFrame(()=>{wipe.className='out';setTimeout(()=>{wipe.className='';busy=0},600)})},430)});

// ---------- living backdrop: the page takes on the film you're looking at ----------
const AMB=D.createElement('div');AMB.id='v-amb';AMB.setAttribute('aria-hidden','true');AMB.innerHTML='<i></i><i></i>';D.body.prepend(AMB);D.body.classList.add('v-amb-on');
let ambId=null,ambK=0,ambT=0;
// speed: the picture is blurred once into a tiny image here, so the full-screen layers need no live blur filter
const SOFT={};
function soft(url){return SOFT[url]||(SOFT[url]=new Promise(ok=>{const im=new Image();im.crossOrigin='anonymous';
  im.onload=()=>{try{const w=48,h=27,cv=D.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,0,0,w,h);
    const d=x.getImageData(0,0,w,h),p=d.data,t=new Float32Array(p.length);
    for(let i=0;i<p.length;i+=4){const l=.3*p[i]+.59*p[i+1]+.11*p[i+2];for(let k=0;k<3;k++)p[i+k]=Math.max(0,Math.min(255,(l+(p[i+k]-l)*1.7)*.62))}
    for(let pass=0;pass<3;pass++)for(const [dx,dy] of [[1,0],[0,1]]){t.set(p);for(let y=0;y<h;y++)for(let x0=0;x0<w;x0++){let r=0,g=0,b=0,n=0;
      for(let o=-2;o<=2;o++){const xx=x0+o*dx,yy=y+o*dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const j=(yy*w+xx)*4;r+=t[j];g+=t[j+1];b+=t[j+2];n++}
      const j=(y*w+x0)*4;p[j]=r/n;p[j+1]=g/n;p[j+2]=b/n}}
    x.putImageData(d,0,0);ok(cv.toDataURL())}catch(e){ok('')}};
  im.onerror=()=>ok('');im.src=url+'?soft'}))}
let vImg='';const titleImg=()=>{if(vImg)D.querySelectorAll('#app .pg>h1,#app .page-heading h1').forEach(h=>h.style.setProperty('--v-img',vImg))};
function amb(id,now){const c=C[id];if(!c||id===ambId)return;const src=c.b?'w300'+c.b:c.p?'w185'+c.p:'';if(!src)return;
  clearTimeout(ambT);ambT=setTimeout(async()=>{ambId=id;const url='https://image.tmdb.org/t/p/'+src,sm=await soft(url);if(ambId!==id)return;
    const ls=AMB.children,nx=ls[ambK^1];nx.classList.toggle('raw',!sm);nx.style.backgroundImage="url('"+(sm||url)+"')";
    ambK^=1;ls[ambK^1].classList.remove('on');nx.classList.add('on');
    if(c.b){vImg="url('https://image.tmdb.org/t/p/w780"+c.b+"')";titleImg()}},now?0:240)}
D.addEventListener('pointerover',e=>{const c=e.target.closest&&e.target.closest('.card[data-id]');if(c)amb(+c.dataset.id)},{passive:true});
D.addEventListener('focusin',e=>{const c=e.target.closest&&e.target.closest('.card[data-id]');if(c)amb(+c.dataset.id)});
function ambStart(){if(ambId!==null)return;const h=D.querySelector('#hero .sl.on'),k=h?[...h.parentNode.querySelectorAll('.sl')].indexOf(h):-1;
  if(k>=0&&FEAT[k])return amb(FEAT[k].i,1);const c=D.querySelector('#app .card[data-id]');if(c)amb(+c.dataset.id,1);else if(FEAT[0])amb(FEAT[0].i,1)}
// each letter of a page title shows its own slice of one picture
function cut(h){if(!h||!h.offsetWidth)return;const w=h.clientWidth,ht=h.clientHeight,bw=Math.max(w,ht*16/9),bh=bw*9/16;
  h.querySelectorAll('.v-l').forEach(l=>{const v=l.style;v.setProperty('--bs',bw+'px '+bh+'px');v.setProperty('--bx',(h.offsetLeft-l.offsetLeft+(w-bw)/2)+'px');v.setProperty('--by',(h.offsetTop-l.offsetTop+(ht-bh)/2)+'px')})}
const cuts=()=>{titleImg();D.querySelectorAll('#app .pg>h1,#app .page-heading h1').forEach(cut)};
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(cuts,150)},{passive:true});
if(D.fonts&&D.fonts.ready)D.fonts.ready.then(cuts);

// ---------- footer sign-off ----------
function footer(){const f=D.querySelector('footer');if(!f||f.querySelector('.v-foot'))return;
  const big=D.createElement('div');big.className='v-foot';big.setAttribute('aria-hidden','true');for(const ch of 'NIGHTREEL'){const s=D.createElement('span');s.textContent=ch;big.append(s)}
  const sig=D.createElement('div');sig.className='v-sig';sig.innerHTML='<span>© '+new Date().getFullYear()+' Nightreel · <b>Find tonight’s watch</b></span><span id="v-clock"></span>';
  f.append(sig,big);const ck=sig.querySelector('#v-clock'),tick=()=>{ck.textContent='Local time '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})};tick();setInterval(tick,30000)}

function post(){try{dressHero();sync();rows();D.querySelectorAll('#app .pg>h1,#app .page-heading h1').forEach(split);D.querySelectorAll('#nl a').forEach(roll);cuts();ambStart()}catch(e){console.error('v2',e)}}
window.V2={rows,amb,still};
const _render=render;render=function(){const out=_render.apply(this,arguments);post();return out};
footer();post();
})();
