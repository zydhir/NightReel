// Nightreel · "Projection Room" effects (pairs with css/reel.css)
// Hero dressing (grain, beam, gate marks, reel index), ambient colour spill, italic title accents,
// and the sliding light under the active nav link. Only transforms and CSS variables change at runtime.
(()=>{
const D=document,pad=n=>String(n).padStart(2,'0');
const calm=()=>D.body.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;

// Italicise the closing words of a title: after a colon, or the last word.
function accent(h){if(h.dataset.rl)return;h.dataset.rl=1;const t=h.textContent.trim(),i=t.indexOf(':');
  let a,b;if(i>0&&i<t.length-2){a=t.slice(0,i+1)+' ';b=t.slice(i+1).trim()}else{const s=t.lastIndexOf(' ');if(s<1)return;a=t.slice(0,s+1);b=t.slice(s+1)}
  const em=D.createElement('em');em.textContent=b;h.textContent=a;h.append(em)}

function dressHero(){const h=D.getElementById('hero');if(!h||h.classList.contains('hsk')||h.dataset.rl)return;h.dataset.rl=1;
  const n=FEAT.length,mk=(c,html)=>{const e=D.createElement('div');e.className=c;e.setAttribute('aria-hidden','true');if(html)e.innerHTML=html;return e};
  h.prepend(mk('rl-grain'),mk('rl-beam'));
  h.append(mk('rl-gate'),mk('rl-tc','<span class="rl-k rl-rec">Now showing</span><span class="rl-k" id="rl-reel">Reel 01 / '+pad(n)+'</span>'));
  h.querySelectorAll('.sl').forEach((s,k)=>{const hc=s.querySelector('.hc');if(!hc)return;
    const kk=D.createElement('div');kk.className='rl-kick rl-k';kk.textContent='Featured · Reel '+pad(k+1);hc.prepend(kk);
    const t=hc.querySelector('h1');t&&accent(t)});
  h.querySelectorAll('.dots button').forEach((b,k)=>{const c=FEAT[k];if(!c)return;
    const nn=D.createElement('span'),tt=D.createElement('span');nn.className='rl-n';nn.textContent=pad(k+1);tt.className='rl-t';tt.textContent=c.t;b.append(nn,tt);b.title=c.t});
  // The beam leans toward the cursor; one transform, at most once a frame.
  let f=0;h.addEventListener('pointermove',e=>{if(f||calm())return;f=requestAnimationFrame(()=>{f=0;const r=h.getBoundingClientRect();h.style.setProperty('--hx',(((e.clientX-r.left)/r.width-.5)*2).toFixed(3))})},{passive:true});
  h.addEventListener('pointerleave',()=>h.style.setProperty('--hx',0));
  // Ambient colour arrives a moment after render (it is read from a tiny poster), so watch for it.
  const mo=new MutationObserver(spill);h.querySelectorAll('.sl').forEach(s=>mo.observe(s,{attributes:true,attributeFilter:['style','class']}));
  spill()}

function spill(){const top=D.getElementById('nr-home-top'),s=D.querySelector('#hero .sl.on');if(!top||!s)return;
  const c=s.style.getPropertyValue('--amb');if(c&&top.style.getPropertyValue('--rl-amb')!==c)top.style.setProperty('--rl-amb',c);
  const i=[...s.parentNode.querySelectorAll('.sl')].indexOf(s),r=D.getElementById('rl-reel');if(r&&i>=0)r.textContent='Reel '+pad(i+1)+' / '+pad(FEAT.length)}

// Sliding light under the nav links.
let ind;
function nav(to){const nl=D.getElementById('nl');if(!nl)return;if(!ind||!nl.contains(ind)){ind=D.createElement('span');ind.className='rl-ind';ind.setAttribute('aria-hidden','true');nl.prepend(ind)}
  const a=to||nl.querySelector('a.on');if(!a||!a.offsetWidth){ind.classList.remove('on');return}
  ind.style.width=a.offsetWidth+'px';ind.style.transform='translateX('+a.offsetLeft+'px)';ind.classList.add('on')}
D.addEventListener('pointerover',e=>{const a=e.target.closest&&e.target.closest('#nl a');if(a)nav(a)},{passive:true});
D.addEventListener('pointerout',e=>{const nl=D.getElementById('nl');if(nl&&e.target.closest&&e.target.closest('#nl')&&!nl.contains(e.relatedTarget))nav()},{passive:true});
addEventListener('resize',()=>nav(),{passive:true});
if(D.fonts&&D.fonts.ready)D.fonts.ready.then(()=>nav());

// Number the rows like reels (CSS counters can't cross rows: content-visibility scopes them).
function reels(){let n=0;D.querySelectorAll('#app .row>h2').forEach(h=>{h.dataset.rlN=pad(++n)})}
function post(){try{dressHero();spill();nav();reels()}catch(e){console.error('reel',e)}}
const _r=render;render=function(){const out=_r.apply(this,arguments);post();return out};
const _s=slide;slide=function(){const out=_s.apply(this,arguments);spill();return out};
post();
})();
