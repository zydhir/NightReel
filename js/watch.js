// Nightreel · Opens the player in its own tab (#watch-tv-1396-4) and runs its Dynamic Island.
// Wraps play() and stop() from player.js, which stays untouched.
(()=>{
const D=document,RX=/^#watch-(movie|tv)-(\d+)(?:-(\d+))?$/,route=()=>RX.exec(location.hash);
const embed=window.play,close=window.stop,_saveCat=window.saveCat;
// Installed apps have no tabs, so there the player opens in the same window with a back arrow.
const APP=matchMedia('(display-mode: standalone),(display-mode: minimal-ui),(display-mode: fullscreen)').matches||navigator.standalone===true||/Electron|NightreelApp/i.test(navigator.userAgent);
let came=false,token=0,bare=!!route(); // bare: this tab began on the player, without the home lists

// ---------- opening ----------
window.play=async(id,ep)=>{
  if(route())return embed(id,ep); // already in the player: next episode
  if(!needAuth(()=>window.play(id,ep)))return;
  const c=C[id];if(!c||!c.tid||!['movie','tv'].includes(c.mt))return;
  saveCat(); // the new tab reads the catalog from storage
  const h='#watch-'+c.mt+'-'+c.tid+(ep!=null?'-'+ep:'');
  let w=null;if(!APP)try{w=window.open(location.pathname+location.search+h,'_blank')}catch(e){}
  if(w){try{w.opener=null}catch(e){}} // embedded players must not reach back into this tab
  else{came=true;location.hash=h}
};
// A player tab knows fewer titles than the main one, so it may only update its own entries.
window.saveCat=()=>{
  if(LD||!route())return _saveCat();
  const all=store.get('nr_cat',[]);
  C.forEach((c,i)=>{if(!all[i]||all[i].tid===c.tid&&all[i].mt===c.mt)all[i]=c});store.set('nr_cat',all);
};
async function enter(){
  const m=route(),t=++token;if(!m)return;
  let c=CK[m[1]+m[2]];
  if(!c)try{const d=await T('/'+m[1]+'/'+m[2]);d.genre_ids=(d.genres||[]).map(g=>g.id);c=ing(d,m[1]);if(c)saveCat()}catch(e){}
  if(t!==token)return;
  if(!c){$('#app').innerHTML='<div class="pg"><p class="empty">Could not open this title. <a href="#home">Back to Home</a></p></div>';return}
  D.querySelectorAll('.isl-p').forEach(i=>i.src='https://image.tmdb.org/t/p/w185'+c.p);
  if(window.NR_FLOOD)NR_FLOOD(c);
  await embed(c.i,m[3]?+m[3]:null);
  if(t!==token||!P)return;
  $('#isl-back').hidden=!came;open(3500);
}
addEventListener('hashchange',()=>{
  if(route()){if(!P)enter();return}
  token++;came=false;if(P){close();D.title=TITLE}
  if(bare&&!LD){bare=false;loadAll().then(()=>{render();chkRem()})}
});
// Leaving is up to the tab itself (or the back arrow in the apps), so Escape only shrinks the island.
window.stop=()=>{if(isl.classList.contains('open'))shut();else if(came)history.back()};
$('#isl-back').innerHTML=I('chevL');$('#isl-back').onclick=()=>history.back();

// ---------- keep both tabs in step ----------
let stale=false;
addEventListener('storage',e=>{if(e.key!==UK()||!e.newValue)return;try{A=JSON.parse(e.newValue);stale=true}catch(x){}if(!D.hidden)refresh()});
function refresh(){if(!stale||P)return;stale=false;if($('#md').classList.contains('o'))detail(curD,1);rr()}
D.addEventListener('visibilitychange',()=>{if(!D.hidden)refresh()});

// ---------- Dynamic Island ----------
const isl=$('#isl'),pill=$('#pcl'),panel=$('#isl-x'),note=$('#player-notice'),pick=D.querySelector('.player-chooser'),TITLE=D.title;
let ht,it,since=0;
const size=()=>{const o=isl.classList.contains('open');isl.style.setProperty('--iw',(o?panel.offsetWidth:Math.max(140,$('#isl-now').offsetWidth+92))+'px');isl.style.setProperty('--ih',(o?panel.offsetHeight:40)+'px')};
function open(ms){clearTimeout(ht);clearTimeout(it);if(!isl.classList.contains('open'))since=Date.now();isl.classList.remove('idle');isl.classList.add('open');pill.setAttribute('aria-expanded','true');size();if(ms)ht=setTimeout(shut,ms)}
function shut(){clearTimeout(ht);clearTimeout(it);const had=panel.contains(D.activeElement);isl.classList.remove('open');pill.setAttribute('aria-expanded','false');size();if(had)D.activeElement.blur();it=setTimeout(()=>isl.classList.add('idle'),4000)}
pill.onclick=e=>{open();if(!e.detail)setTimeout(()=>pick.querySelector('[aria-pressed="true"]').focus({preventScroll:true}),60)};
isl.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')open()});
isl.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){clearTimeout(ht);ht=setTimeout(shut,450)}});
D.querySelector('.isl-h').addEventListener('click',e=>{if(!e.target.closest('button')&&Date.now()-since>500)shut()});
addEventListener('blur',()=>setTimeout(()=>{if(P&&D.activeElement===$('#player-frame'))shut()},0)); // the viewer clicked the video
addEventListener('resize',size);
pick.addEventListener('click',e=>{if(e.target.closest('button')){clearTimeout(ht);ht=setTimeout(shut,note.hidden?1100:5000)}});
const sync=()=>{const b=[...pick.children],n=Math.max(0,b.findIndex(x=>x.getAttribute('aria-pressed')==='true'));pick.style.setProperty('--sel',n);$('#isl-now').textContent=b[n].textContent;size()};
new MutationObserver(sync).observe(pick,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
new MutationObserver(()=>{if(P&&!note.hidden)open(6000);else size()}).observe(note,{attributes:true,attributeFilter:['hidden'],childList:true});
// the tab's name and address follow the episode, so a refresh stays on it
new MutationObserver(()=>{if(!P)return;const c=P.c,tv=c.mt==='tv';D.title=c.t+(tv?' · '+se(c,P.ep):'')+' · Nightreel';if(route())history.replaceState(history.state,'','#watch-'+c.mt+'-'+c.tid+(tv?'-'+P.ep:''))}).observe($('#pep'),{childList:true});
// the bars dance only while the video is really moving
let last=null;setInterval(()=>{const now=P?P.lastTime:null;isl.classList.toggle('live',now!==null&&now!==last);last=now},1500);
sync();

// ---------- a tab that starts on the player ----------
if(route())Promise.race([SB?SB.auth.getSession().catch(()=>{}):0,sleep(1500)]).then(enter);
})();
