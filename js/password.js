// Account recovery pages: #forgot (get back in with the recovery code), #reset (change the password while signed in)
// and #recovery (shows a new recovery code once). Also sends the sign-in page's "Forgot password?" here.
(()=>{
const D=document,$=s=>D.querySelector(s),ss=window.sessionStorage;
const sg=k=>{try{return ss.getItem(k)}catch(e){return null}},sp=(k,v)=>{try{v==null?ss.removeItem(k):ss.setItem(k,v)}catch(e){}};
const P={code:'',changed:false}; // the recovery code lives only in memory, and only until it has been saved

// ---- Shared bits ----
const left=()=>{const arts=(typeof L!=='undefined'&&L.trend||[]).filter(c=>c.b).slice(0,5);
  return `<div class="apl">${arts.map((c,i)=>`<div class="apbg" style="background-image:${art(c.i,1)};animation-delay:${(-i*9).toFixed(1)}s"></div>`).join('')}<div class="apc2"><a class="logo" href="#home">night<i>reel</i></a><p>Locked out? It happens. Get back to your list, ratings and watch progress in a minute.</p><div class="apb"><span>${I('lock')} Private recovery code</span><span>${I('check')} Works once, then you get a new one</span></div></div></div>`};
const wrap=(inner,back='#auth',backTxt='Back to sign in')=>`<div class="ap nrp">${left()}<div class="apr"><a class="apback" href="${back}">${I('chevL')} ${backTxt}</a><div class="apcard">${inner}</div></div></div>`;
const badge=(ic,cls='')=>`<div class="nrp-ic ${cls}">${ic}</div>`;
const mail='<svg class="nri" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>';
const key='<svg class="nri" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l2.5 2.5M14 9l2 2"/></svg>';
const okI='<svg class="nri" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const warn='<svg class="nri" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/></svg>';
const eye=()=>`<button type="button" class="pwv" data-a="pwv" aria-label="Show password">${I('eye')}</button>`;
const mapErr=e=>typeof AMAP==='function'?AMAP(e):String(e&&e.message||'Something went wrong. Try again.');
const signedIn=()=>typeof AUTH!=='undefined'&&!!AUTH;

// ---- #forgot ----
const two=()=>`<div class="fg"><input name="p" type="password" placeholder="New password (8+ characters)" autocomplete="new-password" required minlength="8">${eye()}</div>
      <div class="nrp-meter" data-s="0"><i></i><i></i><i></i><i></i><span id="nrp-ml"></span></div>
      <div class="fg"><input name="p2" type="password" placeholder="Confirm new password" autocomplete="new-password" required minlength="8">${eye()}</div>
      <div class="err" id="nrp-er" role="alert"></div>`;
function forgotPage(){
  const pre=esc((typeof LSTA!=='undefined'?LSTA:'')||'');
  return wrap(`${badge(key)}<h1>Forgot your password?</h1>
    <p class="sub">Enter the recovery code you saved when you made your account, then choose a new password.</p>
    <form id="nrp-f" class="nrp-pw" novalidate><div class="fg"><input name="e" type="email" placeholder="Email" autocomplete="email" value="${pre}" required autofocus></div>
    <div class="fg"><input name="c" placeholder="Recovery code (XXXXX-XXXXX-XXXXX-XXXXX)" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" required></div>
    ${two()}<button class="btn p nrp-w">Set new password</button></form>
    <p class="afoot">Remembered it? <a href="#auth">Sign in</a> · Signed up with Google or Discord? Use that button instead.</p>`);
}
// ---- #recovery ----
function codePage(){
  if(!P.code)return wrap(`${badge(key)}<h1>Your recovery code</h1><p class="sub">For your safety a code is only shown once. Change your password to get a new one.</p><a class="btn p nrp-w" href="#${signedIn()?'reset':'auth'}">${signedIn()?'Change password':'Sign in'}</a>`,'#home','Back to browsing');
  return wrap(`${badge(key,P.changed?'ok':'')}<h1>${P.changed?'Password changed':'Save your recovery code'}</h1>
    <p class="sub">${P.changed?'Your other devices were signed out. Your old recovery code no longer works, so save this new one.':'If you ever forget your password, this code is the only way back in. We can’t email you a reset link.'}</p>
    <input id="nrp-code" readonly aria-label="Recovery code" value="${esc(P.code)}" style="width:100%;text-align:center;font:600 17px/1 ui-monospace,Consolas,monospace;letter-spacing:.04em;padding:18px 8px;margin:4px 0 12px">
    <div class="rowb" style="margin:0 0 12px"><button class="btn" data-nrp="copy">${I('copy')} Copy</button><button class="btn" data-nrp="save">${I('download')} Save as file</button></div>
    <button class="btn p nrp-w" data-nrp="saved">I saved it</button><p class="afoot">Keep it private. Anyone with this code and your email can get into your account.</p>`,'#home','Back to browsing');
}
window.NR_CODE=(code,changed)=>{if(!code)return;P.code=code;P.changed=!!changed;if(location.hash==='#recovery')render();else location.hash='recovery'};

// ---- #reset ----
function strength(p){if(!p)return [0,''];let s=0;if(p.length>=8)s++;if(p.length>=12)s++;if(/[a-z]/.test(p)&&/[A-Z]/.test(p))s++;if(/\d/.test(p))s++;if(/[^A-Za-z0-9]/.test(p))s++;
  if(p.length<8)return [1,'Too short'];return s<=2?[2,'Weak']:s===3?[3,'Okay']:[4,'Strong']}
function resetPage(){
  if(!signedIn())return wrap(`${badge(key)}<h1>Sign in first</h1><p class="sub">Sign in to change your password, or use your recovery code if you forgot it.</p><a class="btn p nrp-w" href="#auth">Sign in</a><p class="afoot"><a href="#forgot">Use my recovery code</a></p>`);
  const pv=AUTH.app_metadata&&AUTH.app_metadata.provider;
  if(pv!=='email')return wrap(`${badge(okI,'ok')}<h1>No password needed</h1><p class="sub">You sign in with ${pv==='google'?'Google':'Discord'}, so your password is managed there.</p><a class="btn p nrp-w" href="#profile">Back to settings</a>`,'#profile','Back to settings');
  return wrap(`${badge(key)}<h1>Change your password</h1>
    <p class="sub">Signed in as <b style="color:var(--tx)">${esc(AUTH.email||'your account')}</b>. Your other devices will be signed out.</p>
    <form id="nrp-r" class="nrp-pw" novalidate><input type="email" name="u" autocomplete="username" value="${esc(AUTH.email||'')}" hidden>
      <div class="fg"><input name="o" type="password" placeholder="Current password" autocomplete="current-password" required autofocus>${eye()}</div>
      ${two()}<button class="btn p nrp-w">Save new password</button></form>
    <p class="afoot"><a href="#forgot">Forgot your current password?</a></p>`,'#profile','Back to settings');
}

// ---- Routing ----
KN.push('forgot','reset','recovery');
const MINE=['forgot','reset','recovery'];
function paint(r){
  D.body.classList.remove('nrf-full');const a=$('#app');a.innerHTML=r==='forgot'?forgotPage():r==='reset'?resetPage():codePage();
  a.classList.remove('pgin');void a.offsetWidth;a.classList.add('pgin');
  const ht=$('#nr-home-top');if(ht)ht.innerHTML='';
  D.querySelectorAll('#nl a,.dp a').forEach(x=>x.classList.remove('on'));D.querySelectorAll('#tabbar button').forEach(b=>b.classList.remove('on'));
  if(!TITLED)T0=D.title;TITLED=true;D.title=(r==='forgot'?'Reset your password':r==='reset'?'Change your password':'Recovery code')+' · Nightreel';
  scrollTo(0,0)}
let T0=D.title,TITLED=false;
const _r=render;render=function(){const r=location.hash.slice(1);
  if(r!=='recovery')P.code='';
  if(!MINE.includes(r)&&TITLED){D.title=T0;TITLED=false}
  if(typeof q!=='undefined'&&q)return _r.apply(this,arguments);
  if(MINE.includes(r))return paint(r);
  return _r.apply(this,arguments)};

// The sign-in page's own "Forgot password?" lands here instead.
const _g=goAuth;goAuth=function(mode){
  if(mode==='fp'){location.hash='forgot';return}
  return _g.apply(this,arguments)};
D.addEventListener('click',e=>{const t=e.target.closest('[data-a="authm"][data-m="fp"]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();location.hash='forgot'},true);
if(SB)SB.auth.onAuthStateChange(()=>{if(location.hash==='#reset')setTimeout(render,0)});

// ---- Forms ----
D.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='nrp-f'&&f.id!=='nrp-r')return;e.preventDefault();
  const fm=new FormData(f),g=k=>String(fm.get(k)||''),p=g('p'),er=$('#nrp-er'),btn=f.querySelector('.btn'),label=btn.textContent;er.textContent='';
  const em=g('e').trim().toLowerCase(),lost=f.id==='nrp-f';
  if(lost&&!okE(em))return er.textContent='That doesn’t look like a real email address.';
  if(lost&&g('c').replace(/[^a-z0-9]/gi,'').length!==20)return er.textContent='The recovery code has 20 letters and numbers.';
  if(p.length<8)return er.textContent='Password needs at least 8 characters.';
  if(p!==g('p2'))return er.textContent='The two passwords don’t match.';
  if(!SB||(!lost&&!signedIn()))return er.textContent='Please sign in again.';
  if(!lost&&p===g('o'))return er.textContent='That’s your current password. Pick a new one.';
  btn.disabled=true;btn.textContent='Saving…';
  try{const {data,error}=lost?await SB.auth.recover({email:em,code:g('c'),password:p}):await SB.auth.changePassword(g('o'),p);
    if(error)return er.textContent=mapErr(error);
    if(lost)await afterSignIn(data.user);NR_CODE(data.recovery,true)}
  catch(x){er.textContent='Could not reach the sign-in service.'}finally{btn.disabled=false;btn.textContent=label}});
D.addEventListener('input',e=>{const t=e.target;if(!t.closest('.nrp-pw'))return;const f=t.form;
  if(t.name==='p'){const [s,l]=strength(t.value),m=$('.nrp-meter');if(m){m.dataset.s=s;$('#nrp-ml').textContent=l}}
  const a=f.elements.p.value,b=f.elements.p2.value;f.elements.p2.classList.toggle('nrp-bad',!!b&&a!==b)});
D.addEventListener('click',e=>{const t=e.target.closest('[data-nrp]');if(!t)return;const v=t.dataset.nrp;
  if(v==='copy'){const i=$('#nrp-code');i.select();(navigator.clipboard?navigator.clipboard.writeText(i.value):Promise.reject()).then(()=>toast('Code copied','ok'),()=>toast('Press Ctrl+C to copy it'))}
  else if(v==='save'){const u=URL.createObjectURL(new Blob(['Nightreel recovery code\r\n'+P.code+'\r\n\r\nKeep this private. You need it with your email if you forget your password.\r\n'],{type:'text/plain'})),a=D.createElement('a');a.href=u;a.download='nightreel-recovery-code.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
  else if(v==='saved')location.hash='home'});

if(MINE.includes(location.hash.slice(1)))render();
})();
