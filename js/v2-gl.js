// Nightreel V2 · Next-level tech layer (pairs with css/v2-gl.css; loads after js/v2.js)
// 1) WebGL hero: films morph into each other like liquid, the picture ripples around the cursor,
//    colours split with speed, the image develops from black-and-white, dust drifts in the light.
// 2) Liquid posters: one roaming WebGL canvas makes the hovered poster ripple and warp.
// 3) Orbit: a 3D ring of posters you can spin with mouse or finger.
// Everything falls back to the plain V2 look when WebGL is missing, motion is reduced or animations are off.
(()=>{
const D=document,W=window,still=()=>(W.V2&&V2.still&&V2.still())||matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches,DPR=()=>Math.min(W.devicePixelRatio||1,1.5);
const now=()=>performance.now();

// ---------- tiny WebGL helpers ----------
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const LIB=`precision mediump float;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
uniform vec2 uRes;
vec2 cov(vec2 uv,vec2 s){float rs=uRes.x/uRes.y,ri=s.x/s.y;vec2 k=rs>ri?vec2(1.,ri/rs):vec2(rs/ri,1.);return (uv-.5)*k+.5;}
`;
function mkGL(canvas,fs){let gl;try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'high-performance'})}catch(e){}
  if(!gl)return null;const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn('v2-gl shader',gl.getShaderInfoLog(s));return null}return s};
  const a=sh(gl.VERTEX_SHADER,VS),b=sh(gl.FRAGMENT_SHADER,LIB+fs);if(!a||!b)return null;const pr=gl.createProgram();gl.attachShader(pr,a);gl.attachShader(pr,b);gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;gl.useProgram(pr);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U={};const u=k=>k in U?U[k]:(U[k]=gl.getUniformLocation(pr,k));
  return {gl,u,f:(k,...x)=>{const l=u(k);if(l)gl['uniform'+x.length+'f'](l,...x)},i:(k,x)=>{const l=u(k);if(l)gl.uniform1i(l,x)}}}
const IMG={};
function load(url){return IMG[url]||(IMG[url]=new Promise((ok,no)=>{const im=new Image();im.crossOrigin='anonymous';im.decoding='async';im.onload=()=>ok(im);im.onerror=()=>{delete IMG[url];no()};im.src=url+(url.includes('?')?'&':'?')+'gl'}))} // own cache key: the copy the CSS loaded has no CORS header
function upload(G,im){const gl=G.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
  for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return {t,w:im.naturalWidth||im.width,h:im.naturalHeight||im.height}}
const urlOf=el=>{const m=el&&/url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage||'');return m?m[1]:''};

// ---------- 1) WebGL hero ----------
const HFS=`uniform sampler2D uA,uB;uniform vec2 uSA,uSB,uM;uniform float uT,uMix,uDA,uDB,uHov,uVel,uZoom;
vec3 tone(vec3 c,float d){float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l)*1.04,c*1.14,d);c=(c-.5)*1.1+.5;return c*mix(.66,.8,d);}
vec3 samp(sampler2D t,vec2 uv,vec2 s,vec2 o){vec2 c=cov(uv,s);return vec3(texture2D(t,c+o).r,texture2D(t,c).g,texture2D(t,c-o).b);}
void main(){vec2 asp=vec2(uRes.x/uRes.y,1.);vec2 uv=(v-.5)/uZoom+.5;
 vec2 d=(v-uM)*asp;float r=length(d);
 uv+=normalize(d+1e-4)/asp*sin(r*34.-uT*4.5)*exp(-r*4.5)*uHov*.012;
 uv+=(vec2(fbm(v*2.+uT*.05),fbm(v*2.+7.-uT*.05))-.5)*.014;
 float f=fbm(v*3.2+vec2(uT*.08,0.)),pk=sin(uMix*3.14159);
 float m=smoothstep(f-.18,f+.18,uMix*1.4-.2);
 vec2 dv=vec2(1.,-.4)*(f-.5)*pk*.28;
 vec2 o=(v-.5)*(.003+uVel*.03+pk*.025);
 vec3 c=mix(tone(samp(uA,uv+dv,uSA,o),uDA),tone(samp(uB,uv-dv,uSB,o),uDB),m);
 c+=vec3(.83,1.,.25)*.07*exp(-r*3.)*uHov;
 vec2 g=v*asp*26.+vec2(sin(uT*.3)*.6,-uT*.5);vec2 gi=floor(g),gf=fract(g)-.5;float hh=h(gi);
 c+=step(.94,hh)*(1.-smoothstep(0.,.1,length(gf+vec2(sin(uT+hh*20.)*.25,0.))))*(.25+.25*sin(uT*2.+hh*30.));
 gl_FragColor=vec4(c,1.);}`;
