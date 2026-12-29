// Nightreel 2.0 · Things to do: Trailers, Vibe mixer, Movie night planner, Time machine, Higher or Lower,
// plus the shelf that links to them on Home. Pages register in NR_ROUTES, which js/features.js routes to.
(()=>{
const D=document,$$=(s,r=D)=>[...r.querySelectorAll(s)],{show,ytKey,uniq,shuffle,T0,dailyLine}=NR;
const IMG=(s,p)=>'https://image.tmdb.org/t/p/'+s+p,NOW=new Date().getFullYear();
const iso=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const at=r=>location.hash.slice(1)===r&&!q;
const typing=()=>/INPUT|SELECT|TEXTAREA/.test((D.activeElement||{}).tagName||'');
const list=async(p,x,mt,raw)=>((await (raw?T0:T)(p,x)).results||[]).map(o=>ing(o,mt)).filter(c=>c&&c.p);
const runs=m=>{m=Math.round(m);const h=Math.floor(m/60);return h?h+'h'+(m%60?' '+m%60+'m':''):m+'m'};
const fail=(sel,route)=>{const e=$(sel);if(e)e.innerHTML=emptyScene('That didn’t load','Check your connection, then try again.','#'+route,'Try again').replace('<a class="btn"','<a class="btn" data-pl="reload"')};
const saveBtn=c=>`<button class="btn" data-a="list" data-h="1" data-id="${c.i}">${inl(c)?I('check')+' In List':I('plus')+' My List'}</button>`;
const routes=window.NR_ROUTES=window.NR_ROUTES||{};

// ---------- Trailers: one full-screen trailer after another ----------
const TF={kind:'hot',items:[],i:-1,sound:false,tok:0,page:0,obs:null,more:false};
const TK=[['hot','Trending'],['new','In theaters'],['soon','Coming soon'],['tv','Series'],['anime','Anime']];
function tfLoad(k,p){const x='&page='+p;return k==='hot'?list('/trending/all/week',x,''):k==='new'?list('/movie/now_playing',x,'movie'):k==='tv'?list('/tv/popular',x,'tv')
  :k==='anime'?list('/discover/tv','&with_genres=16&with_original_language=ja&sort_by=popularity.desc'+x,'tv')
  :list('/discover/movie','&include_adult=false&sort_by=popularity.desc&primary_release_date.gte='+iso(new Date(Date.now()+864e5))+x,'movie')}
const tfItem=(c,n)=>`<section class="tf-i" data-n="${n}" aria-label="${esc(c.t)}"><div class="tf-v" style="background-image:url('${IMG('w780',c.b||c.p)}')"></div><div class="tf-c"><h2>${esc(c.t)}</h2><div class="meta"><b>${c.r?(+c.r).toFixed(1):'New'}</b><span>${c.rd>iso()?'Out '+new Date(c.rd+'T12:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}):c.y||''}</span><span>${esc(c.g.slice(0,2).join(', '))}</span></div><div class="go"><button class="btn" data-a="open" data-id="${c.i}">Details</button>${saveBtn(c)}</div></div></section>`;
function trailersPage(){TF.i=-1;TF.tok++;TF.items=[];TF.page=0;TF.more=false;if(TF.obs)TF.obs.disconnect();
  show(`<div class="tf" id="tf"><div class="tf-top"><h1>Trailers</h1><div class="chips" role="group" aria-label="Which trailers">${TK.map(([k,l])=>`<button data-pl="tk" data-v="${k}" class="${k===TF.kind?'on':''}" aria-pressed="${k===TF.kind}">${l}</button>`).join('')}</div></div>
  <div class="tf-s" id="tf-s" tabindex="0" aria-label="Trailer feed"><section class="tf-i"><div class="tf-v sk"></div></section></div>
  <div class="tf-n"><button data-pl="ts" id="tf-snd" aria-pressed="${TF.sound}"></button><button data-pl="tn" data-d="-1" aria-label="Previous trailer">${I('chevUp')}</button><button data-pl="tn" data-d="1" aria-label="Next trailer">${I('chevD')}</button></div></div>`);
  sndBtn();TF.obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)tfPlay(+e.target.dataset.n)}),{root:$('#tf-s'),threshold:.6});tfMore(true)}
