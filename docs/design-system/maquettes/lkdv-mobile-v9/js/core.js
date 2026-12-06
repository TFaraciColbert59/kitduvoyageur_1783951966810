/* LKDV v9 — cœur : routeur à piles par onglet, drawers flottants à crans, gestes, Dynamic Island, réfraction Liquid Glass, carte 3D. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ic(n,s=20,w=1.9,cls=''){const p=(window.ICONS||{})[n]||ICONS['circle'];return `<svg class="i ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`}
const TABS=[['hub','house','Aujourd’hui'],['explorer','compass','Explorer'],['community','users','Communauté'],['messages','send','Messages'],['account','circle-user','Compte']];

const App={defs:{},sheetsReg:{},acts:{},stacks:{},tab:'',depth:1,state:'normal',modes:new Set(),k:1,listeners:[],live:null,
  esc,ic,$,$$};
window.App=App;
App.def=(id,d)=>{d.id=id;App.defs[id]=d};
App.sheetDef=(id,f)=>{App.sheetsReg[id]=f};
App.on=f=>App.listeners.push(f);

/* ---------------- Helpers de rendu ---------------- */
App.img=(seed,o={})=>Art.scene(seed,o);
App.av=(name,size=36,seed)=>`<span class="av" role="img" aria-label="${esc(name)}" style="width:${size}px;height:${size}px;background-image:url('${Art.avatar(name,seed)}')"></span>`;
App.ring=(pct,size=64,sw=7,col='#226148',center='',track='rgba(23,43,36,.09)')=>{const r=(size-sw)/2,c=2*Math.PI*r;
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${track}" stroke-width="${sw}"/><circle class="ring-arc" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-pct)}" style="--c:${c}"/></svg><div class="ring-c">${center}</div></div>`};
App.cap=(items,o={})=>`<div class="cap glass ${o.cls||''}" ${o.target?`data-target="${o.target}"`:''} role="tablist"><span class="thumb"></span>${items.map((it,i)=>{const[k,label,icon]=it;return `<button role="tab" data-pane="${k}" class="${(o.on||items[0][0])===k?'on':''}" aria-label="${esc(label)}" title="${esc(label)}">${icon?ic(icon,18):''}${o.iconsOnly?'':`<span>${esc(label)}</span>`}</button>`}).join('')}</div>`;
App.li=o=>{const nest=String(o.right||'').includes('<button'),tag=nest?'div':'button',role=nest&&(o.go||o.sheet||o.act)?' role="button" tabindex="0"':'';return `<${tag} class="li"${role} ${o.go?`data-go="${o.go}"`:''} ${o.p?`data-p='${JSON.stringify(o.p)}'`:''} ${o.sheet?`data-sheet="${o.sheet}"`:''} ${o.act?`data-act="${o.act}"`:''}>${o.icon?`<span class="ic" style="${o.icbg?`background:${o.icbg};color:${o.iccol||'#fff'}`:''}">${ic(o.icon,18)}</span>`:''}${o.av||''}<span class="t"><b>${o.title}</b>${o.sub?`<span>${o.sub}</span>`:''}</span>${o.right!==undefined?o.right:`<span class="v">${o.value||''}${o.chev===false?'':ic('chevron-right',16)}</span>`}</${tag}>`};
App.cortexPill=o=>`<div class="cortex-pill ${o.cls||''}" data-cx="${o.id||''}"><span class="seed"></span><div class="cx-t"><b>${o.text}</b>${o.sub?`<small>${o.sub}</small>`:''}<div class="cx-a"><button class="btn sm primary" data-act="cxApply">${o.apply||'Appliquer'}</button><button class="btn sm soft" data-act="cxIgnore">Ignorer</button><span class="grow"></span><button class="why" data-act="cxWhy" data-agents="${(o.agents||[]).join(',')}">${ic('sparkles',13)}Pourquoi ?</button></div></div></div>`;
App.spark=(vals,w=90,h=28,col='#226148')=>{const mn=Math.min(...vals),mx=Math.max(...vals);const pts=vals.map((v,i)=>`${(i/(vals.length-1)*w).toFixed(1)},${(h-3-(v-mn)/(mx-mn||1)*(h-6)).toFixed(1)}`).join(' ');return `<svg width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
App.bars=(vals,o={})=>{const mx=Math.max(...vals);return `<div style="display:flex;align-items:flex-end;gap:${o.gap||4}px;height:${o.h||60}px">${vals.map((v,i)=>`<i style="flex:1;height:${Math.max(4,v/mx*100)}%;border-radius:6px;background:${(o.hi===i)?'var(--action)':(o.col||'rgba(34,97,72,.32)')}"></i>`).join('')}</div>${o.labels?`<div class="row tiny muted" style="justify-content:space-between;margin-top:4px">${o.labels.map(l=>`<span>${l}</span>`).join('')}</div>`:''}`};
App.empty=(icon,title,text,cta)=>`<div class="empty"><div class="art glass mintg">${ic(icon,44,1.5)}</div><h3>${title}</h3><p>${text}</p>${cta?`<button class="btn primary sm" ${cta[1]}>${cta[0]}</button>`:''}</div>`;
App.disclose=(head,body,o={})=>`<div class="disclose ${o.open?'open':''} ${o.cls||''}"><button class="row" data-disclose style="width:100%">${head}<span class="dchev muted">${ic('chevron-down',18)}</span></button><div class="dz"><div>${body}</div></div></div>`;

/* ---------------- Haptique, Island, alertes, menus ---------------- */
App.haptic=(k='light')=>{try{if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;navigator.vibrate&&navigator.vibrate(k==='heavy'?[12,30,12]:k==='success'?[8,40,8]:8)}catch(e){}};
App.island={
  el:null,t:0,
  show(title,sub='',icon='check',tone='#7BE0A1'){const el=this.el;clearTimeout(this.t);
    el.querySelector('.isl-msg').innerHTML=`<span style="width:40px;height:40px;border-radius:14px;display:grid;place-items:center;background:rgba(255,255,255,.1);color:${tone}">${ic(icon,22)}</span><div><b>${title}</b><span>${sub}</span></div>`;
    el.classList.add('expand');App.haptic('success');this.t=setTimeout(()=>el.classList.remove('expand'),2600)},
  live(on,l='',r=''){this.el.classList.toggle('live',!!on);this.el.querySelector('.isl-l').innerHTML=l;this.el.querySelector('.isl-r').innerHTML=r}
};
App.toast=(t,s,i)=>App.island.show(t,s,i);
App.confirm=o=>new Promise(res=>{const a=document.createElement('div');a.className='alert';
  a.innerHTML=`<div class="box glass thick" role="alertdialog" aria-label="${esc(o.title)}">${o.icon?`<div style="display:grid;place-items:center;margin-bottom:8px;color:${o.danger?'var(--bad)':'var(--action)'}">${ic(o.icon,34,1.6)}</div>`:''}<h3>${o.title}</h3><p>${o.text||''}</p><div class="stack-v" style="gap:8px"><button class="btn block ${o.danger?'danger':'primary'}" data-r="1">${o.ok||'Confirmer'}</button><button class="btn block soft" data-r="0">${o.cancel||'Annuler'}</button></div></div>`;
  $('#app').appendChild(a);a.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b||e.target===a){a.remove();res(b?b.dataset.r==='1':false)}})});
