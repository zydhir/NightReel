// Nightreel apps: #download page. Windows and Android install straight from the browser; iOS coming soon,
// and the nav, drawer and footer links that open it. Loads after features.js.
(()=>{
const D=document,$=s=>D.querySelector(s);
// The browser hands us its install window when Nightreel can be installed; the buttons open it.
let ASK=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ASK=e});addEventListener('appinstalled',()=>{ASK=null});
const HOW={win:'In Edge or Chrome, open the browser menu and choose Install Nightreel',and:'In Chrome, tap the ⋮ menu, then Add to Home screen'};
const ico=p=>`<svg class="nri" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
const IC={
  win:ico('<path d="M3 5.5 10.5 4.5v7H3zM12 4.3 21 3v8.5h-9zM3 12.5h7.5v7L3 18.5zM12 12.5h9V21l-9-1.3z" fill="currentColor" stroke="none"/>'),
  and:ico('<rect x="5" y="9" width="14" height="10" rx="2.5"/><path d="M8 9a4 4 0 0 1 8 0M8.5 5.5 7 3.5M15.5 5.5 17 3.5"/><circle cx="10" cy="6.8" r=".6" fill="currentColor" stroke="none"/><circle cx="14" cy="6.8" r=".6" fill="currentColor" stroke="none"/>'),
  ios:ico('<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M10.5 18.5h3"/>'),
  dl:ico('<path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15"/>'),
  ok:ico('<path d="m5 12.5 4.5 4.5L19 7.5"/>')
};
const isWin=/Windows/i.test(navigator.userAgent)&&!/Phone/i.test(navigator.userAgent);
const isAnd=/Android/i.test(navigator.userAgent),inApp=/NightreelApp|Electron/i.test(navigator.userAgent)||matchMedia('(display-mode: standalone)').matches;
const isPhone=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

function page(){
  const note=inApp?'<p class="nrd-note">You’re already in the Nightreel app. It updates itself, so there’s nothing to do here.</p>':isAnd?'':isPhone?'<p class="nrd-note">The iPhone app isn’t ready yet. For now, tap <b>Share</b> in Safari, then <b>Add to Home Screen</b>.</p>':!isWin?'<p class="nrd-note">On Mac and Linux, Chrome and Edge can install Nightreel too: open the browser menu and choose Install.</p>':'';
  return `<div class="pg nrd" id="nrd-root">
  <div class="nrd-hero"><span class="nrd-badge">${IC.dl} Nightreel apps</span>
    <h1>Take Nightreel off the browser</h1>
    <p>Its own icon, its own window, and it opens straight to tonight’s picks. Your account, list and stats come with you.</p></div>
  ${note}
  <div class="nrd-grid${isAnd?' and':''}">
    <section class="nrd-card on" id="nrd-win">
      <div class="nrd-top"><span class="nrd-ic win">${IC.win}</span><div><h2>Windows</h2><small>Windows 10 and 11</small></div><span class="nrd-tag ok">Available</span></div>
      <ol class="nrd-st"><li>Open this page in <b>Edge</b> or <b>Chrome</b>.</li><li>Press the button and choose <b>Install</b>.</li><li>Open Nightreel from your <b>Start menu</b>.</li></ol>
      <button class="btn p nrd-btn" data-nrd="win">${IC.dl} Install on Windows</button>
      <p class="nrd-fine">No file to download and no warnings. It opens in its own window and stays up to date by itself.</p>
    </section>
    <section class="nrd-card on" id="nrd-and">
      <div class="nrd-top"><span class="nrd-ic and">${IC.and}</span><div><h2>Android</h2><small>Phones and tablets</small></div><span class="nrd-tag ok">Available</span></div>
      <ol class="nrd-st"><li>Open this page in <b>Chrome</b> on your phone.</li><li>Tap the button and choose <b>Install</b>.</li><li>Open Nightreel from your <b>home screen</b>.</li></ol>
      <button class="btn p nrd-btn" data-nrd="and">${IC.dl} Install on Android</button>
      <p class="nrd-fine">No file to download and no warnings. It opens full screen and stays up to date by itself.</p>
    </section>
    <section class="nrd-card">
      <div class="nrd-top"><span class="nrd-ic ios">${IC.ios}</span><div><h2>iPhone and iPad</h2><small>iOS and iPadOS</small></div><span class="nrd-tag">Coming soon</span></div>
      <p class="nrd-soon">We’re building it. Until then, open Nightreel in Safari, tap <b>Share</b> then <b>Add to Home Screen</b>.</p>
      <button class="btn nrd-btn" disabled>Coming soon</button>
    </section>
  </div></div>`;
}

KN.push('download');
let T0=D.title,TITLED=false;
const _r=render;render=function(){const r=location.hash.slice(1);
  if(r!=='download'||(typeof q!=='undefined'&&q)){if(TITLED){D.title=T0;TITLED=false}return _r.apply(this,arguments)}
  if(!TITLED)T0=D.title;TITLED=true;
  D.body.classList.remove('nrf-full');const a=$('#app');a.innerHTML=page();a.classList.remove('pgin');void a.offsetWidth;a.classList.add('pgin');
  const ht=$('#nr-home-top');if(ht)ht.innerHTML='';
  D.querySelectorAll('#nl a,.dp a').forEach(x=>x.classList.toggle('on',x.getAttribute('href')==='#download'));
  D.querySelectorAll('#tabbar button').forEach(b=>b.classList.remove('on'));
  D.title='Download Nightreel · Apps for Windows, Android and iOS';scrollTo(0,0)};

D.addEventListener('click',async e=>{const t=e.target.closest('[data-nrd]');if(!t)return;
  if(inApp)return toast('You’re already in the Nightreel app','ok');
  if(!ASK)return toast(HOW[t.dataset.nrd]);
  const p=ASK;ASK=null;p.prompt();const r=await p.userChoice;if(r&&r.outcome==='accepted')toast('Installing Nightreel','ok')});

// Entry points: a pill in the top bar (desktop), the side drawer and the footer.
const nav=$('#nav'),pf=$('#pf');
if(nav&&pf&&!$('#nrd-nav'))pf.insertAdjacentHTML('beforebegin',`<a class="nrd-nav" id="nrd-nav" href="#download" title="Get the app">${IC.dl}<span>Get the app</span></a>`);
const dp=$('.dp');if(dp&&!dp.querySelector('[href="#download"]')){const s=dp.querySelector('[href="#stats"]');s&&s.insertAdjacentHTML('afterend','<a href="#download">Get the app</a>')}
const fc=D.querySelector('footer .fcol');if(fc&&!D.querySelector('footer [href="#download"]'))fc.insertAdjacentHTML('beforeend','<a href="#download">Get the app</a>');
if(location.hash==='#download')render();
})();
