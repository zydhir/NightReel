// Nightreel 2.0 · Film colour, real title logos, side-rail icons and the poster-to-page transition.
// window.NR_FLOOD(title, element?) recolours the whole site (or one element) from that title's poster.
(()=>{
const D=document,R=D.documentElement,IMG=(s,p)=>'https://image.tmdb.org/t/p/'+s+p;
const st=k=>{const u=me();return u&&u.st?u.st[k]:undefined};
const calm=()=>D.body.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- colour ----------
// sRGB (0-255) to OKLCH hue and chroma
function lch(r,g,b){const f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};r=f(r);g=f(g);b=f(b);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),
    A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;
  return {h:(Math.atan2(B,A)*180/Math.PI+360)%360,c:Math.hypot(A,B)}}
const hues=store.get('nr_hue2',{}),busy={};
const remember=(p,v)=>{hues[p]=v;const k=Object.keys(hues);if(k.length>400)k.slice(0,100).forEach(x=>delete hues[x]);store.set('nr_hue2',hues)};
// The poster's strongest colour: pixels vote for a hue, vivid ones count more, skin tones count less.
function readHue(p){if(hues[p])return Promise.resolve(hues[p]);if(busy[p])return busy[p];
  return busy[p]=new Promise(ok=>{const im=new Image();im.crossOrigin='anonymous';im.onerror=()=>{delete busy[p];ok(null)};
    im.onload=()=>{let out=null;try{const n=28,cv=D.createElement('canvas');cv.width=cv.height=n;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,n,n);
      const d=x.getImageData(0,0,n,n).data,bin=Array.from({length:18},()=>({w:0,x:0,y:0,c:0}));let tot=0;
      for(let i=0;i<d.length;i+=4){const o=lch(d[i],d[i+1],d[i+2]);tot+=o.c;if(o.c<.035)continue;let w=o.c*o.c;if(o.h>35&&o.h<75&&o.c<.13)w*=.4;const b=bin[Math.floor(o.h/20)%18],a=o.h*Math.PI/180;b.w+=w;b.x+=Math.cos(a)*w;b.y+=Math.sin(a)*w;b.c+=o.c*w}
      const b=bin.reduce((a,c)=>c.w>a.w?c:a),mean=tot/(n*n);
      out=b.w?[Math.round((Math.atan2(b.y,b.x)*180/Math.PI+360)%360),+(mean<.012?.25:Math.max(.82,Math.min(1.15,(b.c/b.w)/.11))).toFixed(2)]:[255,.12]}catch(e){}
      if(out)remember(p,out);delete busy[p];ok(out)};
    im.src=IMG('w92',p)})}
let want=null,last=null;
const paint=(el,v)=>{el.style.setProperty('--hue',v[0]);el.style.setProperty('--chr',v[1]);if(el===R){R.dataset.tone=st('flow')===0?'accent':'film';store.set('nr_now',v);const m=D.querySelector('meta[name="theme-color"]');if(m)requestAnimationFrame(()=>{m.content=getComputedStyle(D.body).getPropertyValue('--bg').trim()})}};
const accent=()=>{const u=me(),h=((PAL[u&&u.ac]||PAL[0])[0]).slice(1),n=parseInt(h,16),o=lch(n>>16,n>>8&255,n&255);return [Math.round(o.h),+Math.max(.1,Math.min(1.1,o.c/.13)).toFixed(2)]};
function flood(c,el){if(!c||!c.p)return;const root=!el;el=el||R;if(st('flow')===0)return paint(el,accent());
  if(root){want=c.p;last=c}else el.dataset.want=c.p;
  readHue(c.p).then(v=>{if(!v||(root?want!==c.p:el.dataset.want!==c.p)||st('flow')===0)return;paint(el,v)})}
window.NR_FLOOD=flood;
paint(R,st('flow')===0?accent():store.get('nr_now',[255,.9])); // start in the colour of the last visit, no flash
const _a=acct;acct=function(){_a.apply(this,arguments);if(st('flow')===0)paint(R,accent());else if(last)flood(last)};

// ---------- the film's own title art ----------
const dark=im=>{try{const cv=D.createElement('canvas'),w=cv.width=60,h=cv.height=Math.max(8,Math.round(60*im.naturalHeight/im.naturalWidth)),x=cv.getContext('2d');x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h).data;let s=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>120){s+=.21*d[i]+.72*d[i+1]+.07*d[i+2];n++}return n&&s/n<82}catch(e){return false}};
async function logo(c){if(c._lg!==undefined)return c._lg;if(st('lgo')===0||st('ds'))return null;
  try{const j=await T('/'+c.mt+'/'+c.tid+'/images','&include_image_language=en,null'),l=(j.logos||[]).filter(x=>x.iso_639_1==='en'&&x.aspect_ratio>.7).sort((a,b)=>(b.vote_average||0)-(a.vote_average||0))[0];
    if(!l)return Object.defineProperty(c,'_lg',{value:null,writable:true,configurable:true})._lg;
    const src=IMG('w500',l.file_path.replace(/\.svg$/,'.png')),im=new Image();im.crossOrigin='anonymous';im.src=src;await im.decode();
    Object.defineProperty(c,'_lg',{value:{src,inv:dark(im)},writable:true,configurable:true});return c._lg}catch(e){return null}}