App.menu=(anchor,items)=>{App.closeMenu();const app=$('#app'),ar=app.getBoundingClientRect(),r=anchor.getBoundingClientRect(),k=App.k;
  const m=document.createElement('div');m.className='menu glass thick';m.setAttribute('role','menu');
  m.innerHTML=items.map(it=>it==='-'?'<div class="sep"></div>':`<button role="menuitem" class="${it.danger?'danger':''}" ${it.act?`data-act="${it.act}"`:''} ${it.go?`data-go="${it.go}"`:''} ${it.sheet?`data-sheet="${it.sheet}"`:''}>${ic(it.icon,19)}<span class="grow">${it.label}</span>${it.hint?`<span class="tiny muted">${it.hint}</span>`:''}</button>`).join('');
  app.appendChild(m);const mw=m.offsetWidth,mh=m.offsetHeight;let x=(r.right-ar.left)/k-mw,y=(r.bottom-ar.top)/k+8;
  if(x<10)x=10;if(y+mh>app.offsetHeight-20){y=(r.top-ar.top)/k-mh-8;m.style.setProperty('--ox','bottom right')}
  m.style.left=x+'px';m.style.top=y+'px';App.haptic();
  setTimeout(()=>{const off=e=>{if(!m.contains(e.target)||e.target.closest('button')){setTimeout(App.closeMenu,e.target.closest('button')?60:0);document.removeEventListener('pointerdown',off,true)}};document.addEventListener('pointerdown',off,true)},10)};
App.closeMenu=()=>$$('.menu').forEach(m=>m.remove());
App.burst=(x,y,n=12)=>{const b=document.createElement('div');b.className='burst';b.style.left=x+'px';b.style.top=y+'px';
  b.innerHTML=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,d=36+Math.random()*34;return `<i style="--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-20}px;--rot:${Math.random()*360}deg;background:${['#5B7F55','#9BE3B4','#226148','#D9A441'][i%4]}"></i>`}).join('');
  $('#app').appendChild(b);setTimeout(()=>b.remove(),1100)};
App.appPoint=e=>{const r=$('#app').getBoundingClientRect();return[(e.clientX-r.left)/App.k,(e.clientY-r.top)/App.k]};

/* ---------------- Réfraction optique (Chromium : backdrop-filter SVG + aberration chromatique) ---------------- */
const canRefract=/Chrome\//.test(navigator.userAgent)&&!/Mobile.*Safari/.test(navigator.userAgent)&&!/iPhone|iPad/.test(navigator.userAgent);
const fcache=new Map();
function dispMap(w,h,r,bez){const s=2,W=Math.max(2,Math.round(w/s)),H=Math.max(2,Math.round(h/s)),R=r/s,B=bez/s;
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),d=im.data;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const px=i+.5-W/2,py=j+.5-H/2,qx=Math.abs(px)-(W/2-R),qy=Math.abs(py)-(H/2-R);
    const ox=Math.max(qx,0),oy=Math.max(qy,0),dist=Math.hypot(ox,oy)+Math.min(Math.max(qx,qy),0)-R,depth=-dist;let nx=0,ny=0,mag=0;
    if(depth<B&&depth>-1){const t=1-Math.max(0,depth)/B;mag=t*t*(3-2*t)*.9+t*t*t*.1;
      if(ox>0||oy>0){const l=Math.hypot(ox,oy)||1;nx=ox/l*Math.sign(px);ny=oy/l*Math.sign(py)}else if(qx>qy)nx=Math.sign(px);else ny=Math.sign(py)}
    const k=(j*W+i)*4;d[k]=128-nx*mag*127;d[k+1]=128-ny*mag*127;d[k+2]=128;d[k+3]=255}
  x.putImageData(im,0,0);return c.toDataURL()}