const HG={cv:null,G:null,A:null,B:null,cur:'',pend:'',mixAt:0,devAt:0,zoomAt:0,mx:.5,my:.5,tx:.5,ty:.5,hov:0,ht:0,vel:0,run:0,vis:1,ok:0};
function heroInit(){if(HG.cv||still())return !!HG.G;const cv=D.createElement('canvas');cv.className='v-glh';cv.setAttribute('aria-hidden','true');
  const G=mkGL(cv,HFS);if(!G)return false;HG.cv=cv;HG.G=G;HG.shade=D.createElement('div');HG.shade.className='v-glshade';HG.shade.setAttribute('aria-hidden','true');
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();HG.G=null;const h=D.getElementById('hero');h&&h.classList.remove('v-gl')});
  HG.io=new IntersectionObserver(es=>{HG.vis=es[0].isIntersecting;kick()});HG.ro=new ResizeObserver(size);
  D.addEventListener('visibilitychange',kick);return true}
function size(){const h=HG.cv&&HG.cv.parentNode;if(!h)return;const r=h.getBoundingClientRect(),k=Math.min(.75,1400/Math.max(1,r.width));/* speed: draw fewer pixels; the soft shaded picture hides it */HG.cv.width=Math.max(2,Math.round(r.width*k));HG.cv.height=Math.max(2,Math.round(r.height*k));kick()}
function heroAttach(){const h=D.getElementById('hero');if(!h||h.classList.contains('hsk')||!HG.G)return;if(still()){h.classList.remove('v-gl');return}
  if(HG.cv.parentNode!==h){h.prepend(HG.shade);h.prepend(HG.cv);HG.io.disconnect();HG.io.observe(h);HG.ro.disconnect();HG.ro.observe(h);size();
    h.addEventListener('pointermove',e=>{const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=1-(e.clientY-r.top)/r.height;HG.vel=Math.min(1,HG.vel+Math.hypot(x-HG.tx,y-HG.ty)*3);HG.tx=x;HG.ty=y;HG.ht=1;kick()},{passive:true});
    h.addEventListener('pointerleave',()=>{HG.ht=0})}
  if(HG.A)h.classList.add('v-gl');heroTo()}
async function heroTo(){const h=D.getElementById('hero');if(!h||!HG.G)return;const s=h.querySelector('.sl.on'),u=urlOf(s&&s.querySelector('.bg'));if(!u||u===HG.cur||u===HG.pend)return;
  HG.pend=u;let im;try{im=await load(u)}catch(e){HG.pend='';return}if(HG.pend!==u||!HG.G)return;HG.pend='';const T=upload(HG.G,im),t=now();
  if(!HG.A){HG.A=T;HG.devAt=t;HG.zoomAt=t;HG.cur=u;const hh=D.getElementById('hero');hh&&hh.classList.add('v-gl');kick();return}
  if(HG.B){HG.A=HG.B}HG.B=T;HG.cur=u;HG.mixAt=t;HG.devAt=t;HG.zoomAt=t;kick()}