async function tfMore(first){if(TF.more)return;TF.more=true;const tok=TF.tok;
  try{const l=(await tfLoad(TF.kind,++TF.page)).filter(c=>!TF.items.includes(c));saveCat();
    const keys=await Promise.all(l.map(c=>ytKey(c)));if(tok!==TF.tok||!$('#tf-s'))return;
    const ok=l.filter((c,n)=>/^[\w-]{6,20}$/.test(keys[n]||'')),s=$('#tf-s');if(first)s.innerHTML=ok.length?'':emptyScene('No trailers here yet','Try one of the other tabs.','#discover','Back to Discover');
    const from=TF.items.length;TF.items.push(...ok);s.insertAdjacentHTML('beforeend',ok.map((c,n)=>tfItem(c,from+n)).join(''));
    $$('.tf-i[data-n]',s).slice(from).forEach(e=>TF.obs.observe(e));TF.items.slice(from,from+3).forEach((c,n)=>NR_LOGO(s.querySelector(`[data-n="${from+n}"] h2`),c))}
  catch(e){if(first&&tok===TF.tok)fail('#tf-s','trailers')}finally{if(tok===TF.tok)TF.more=false}}
const yt=f=>{const w=$('#tf iframe');w&&w.contentWindow.postMessage(JSON.stringify({event:'command',func:f,args:[]}),'https://www.youtube-nocookie.com')};
function tfPlay(n){if(n===TF.i)return;TF.i=n;const c=TF.items[n];if(!c)return;$$('#tf iframe').forEach(f=>f.remove());NR_FLOOD(c);
  const box=$(`.tf-i[data-n="${n}"] .tf-v`);clearTimeout(TF.t);
  // a short pause, so flicking past a trailer doesn't start loading it
  TF.t=setTimeout(()=>{if(TF.i!==n||!box||!box.isConnected)return;box.innerHTML=`<iframe title="${esc(c.t)} trailer" src="https://www.youtube-nocookie.com/embed/${c._tk||c.vid}?autoplay=1&mute=${TF.sound?0:1}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`},260);
  [n+1,n+2].forEach(k=>TF.items[k]&&NR_LOGO($(`.tf-i[data-n="${k}"] h2`),TF.items[k]));if(TF.items.length-n<5)tfMore()}
function sndBtn(){const b=$('#tf-snd');if(!b)return;b.innerHTML=I(TF.sound?'volume':'volumeX');b.setAttribute('aria-pressed',TF.sound);b.setAttribute('aria-label',TF.sound?'Mute trailers':'Turn sound on')}
function tfSound(){TF.sound=!TF.sound;yt(TF.sound?'unMute':'mute');sndBtn()}
const tfStep=d=>{const e=$(`.tf-i[data-n="${Math.max(0,TF.i+d)}"]`);e&&e.scrollIntoView({behavior:'smooth'})};
routes.trailers=trailersPage;
// leaving the feed or opening a title must stop the sound
new MutationObserver(()=>{if(!at('trailers'))return;if($('#md').classList.contains('o')){$$('#tf iframe').forEach(f=>f.remove())}else if(TF.i>=0&&!$('#tf iframe')){const i=TF.i;TF.i=-1;tfPlay(i)}}).observe($('#md'),{attributes:true,attributeFilter:['class']});