App.refract=root=>{if(!canRefract||!App.refractOn)return;$$('.refract',root).forEach(el=>{const w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);if(w<8||h<8)return;
  let r=parseFloat(getComputedStyle(el).borderTopLeftRadius)||0;r=Math.min(r,w/2,h/2);const lvl=el.dataset.lg||'2';const key=`lg-${w}-${h}-${Math.round(r)}-${lvl}`;
  if(!fcache.has(key)){const bez=Math.min(18,Math.min(w,h)*.38),map=dispMap(w,h,r,bez),sc=lvl==='1'?34:lvl==='3'?70:52,blur=lvl==='1'?1.2:lvl==='3'?7:3.2;
    const ch=(n,s,m)=>`<feDisplacementMap in="bl" in2="m" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" type="matrix" values="${m}" result="c${n}"/>`;
    const f=`<filter id="${key}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" edgeMode="duplicate" result="bl"/><feImage href="${map}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>${ch('r',sc,'1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')}${ch('g',sc*.93,'0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')}${ch('b',sc*.86,'0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')}<feComposite in="cr" in2="cg" operator="arithmetic" k2="1" k3="1" result="rg"/><feComposite in="rg" in2="cb" operator="arithmetic" k2="1" k3="1" result="rgb"/><feColorMatrix in="rgb" type="saturate" values="1.7"/></filter>`;
    $('#lgdefs').insertAdjacentHTML('beforeend',f);fcache.set(key,1)}
  el.style.setProperty('--lgf',`url(#${key})`)})};

/* ---------------- Capsules / thumbs ---------------- */
function placeThumb(cap,anim=true){const on=$('button.on',cap)||$('button',cap),th=$('.thumb',cap);if(!on||!th)return;
  if(!anim)th.style.transition='none';th.style.width=on.offsetWidth+'px';th.style.transform=`translateX(${on.offsetLeft-4}px)`;if(!anim){th.offsetWidth;th.style.transition=''}}
App.refreshCaps=root=>$$('.cap',root).forEach(c=>placeThumb(c,false));
function selectPane(cap,btn){$$('button',cap).forEach(b=>{b.classList.toggle('on',b===btn);b.setAttribute('aria-selected',b===btn)});placeThumb(cap);
  const th=$('.thumb',cap);th&&th.animate([{transform:th.style.transform+' scaleX(1)'},{transform:th.style.transform+' scaleX(1.12)'},{transform:th.style.transform+' scaleX(1)'}],{duration:420,easing:'ease-out'});
  const scope=cap.closest('[data-scope]')||cap.closest('.sheet')||cap.closest('.screen');if(!scope)return;
  const sel=cap.dataset.target;const panes=sel?$$(sel+'>.panel-pane',scope):[];
  panes.forEach(p=>p.classList.toggle('on',p.dataset.pane===btn.dataset.pane));
  if(panes.length){const sc=cap.closest('.sh-body')||cap.closest('.scroll');App.refreshCaps(scope);App.refract(scope);
    const pane=panes.find(p=>p.dataset.pane===btn.dataset.pane);pane&&App.mountPane&&App.mountPane(pane)}
  cap.dispatchEvent(new CustomEvent('pane',{detail:btn.dataset.pane,bubbles:true}));App.haptic()}
App.selectPane=selectPane;

/* ---------------- Rendu des écrans ---------------- */
function navHTML(d,p,canBack){const n=d.nav||{};const acts=(typeof n.actions==='function'?n.actions(p):n.actions)||[];
  const back=canBack||d.present==='cover';
  return `<div class="navglass"></div><div class="nav">${back?`<button class="nbtn glass refract" data-back aria-label="${d.present==='cover'?'Fermer':'Retour'}">${ic(d.present==='cover'?'chevron-down':'chevron-left',22,2.2)}</button>`:(n.left||'')}
  <div class="ttl">${esc(typeof d.title==='function'?d.title(p):d.title)}</div>
  ${acts.length?`<div class="nav-group glass refract">${acts.map(a=>`<button class="nbtn" aria-label="${esc(a.label)}" title="${esc(a.label)}" ${a.go?`data-go="${a.go}"`:''} ${a.sheet?`data-sheet="${a.sheet}"`:''} ${a.act?`data-act="${a.act}"`:''} ${a.p?`data-p='${JSON.stringify(a.p)}'`:''}>${a.html||ic(a.icon,20)}</button>`).join('')}</div>`:(back?'<span style="width:44px"></span>':'')}</div>`}
function skeleton(){return `<div class="large-title"><div><div class="skel" style="width:180px;height:34px"></div><div class="skel" style="width:120px;height:14px;margin-top:8px"></div></div></div>
  <div class="skel" style="height:190px;border-radius:28px"></div><div class="grid2" style="margin-top:12px"><div class="skel" style="height:110px;border-radius:24px"></div><div class="skel" style="height:110px;border-radius:24px"></div></div>
  ${Array.from({length:4},()=>`<div class="row" style="margin-top:14px"><div class="skel" style="width:44px;height:44px;border-radius:50%"></div><div class="grow"><div class="skel" style="height:14px;width:70%"></div><div class="skel" style="height:11px;width:40%;margin-top:6px"></div></div></div>`).join('')}`}