function kick(){if(!HG.run&&!still()&&HG.G&&HG.A&&HG.vis&&!D.hidden&&HG.cv.parentNode){HG.run=requestAnimationFrame(frame)}}
function frame(){HG.run=0;const G=HG.G;if(!G||!HG.A||!HG.vis||D.hidden||!HG.cv.isConnected)return;
  if(still()){const h=D.getElementById('hero');h&&h.classList.remove('v-gl');return} // animations switched off: hand back to the plain picture
  const gl=G.gl,t=now();
  HG.mx+=(HG.tx-HG.mx)*.08;HG.my+=(HG.ty-HG.my)*.08;HG.hov+=(HG.ht-HG.hov)*.05;HG.vel*=.92;
  const mix=HG.B?Math.min(1,(t-HG.mixAt)/1500):0,dev=Math.min(1,Math.max(0,(t-HG.devAt-350)/2400)),zoom=1.02+.13*Math.exp(-(t-HG.zoomAt)/3200);
  // speed: 30 fps when nothing is changing (only the slow drift and dust are moving)
  if(!HG.B&&dev>=1&&t-HG.zoomAt>3000&&HG.hov<.02&&HG.vel<.02&&(HG.odd^=1)){HG.run=requestAnimationFrame(frame);return}
  gl.viewport(0,0,HG.cv.width,HG.cv.height);G.f('uRes',HG.cv.width,HG.cv.height);G.f('uT',t/1000);G.f('uM',HG.mx,HG.my);G.f('uHov',HG.hov);G.f('uVel',HG.vel);G.f('uZoom',zoom);
  const A=HG.A,B=HG.B||HG.A;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B.t);G.i('uA',0);G.i('uB',1);
  G.f('uSA',A.w,A.h);G.f('uSB',B.w,B.h);G.f('uMix',mix);G.f('uDA',HG.B?1:dev);G.f('uDB',dev);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(HG.B&&mix>=1){HG.A=HG.B;HG.B=null}
  HG.run=requestAnimationFrame(frame)}

// ---------- 2) liquid posters ----------
const CFS=`uniform sampler2D uP;uniform vec2 uS,uM;uniform float uT,uH;
void main(){vec2 asp=vec2(uRes.x/uRes.y,1.),d=(v-uM)*asp;float r=length(d);vec2 uv=(v-.5)/(1.+.09*uH)+.5;
 uv+=(vec2(fbm(v*3.+uT*.4),fbm(v*3.+5.-uT*.4))-.5)*.05*uH;
 uv+=normalize(d+1e-4)/asp*sin(r*40.-uT*7.)*exp(-r*5.)*.018*uH;
 vec2 o=(v-uM)*.022*uH,c=cov(uv,uS);
 vec3 col=vec3(texture2D(uP,c+o).r,texture2D(uP,c).g,texture2D(uP,c-o).b);
 col+=.1*exp(-r*4.)*uH;gl_FragColor=vec4(col,1.);}`;
const CG={cv:null,G:null,card:null,tex:null,url:'',mx:.5,my:.5,tx:.5,ty:.5,h:0,ht:0,run:0,T:{}};
function cardInit(){if(CG.cv||!fine)return !!CG.G;const cv=D.createElement('canvas');cv.className='v-glc';cv.setAttribute('aria-hidden','true');const G=mkGL(cv,CFS);if(!G)return false;CG.cv=cv;CG.G=G;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();CG.G=null;cv.remove()});return true}
async function cardOn(card){if(!CG.G||still())return;const c=C[+card.dataset.id];if(!c||!c.p)return;const url='https://image.tmdb.org/t/p/w342'+c.p;
  CG.card=card;CG.ht=1;CG.url=url;let im;try{im=await load(url)}catch(e){return}if(CG.card!==card||!CG.G)return;
  CG.tex=CG.T[url]||(CG.T[url]=upload(CG.G,im));const k=DPR();CG.cv.width=Math.round(card.offsetWidth*k);CG.cv.height=Math.round(card.offsetHeight*k);
  const img=card.querySelector('img');(img||card.firstChild)?(img||card.firstChild).after(CG.cv):card.prepend(CG.cv);CG.cv.style.opacity=1;if(!CG.run)CG.run=requestAnimationFrame(cframe)}
