// Connects the site to its own backend (cloudflare/worker.js, served at /api/*).
// It answers the same calls the Supabase library did, so accounts.js, admin.js, ads.js and features.js work with it.
// The sign-in itself is a cookie that scripts can't read. This browser only remembers who is signed in, never a token.
(()=>{
// Signing in, passwords and admin live on /account, where the server blocks every ad script (see cloudflare/worker.js).
// Going to one of those pages, or leaving them, loads a fresh page so nothing from an ad can come along.
let user=null,akey=''; // akey = admin key: kept in memory only, gone when this page closes
const SAFE=location.pathname==='/account',move=e=>{const priv=/^#(auth|forgot|reset|recovery|admin)$/.test(location.hash);if(priv===SAFE)return;if(e)e.stopImmediatePropagation();
  try{if(!SAFE&&typeof AUTHMODE!=='undefined'&&AUTHMODE==='up')sessionStorage.setItem('nr_up','1')}catch(e){} // open on "Create account" there too
  const go=()=>{document.documentElement.style.visibility='hidden';location.replace((priv?'/account'+location.search:'/')+location.hash)},t=document.querySelector('.tkw');
  // Signed in and heading home: tear the ticket first.
  if(e&&t&&location.hash==='#home'&&user&&!document.body.classList.contains('calm')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.append(t);t.classList.add('go');setTimeout(go,700)}else go()};
addEventListener('hashchange',move);move();
const KEY='sb-nightreel-auth-token',ls=window.localStorage;
const mark=u=>{try{u?ls.setItem(KEY,JSON.stringify({user:u})):ls.removeItem(KEY)}catch(e){}},marked=()=>{try{return (JSON.parse(ls.getItem(KEY)||'null')||{}).user||null}catch(e){return null}};
try{for(const k of Object.keys(ls))if(/^sb-.*-auth-token/.test(k)&&k!==KEY)ls.removeItem(k)}catch(e){} // tokens left by the old service
let admin=false;const subs=new Set();
const sess=()=>user?{user}:null,emit=ev=>{for(const f of [...subs])try{f(ev,sess())}catch(e){console.error(e)}};
function set(u,ev){user=u;mark(u);emit(ev)}
async function api(path,body){
  const extra=akey&&/^(admin\/|config)/.test(path)?{'x-nr-admin':akey}:{};
  try{const r=await fetch('/api/'+path,body===undefined?{credentials:'same-origin',headers:extra}:{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','x-nr':'1',...extra},body:JSON.stringify(body)});
    if(!/json/.test(r.headers.get('content-type')||''))throw 0;const j=await r.json();
    if(r.ok)return {data:j,error:null};
    if(j&&j.error&&j.error.code==='admin_locked'&&akey){akey='';if(window.NR_LOCKED)NR_LOCKED()}
    if(r.status===401&&user){admin=false;set(null,'SIGNED_OUT')}
    return {data:null,error:(j&&j.error)||{code:'server',message:'Something went wrong. Try again.'}}}
  catch(e){return {data:null,error:{code:'offline',message:'Could not reach the sign-in service. Check your connection and try again.'}}}}
// The password never leaves this device: it is stretched here (600,000 rounds) and only the result is sent.
async function stretch(email,pw){const t=new TextEncoder(),salt=await crypto.subtle.digest('SHA-256',t.encode('nightreel-v1:'+email.trim().toLowerCase()));
  const k=await crypto.subtle.importKey('raw',t.encode(pw.normalize('NFKC')),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},k,256);
  return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
const ready=(async()=>{const r=await api('me');
  if(r.error)user=marked(); // offline: keep showing this browser's own copy; the server still checks every request
  else{user=r.data.user;admin=!!r.data.admin;mark(user)}})();
addEventListener('storage',e=>{if(e.key!==KEY)return;const u=marked();if((u&&u.id)===(user&&user.id))return;
  if(!u){admin=false;user=null;emit('SIGNED_OUT')}else api('me').then(r=>{if(r.data&&r.data.user){admin=!!r.data.admin;user=r.data.user;emit('SIGNED_IN')}})});
const enter=(r,ev='SIGNED_IN')=>{if(r.error)return {data:{user:null,session:null},error:r.error};admin=false;user=r.data.user;mark(user);
  setTimeout(()=>emit(ev),0);return {data:{user,session:sess(),recovery:r.data.recovery},error:null}};
const auth={
  getSession:()=>ready.then(()=>({data:{session:sess()},error:null})),
  onAuthStateChange(f){ready.then(()=>{try{f('INITIAL_SESSION',sess())}catch(e){console.error(e)}subs.add(f)});return {data:{subscription:{unsubscribe:()=>subs.delete(f)}}}},
  signUp:async({email,password,options})=>enter(await api('signup',{email,key:await stretch(email,password),name:options&&options.data&&options.data.name})),
  signInWithPassword:async({email,password})=>enter(await api('login',{email,key:await stretch(email,password)})),
  recover:async({email,code,password})=>enter(await api('recover',{email,code,key:await stretch(email,password)})),
  changePassword:async(old,password)=>user?api('password',{old:await stretch(user.email,old),key:await stretch(user.email,password)}):{data:null,error:{message:'Please sign in again.'}},
  updateUser:async({data})=>{const r=await api('profile',{avatar:(data&&data.avatar)||''});if(!r.error)set(r.data.user,'USER_UPDATED');return r},
  signInWithOAuth:async({provider})=>{location.assign('/api/auth/'+encodeURIComponent(provider));return {data:{},error:null}},
  signOut:async()=>{const r=await api('logout',{});if(!r.error){admin=false;set(null,'SIGNED_OUT')}return {error:r.error}},
  adminOpen:()=>!!akey,
  unlockAdmin:async pw=>{const r=user?await api('admin/unlock',{key:await stretch(user.email,pw)}):{error:{message:'Please sign in again.'}};if(!r.error){akey=r.data.token;cfgP=null}return r},
  settings:()=>api('auth/settings').then(r=>r.data)
};
// ---- tables ----
let cfgP=null,cfgT=0;const config=()=>{if(!cfgP||Date.now()-cfgT>5000){cfgT=Date.now();cfgP=api('config').then(r=>r.error?r:{data:r.data.rows,error:null})}return cfgP};
async function allStates(){let out=[],after='';for(;;){const r=await api('admin/states?after='+encodeURIComponent(after));if(r.error)return r;out=out.concat(r.data);if(r.data.length<20)return {data:out,error:null};after=r.data[r.data.length-1].user_id}}
function from(table){let head=false,one=false,keys=null;const T={
  select(c,o){head=!!(o&&o.head);return T},eq(k,v){if(k==='key')keys=[v];else one=true;return T},in(k,v){keys=v;return T},
  maybeSingle(){one=true;return run().then(r=>r.error?r:{data:Array.isArray(r.data)?r.data[0]||null:r.data,error:null})},
  async upsert(row){if(table==='app_state')return api('state',{data:row.data,updated_at:row.updated_at});const r=await api('config',row);cfgP=null;return r},
  then(ok,no){return run().then(ok,no)}};
  async function run(){
    if(table==='site_config'){const r=await config();return r.error?r:{data:keys?r.data.filter(x=>keys.includes(x.key)):r.data,error:null}}
    if(one)return api('state');
    if(head){const r=await api('admin/users');return r.error?r:{data:null,count:r.data.length,error:null}}
    return allStates()}
  return T}
async function rpc(name,a){
  if(name==='is_admin'){const r=await api('me');if(r.error)return r;admin=!!r.data.admin;return {data:admin,error:null}}
  if(name==='admin_users')return api('admin/users');
  if(name==='admin_clear_user_data')return api('admin/clear',{target:a.target});
  return {data:null,error:{message:'Unknown request'}}}
// the admin's full ad settings (with other people's emails) don't stay behind for the pages that show ads
addEventListener('pagehide',()=>{if(akey)try{const k='nr_ads_cfg_v2',c=JSON.parse(ls.getItem(k)||'null');if(c&&c.value){c.value.adFreeEmails=(c.value.adFreeEmails||[]).filter(x=>user&&x===user.email);ls.setItem(k,JSON.stringify(c))}}catch(e){try{ls.removeItem('nr_ads_cfg_v2')}catch(x){}}});
// ---- Group Pick rooms (who is here, and what they said yes to) ----
function channel(name,opt){
  const m=/^nrpick-([A-Z0-9]{4,8})$/.exec(name),me=opt&&opt.config&&opt.config.presence&&opt.config.presence.key;let ws=null,on=null,st=()=>{},id='',state={},last=null,dead=false,tries=0,beat=0,rt=0;
  const open=()=>{if(dead)return;let ok=false;ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/room/'+m[1]);
    ws.onmessage=e=>{if(e.data==='pong')return;let j;try{j=JSON.parse(e.data)}catch(x){return}
      if(j.you){id=j.you;ok=true;tries=0;st('SUBSCRIBED');if(last)ws.send(last)}
      else if(j.state){state={};for(const [k,v] of Object.entries(j.state))state[k===id?me:k]=v;on&&on()}};
    ws.onclose=()=>{clearInterval(beat);if(dead)return;if(!ok&&++tries>=3)return st('CHANNEL_ERROR');rt=setTimeout(open,1000*Math.min(8,1+tries))};
    clearInterval(beat);beat=setInterval(()=>{if(ws.readyState===1)ws.send('ping')},30000)};
  const ch={on(type,f,cb){if(type==='presence')on=cb;return ch},
    subscribe(cb){st=cb||st;if(m)open();return ch}, // ad and banner changes are picked up by ads.js' own regular check
    track:async d=>{last=JSON.stringify(d);if(ws&&ws.readyState===1)ws.send(last)},presenceState:()=>state,
    close(){dead=true;clearInterval(beat);clearTimeout(rt);if(ws)ws.close()}};
  return ch}
const client={auth,from,rpc,channel,removeChannel:c=>c&&c.close()};
window.supabase={createClient:()=>client};
// Coming back from Google or Discord without success
const u=new URL(location.href),why=u.searchParams.get('signin');
if(why){u.searchParams.delete('signin');history.replaceState(null,'',u);
  const t={cancelled:'Sign-in was cancelled.',expired:'That sign-in took too long. Try again.',off:'That sign-in option isn’t set up yet. Use email for now.'}[why]||'Sign-in didn’t work. Try again.';
  addEventListener('load',()=>setTimeout(()=>{const el=document.querySelector('#oautherr');if(el)el.textContent=t;if(typeof toast==='function')toast(t,'err')},600))}
})();