function stateBody(d,p){const s=App.state;
  if(s==='loading')return skeleton();
  if(s==='error')return `<div class="large-title"><h1>${esc(typeof d.title==='function'?d.title(p):d.title)}</h1></div>${App.empty('wifi-off','Impossible de charger','Le réseau a lâché en route. Tes données locales sont intactes.',['Réessayer','data-act="retry"'])}`;
  if(s==='empty'&&d.empty)return `<div class="large-title"><h1>${esc(typeof d.title==='function'?d.title(p):d.title)}</h1></div>${App.empty(...d.empty)}`;
  if(s==='guest'&&d.auth)return `<div class="large-title"><h1>${esc(typeof d.title==='function'?d.title(p):d.title)}</h1></div>${App.empty('lock','Connecte-toi pour continuer','Messages, sorties et ADN Voyageur sont liés à ton compte. La carte et les sentiers restent libres.',['Se connecter','data-go="login"'])}`;
  let b=d.render(p||{});if(s==='offline')b=`<div class="banner glass" style="margin-bottom:12px">${ic('wifi-off',18)}<span class="grow"><b>Hors-ligne</b> · cartes, sac et carnets disponibles</span><span class="tag">Sync auto</span></div>`+b;return b}
function build(id,p,canBack){const d=App.defs[id];if(!d)throw new Error('écran inconnu '+id);
  const el=document.createElement('section');el.className='screen'+(d.cls?' '+d.cls:'');el.dataset.id=id;el.setAttribute('aria-label',typeof d.title==='function'?d.title(p):d.title);
  const st=App.state;const usesState=d.full&&(st==='normal'||st==='offline'||(st==='empty'&&!d.empty)||(st==='guest'&&!d.auth));
  if(d.full&&usesState){el.innerHTML=d.render(p||{})+(d.noNav?'':navHTML(d,p,canBack))}
  else el.innerHTML=navHTML(d,p,canBack)+`<div class="scroll">${stateBody(d,p)}</div>`;
  return el}
function mountScreen(el,id,p){const d=App.defs[id];const st=App.state;const ok=st==='normal'||st==='offline'||(st==='empty'&&!d.empty)||(st==='guest'&&!d.auth);
  if(ok&&d.mount)try{d.mount(el,p||{})}catch(e){console.error(e)}
  requestAnimationFrame(()=>{App.refreshCaps(el);App.refract(el);$$('.panel-pane.on',el).forEach(x=>App.mountPane&&App.mountPane(x))})}

/* ---------------- Pile de navigation ---------------- */
const W=()=>$('#app').offsetWidth;
function cur(){const s=App.stacks[App.tab]||[];return s[s.length-1]}
function setBg(id){const d=App.defs[id];const bg=d.bg||'mist';const host=$('#bg');let layer=$(`.bg-layer[data-k="${bg}"]`,host);
  if(!layer){layer=document.createElement('div');layer.className='bg-layer'+(bg.startsWith('scene')||bg==='mist'?' veil':bg==='topo'?' veil topo':'');layer.dataset.k=bg;layer.style.backgroundImage=`url('${App.bgUrl(bg)}')`;host.appendChild(layer)}
  $$('.bg-layer',host).forEach(l=>l.classList.toggle('on',l===layer));$('#app').classList.toggle('on-media',!!d.dark)}
App.bgUrl=k=>{if(k==='mist')return Art.scene(31,{pal:'foret',w:390,h:844,layers:4,amp:.7});const m=k.match(/^scene:(\d+):?(\w*)/);if(m)return Art.scene(+m[1],{pal:m[2]||undefined,w:390,h:844});if(k==='topo')return Art.terrainURL(11,390,844);return Art.scene(5,{w:390,h:844})};
function updateChrome(){const c=cur(),d=App.defs[c.id];const app=$('#app');
  app.classList.toggle('app-modal',!!(d.hideDock||d.present==='cover'||$$('.sheet.open').length));
  $$('.tab').forEach(t=>t.classList.toggle('on',t.dataset.tab===App.tab));placeTab();setBg(c.id);
  const h=c.id+(c.p&&Object.keys(c.p).length?'':'');if(location.hash.slice(1)!==h)history.replaceState(null,'','#'+h);
  App.listeners.forEach(f=>f(c.id,c.p));}