function cframe(){CG.run=0;const G=CG.G;if(!G||!CG.tex||!CG.cv.isConnected)return;const gl=G.gl;CG.mx+=(CG.tx-CG.mx)*.15;CG.my+=(CG.ty-CG.my)*.15;CG.h+=(CG.ht-CG.h)*.1;
  gl.viewport(0,0,CG.cv.width,CG.cv.height);G.f('uRes',CG.cv.width,CG.cv.height);G.f('uT',now()/1000);G.f('uM',CG.mx,CG.my);G.f('uH',CG.h);G.f('uS',CG.tex.w,CG.tex.h);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,CG.tex.t);G.i('uP',0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(!CG.ht){CG.cv.style.opacity=Math.min(1,CG.h*2).toFixed(2);if(CG.h<.02){CG.cv.remove();CG.card=null;CG.h=0;return}}
  CG.run=requestAnimationFrame(cframe)}
if(fine){D.addEventListener('pointerover',e=>{const card=e.target.closest&&e.target.closest('#app .card[data-id]');if(!card||card===CG.card&&CG.ht)return;if(!cardInit())return;
    if(CG.card&&CG.card!==card){CG.cv.remove();CG.h=0}cardOn(card)},{passive:true});
  D.addEventListener('pointerout',e=>{if(!CG.card)return;const to=e.relatedTarget;if(to&&CG.card.contains(to))return;if(e.target.closest&&e.target.closest('.card')===CG.card){CG.ht=0;if(!CG.run&&CG.cv.isConnected)CG.run=requestAnimationFrame(cframe)}},{passive:true});
  D.addEventListener('pointermove',e=>{if(!CG.card)return;const r=CG.card.getBoundingClientRect();CG.tx=(e.clientX-r.left)/r.width;CG.ty=1-(e.clientY-r.top)/r.height},{passive:true})}

// ---------- 3) orbit: a 3D ring of posters ----------
const OB={ring:null,items:[],rot:0,vel:0,drag:null,run:0,vis:0,hover:0,R:400,step:30};
function orbit(){const r=location.hash.slice(1)||'home';if(r!=='home'||(typeof q==='string'&&q))return;const app=D.getElementById('app');if(!app||app.querySelector('.v-orbit-row'))return;
  const list=((typeof L!=='undefined'&&L.pm)||[]).filter(c=>c&&c.p).slice(0,16);if(list.length<8)return;
  const sec=D.createElement('section');sec.className='row v-orbit-row';
  const h2=D.createElement('h2');h2.textContent='In orbit';const hint=D.createElement('p');hint.className='v-orbit-hint';hint.textContent=fine?'Drag to spin · Click a poster to open it':'Swipe to spin · Tap a poster to open it';
  const box=D.createElement('div');box.className='v-orbit';const ring=D.createElement('div');ring.className='v-ring';box.append(ring);sec.append(h2,hint,box);
  OB.items=list.map((c,k)=>{const b=D.createElement('button');b.type='button';b.className='v-o';b.dataset.a='open';b.dataset.id=c.i;b.setAttribute('aria-label',c.t);
    b.style.backgroundImage="url('https://image.tmdb.org/t/p/w342"+c.p+"')";b.style.setProperty('--a',(k*360/list.length)+'deg');
    b.addEventListener('focus',()=>{OB.rot=-k*OB.step;OB.vel=0;paint()});ring.append(b);return b});
  OB.ring=ring;OB.step=360/list.length;
  const anchor=[...app.querySelectorAll('.row')].find(x=>x.querySelector('.rk'))||app.querySelector('.row');
  if(anchor)anchor.after(sec);else return;
  geo();if(W.V2&&V2.rows)V2.rows();
  OB.io&&OB.io.disconnect();OB.io=new IntersectionObserver(es=>{OB.vis=es[0].isIntersecting;spin()});OB.io.observe(box);
  box.addEventListener('pointerenter',()=>{OB.hover=1});box.addEventListener('pointerleave',()=>{OB.hover=0});
  box.addEventListener('pointerdown',e=>{if(e.button)return;OB.drag={x:e.clientX,r:OB.rot,last:e.clientX,t:now(),m:0}},{passive:true});
  paint()}