function setLogo(h1,c){if(!h1||!c)return;const put=l=>{if(!l||!h1.isConnected||h1.querySelector('img'))return;h1.classList.add('ht');h1.innerHTML=`<img alt="${esc(c.t)}" crossorigin="anonymous" src="${l.src}"${l.inv?' class="inv"':''}>`};
  if(c._lg)put(c._lg);else logo(c).then(put)}
window.NR_LOGO=setLogo;

// ---------- hero ----------
const _s=slide;slide=function(n){_s.apply(this,arguments);if(!$('#hero')||!FEAT.length)return;const c=FEAT[sn];if(!$('#md').classList.contains('o'))flood(c);
  [sn,(sn+1)%FEAT.length].forEach(i=>{const s=D.querySelectorAll('#hero .sl')[i],b=s&&s.querySelector('.bg');if(b&&b.dataset.bg){b.style.backgroundImage=b.dataset.bg;delete b.dataset.bg}s&&setLogo(s.querySelector('h1'),FEAT[i])})};

// ---------- title page ----------
const _d=detail;detail=function(id){_d.apply(this,arguments);const c=C[id],m=$('#md');if(!c||!m)return;m.classList.add('tint');flood(c);if(!m.style.getPropertyValue('--hue')||m.dataset.want!==c.p){const s=R.style;paint(m,[s.getPropertyValue('--hue')||255,s.getPropertyValue('--chr')||.9])}flood(c,m);setLogo(m.querySelector('.mi h1'),c)};
// Clicking a poster grows it into the title page (browsers without view transitions just open it).
let moving=false;
window.NR_OPEN=(id,el)=>{const img=el&&el.matches('.card:not(.wide)')&&el.querySelector('img');
  if(!img||!D.startViewTransition||calm()||moving||el.closest('#md'))return detail(id);
  moving=true;img.style.viewTransitionName='poster';
  const v=D.startViewTransition(()=>{img.style.viewTransitionName='';detail(id);const p=$('#md .pst');if(p)p.style.viewTransitionName='poster'});
  v.finished.catch(()=>{}).finally(()=>{moving=false;const p=$('#md .pst');if(p)p.style.viewTransitionName=''})};
// The rail stays usable while a title is open, so moving to another page has to close it.
addEventListener('hashchange',()=>{const m=$('#md');if(m.classList.contains('o')&&!/^#(title-|t-)/.test(location.hash))m.classList.remove('o','bye')});

// ---------- side rail ----------
const IC={home:'home',movies:'film',series:'tv',anime:'sparkles',soon:'calendar',discover:'zap',list:'heart',stats:'barChart',trailers:'play',history:'clock',profile:'settings',pick:'users',swipe:'shuffle',daily:'eye',calendar:'calendar',download:'download',mixer:'sliders',time:'rewind',night:'moon',versus:'trophy'};
const nl=$('#nl'),dp=D.querySelector('.dp');
if(!nl.querySelector('[href="#trailers"]'))nl.querySelector('[href="#home"]').insertAdjacentHTML('afterend','<a href="#trailers">Trailers</a>');
if(dp&&!dp.querySelector('[href="#trailers"]'))dp.querySelector('[href="#movies"]').insertAdjacentHTML('beforebegin','<a href="#trailers">Trailers</a>');
[...nl.children,...(dp?dp.querySelectorAll('a:not(.logo)'):[])].forEach(a=>{const t=a.textContent.trim(),k=a.getAttribute('href').slice(1);if(!a.querySelector('.nri'))a.innerHTML=I(IC[k]||'chevR')+'<span>'+esc(t)+'</span>';if(a.parentNode===nl)a.title=t});
// the highlight slides between menu links
const pill=D.createElement('i');pill.className='pill';nl.append(pill);
const slidePill=()=>{const a=nl.querySelector('a.on');pill.style.opacity=a?1:0;if(a&&a.offsetHeight){pill.style.height=a.offsetHeight+'px';pill.style.transform=`translateY(${a.offsetTop}px)`}};
new MutationObserver(slidePill).observe(nl,{attributes:true,attributeFilter:['class'],subtree:true});addEventListener('resize',slidePill);slidePill();
nl.addEventListener('click',e=>{const a=e.target.closest('a'),m=$('#md');if(a&&a.hash===location.hash&&m.classList.contains('o'))m.classList.remove('o','bye')});
// posters tilt towards the pointer
let tf=0;if(matchMedia('(hover:hover)').matches)D.addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.card');if(!c||tf||calm())return;const x=e.clientX,y=e.clientY;tf=requestAnimationFrame(()=>{tf=0;const b=c.getBoundingClientRect(),u=(x-b.left)/b.width,v=(y-b.top)/b.height,s=c.style;s.setProperty('--ry',((u-.5)*16).toFixed(1)+'deg');s.setProperty('--rx',((.5-v)*12).toFixed(1)+'deg');s.setProperty('--px',Math.round(u*100)+'%');s.setProperty('--py',Math.round(v*100)+'%')})},{passive:true});
const f=D.querySelector('.sb');f&&f.addEventListener('click',()=>$('#q').focus());
})();