function placeTab(){const on=$('.tab.on'),th=$('.tab-thumb');if(!on||!th)return;th.style.width=on.offsetWidth+'px';th.style.transform=`translateX(${on.offsetLeft-4}px)`}
const ease='cubic-bezier(.32,.72,0,1)';
App.go=(id,p={},o={})=>{const d=App.defs[id];if(!d)return console.warn('route',id);
  if(d.root){App.switchTab(d.tab||id);return}
  if(d.tab&&d.tab!==App.tab&&o.cross!==false&&!d.present){App.switchTab(d.tab,true)}
  const stack=App.stacks[App.tab],prev=stack[stack.length-1];
  const el=build(id,p,true);$('#stack').appendChild(el);const entry={id,p,el};stack.push(entry);
  App.closeAllSheets(true);
  if(d.present==='cover'){el.animate([{transform:'translate3d(0,100%,0)'},{transform:'none'}],{duration:520,easing:ease});prev&&prev.el.animate([{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(.94)',filter:'brightness(.9)'}],{duration:520,easing:ease,fill:'forwards'})}
  else{el.classList.add('edge-shadow');el.animate([{transform:'translate3d(100%,0,0)'},{transform:'none'}],{duration:480,easing:ease});
    prev&&prev.el.animate([{transform:'none',filter:'brightness(1)'},{transform:'translate3d(-28%,0,0)',filter:'brightness(.92)'}],{duration:480,easing:ease,fill:'forwards'})}
  setTimeout(()=>{prev&&(prev.el.style.visibility='hidden');el.classList.remove('edge-shadow')},490);
  mountScreen(el,id,p);updateChrome();App.haptic()};
App.back=()=>{App.closeMenu();if($$('.sheet.open').length){App.closeSheet();return}
  const stack=App.stacks[App.tab];if(stack.length<2)return;const top=stack.pop(),prev=stack[stack.length-1],d=App.defs[top.id];
  prev.el.style.visibility='';prev.el.getAnimations().forEach(a=>a.cancel());
  const kf=d.present==='cover'?[{transform:'none'},{transform:'translate3d(0,100%,0)'}]:[{transform:'none'},{transform:'translate3d(100%,0,0)'}];
  top.el.animate(kf,{duration:420,easing:ease,fill:'forwards'}).onfinish=()=>{top.el.remove();d.unmount&&d.unmount(top.el)};
  prev.el.animate(d.present==='cover'?[{transform:'scale(.94)',filter:'brightness(.9)'},{transform:'none',filter:'brightness(1)'}]:[{transform:'translate3d(-28%,0,0)',filter:'brightness(.92)'},{transform:'none',filter:'brightness(1)'}],{duration:420,easing:ease});
  updateChrome();App.haptic()};
App.drop=x=>{x.el.remove();const d=App.defs[x.id];d&&d.unmount&&d.unmount(x.el)};
App.switchTab=(t,keep)=>{App.closeAllSheets(true);App.closeMenu();if(!App.stacks[t])return;
  if(t===App.tab&&!keep){const s=App.stacks[t];if(s.length>1){while(s.length>1)App.drop(s.pop());s[0].el.style.visibility='';s[0].el.getAnimations().forEach(a=>a.cancel())}else{const sc=$('.scroll',s[0].el);sc&&sc.scrollTo({top:0,behavior:'smooth'})}updateChrome();return}
  const old=App.stacks[App.tab]||[];old.forEach(e=>e.el.style.display='none');App.tab=t;const s=App.stacks[t];
  if(!s.length){const el=build(t,{},false);$('#stack').appendChild(el);s.push({id:t,p:{},el});mountScreen(el,t,{})}
  s.forEach((e,i)=>{e.el.style.display=i===s.length-1?'':'none'});const top=s[s.length-1].el;top.style.visibility='';
  top.animate([{opacity:.0,transform:'scale(.985)'},{opacity:1,transform:'none'}],{duration:340,easing:ease});
  $('.dock').classList.remove('mini');updateChrome();App.haptic()};
App.open=(id,p={})=>{const d=App.defs[id];if(!d)return;if(d.root){App.switchTab(id);return}
  const t=d.tab||App.tab;App.switchTab(t,true);const s=App.stacks[t];while(s.length>1)App.drop(s.pop());s[0].el.style.visibility='';s[0].el.getAnimations().forEach(a=>a.cancel());App.go(id,p,{cross:false})};
App.refresh=()=>{const c=cur();const d=App.defs[c.id];const stack=App.stacks[App.tab];const el=build(c.id,c.p,stack.length>1);c.el.replaceWith(el);c.el=el;mountScreen(el,c.id,c.p);updateChrome()};

/* ---------------- Drawers flottants à crans ---------------- */
const sheets=[];
App.openSheet=(name,p={})=>{const f=App.sheetsReg[name];if(!f)return console.warn('sheet',name);return App.sheet(Object.assign({name},f(p||{})),p)};
App.sheet=(o,p)=>{App.closeMenu();const host=$('#sheets'),H=$('#app').offsetHeight;
  const sh=document.createElement('div');sh.className='sheet glass thick anim'+(o.cls?' '+o.cls:'');sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label',o.title||o.name||'Volet');
  sh.innerHTML=`<div class="grab" aria-label="Poignée : glisser pour ajuster, toucher pour changer de hauteur"><i></i></div>${o.head!==false&&o.title?`<div class="sh-head">${o.lead||''}<h2>${o.title}</h2>${o.actions||''}</div>`:''}${o.headHTML||''}<div class="sh-body">${o.html}</div>${o.foot?`<div class="sh-foot">${o.foot}</div>`:''}`;
  host.appendChild(sh);
  const det=(o.detents||['auto']).map(v=>v==='auto'?null:v);let auto=0;
  const measure=()=>{const body=$('.sh-body',sh);const fixed=sh.offsetHeight-body.offsetHeight;return Math.min(H*.92,fixed+body.scrollHeight+6)};
  sh.style.height=H*.92+'px';
  const heights=()=>det.map(v=>v==null?(auto||(auto=measure())):v*H);
  const st={el:sh,o,idx:o.start??(det.length-1),name:o.name,p};
  const hs=heights();sh.style.height=hs[st.idx]+'px';
  sheets.forEach(s=>{s.el.classList.add('behind');s.el.style.transform='translate3d(0,-10px,0) scale(.94)'});
  sheets.push(st);sh.classList.add('open');
  const scrim=$('#scrim');scrim.classList.add('on');scrim.style.opacity=1;
  sh.style.transform='translate3d(0,110%,0)';sh.offsetHeight;sh.style.transform='translate3d(0,0,0)';
  updateChrome();
  o.mount&&o.mount(sh,p);requestAnimationFrame(()=>{App.refreshCaps(sh);App.refract(sh)});setTimeout(()=>{App.refreshCaps(sh)},540);
  st.heights=heights;st.set=i=>{st.idx=i;sh.style.height=st.heights()[i]+'px';sh.dispatchEvent(new CustomEvent('detent',{detail:i}))};
  bindSheetDrag(st);App.haptic();return st};
function bindSheetDrag(st){const sh=st.el,body=$('.sh-body',sh);let y0=0,h0=0,t0=0,drag=false,lastY=0,lastT=0,v=0,fromBody=false;
  const start=(e,b)=>{if(e.button>0)return;if(e.target.closest('input,textarea,.hscroll,.chips,.no-drag,.map,.cap'))return;fromBody=b;if(b&&body.scrollTop>0)return;
    y0=lastY=e.clientY;t0=lastT=performance.now();h0=sh.offsetHeight;drag=null;
    const mv=ev=>{const dy=(ev.clientY-y0)/App.k;if(drag===null){if(Math.abs(dy)<6)return;if(fromBody&&dy<0){end();return}drag=true;sh.classList.remove('anim')}
      const now=performance.now();v=(ev.clientY-lastY)/App.k/Math.max(1,now-lastT);lastY=ev.clientY;lastT=now;
      const hs=st.heights(),max=hs[hs.length-1],min=hs[0];let nh=h0-dy;
      if(nh>max)nh=max+(nh-max)*.25;
      if(nh<min){sh.style.height=min+'px';sh.style.transform=`translate3d(0,${min-nh}px,0)`;$('#scrim').style.opacity=Math.max(0,1-(min-nh)/300)}else{sh.style.height=nh+'px';sh.style.transform='translate3d(0,0,0)'}
      if(fromBody)ev.preventDefault()};
    const end=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',end);document.removeEventListener('pointercancel',end);if(!drag)return;sh.classList.add('anim');
      const hs=st.heights(),curH=sh.offsetHeight-(parseFloat((sh.style.transform.match(/,\s*([\d.]+)px/)||[])[1])||0);
      if(curH<hs[0]-90||(v>1.1&&st.idx===0)||(v>1.6)){App.closeSheet(st);return}
      let target=hs.map((h,i)=>[Math.abs(h-(curH-v*160)),i]).sort((a,b)=>a[0]-b[0])[0][1];
      sh.style.transform='translate3d(0,0,0)';$('#scrim').style.opacity=1;st.set(target);App.haptic()};
    document.addEventListener('pointermove',mv,{passive:false});document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)};
  $('.grab',sh).addEventListener('pointerdown',e=>start(e,false));
  const head=$('.sh-head',sh);head&&head.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))start(e,false)});
  body.addEventListener('pointerdown',e=>start(e,true));
  $('.grab',sh).addEventListener('click',()=>{const n=st.heights().length;if(n>1)st.set((st.idx+1)%n);else App.closeSheet(st)})}