function geo(){if(!OB.ring)return;const w=OB.ring.offsetWidth||180,n=OB.items.length;OB.R=Math.round((w/2)/Math.tan(Math.PI/n)*1.16);OB.ring.parentNode.style.setProperty('--R',OB.R+'px')}
function paint(){if(!OB.ring)return;OB.ring.style.transform='translateZ('+(-OB.R)+'px) rotateY('+OB.rot.toFixed(2)+'deg)';
  OB.items.forEach((b,k)=>{const a=((k*OB.step+OB.rot)%360+360)%360,f=Math.cos(a*Math.PI/180),o=(.22+.78*Math.max(0,f)).toFixed(2),fr=f>.96;
    if(b._o!==o){b._o=o;b.style.opacity=o}if(b._f!==fr){b._f=fr;b.classList.toggle('front',fr)}})} // only touch what changed
function spin(){if(!OB.run&&OB.ring&&OB.vis&&!D.hidden)OB.run=requestAnimationFrame(otick)}
function otick(){OB.run=0;if(!OB.ring||!OB.ring.isConnected||!OB.vis||D.hidden)return;
  if(!OB.drag){OB.vel*=.95;OB.rot+=OB.vel+(OB.hover||still()?0:-.06)}paint();if(still()&&!OB.drag&&Math.abs(OB.vel)<.01)return;OB.run=requestAnimationFrame(otick)}
addEventListener('pointermove',e=>{const d=OB.drag;if(!d)return;const dx=e.clientX-d.x;if(Math.abs(dx)>6)d.m=1;OB.rot=d.r+dx*.25;const t=now();OB.vel=(e.clientX-d.last)*.25*16/Math.max(8,t-d.t);d.last=e.clientX;d.t=t;paint()},{passive:true});
function odrop(){const d=OB.drag;if(!d)return;OB.drag=null;spin();if(d.m){const kill=ev=>{ev.stopImmediatePropagation();ev.preventDefault()};addEventListener('click',kill,{capture:true,once:true});setTimeout(()=>removeEventListener('click',kill,{capture:true}),0)}}
addEventListener('pointerup',odrop);addEventListener('pointercancel',odrop);
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{geo();paint()},150)},{passive:true});
D.addEventListener('visibilitychange',spin);

// ---------- wiring ----------
// ---------- 4) rows tilt up into place once, as they first come into view ----------
const RIO='IntersectionObserver' in W?new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const r=e.target;RIO.unobserve(r);
  r.classList.remove('v-pre');if(still())return;r.classList.add('v-up');r.addEventListener('animationend',()=>r.classList.remove('v-up'),{once:true})}),{rootMargin:'0px 0px -8% 0px'}):null;
function tilt(){if(!RIO||still())return;const vh=innerHeight;D.querySelectorAll('#app .row:not(.v-seen)').forEach(r=>{r.classList.add('v-seen');
  if(r.getBoundingClientRect().top<vh*.92)return;r.classList.add('v-pre');RIO.observe(r)})}
function post(){try{if(heroInit())heroAttach();orbit();tilt()}catch(e){console.error('v2-gl',e)}}
const _render=render;render=function(){const out=_render.apply(this,arguments);post();return out};
const _slide=slide;slide=function(){const out=_slide.apply(this,arguments);try{heroAttach()}catch(e){}return out};
post();
})();