// ---------- Vibe mixer: a two-way pad plus era and fame ----------
// Where each genre sits: x = light to dark, y = calm to intense (both -1..1)
const GP=[['Comedy',-.72,.12,35,35],['Family',-.9,-.42,10751,10751],['Animation',-.5,.5,16,16],['Romance',-.45,-.72,10749,18],['Adventure',-.12,.78,12,10759],['Action',.28,.92,28,10759],['Sci-Fi',.28,.42,878,10765],['Fantasy',-.2,.2,14,10765],['Drama',.2,-.55,18,18],['History',.05,-.9,36,10768],['Mystery',.6,-.28,9648,9648],['Crime',.72,.2,80,80],['Thriller',.72,.68,53,9648],['Horror',.93,.44,27,9648]];
const MX=Object.assign({x:-.1,y:.45,era:80,fame:70,mt:'movie'},store.get('nr_mix',{}));let mxT=0,mxN=0;
const near=()=>GP.map(g=>({g,d:Math.hypot(g[1]-MX.x,g[2]-MX.y)})).sort((a,b)=>a.d-b.d);
const eraY=()=>Math.round(1950+(NOW-1950)*MX.era/100);
const eraTx=()=>{const y=eraY();return MX.era>=97?'Brand new':'Around '+y},fameTx=()=>MX.fame<25?'Hidden gems':MX.fame<60?'Somewhere in between':MX.fame<85?'Well known':'Everyone’s seen it';
const vibe=()=>{const y=MX.y>.35?'Intense':MX.y<-.35?'Slow':'Easy-going',x=MX.x>.35?'dark':MX.x<-.35?'light':'balanced';return y+' and '+x};
const mxHue=()=>Math.round((95-MX.x*130+MX.y*-35+720)%360);
function mixerPage(){show(`<div class="pg"><div class="page-heading"><div><h1>Vibe mixer</h1><p>Drag the dot to how you feel. The films change as you move it.</p></div><div class="seg" role="group" aria-label="Type">${[['movie','Movies'],['tv','Series']].map(([v,l])=>`<button data-pl="mt" data-v="${v}" class="${MX.mt===v?'on':''}" aria-pressed="${MX.mt===v}">${l}</button>`).join('')}</div></div>
  <div class="mx-w"><div class="mx-l"><div class="mx-p" id="mx-p"><span class="t">Intense</span><span class="b">Slow</span><span class="l">Light</span><span class="r">Dark</span>${GP.map((g,n)=>`<i data-g="${n}" style="left:${(g[1]*.84+1)*50}%;top:${(1-g[2]*.72)*50}%">${g[0]}</i>`).join('')}<button id="mx-d" aria-label="Mood"></button></div>
  <label class="rg"><span>Era <b id="mx-e"></b></span><input type="range" id="mx-era" min="0" max="100" value="${MX.era}"></label><label class="rg"><span>Fame <b id="mx-f"></b></span><input type="range" id="mx-fame" min="0" max="100" value="${MX.fame}"></label></div>
  <div class="mx-r"><h2 id="mx-t" aria-live="polite"></h2><div class="gr" id="mx-g">${skel(8)}</div></div></div></div>`);
  const pad=$('#mx-p'),dot=$('#mx-d');let on=false;
  const move=e=>{const b=pad.getBoundingClientRect();MX.x=Math.max(-1,Math.min(1,((e.clientX-b.left)/b.width*2-1)/.9));MX.y=Math.max(-1,Math.min(1,(1-(e.clientY-b.top)/b.height*2)/.9));mxDraw();mxGo()};
  pad.onpointerdown=e=>{on=true;pad.setPointerCapture(e.pointerId);move(e);dot.focus({preventScroll:true});e.preventDefault()};pad.onpointermove=e=>on&&move(e);pad.onpointerup=pad.onpointercancel=()=>{on=false};
  dot.onkeydown=e=>{const k={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(!k)return;e.preventDefault();MX.x=Math.max(-1,Math.min(1,MX.x+k[0]));MX.y=Math.max(-1,Math.min(1,MX.y+k[1]));mxDraw();mxGo()};
  mxDraw();mxGo(1)}
function mxDraw(){const d=$('#mx-d'),p=$('#mx-p');if(!d)return;d.style.left=(MX.x*.9+1)*50+'%';d.style.top=(1-MX.y*.9)*50+'%';d.setAttribute('aria-label','Mood: '+vibe()+'. Use the arrow keys to move');p.style.setProperty('--ph',mxHue());
  const n=near().slice(0,3).map(x=>x.g);$$('i[data-g]',p).forEach(e=>e.classList.toggle('on',n.includes(GP[+e.dataset.g])));
  $('#mx-e').textContent=eraTx();$('#mx-f').textContent=fameTx();$('#mx-t').textContent=vibe()+': '+n.map(g=>g[0].toLowerCase()).join(', ').replace(/, ([^,]*)$/,' and $1')}
function mxGo(now){clearTimeout(mxT);mxT=setTimeout(async()=>{const k=++mxN,m=MX.mt==='movie',n=near().slice(0,3),ids=n.map(x=>x.g[m?3:4]),dk=m?'primary_release_date':'first_air_date',y=eraY(),span=y>NOW-4?2:y>1990?5:9;store.set('nr_mix',MX);
  const f=MX.fame,sc=m?1:.25,fq=f<25?`&vote_count.gte=${60*sc|0}&vote_count.lte=${900*sc|0}&vote_average.gte=6.8&sort_by=vote_average.desc`:f<60?`&vote_count.gte=${400*sc|0}&vote_count.lte=${5000*sc|0}&vote_average.gte=6.4&sort_by=popularity.desc`:f<85?`&vote_count.gte=${1200*sc|0}&vote_average.gte=6.5&sort_by=popularity.desc`:`&vote_count.gte=${1500*sc|0}&vote_average.gte=6.5&sort_by=vote_count.desc`;
  const get=(g,pg)=>list('/discover/'+MX.mt,`&include_adult=false&page=${pg}&with_genres=${g}&${dk}.gte=${y-span}-01-01&${dk}.lte=${Math.min(NOW,y+span)===NOW?iso():y+span+'-12-31'}`+fq,MX.mt);
  try{const u=[...new Set(ids)],r=await Promise.all([get(u.slice(0,2).join(','),1).catch(()=>[]),...u.map(g=>get(g,1))]);if(k!==mxN||!$('#mx-g'))return;
    const w=c=>c.g.reduce((a,g)=>{const i=n.findIndex(x=>x.g[0]===g);return a+(i<0?-.15:1-i*.25)},0),out=uniq(r.flat()).map((c,i)=>({c,s:w(c)-i*.006})).sort((a,b)=>b.s-a.s).slice(0,18).map(x=>x.c);saveCat();
    $('#mx-g').innerHTML=out.length?out.map(c=>card(c)).join(''):emptyScene('Nothing that specific','Move the era or fame slider a little.','#mixer','Reset').replace('<a class="btn"','<a class="btn" data-pl="mxr"')}
  catch(e){if(k===mxN)fail('#mx-g','mixer')}},now?0:320)}
routes.mixer=mixerPage;

// ---------- Movie night: a line-up that ends when you want to sleep ----------
const NM=[['Anything',''],['Funny','35'],['Action','28'],['Scary','27'],['Sci-fi','878'],['Romance','10749'],['Family','10751'],['Thriller','53']],BR=15;
const NT={s:null,e:null,g:0,pool:[],set:[],n:0};
const hm=t=>{t=((t%1440)+1440)%1440;return new Date(2020,0,1,Math.floor(t/60),t%60).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const val=t=>{t=((t%1440)+1440)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const span=()=>{let d=NT.e-NT.s;if(d<=0)d+=1440;return d};
const total=l=>l.reduce((a,c)=>a+c.m,0)+Math.max(0,l.length-1)*BR;
function nightPage(){if(NT.s===null){const d=new Date();NT.s=Math.ceil((d.getHours()*60+d.getMinutes()+5)/15)*15%1440;NT.e=NT.s<1080&&NT.s>300?1380:(NT.s+300)%1440}
  show(`<div class="pg"><div class="page-heading"><div><h1>Movie night</h1><p>Say when you’re starting and when you need to be done. We’ll build a line-up that fits, breaks included.</p></div></div>
  <div class="nt-b"><label>Start <input type="time" id="nt-s" value="${val(NT.s)}"></label><label>Done by <input type="time" id="nt-e" value="${val(NT.e)}"></label><div class="chips" role="group" aria-label="Mood">${NM.map((m,i)=>`<button data-pl="ng" data-v="${i}" class="${i===NT.g?'on':''}" aria-pressed="${i===NT.g}">${m[0]}</button>`).join('')}</div></div>
  <div id="nt-l" class="nt-l" aria-live="polite"></div></div>`);if(NT.set.length)ntDraw();else ntBuild()}
async function ntPool(){const k=++NT.n,mx=Math.min(200,span());const base='&include_adult=false&sort_by=popularity.desc&vote_count.gte=800&vote_average.gte=6.4&with_runtime.gte=70&with_runtime.lte='+mx+(NM[NT.g][1]?'&with_genres='+NM[NT.g][1]:'');
  const pg=1+(Math.random()*4|0),ls=await Promise.all([pg,pg+1].map(p=>list('/discover/movie',base+'&page='+p,'movie').catch(()=>[])));let l=ls.flat();if(l.length<8)l=l.concat(await list('/discover/movie',base,'movie'));l=shuffle(uniq(l)).slice(0,14);
  // runtimes only come with the full record
  await Promise.all(l.filter(c=>!c.det).map(async c=>{try{const d=await T0('/movie/'+c.tid);if(d.runtime){c.m=d.runtime;c.det=1}}catch(e){}}));saveCat();return k===NT.n?l.filter(c=>c.det&&c.m>=60):null}
function best(pool,room){let top=null,score=1e9;const n=pool.length,left=room;
  const see=l=>{const gap=left-total(l);if(gap<0)return;const s=gap+Math.random()*12;if(s<score){score=s;top=l}};
  for(let a=0;a<n;a++){see([pool[a]]);for(let b=a+1;b<n;b++){see([pool[a],pool[b]]);for(let c=b+1;c<n;c++)see([pool[a],pool[b],pool[c]])}}return top||[]}
async function ntBuild(){const el=$('#nt-l');if(!el)return;NT.set=[];if(span()<70){el.innerHTML='<p class="empty">That’s under 70 minutes. Give yourself a bit longer for a film.</p>';return}
  el.innerHTML='<div class="nt-i sk"></div><div class="nt-i sk"></div>';try{const p=await ntPool();if(!p||!$('#nt-l'))return;NT.pool=p;NT.set=shuffle(best(p,span()));ntDraw()}catch(e){fail('#nt-l','night')}}
function ntDraw(){const el=$('#nt-l');if(!el)return;if(!NT.set.length){el.innerHTML=emptyScene('Nothing fits that slot','Finish a little later or pick another mood.','#night','Try again').replace('<a class="btn"','<a class="btn" data-pl="nb"');return}
  NR_FLOOD(NT.set[0]);let t=NT.s;const spare=span()-total(NT.set);
  el.innerHTML=NT.set.map((c,i)=>{const s=t,e=t+c.m;t=e+BR;return `<article class="nt-i tint" data-i="${i}"><div class="nt-t"><b>${hm(s)}</b><span>${runs(c.m)}</span></div><button class="nt-im" data-a="open" data-id="${c.i}" aria-label="Open ${esc(c.t)}" style="background-image:url('${IMG('w780',c.b||c.p)}')"></button><div class="nt-c"><h2>${esc(c.t)}</h2><p>${c.y} · ${esc(c.g.slice(0,2).join(', '))} · ${(+c.r).toFixed(1)}</p><div class="go"><button class="btn" data-pl="nx" data-i="${i}">${I('shuffle')} Swap</button><button class="btn" data-a="trailer" data-id="${c.i}">${I('play')} Trailer</button></div></div></article>${i<NT.set.length-1?`<div class="nt-g">${hm(e)} · ${BR} minute break</div>`:''}`}).join('')
   +`<div class="nt-end"><div><b>Done at ${hm(t-BR)}</b><span>${spare>4?runs(spare)+' to spare':'Right on time'}</span></div><button class="btn p" data-pl="nb">${I('refresh')} New line-up</button><button class="btn" data-pl="nsh">${I('share')} Share plan</button></div>`;
  $$('.nt-i',el).forEach((a,i)=>{NR_FLOOD(NT.set[i],a);NR_LOGO(a.querySelector('h2'),NT.set[i])})}
function ntSwap(i){const rest=NT.set.filter((_,n)=>n!==i),room=span()-total(rest)-(rest.length?BR:0),old=NT.set[i],o=NT.pool.filter(c=>!NT.set.includes(c)&&c.m<=room);if(!o.length)return toast('Nothing else fits there. Try a new line-up','err');
  o.sort((a,b)=>b.m-a.m);NT.pool=NT.pool.filter(c=>c!==old).concat(old);NT.set[i]=o[Math.random()*Math.min(4,o.length)|0];ntDraw()}
function ntShare(){let t=NT.s;const tx='Movie night\n'+NT.set.map(c=>{const l=hm(t)+'  '+c.t+' ('+c.y+')';t+=c.m+BR;return l}).join('\n')+'\nDone at '+hm(t-BR);
  if(navigator.share)navigator.share({title:'Movie night',text:tx}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(tx).then(()=>toast('Plan copied','ok'),()=>toast('Could not copy the plan','err'))}
routes.night=nightPage;

// ---------- Time machine ----------
const Y0=1930,TM={y:1994,n:0,t:0};
function timePage(){show(`<div class="pg tm"><div class="tm-h"><div class="tm-bg" id="tm-bg"></div><div class="tm-c"><h1><span>Time machine</span><b id="tm-y"></b></h1><p id="tm-p"></p><div class="go" id="tm-go"></div></div></div>
  <div class="tm-s"><button class="btn ic" data-pl="ty" data-d="-1" aria-label="Year before">${I('chevL')}</button><div><input type="range" id="tm-r" min="${Y0}" max="${NOW}" value="${TM.y}" aria-label="Year"><div class="tm-k" aria-hidden="true">${Array.from({length:Math.floor((NOW-Y0)/10)+1},(_,i)=>`<button tabindex="-1" data-pl="tg" data-v="${Y0+i*10}" style="left:${i*10/(NOW-Y0)*100}%">${Y0+i*10}</button>`).join('')}</div></div><button class="btn ic" data-pl="ty" data-d="1" aria-label="Year after">${I('chevR')}</button><button class="btn" data-pl="tr">${I('dice')} Any year</button></div><div id="tm-l">${skRows()}</div></div>`);tmYear(TM.y,1)}
function tmYear(y,now){TM.y=Math.max(Y0,Math.min(NOW,y));const b=$('#tm-y');if(!b)return;if(b.textContent!=TM.y&&b.textContent&&!D.body.classList.contains('calm')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)b.animate([{transform:`translateY(${y<+b.textContent?-18:18}px)`,opacity:.35},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});b.textContent=TM.y;const r=$('#tm-r');r.value=TM.y;r.style.setProperty('--v',(TM.y-Y0)/(NOW-Y0));clearTimeout(TM.t);TM.t=setTimeout(tmGo,now?0:280)}
async function tmGo(){const k=++TM.n,y=TM.y,lim=y===NOW?'&primary_release_date.lte='+iso():'';
  try{const [a,b,s,w]=await Promise.all([list('/discover/movie','&include_adult=false&sort_by=vote_count.desc&primary_release_year='+y+lim,'movie',1),list('/discover/movie','&include_adult=false&sort_by=vote_average.desc&vote_count.gte='+(y<1960?80:y>=NOW-1?150:400)+'&primary_release_year='+y+lim,'movie',1),list('/discover/tv','&sort_by=vote_count.desc&first_air_date_year='+y,'tv',1).catch(()=>[]),list('/discover/movie','&include_adult=false&sort_by=popularity.desc&without_original_language=en&vote_count.gte=30&primary_release_year='+y+lim,'movie',1).catch(()=>[])]);
    if(k!==TM.n||!$('#tm-l'))return;saveCat();const top=a.find(c=>c.b)||a[0];if(!top)throw 0;NR_FLOOD(top);$('#tm-bg').style.backgroundImage=art(top.i,1);$('.tm').classList.toggle('bw',y<1955);
    $('#tm-p').textContent=(y===NOW?'So far, the film everyone is talking about is ':'The film people still remember most is ')+top.t+'.';$('#tm-go').innerHTML=`<button class="btn p" data-a="trailer" data-id="${top.i}">${I('play')} Trailer</button><button class="btn" data-a="open" data-id="${top.i}">Details</button>`;
    $('#tm-l').innerHTML=row('Biggest films of '+y,a.slice(0,10),{rank:1})+row('Best reviewed',b.slice(0,16))+(s.length>2?row('New on TV',s.slice(0,14),{w:1}):'')+(w.length>2?row('From around the world',w.slice(0,16)):'')}
  catch(e){if(k===TM.n)fail('#tm-l','time')}}
routes.time=timePage;

// ---------- Higher or Lower ----------
const VM={money:['Box office','made more money','&sort_by=revenue.desc&vote_count.gte=1500',22],score:['Rating','has the higher score','&sort_by=vote_count.desc',25],year:['Release year','came out later','&sort_by=vote_count.desc',25]};
const VS={m:'money',a:null,b:null,n:0,busy:false,q:[],used:new Set(),tok:0};
const vBest=()=>store.get('nr_vs',{})[VS.m]||0;
const usd=n=>n>=1e9?'$'+(n/1e9).toFixed(2)+' billion':'$'+Math.round(n/1e6)+' million';
const vVal=o=>VS.m==='money'?o.rev:VS.m==='score'?+o.c.r:+(o.c.rd||'0').replace(/-/g,''),vTx=o=>VS.m==='money'?usd(o.rev):VS.m==='score'?(+o.c.r).toFixed(1)+' out of 10':String(o.c.y);
async function vNext(){for(let g=0;g<40;g++){if(!VS.q.length){const p=1+(Math.random()*VM[VS.m][3]|0);VS.q=shuffle((await list('/discover/movie','&include_adult=false&page='+p+VM[VS.m][2],'movie',1)).filter(c=>!VS.used.has(c.tid)))}
    const c=VS.q.pop();if(!c)continue;VS.used.add(c.tid);let rev=0;if(VS.m==='money'){const d=await T0('/movie/'+c.tid);rev=d.revenue||0;if(rev<2e7)continue}
    const o={c,rev};if(VS.a&&vVal(VS.a)===vVal(o))continue;new Image().src=IMG('w780',c.p);return o}throw 0}
function versusPage(){show(`<div class="vs" id="vs"><div class="vs-top"><h1>Higher or Lower</h1><div class="seg" role="group" aria-label="Compare by">${Object.entries(VM).map(([k,v])=>`<button data-pl="vm" data-v="${k}" class="${VS.m===k?'on':''}" aria-pressed="${VS.m===k}">${v[0]}</button>`).join('')}</div><div class="vs-n"><span>Streak <b id="vs-n">0</b></span><span>Best <b id="vs-b">${vBest()}</b></span></div></div><div class="vs-g" id="vs-g"><div class="vs-c sk"></div><div class="vs-c sk"></div></div></div>`);vStart()}
async function vStart(){const tok=++VS.tok;VS.n=0;VS.a=VS.b=null;VS.q=[];VS.used.clear();VS.busy=true;try{const a=await vNext();VS.a=a;const b=await vNext();if(tok!==VS.tok)return;VS.b=b;VS.busy=false;vDraw()}catch(e){if(tok===VS.tok)fail('#vs-g','versus')}}
const vCard=(o,s)=>`<button class="vs-c tint" data-pl="vp" data-v="${s}" aria-label="${esc(o.c.t)}"><i style="background-image:url('${IMG('w780',o.c.p)}')"></i><span class="vs-i"><b>${esc(o.c.t)}</b><small>${VS.m==='year'?esc(o.c.g.slice(0,2).join(', ')):o.c.y}</small><em></em></span></button>`;
function vDraw(){const g=$('#vs-g');if(!g)return;g.className='vs-g';g.innerHTML=vCard(VS.a,'a')+`<div class="vs-q">Which one ${VM[VS.m][1]}?</div>`+vCard(VS.b,'b');NR_FLOOD(VS.a.c,g.children[0]);NR_FLOOD(VS.b.c,g.children[2]);NR_FLOOD(VS.b.c);$('#vs-n').textContent=VS.n;$('#vs-b').textContent=vBest()}
async function vPick(s){if(VS.busy||!VS.b)return;VS.busy=true;const tok=VS.tok,g=$('#vs-g'),w=vVal(VS.a)>vVal(VS.b)?'a':'b',ok=s===w,el={a:g.children[0],b:g.children[2]};
  ['a','b'].forEach(k=>{el[k].classList.add('open',k===w?'win':'lose');el[k].querySelector('em').textContent=vTx(VS[k])});g.children[1].textContent=ok?'Correct':'Not this time';g.classList.add(ok?'ok':'no');
  if(ok){VS.n++;$('#vs-n').textContent=VS.n;if(VS.n>vBest()){const o=store.get('nr_vs',{});o[VS.m]=VS.n;store.set('nr_vs',o);$('#vs-b').textContent=VS.n}
    try{const [n]=await Promise.all([vNext(),new Promise(r=>setTimeout(r,1500))]);if(tok!==VS.tok||!$('#vs-g'))return;VS.a=VS.b;VS.b=n;VS.busy=false;vDraw()}catch(e){if(tok===VS.tok)fail('#vs-g','versus')}}
  else setTimeout(()=>{if(tok!==VS.tok||!$('#vs-g'))return;g.children[1].innerHTML=`<b>${VS.n}</b> in a row<button class="btn p" data-pl="va">Play again</button>`;g.children[1].classList.add('end')},1100)}
routes.versus=versusPage;

// ---------- Home shelf ----------
window.NR_SHELF=()=>{const t=(L.trend||[]).filter(c=>c.b),n=(L.new||[]).filter(c=>c.b),m=(L.tm||[]).filter(c=>c.b),v=(L.pm||[]).filter(c=>c.p);const bg=(c,s='w780')=>c?`style="background-image:url('${IMG(s,c.b)}')"`:'';
  return `<section class="row shf"><h2>Pick a way in</h2><div class="shf-g">
  <a class="sh-t" href="#trailers"><i ${bg(n[1]||t[6]||t[1],'w1280')}></i><span class="sh-p">${I('play')}</span><b>Trailers</b><small>Full-screen, one after another. Just keep scrolling.</small></a>
  <a class="sh-m" href="#mixer" aria-label="Vibe mixer"><span class="sh-pad" aria-hidden="true"><i>Intense</i><i>Dark</i><i>Slow</i><i>Light</i><u></u></span><b>Vibe mixer</b><small>Drag to your mood</small></a>
  <a class="sh-y" href="#time"><i ${bg(m[0])}></i><em aria-hidden="true"></em><b>Time machine</b><small>The biggest films of any year</small></a>
  <a class="sh-n" href="#night"><span aria-hidden="true"><i>${hm(1170)}</i><i>${hm(1305)}</i><i>${hm(1425)}</i></span><b>Movie night</b><small>A line-up that ends on time</small></a>
  <a class="sh-v" href="#versus"><span aria-hidden="true">${v.slice(0,2).map(c=>`<i style="background-image:url('${IMG('w342',c.p)}')"></i>`).join('')}</span><b>Higher or Lower</b><small>${Math.max(0,...Object.values(store.get('nr_vs',{})))?'Your best streak is '+Math.max(...Object.values(store.get('nr_vs',{}))):'Which film made more money?'}</small></a></div>
  <div class="shf-l"><a href="#daily">${I('eye')}<span><b>Daily movie</b>${dailyLine()}</span></a><a href="#pick">${I('users')}<span><b>Group Pick</b>Swipe with friends</span></a><a href="#swipe">${I('shuffle')}<span><b>Swipe</b>Save or skip posters</span></a><button data-nrf="tn-start">${I('moon')}<span><b>Tonight picker</b>Three taps, three picks</span></button></div></section>`};

// the shelf tiles only move while they are on screen
const live=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('live',e.isIntersecting)));
new MutationObserver(()=>{const s=$('.shf');if(s&&!s.dataset.lv){s.dataset.lv=1;live.disconnect();live.observe(s)}}).observe($('#app'),{childList:true,subtree:true});

// ---------- events ----------
D.addEventListener('click',e=>{const t=e.target.closest('[data-pl]');if(!t)return;const a=t.dataset.pl,v=t.dataset.v;
  if(a==='reload'){e.preventDefault();render()}
  else if(a==='tk'){TF.kind=v;trailersPage()}else if(a==='ts')tfSound();else if(a==='tn')tfStep(+t.dataset.d);
  else if(a==='mt'){MX.mt=v;$$('[data-pl="mt"]').forEach(b=>{b.classList.toggle('on',b===t);b.setAttribute('aria-pressed',b===t)});mxGo(1)}
  else if(a==='mxr'){e.preventDefault();Object.assign(MX,{x:-.1,y:.45,era:80,fame:70});mixerPage()}
  else if(a==='ng'){NT.g=+v;$$('[data-pl="ng"]').forEach(b=>{b.classList.toggle('on',b===t);b.setAttribute('aria-pressed',b===t)});ntBuild()}
  else if(a==='nb'){e.preventDefault();ntBuild()}else if(a==='nx')ntSwap(+t.dataset.i);else if(a==='nsh')ntShare();
  else if(a==='ty')tmYear(TM.y+ +t.dataset.d);else if(a==='tg')tmYear(+v);else if(a==='tr')tmYear(Y0+(Math.random()*(NOW-Y0+1)|0));
  else if(a==='vm'){VS.m=v;versusPage()}else if(a==='vp')vPick(v);else if(a==='va')vStart()});
D.addEventListener('input',e=>{const t=e.target;if(t.id==='mx-era'||t.id==='mx-fame'){MX[t.id.slice(3)]=+t.value;mxDraw();mxGo()}else if(t.id==='tm-r')tmYear(+t.value)});
D.addEventListener('change',e=>{const t=e.target;if((t.id==='nt-s'||t.id==='nt-e')&&t.value){const [h,m]=t.value.split(':').map(Number);NT[t.id.slice(3)]=h*60+m;ntBuild()}});
addEventListener('keydown',e=>{if(typing()||e.ctrlKey||e.metaKey||e.altKey||D.querySelector('.ovl.o,#pl.o'))return;
  if($('#tf')){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();tfStep(e.key==='ArrowDown'?1:-1)}else if(e.key==='m')tfSound()}
  else if($('#vs')){if(e.key==='ArrowLeft'){e.preventDefault();vPick('a')}else if(e.key==='ArrowRight'){e.preventDefault();vPick('b')}}
  else if($('#tm-r')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();tmYear(TM.y+(e.key==='ArrowRight'?1:-1))}});
KN.push('trailers','mixer','night','time','versus');
render();
})();