App.closeSheet=(st,instant)=>{st=st||sheets[sheets.length-1];if(!st)return;const i=sheets.indexOf(st);if(i<0)return;sheets.splice(i,1);
  const sh=st.el;sh.classList.add('anim');sh.classList.remove('open');sh.style.transform='translate3d(0,112%,0)';st.o.onClose&&st.o.onClose(st);
  setTimeout(()=>sh.remove(),instant?0:520);
  const top=sheets[sheets.length-1];if(top){top.el.classList.remove('behind');top.el.style.transform='translate3d(0,0,0)'}
  if(!sheets.length){const s=$('#scrim');s.style.opacity=0;s.classList.remove('on')}updateChrome()};
App.closeAllSheets=instant=>{while(sheets.length)App.closeSheet(sheets[sheets.length-1],instant)};
App.topSheet=()=>sheets[sheets.length-1];

/* ---------------- Carte topographique 3D ---------------- */
App.map=(host,o={})=>{const t=Art.terrain(o.seed||11,o.W||720,o.H||960);const W=t.W,H=t.H;
  const m=document.createElement('div');m.className='map';m.innerHTML=`<div class="map-plane" style="width:${W}px;height:${H}px"><img class="map-img" alt="" src="${Art.terrainURL(o.seed||11,W,H)}"><svg class="ov" viewBox="0 0 ${W} ${H}"></svg></div>`;
  host.appendChild(m);const plane=$('.map-plane',m),svg=$('svg.ov',m);
  const st={z:o.zoom||.9,tilt:o.tilt??48,rot:o.rot??-8,cx:o.center?o.center[0]:W/2,cy:o.center?o.center[1]:H/2,t,el:m,plane,svg,trails:[]};
  st.apply=(anim=true)=>{plane.classList.toggle('drag',!anim);plane.style.transformOrigin='0 0';plane.style.left='50%';plane.style.top='55%';
    plane.style.transform=`rotateX(${st.tilt}deg) rotateZ(${st.rot}deg) scale(${st.z}) translate(${-st.cx}px,${-st.cy}px)`;plane.style.setProperty('--tilt',st.tilt+'deg');plane.style.setProperty('--iz',(1/st.z).toFixed(3));plane.style.setProperty('--rz',(-st.rot)+'deg')};
  st.addTrail=(tr,c={})=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',tr.d);p.setAttribute('fill','none');p.setAttribute('stroke',c.color||'#17402C');p.setAttribute('stroke-width',c.width||5);p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');if(c.dash)p.setAttribute('stroke-dasharray',c.dash);
    if(c.halo!==false){const h=p.cloneNode();h.setAttribute('stroke','#fff');h.setAttribute('stroke-width',(c.width||5)+4);h.setAttribute('opacity','.85');svg.appendChild(h)}
    svg.appendChild(p);if(c.draw!==false&&!c.dash){const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=L;p.getBoundingClientRect();p.style.transition='stroke-dashoffset 1.8s cubic-bezier(.4,0,.2,1)';requestAnimationFrame(()=>p.style.strokeDashoffset=0)}
    st.trails.push(p);return p};
  st.addPin=(x,y,html,cls='',attrs='')=>{const d=document.createElement('div');d.className='pin '+cls;d.style.left=x+'px';d.style.top=y+'px';d.innerHTML=`<div ${attrs} style="transform:translate(-50%,0) rotateZ(var(--rz)) rotateX(calc(var(--tilt) * -1)) scale(var(--iz))">${html}</div>`;plane.appendChild(d);return d};
  st.label=(x,y,txt)=>{const d=document.createElement('div');d.className='map-lbl';d.style.left=x+'px';d.style.top=y+'px';d.textContent=txt;plane.appendChild(d)};
  st.fly=(x,y,z)=>{st.cx=x;st.cy=y;if(z)st.z=z;st.apply(true)};
  st.setTilt=v=>{st.tilt=v;st.apply(true)};
  (o.trails||[]).forEach(tr=>st.addTrail(tr.tr,tr));
  if(o.interactive!==false){let pts=new Map(),p0=null,d0=0,z0=1;
    m.addEventListener('pointerdown',e=>{if(e.target.closest('.pin [data-go],.pin button,.pin [data-act],.pin [data-sheet]'))return;m.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);p0={x:e.clientX,y:e.clientY,cx:st.cx,cy:st.cy};if(pts.size===2){const a=[...pts.values()];d0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);z0=st.z}});
    m.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(pts.size===2){const a=[...pts.values()];st.z=Math.max(.45,Math.min(3,z0*Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])/d0));st.apply(false);return}
      if(!p0)return;const dx=(e.clientX-p0.x)/App.k/st.z,dy=(e.clientY-p0.y)/App.k/st.z/Math.max(.4,Math.cos(st.tilt*Math.PI/180));const a=-st.rot*Math.PI/180;
      st.cx=Math.max(0,Math.min(W,p0.cx-(dx*Math.cos(a)-dy*Math.sin(a))));st.cy=Math.max(0,Math.min(H,p0.cy-(dx*Math.sin(a)+dy*Math.cos(a))));st.apply(false)});
    const up=e=>{pts.delete(e.pointerId);if(pts.size<2)p0=pts.size?{x:[...pts.values()][0][0],y:[...pts.values()][0][1],cx:st.cx,cy:st.cy}:null;plane.classList.remove('drag')};
    m.addEventListener('pointerup',up);m.addEventListener('pointercancel',up);
    m.addEventListener('wheel',e=>{e.preventDefault();st.z=Math.max(.45,Math.min(3,st.z*(e.deltaY>0?.92:1.08)));st.apply(false)},{passive:false});
    m.addEventListener('dblclick',()=>{st.z=Math.min(3,st.z*1.5);st.apply(true)})}
  st.apply(false);return st};

