// Nightreel · Search page (#search): instant results, plain-language searches ("90s horror"), closest matches for typos.
(()=>{
const D=document,{show,uniq}=NR,routes=window.NR_ROUTES=window.NR_ROUTES||{};
const IMG=(s,p)=>'https://image.tmdb.org/t/p/'+s+p,YEAR=new Date().getFullYear();
const S={v:'',tab:'all',tok:0,next:null,busy:false,seen:new Set()};
const TABS=[['all','Everything'],['movie','Movies'],['tv','Series'],['anime','Anime'],['person','People']];
const TRY=['90s horror','funny movies','korean thrillers','best sci-fi','80s action','anime','romantic movies 2010s','crime shows'];
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const box=()=>$('#sx-q');

// ---------- page ----------
routes.search=()=>{
  if($('#sx')){if(!S.v)idle();return} // a repaint must not wipe what is being typed
  show(`<div class="pg sx${S.v?' has':''}" id="sx"><h1 class="sx-h">Search</h1><form class="sx-b" role="search">${I('search')}<span class="sx-f"><input id="sx-q" type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" aria-label="Search movies, series, anime and people" value="${esc(S.v)}"><span class="sx-ph" id="sx-ph" aria-hidden="true"></span></span><button type="button" class="sx-c" data-sx="clear" aria-label="Clear search">${I('x')}</button></form><div id="sx-r" aria-live="polite"></div><div id="sx-m"></div></div>`);
  const lit=()=>{if(!$('#sx'))return;D.querySelectorAll('#nl a').forEach(a=>a.classList.remove('on'));D.querySelectorAll('#tabbar button').forEach(b=>b.classList.toggle('on',b.dataset.tb==='search'))};lit();requestAnimationFrame(lit);
  ph();more.observe($('#sx-m'));S.v?go():idle();
};
KN.push('search');
// Opens in the same tap, so phones bring up the keyboard straight away.
function openSearch(){
  if(location.hash!=='#search'){history.pushState(null,'','#search');dispatchEvent(new HashChangeEvent('hashchange'))}
  $('#md').classList.remove('o','bye');scrollTo(0,0);const i=box();if(i){i.focus();i.select()}
}
let phN=0;
function ph(){const e=$('#sx-ph');if(!e)return;const w=['Movies, series, people…',...TRY.slice(0,4).map(x=>'Try “'+x+'”')];e.innerHTML='<i>'+w[phN++%w.length]+'</i>'}
setInterval(()=>{if(!D.hidden&&box()&&!box().value)ph()},3200);

// ---------- before typing ----------
let folk=null;
function idle(){
  S.tok++;S.next=null;const r=$('#sx-r');if(!r)return;$('#sx').classList.remove('busy');
  const rec=rs(),top=(L.trend||[]).filter(c=>c.b).slice(0,7);
  r.innerHTML=`<div class="sx-t">${rec.length?`<div class="sx-g"><h2>Recent</h2><div class="sx-ch">${rec.map(x=>`<span><button data-sx="set" data-v="${esc(x)}">${I('clock')}${esc(x)}</button><button data-sx="forget" data-v="${esc(x)}" aria-label="Remove ${esc(x)}">${I('x')}</button></span>`).join('')}</div></div>`:''}
    <div class="sx-g"><h2>Just say it</h2><div class="sx-ch">${TRY.map(x=>`<span><button data-sx="set" data-v="${x}">${x}</button></span>`).join('')}</div></div></div>
    ${top.length?`<section class="sx-w"><div><h2>Everyone’s watching</h2>${top.map((c,n)=>`<button class="sx-l${n?'':' on'}" data-a="open" data-id="${c.i}" data-n="${n}"><img alt="" src="${IMG('w300',c.b)}"><b>${esc(c.t)}</b><small>${c.y||''} · ${TY[c.ty]}</small></button>`).join('')}</div><div class="sx-p" aria-hidden="true">${top.map((c,n)=>`<i class="${n?'':'on'}" style="background-image:url('${IMG('w1280',c.b)}')"></i>`).join('')}</div></section>`:''}
    <section class="sx-o" id="sx-o"></section>`;
  const draw=()=>{const o=$('#sx-o');if(o&&folk&&folk.length)o.innerHTML='<h2>People</h2>'+faces(folk)};
  if(folk)draw();else T('/person/popular').then(j=>{folk=(j.results||[]).filter(p=>p.profile_path&&(p.known_for||[]).some(k=>k.vote_count>800)).slice(0,14);draw()}).catch(()=>{});
}
const faces=l=>`<div class="sx-fc">${l.map(p=>`<button data-a="per" data-id="${p.id}"><img alt="" loading="lazy" src="${IMG('w185',p.profile_path)}"><b>${esc(p.name)}</b></button>`).join('')}</div>`;
D.addEventListener('pointerover',e=>{const l=e.target.closest&&e.target.closest('.sx-l');if(!l||l.classList.contains('on'))return;
  D.querySelectorAll('.sx-l').forEach(x=>x.classList.toggle('on',x===l));D.querySelectorAll('.sx-p i').forEach((x,n)=>x.classList.toggle('on',n===+l.dataset.n));NR_FLOOD(C[+l.dataset.id])});

// ---------- plain-language searches ----------
const GW={horror:'Horror',scary:'Horror',spooky:'Horror',funny:'Comedy',comedy:'Comedy',comedies:'Comedy',action:'Action',scifi:'Sci-Fi',romance:'Romance',romantic:'Romance',romcom:'Romance',thriller:'Thriller',thrillers:'Thriller',animated:'Animation',animation:'Animation',cartoon:'Animation',cartoons:'Animation',crime:'Crime',drama:'Drama',dramas:'Drama',family:'Family',kids:'Family',fantasy:'Fantasy',mystery:'Mystery',mysteries:'Mystery',adventure:'Adventure',war:'War',western:'Western',westerns:'Western',documentary:'Documentary',documentaries:'Documentary',musical:'Music',musicals:'Music'};
const MG={...GM.M,War:10752,Western:37,Documentary:99,Music:10402},SG={...GM.S,Animation:16,Adventure:10759,War:10768,Western:37,Documentary:99,Horror:'9648,10765',Thriller:'80,9648'};
const LW={korean:['ko','Korean'],japanese:['ja','Japanese'],french:['fr','French'],spanish:['es','Spanish'],hindi:['hi','Hindi'],bollywood:['hi','Bollywood'],italian:['it','Italian'],german:['de','German'],chinese:['zh','Chinese']};
const FILL=new Set('the a an from of in and good great some with movie movies film films'.split(' '));
function plain(text){
  const w=norm(text).replace(/\bsci fi\b|\bscience fiction\b/g,'scifi').replace(/\brom com\b/g,'romcom').split(' '),o={g:[],mt:'movie'};let m;
  for(const x of w){
    if(GW[x]){if(!o.g.includes(GW[x]))o.g.push(GW[x])}else if(LW[x])o.l=LW[x];
    else if(/^(shows?|series|tv)$/.test(x))o.mt='tv';else if(x==='anime')o.an=1;else if(/^(best|top)$/.test(x))o.best=1;else if(/^(new|newest|latest)$/.test(x))o.new=1;
    else if(m=/^(?:19|20)?(\d)0s$/.exec(x)){const d=+m[1];o.from=/^20/.test(x)||x.length===3&&d<3?2000+d*10:1900+d*10;o.to=o.from+9}
    else if(/^(19[2-9]\d|20[0-3]\d)$/.test(x))o.from=o.to=+x;
    else if(!FILL.has(x))return null}
  if(!o.g.length&&!o.l&&!o.an)return null;if(o.an)o.mt='tv';
  const k=o.mt==='tv',dk=k?'first_air_date':'primary_release_date',ids=o.g.map(g=>(k?SG:MG)[g]).filter(Boolean);if(o.an)ids.push(16);
  let x='&include_adult=false&vote_count.gte='+(o.best?(o.l||o.an?150:800):o.new?15:o.l?30:80)+'&sort_by='+(o.best?'vote_average':'popularity')+'.desc';
  if(ids.length)x+='&with_genres='+ids.join(',');if(o.an||o.l)x+='&with_original_language='+(o.an?'ja':o.l[0]);
  if(o.from)x+='&'+dk+'.gte='+o.from+'-01-01&'+dk+'.lte='+o.to+'-12-31';else if(o.new)x+='&'+dk+'.gte='+(YEAR-1)+'-07-01&'+dk+'.lte='+new Date().toISOString().slice(0,10);
  const name=[o.best?'Best':o.new?'New':'',o.l?o.l[1]:'',o.g.join(' ').toLowerCase().replace('sci-fi','sci-fi'),o.an?'anime':k?'series':'movies'].filter(Boolean).join(' ')+(o.from?o.from===o.to?' from '+o.from:' from the '+o.from+'s':'');
  return {p:k?'/discover/tv':'/discover/movie',x,mt:o.mt,name:name[0].toUpperCase()+name.slice(1)};
}

// ---------- results ----------
const pics=l=>uniq(l.filter(Boolean));
const read=(j,mt)=>({t:pics((j.results||[]).map(x=>ing(x,mt))),votes:Math.max(0,...(j.results||[]).map(x=>x.vote_count||0)),lead:((j.results||[])[0]||{}).media_type==='person',p:(j.results||[]).filter(x=>(x.media_type==='person'||mt==='person')&&x.profile_path),pages:Math.min(j.total_pages||1,20)});
const byTitle=(q,tab,pg)=>T('/search/'+(tab==='all'?'multi':tab==='anime'?'tv':tab),'&include_adult=false&page='+pg+'&query='+encodeURIComponent(q)).then(j=>{const r=read(j,tab==='all'?'':tab==='anime'?'tv':tab);if(tab==='anime')r.t=r.t.filter(c=>c.ty==='A');return r});
const grams=s=>{s=' '+norm(s)+' ';const o=new Set();for(let i=0;i<s.length-1;i++)o.add(s.slice(i,i+2));return o};
const like=(a,b)=>{const x=grams(a),y=grams(b);let n=0;x.forEach(g=>y.has(g)&&n++);return 2*n/(x.size+y.size)};
// TMDB needs exact spelling, so look up shorter pieces of the word and keep whatever is spelled most alike.
async function closest(q){
  const n=norm(q),w=n.split(' '),tries=[...new Set([n.replace(/(.)\1+/g,'$1'),w.length>1?w.slice(0,-1).join(' '):'',[...w].sort((a,b)=>b.length-a.length)[0],n.slice(0,Math.max(3,Math.ceil(n.length*.6))),n.slice(0,4),n.slice(0,3)])].filter(x=>x.length>2&&x!==n).slice(0,5);
  const got=await Promise.all(tries.map(x=>byTitle(x,'all',1).then(r=>r.t).catch(()=>[])));
  return uniq([...got.flat(),...C]).filter(c=>c.p).map(c=>({c,s:Math.max(like(q,c.t),...(n.length>4?norm(c.t).split(' ').map(x=>like(q,x)*.92):[0]))})).filter(x=>x.s>.44).sort((a,b)=>b.s-a.s||b.c.r-a.c.r).slice(0,12).map(x=>x.c);
}
let timer=0;
const fail=()=>{$('#sx-r').innerHTML=`<div class="sx-n"><h2>Search didn’t load</h2><p>Check your connection, then try again.</p><button class="btn p" data-sx="again">Try again</button></div>`};
async function go(){
  clearTimeout(timer);const q=S.v,tok=++S.tok,r=$('#sx-r');if(!r)return;if(!q)return idle();
  const old=()=>tok!==S.tok||!$('#sx-r');
  $('#sx').classList.add('busy');S.next=null;S.busy=false;
  if(!r.querySelector('.sx-res'))r.innerHTML=`<div class="sx-res"><div class="sx-top"><div class="sx-hero sk"></div><div class="sx-side">${'<div class="sx-i sk"></div>'.repeat(4)}</div></div></div>`;
  try{
    const pl=S.tab==='all'?plain(q):null,n=norm(q);
    let [a,b]=await Promise.all([byTitle(q,S.tab,1),pl?T(pl.p,pl.x+'&page=1').then(j=>read(j,pl.mt)):null]);if(old())return;
    // "Scary Movie" is a real title, so an exact match beats the plain-language reading
    const exact=a.t.filter(c=>norm(c.t)===n);
    const smart=b&&b.t.length&&!exact.some(c=>c.r>4&&a.t.indexOf(c)<3&&n.includes(' '));
    let note='',list,people=[];
    if(smart){list=b.t;note=`<h2 class="sx-as">${esc(pl.name)}</h2>`;S.next=b.pages>1?{pg:2,max:b.pages,f:p=>T(pl.p,pl.x+'&page='+p).then(j=>read(j,pl.mt))}:null}
    else{list=a.t;people=a.p;if(S.tab==='all'&&exact[0]&&a.t.indexOf(exact[0])<8)list=pics([exact[0],...a.t]);S.next=a.pages>1?{pg:2,max:a.pages,f:p=>byTitle(q,S.tab,p)}:null}
    // a search for an actor shows them first, then what they are known for
    const star=!smart&&S.tab==='all'&&people.find(p=>norm(p.name)===n||a.lead&&p===people[0]&&norm(p.name).startsWith(n));
    if(star&&(star.popularity>1.5||a.lead)){
      const j=await T('/person/'+star.id+'/combined_credits').catch(()=>null);if(old())return;
      const cr=j?[...(j.cast||[]).filter(x=>!/\b(self|himself|herself)\b/i.test(x.character||'')),...(j.crew||[]).filter(x=>x.job==='Director')].filter(x=>x.poster_path&&x.vote_count>40).sort((x,y)=>y.vote_count-x.vote_count):[];
      if(cr.length>2){list=pics([...cr.slice(0,40).map(x=>ing(x)),...list]);people=[star,...people.filter(p=>p!==star)];S.next=null;S.star=star.id}else S.star=0}else S.star=0;
    // only obscure hits usually means a typo in a famous title
    if(!smart&&!S.star&&S.tab==='all'&&list.length&&a.votes<60&&n.length>4){const c=await closest(q);if(old())return;list=pics([...c.filter(x=>like(q,x.t)>.72&&norm(x.t)!==n).slice(0,4),...list])}
    let miss=false;
    if(!list.length&&!people.length){
      miss=true;S.next=null;list=S.tab==='all'?await closest(q):[];if(old())return;
      const near=list.length;if(!near)list=(L.trend||[]).slice(0,12);
      note=`<div class="sx-n"><h2>Nothing called “${esc(q)}”</h2><p>${near?'These are spelled the closest.':S.tab==='all'?'Check the spelling, or try one of these instead.':'Try the Everything tab, or one of these.'}</p></div>`}
    saveCat();S.seen=new Set(list.map(c=>c.i));if(S.star)note=`<section class="sx-o sx-star"><button data-a="per" data-id="${S.star}"><img alt="" src="${IMG('w185',people[0].profile_path)}"><span><b>${esc(people[0].name)}</b><small>${esc(people[0].known_for_department||'')} · See everything</small></span>${I('chevR')}</button></section>`,people=[];
    paint(list,people,note,smart||miss&&S.tab==='all',miss);
  }catch(e){if(!old())fail()}
  finally{if(!old())$('#sx').classList.remove('busy')}
}
const facts=c=>[c.r?`<span class="sx-s">${I('star','fill')} ${(+c.r).toFixed(1)}</span>`:'',c.y?`<span>${c.y}</span>`:'',`<span>${TY[c.ty]}</span>`,`<span>${esc(c.g.slice(0,2).join(', '))}</span>`].join('');
function paint(list,people,note,noTabs,miss){
  const r=$('#sx-r'),tabs=noTabs?'':`<div class="chips sx-tabs" role="group" aria-label="What to show">${TABS.map(([k,l])=>`<button data-sx="tab" data-v="${k}" class="${k===S.tab?'on':''}" aria-pressed="${k===S.tab}">${l}</button>`).join('')}</div>`;
  let h='',rest=list;
  if(S.tab==='person'&&!miss)h=faces(people);
  else if(!miss&&S.tab!=='person'&&list.length){
    const c=list.find((x,n)=>n<3&&x.b)||list[0],o=list.filter(x=>x!==c),side=o.filter(x=>x.b).slice(0,people.length?3:4);rest=o.filter(x=>!side.includes(x));
    h=`<div class="sx-top${side.length?'':' solo'}"><article class="sx-hero"><i style="background-image:url('${IMG(c.b?'w1280':'w780',c.b||c.p)}'),url('${IMG('w300',c.b||c.p)}')"></i><div><h2>${esc(c.t)}</h2><div class="meta">${facts(c)}</div><p>${esc(c.d)}</p><div class="go"><button class="btn p" data-a="play" data-id="${c.i}">${I('play')} Play</button><button class="btn" data-a="open" data-id="${c.i}">Details</button><button class="btn" data-a="list" data-h="1" data-id="${c.i}">${inl(c)?I('check')+' In List':I('plus')+' My List'}</button></div></div></article>
      ${side.length?`<div class="sx-side">${side.map(x=>`<button class="sx-i" data-a="open" data-id="${x.i}"><img alt="" src="${IMG('w300',x.b)}"><span><b>${esc(x.t)}</b><small>${[x.y,TY[x.ty],x.r?(+x.r).toFixed(1):''].filter(Boolean).join(' · ')}</small></span></button>`).join('')}</div>`:''}</div>${people.length?`<section class="sx-o"><h2>People</h2>${faces(people.slice(0,12))}</section>`:''}`;
    NR_FLOOD(c)}
  else if(people.length)h=`<section class="sx-o"><h2>People</h2>${faces(people)}</section>`;
  r.innerHTML=`<div class="sx-res">${tabs}${note}${h}${rest.length&&(S.tab!=='person'||miss)?`${h?'<h2 class="sx-m">More like this search</h2>':''}<div class="gr" id="sx-gr">${rest.map(x=>card(x)).join('')}</div>`:''}</div>`;
  const t=r.querySelector('.sx-hero h2');if(t)NR_LOGO(t,C[+r.querySelector('.sx-hero [data-a="open"]').dataset.id]);
  requestAnimationFrame(near);
}
async function nextPage(){
  const n=S.next,tok=S.tok;if(!n||S.busy)return;S.busy=true;
  try{const r=await n.f(n.pg);if(tok!==S.tok||!$('#sx-r'))return;n.pg++;if(n.pg>n.max)S.next=null;
    if(S.tab==='person'){const f=$('.sx-fc');f&&f.insertAdjacentHTML('beforeend',faces(r.p).replace(/^<div[^>]*>|<\/div>$/g,''))}
    else{const l=r.t.filter(c=>!S.seen.has(c.i)&&S.seen.add(c.i)),g=$('#sx-gr');saveCat();if(g)g.insertAdjacentHTML('beforeend',l.map(x=>card(x)).join(''));else S.next=null}
  }catch(e){if(tok===S.tok)S.next=null}
  finally{if(tok===S.tok){S.busy=false;requestAnimationFrame(near)}}
}
const near=()=>{const m=$('#sx-m');if(m&&S.next&&m.getBoundingClientRect().top<innerHeight+700)nextPage()};
const more=new IntersectionObserver(near,{rootMargin:'700px'});

// ---------- events ----------
const set=v=>{S.v=v.trim();const i=box();if(i&&i.value.trim()!==S.v)i.value=v;$('#sx').classList.toggle('has',!!v)};
D.addEventListener('input',e=>{if(e.target.id!=='sx-q')return;const was=S.v;set(e.target.value);if(S.v===was)return;S.tab='all';clearTimeout(timer);S.v?timer=setTimeout(go,240):idle()});
D.addEventListener('submit',e=>{if(!e.target.closest('.sx-b'))return;e.preventDefault();if(!S.v)return;addRs(S.v);if(matchMedia('(hover:none)').matches)box().blur();if(!$('.sx-res')||$('#sx').classList.contains('busy'))go()});
D.addEventListener('click',e=>{
  const t=e.target.closest('[data-sx]');
  if(!t){if(S.v&&e.target.closest('#sx [data-a]'))addRs(S.v);return}
  const a=t.dataset.sx,v=t.dataset.v;
  if(a==='clear'){set('');idle();box().focus()}
  else if(a==='set'){S.tab='all';set(v);addRs(v);scrollTo(0,0);go()}
  else if(a==='forget'){store.set('nr_rs',rs().filter(x=>x!==v));idle()}
  else if(a==='tab'){S.tab=v;go()}else if(a==='again')go()},true);
addEventListener('keydown',e=>{
  if(e.target.id==='sx-q'){
    if(e.key==='Escape'&&S.v){e.preventDefault();e.stopImmediatePropagation();set('');idle()}
    else if(e.key==='ArrowDown'){const f=$('#sx-r button');if(f){e.preventDefault();f.focus()}}return}
  const typing=/INPUT|SELECT|TEXTAREA/.test((D.activeElement||{}).tagName||'');
  if(e.key==='/'&&!typing&&!P&&!D.querySelector('.ovl.o:not(#md)')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();openSearch()}
},true);
// the box in the menu is now a button that opens this page
const q0=$('#q'),sb=D.querySelector('.sb');q0.readOnly=true;q0.onfocus=q0.oninput=null;q0.type='text';q0.setAttribute('role','button');q0.setAttribute('aria-label','Open search');
sb.addEventListener('pointerdown',e=>e.preventDefault());sb.addEventListener('mousedown',e=>e.preventDefault());
sb.addEventListener('click',e=>{e.stopImmediatePropagation();openSearch()},true);
q0.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openSearch()}};
sb.insertAdjacentHTML('beforeend','<kbd aria-hidden="true">/</kbd>');
D.addEventListener('click',e=>{if(e.target.closest('[data-tb="search"]')){e.stopImmediatePropagation();e.preventDefault();openSearch()}},true);
if(location.hash==='#search')render();
})();
