/* Atlas de la maquette : plan de toutes les routes, inspecteur d'états, de modes et de profondeur, notes de conception. */
(function(){
'use strict';
const {ic,esc}=App;
const ORDER=['Accueil & compte','Aujourd’hui (Hub)','Compas','Explorer','Communauté','Messagerie','Compte','Matériel','Boutique','Public & légal','Admin','Système'];
const groups=()=>{const g={};Object.values(App.defs).forEach(d=>{(g[d.group||'Système']=g[d.group||'Système']||[]).push(d)});return ORDER.filter(k=>g[k]).map(k=>[k,g[k]])};
const STATES=[['normal','Normal','circle-check'],['loading','Chargement','refresh-cw'],['empty','Vide','inbox'],['error','Erreur','circle-alert'],['offline','Hors-ligne','wifi-off'],['guest','Invité','lock']];
const MODES=[['outdoor','Plein soleil','sun'],['gloves','Gants','hand'],['nightred','Nuit rouge','moon']];
const SHEETS=[['prep','Préparation (6 volets)'],['cortex','Cortex'],['cortex-why','Pourquoi ? (agents)'],['activities','88 activités'],['layers','Calques carte'],['preflight','Pré-départ'],['summary','Résumé de sortie'],['analysis','Studio d’analyse'],['create','Créer (6 formulaires)'],['comments','Commentaires'],['share','Partager'],['report','Signaler'],['attach','Pièces jointes'],['newmsg','Nouveau message'],['ticket','Billet'],['seal','Sceau d’empreinte'],['qr','QR profil'],['scan','Scanner un objet'],['gear-item','Fiche objet'],['gear-add','Ajouter un objet']];
const JOURNEYS=[['Rêver → composer','sparkles',[['go','hub-new'],['wait',1600],['go','compas',{gen:1}]]],['Préparer → partir → raconter','play',[['tab','hub'],['wait',900],['sheet','prep'],['wait',2200],['close'],['go','explorer-route'],['wait',1800],['sheet','preflight'],['wait',2000],['act','startGps'],['wait',4200],['act','stopGps']]],['Voir → vivre ça','heart',[['tab','community'],['wait',1200],['go','story',{i:0}],['wait',5200],['back'],['go','compas',{gen:1}]]]];
function atlasHTML(q=''){const cur=location.hash.slice(1);return groups().map(([g,list])=>{const items=list.filter(d=>!q||(String(typeof d.title==='function'?d.title({}):d.title)+' '+(d.route||'')+' '+d.id).toLowerCase().includes(q.toLowerCase()));if(!items.length)return'';
  return `<div class="atlas-group glass clear"><b>${g} · ${items.length}</b>${items.map(d=>`<button class="atlas-item ${cur===d.id?'on':''}" data-open="${d.id}">${esc(typeof d.title==='function'?d.title({}):d.title)}<code>${esc((d.route||'').split(' ')[0])}</code></button>`).join('')}</div>`}).join('')}
function controlsHTML(){return `<h2>États</h2><div class="ctrl-row">${STATES.map(([k,l,i])=>`<button class="ctrl ${App.state===k?'on':''}" data-state="${k}">${ic(i,14)}${l}</button>`).join('')}</div>
  <h2>Profondeur d’information</h2><div class="ctrl-row">${[[1,'Essentiel'],[2,'Avancé'],[3,'Expert']].map(([k,l])=>`<button class="ctrl ${App.depth===k?'on':''}" data-depth="${k}">${l}</button>`).join('')}</div>
  <h2>Modes terrain & rendu</h2><div class="ctrl-row">${MODES.map(([k,l,i])=>`<button class="ctrl ${App.modes.has(k)?'on':''}" data-mode="${k}">${ic(i,14)}${l}</button>`).join('')}<button class="ctrl ${App.refractOn?'on':''}" data-refract>${ic('sparkle',14)}Réfraction</button><button class="ctrl ${document.getElementById('app').dataset.reduceMotion==='true'?'on':''}" data-rm>Mouvement réduit</button></div>
  <h2>Parcours guidés</h2><div class="ctrl-row">${JOURNEYS.map((j,i)=>`<button class="ctrl" data-journey="${i}">${ic(j[1],14)}${j[0]}</button>`).join('')}</div>
  <h2>Drawers & feuilles</h2><div class="ctrl-row">${SHEETS.map(([k,l])=>`<button class="ctrl" data-opensheet="${k}">${l}</button>`).join('')}</div>`}
function notesHTML(id,p){const d=App.defs[id];if(!d)return'';const n=d.notes||{};const t=typeof d.title==='function'?d.title(p||{}):d.title;
  return `<div class="note-card glass"><span class="eyebrow">${esc(d.group||'')}</span><h3>${esc(t)}</h3><code style="font:12px var(--mono);color:var(--ink3)">${esc(d.route||'')}</code>${n.what?`<p>${esc(n.what)}</p>`:''}${n.why?`<ul>${n.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
   ${n.agents?`<div><div class="eyebrow" style="margin:6px 0">${ic('brain',13)} Agents Cortex mobilisés</div><div class="agents-chips">${n.agents.map(a=>{const ag=D.AGENTS.find(x=>x[0]===a);return `<span title="${esc(ag?ag[3]:'')}">A${a} ${esc(ag?ag[1]:'')}</span>`}).join('')}</div></div>`:''}</div>
   <div class="note-card glass"><span class="eyebrow">Gestes disponibles</span><ul><li>Glisser depuis le bord gauche : retour</li><li>Poignée des drawers : glisser ou toucher pour changer de cran</li><li>Appui long sur la graine Cortex : voix</li><li>Double-toucher une photo : j’aime</li><li>Défiler : la barre d’onglets se replie</li></ul></div>`}
function wire(root){
  root.addEventListener('click',e=>{const t=e.target;
    const o=t.closest('[data-open]');if(o){App.closeAllSheets(true);App.open(o.dataset.open);return}
    const s=t.closest('[data-state]');if(s){App.state=s.dataset.state;App.refresh();render();return}
    const dp=t.closest('[data-depth]');if(dp){App.setDepth(+dp.dataset.depth);render();return}
    const m=t.closest('[data-mode]');if(m&&!m.classList.contains('switch')){const k=m.dataset.mode;App.modes.has(k)?App.modes.delete(k):App.modes.add(k);App.applyModes();render();return}
    if(t.closest('[data-refract]')){App.refractOn=!App.refractOn;document.getElementById('app').classList.toggle('refraction',App.refractOn);App.refract(document.getElementById('app'));render();return}
    if(t.closest('[data-rm]')){const a=document.getElementById('app');a.dataset.reduceMotion=a.dataset.reduceMotion==='true'?'false':'true';render();return}
    const sh=t.closest('[data-opensheet]');if(sh){App.openSheet(sh.dataset.opensheet,sh.dataset.opensheet==='cortex-why'?{agents:['02','01','05']}:{});return}
    const j=t.closest('[data-journey]');if(j){play(JOURNEYS[+j.dataset.journey][2]);return}});
  const q=root.querySelector('#atlas-q');q&&q.addEventListener('input',()=>{root.querySelector('#atlas-list').innerHTML=atlasHTML(q.value)})}
async function play(steps){App.closeAllSheets(true);for(const s of steps){const[k,a,b]=s;if(k==='wait')await new Promise(r=>setTimeout(r,a));else if(k==='go')App.go(a,b||{});else if(k==='tab')App.switchTab(a);else if(k==='sheet')App.openSheet(a,b||{});else if(k==='close')App.closeSheet();else if(k==='back')App.back();else if(k==='act')App.acts[a]&&App.acts[a](document.body);await new Promise(r=>setTimeout(r,500))}}
function render(){const L=document.getElementById('atlas-ctrl');if(L)L.innerHTML=controlsHTML();const list=document.getElementById('atlas-list');const q=document.getElementById('atlas-q');if(list)list.innerHTML=atlasHTML(q?q.value:'');const c=document.querySelector('.atlas-count');if(c)c.textContent=Object.keys(App.defs).length+' écrans · '+Object.keys(App.sheetsReg).length+' drawers'}
App.onDepth=render;App.onModes=render;App.onState=render;
App.on((id,p)=>{const n=document.getElementById('notes');if(n)n.innerHTML=notesHTML(id,p);render()});
App.sheetDef('atlas',()=>({title:'Atlas de la maquette',detents:[.92],html:`<div id="atlas-m">${controlsHTML()}<h2>Toutes les pages</h2>${atlasHTML()}</div>`,mount:sh=>wire(sh)}));
window.addEventListener('DOMContentLoaded',()=>{const side=document.getElementById('atlas');if(side){wire(side);wire(document.getElementById('notes-wrap'))}
  App.refractOn=true;App.init();document.getElementById('app').classList.add('refraction');document.getElementById('app').dataset.depth=1;
  document.querySelector('.studio-bg').style.backgroundImage=`url('${Art.scene(5,{pal:'aube',w:1280,h:800})}')`;
  render();App.start(location.hash?null:'launch')});
})();