/* ---------------- Délégation d'événements ---------------- */
function parseP(el){try{return el.dataset.p?JSON.parse(el.dataset.p):{}}catch(e){return{}}}
function onClick(e){const t=e.target;
  const g=t.closest('[data-go]');if(g&&!g.disabled){e.preventDefault();App.closeMenu();App.go(g.dataset.go,parseP(g));return}
  if(t.closest('[data-back]')){App.back();return}
  const tb=t.closest('[data-tab]');if(tb){App.switchTab(tb.dataset.tab);return}
  const sh=t.closest('[data-sheet]');if(sh){App.openSheet(sh.dataset.sheet,parseP(sh));return}
  if(t.closest('[data-close]')){App.closeSheet();return}
  const ds=t.closest('[data-disclose]');if(ds){ds.parentElement.classList.toggle('open');App.haptic();return}
  const cb=t.closest('.cap button');if(cb){selectPane(cb.closest('.cap'),cb);return}
  const sw=t.closest('.switch');if(sw){sw.classList.toggle('on');sw.setAttribute('aria-checked',sw.classList.contains('on'));App.haptic();sw.dataset.act&&App.acts[sw.dataset.act]&&App.acts[sw.dataset.act](sw,e);return}
  const ch=t.closest('.chip[data-chip]');if(ch){const grp=ch.closest('[data-chips]');if(grp&&grp.dataset.chips==='one')$$('.chip[data-chip]',grp).forEach(c=>c.classList.toggle('on',c===ch));else ch.classList.toggle('on');App.haptic();grp&&grp.dispatchEvent(new CustomEvent('chips',{detail:ch.dataset.chip,bubbles:true}));if(!ch.dataset.act)return}
  const a=t.closest('[data-act]');if(a){const f=App.acts[a.dataset.act];if(f){e.preventDefault();f(a,e)}else App.toast('Action simulée',a.getAttribute('aria-label')||a.textContent.trim().slice(0,40),'sparkles');return}}
App.init=()=>{const app=$('#app');
  app.insertAdjacentHTML('beforeend',`<div class="bg" id="bg"></div><div class="stack" id="stack"></div>
  <div class="dock"><nav class="tabbar glass refract" data-lg="2" aria-label="Navigation principale"><span class="tab-thumb"></span>${TABS.map(([id,i,l])=>`<button class="tab" data-tab="${id}" aria-label="${l}">${ic(i,23,1.9)}<span>${l}</span>${id==='messages'?'<span class="badge">3</span>':''}</button>`).join('')}</nav>
  <button class="accessory glass" data-act="accessory"></button>
  <button class="orb glass refract" data-lg="1" data-act="cortex" data-long="cortexVoice" aria-label="Cortex, le cerveau de LKDV : propositions et questions"><span class="seed"></span><span class="orb-badge" aria-hidden="true"></span></button></div>
  <div class="sheets" id="sheets"><div class="scrim" id="scrim"></div></div><div class="toast-wrap"></div>
  <div class="statusbar"><span>9:41</span><span class="sb-r"><svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.6c2.2 0 4.2.8 5.7 2.2l1.1-1.1A9.6 9.6 0 0 0 8 1 9.6 9.6 0 0 0 1.2 3.7l1.1 1.1A8 8 0 0 1 8 2.6zm0 3.2c1.3 0 2.6.5 3.5 1.3l1.1-1.1A6.6 6.6 0 0 0 8 4.2c-1.8 0-3.4.7-4.6 1.8l1.1 1.1c1-.8 2.2-1.3 3.5-1.3zM8 9l2-2a2.9 2.9 0 0 0-4 0z"/></svg><svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="9" rx="2.5" fill="currentColor"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".45"/></svg></span></div>
  <div class="island" id="island" role="status" aria-live="polite"><span class="isl-l"></span><span class="isl-r"></span><div class="isl-msg"></div></div><div class="homebar"></div>`);
  App.island.el=$('#island');TABS.forEach(([id])=>App.stacks[id]=[]);
  app.addEventListener('click',onClick);
  $('#island').addEventListener('click',()=>{if(App.live)App.go('gps-live')});
  app.addEventListener('pointerdown',e=>{const b=e.target.closest('button,.tap');if(b){b.classList.add('press');const off=()=>{b.classList.remove('press');b.removeEventListener('pointerup',off);b.removeEventListener('pointerleave',off)};b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off)}
    const lg=e.target.closest('[data-long]');if(lg){const tm=setTimeout(()=>{lg.dataset.longFired='1';App.haptic('heavy');App.acts[lg.dataset.long]&&App.acts[lg.dataset.long](lg,e)},480);const c=()=>{clearTimeout(tm);lg.removeEventListener('pointerup',c);lg.removeEventListener('pointermove',mvc)};const x0=e.clientX,y0=e.clientY;const mvc=ev=>{if(Math.hypot(ev.clientX-x0,ev.clientY-y0)>8)c()};lg.addEventListener('pointerup',c);lg.addEventListener('pointermove',mvc)}});
  app.addEventListener('click',e=>{const lg=e.target.closest('[data-long-fired]');if(lg){e.stopImmediatePropagation();delete lg.dataset.longFired}},true);
  app.addEventListener('pointermove',e=>{const g=e.target.closest('.glass');if(!g)return;const r=g.getBoundingClientRect();g.style.setProperty('--mx',(e.clientX-r.left)/App.k+'px');g.style.setProperty('--my',(e.clientY-r.top)/App.k+'px')},{passive:true});
  let lastY=0;app.addEventListener('scroll',e=>{const s=e.target;if(!s.classList||!s.classList.contains('scroll'))return;const scr=s.closest('.screen');scr.classList.toggle('scrolled',s.scrollTop>36);
    const dock=$('.dock');if(s.scrollTop>140&&s.scrollTop>lastY+4){if(!dock.classList.contains('mini')){dock.classList.add('mini');App.updateAccessory()}}else if(s.scrollTop<lastY-6||s.scrollTop<60)dock.classList.remove('mini');lastY=s.scrollTop},true);
  /* Retour par glissement depuis le bord gauche */
  app.addEventListener('pointerdown',e=>{const[x]=App.appPoint(e);const stack=App.stacks[App.tab];if(x>22||stack.length<2||$$('.sheet.open').length)return;const top=stack[stack.length-1],prev=stack[stack.length-2];if(App.defs[top.id].present==='cover')return;
    const x0=e.clientX,w=W();let dx=0,t0=performance.now();prev.el.style.visibility='';prev.el.getAnimations().forEach(a=>a.cancel());
    const mv=ev=>{dx=Math.max(0,(ev.clientX-x0)/App.k);top.el.style.transform=`translate3d(${dx}px,0,0)`;prev.el.style.transform=`translate3d(${-28+28*dx/w}%,0,0)`;prev.el.style.filter=`brightness(${.92+.08*dx/w})`};
    const up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);const v=dx/(performance.now()-t0);
      top.el.style.transform='';prev.el.style.transform='';prev.el.style.filter='';
      if(dx>w*.35||v>.6){stack.pop();top.el.animate([{transform:`translate3d(${dx}px,0,0)`},{transform:'translate3d(100%,0,0)'}],{duration:300,easing:ease,fill:'forwards'}).onfinish=()=>top.el.remove();prev.el.animate([{transform:`translate3d(${-28+28*dx/w}%,0,0)`},{transform:'none'}],{duration:300,easing:ease});updateChrome()}
      else{top.el.animate([{transform:`translate3d(${dx}px,0,0)`},{transform:'none'}],{duration:280,easing:ease});prev.el.style.visibility='hidden'}};
    document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('.menu'))App.closeMenu();else if($('.alert'))$('.alert').click();else App.back()}});
  window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);const c=cur();if(App.defs[id]&&(!c||c.id!==id))App.open(id)});
  App.fit();window.addEventListener('resize',App.fit);
  setTimeout(()=>{App.refract(app);placeTab()},60)};
App.fit=()=>{const dv=$('.device');if(!dv)return;if(innerWidth<=760){dv.style.transform='';App.k=1;return}const k=Math.min(1,(innerHeight-36)/844);App.k=k;dv.style.transform=k<1?`scale(${k})`:'';dv.style.transformOrigin='center center'};
App.updateAccessory=()=>{const a=$('.dock .accessory');if(App.live){a.innerHTML=`<span class="isl-dot"></span><span class="grow"><b>Rando · Néouvielle</b> <span class="mono muted">${App.live.t}</span></span>${ic('chevron-up',18)}`;a.dataset.act='openLive'}else{a.innerHTML=`${ic('search',18)}<span class="grow muted">Rechercher dans LKDV</span>`;a.dataset.act='search'}};
App.start=first=>{const h=location.hash.slice(1);App.switchTab('hub');if(h&&App.defs[h]&&h!=='hub')App.open(h);else if(first)App.open(first)};
})();
