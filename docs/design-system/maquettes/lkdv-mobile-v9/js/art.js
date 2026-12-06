/* Art génératif LKDV — paysages, terrain topographique, avatars. 0 €, hors-ligne, déterministe par graine. */
(function(){
'use strict';
function rng(seed){let s=(seed*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function makeNoise(seed){
  const r=rng(seed),p=new Uint8Array(512),g=[];
  for(let i=0;i<256;i++){p[i]=i;const a=r()*Math.PI*2;g.push([Math.cos(a),Math.sin(a)])}
  for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}
  for(let i=0;i<256;i++)p[i+256]=p[i];
  const f=t=>t*t*t*(t*(t*6-15)+10);
  function n(x,y){const X=Math.floor(x)&255,Y=Math.floor(y)&255;x-=Math.floor(x);y-=Math.floor(y);
    const u=f(x),v=f(y),d=(h,dx,dy)=>{const q=g[p[h]];return q[0]*dx+q[1]*dy};
    const a=d(X+p[Y],x,y),b=d(X+1+p[Y],x-1,y),c=d(X+p[Y+1],x,y-1),e=d(X+1+p[Y+1],x-1,y-1);
    return (a+(b-a)*u)+((c+(e-c)*u)-(a+(b-a)*u))*v}
  return function fbm(x,y,o=5){let s=0,a=.5,fr=1,norm=0;for(let i=0;i<o;i++){s+=a*n(x*fr,y*fr);norm+=a;a*=.5;fr*=2.03}return s/norm}
}
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function hex(h){h=h.replace('#','');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]}
function mix(c1,c2,t){return[lerp(c1[0],c2[0],t),lerp(c1[1],c2[1],t),lerp(c1[2],c2[2],t)]}
const rgb=c=>`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;

/* ---------- Paysages peints ---------- */
const PAL={
  aube:{sky:['#B9C9D9','#E9D3C4','#F6E3C9'],haze:'#E8D9CF',far:'#9FB0B8',near:'#2E4A3B',sun:'#FFF1D6',lake:'#9DBBC9'},
  jour:{sky:['#8FB8D6','#C5DCE8','#EAF1EE'],haze:'#DCE8E8',far:'#93AFB7',near:'#24452F',sun:'#FFFFFF',lake:'#7FB2C9'},
  crepuscule:{sky:['#5E6E8E','#C88F86','#F2BE8E'],haze:'#E5B49A',far:'#7E7A8C',near:'#2B3530',sun:'#FFE2B5',lake:'#B58E8C'},
  alpin:{sky:['#7FA6C9','#C7D9E6','#EEF3F3'],haze:'#DDE7EC',far:'#A8BACB',near:'#33503F',sun:'#FFFFFF',lake:'#6FA3BF',snow:1},
  foret:{sky:['#A9BFB0','#D5E0D2','#EEF1E7'],haze:'#D4E0D1',far:'#88A28F',near:'#1F3B2B',sun:'#FDF8E6',lake:'#86A9A3',trees:1},
  nuit:{sky:['#1E2B3A','#34465A','#5A6B78'],haze:'#46596A',far:'#33424F',near:'#141F1A',sun:'#E8EEF2',lake:'#2E4252',stars:1},
  littoral:{sky:['#86B6D2','#CFE3EA','#F3EEDF'],haze:'#E3ECEA',far:'#9CB9BF',near:'#3D5A46',sun:'#FFFFFF',lake:'#4E9CBF',sea:1},
  desert:{sky:['#9BB6CC','#E6D7C2','#F4E6CF'],haze:'#EAD9C2',far:'#C9A989',near:'#8A5E3F',sun:'#FFF6E4',lake:'#9BB6CC'}
};
const cache=new Map();
function scene(seed,o={}){
  const key='s'+seed+JSON.stringify(o);if(cache.has(key))return cache.get(key);
  const W=o.w||480,H=o.h||600,pal=PAL[o.pal||Object.keys(PAL)[seed%6]]||PAL.jour,r=rng(seed+7),nz=makeNoise(seed);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  let g=x.createLinearGradient(0,0,0,H*.7);g.addColorStop(0,pal.sky[0]);g.addColorStop(.55,pal.sky[1]);g.addColorStop(1,pal.sky[2]);x.fillStyle=g;x.fillRect(0,0,W,H);
  if(pal.stars){for(let i=0;i<140;i++){x.fillStyle=`rgba(255,255,255,${r()*.8})`;x.fillRect(r()*W,r()*H*.55,1.2,1.2)}}
  const sx=W*(.2+r()*.6),sy=H*(.2+r()*.22);
  g=x.createRadialGradient(sx,sy,0,sx,sy,W*.55);g.addColorStop(0,pal.sun);g.addColorStop(.12,pal.sun+'cc');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  const layers=o.layers||5,horizon=H*(o.horizon||.5),lake=o.lake??(pal.sea||r()<.35);
  const bottom=lake?H*.78:H;
  for(let L=0;L<layers;L++){
    const t=L/(layers-1),base=lerp(horizon-H*.08,bottom-H*.06,Math.pow(t,1.3)),amp=lerp(H*.22,H*.09,t)*(o.amp||1),freq=lerp(1.6,3.4,t);
    const col=mix(hex(pal.far),hex(pal.near),Math.pow(t,.9)),haze=mix(col,hex(pal.haze),(1-t)*.55);
    x.beginPath();x.moveTo(0,H);
    const pts=[];for(let i=0;i<=W;i+=3){const n=nz(i/W*freq+L*9.3,L*3.1,5);const y=base-amp*(0.55+n*1.6)-(L===0?H*.05:0);pts.push([i,y]);x.lineTo(i,y)}
    x.lineTo(W,H);x.closePath();
    g=x.createLinearGradient(0,base-amp*1.6,0,H);g.addColorStop(0,rgb(mix(haze,hex('#ffffff'),.06)));g.addColorStop(1,rgb(mix(haze,hex(pal.near),.25)));x.fillStyle=g;x.fill();
    if((pal.snow||o.snow)&&L<2){x.save();x.clip();x.fillStyle='rgba(250,252,252,.85)';for(const[px,py]of pts){if(py<base-amp*1.05){x.fillRect(px,py,3,(base-amp*1.05-py)*.9)}}x.restore()}
    if(L<layers-1){g=x.createLinearGradient(0,base-amp*.3,0,base+H*.05);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,pal.haze+'66');x.fillStyle=g;x.fillRect(0,base-amp*.3,W,H*.12)}
    if((pal.trees||o.trees||L===layers-1)&&t>.5){x.fillStyle=rgb(mix(col,[10,20,15],.25));
      for(const[px,py]of pts){if(r()<(L===layers-1?.55:.25)){const h=(4+r()*12)*(.6+t);x.beginPath();x.moveTo(px,py-h);x.lineTo(px-h*.28,py+2);x.lineTo(px+h*.28,py+2);x.fill()}}}
  }
  if(lake){g=x.createLinearGradient(0,bottom,0,H);g.addColorStop(0,pal.lake);g.addColorStop(1,rgb(mix(hex(pal.lake),hex(pal.near),.5)));x.fillStyle=g;x.fillRect(0,bottom-1,W,H-bottom+1);
    x.save();x.globalAlpha=.28;x.translate(0,bottom*2);x.scale(1,-1);x.filter='blur(3px)';x.drawImage(c,0,0,W,bottom,0,0,W,bottom);x.restore();
    x.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<60;i++){x.fillRect(r()*W,bottom+r()*(H-bottom),8+r()*30,1)}}
  if(o.tent){const tx=W*.62,ty=bottom-H*.02;x.fillStyle='#E2B866';x.beginPath();x.moveTo(tx,ty-26);x.lineTo(tx-24,ty);x.lineTo(tx+24,ty);x.fill();
    g=x.createRadialGradient(tx,ty-8,0,tx,ty-8,60);g.addColorStop(0,'rgba(255,214,140,.55)');g.addColorStop(1,'rgba(255,214,140,0)');x.fillStyle=g;x.fillRect(tx-60,ty-70,120,120)}
  g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(23,43,36,.12)');x.fillStyle=g;x.fillRect(0,0,W,H);
  const url=c.toDataURL('image/jpeg',.84);cache.set(key,url);return url;
}

/* ---------- Terrain topographique ---------- */
const terr=new Map();
function terrain(seed,W=720,H=960){
  const key=seed+'x'+W+'x'+H;if(terr.has(key))return terr.get(key);
  const nz=makeNoise(seed),hm=new Float32Array(W*H),warp=makeNoise(seed+99);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/W*2.6,v=y/H*3.4,wx=warp(u*.7,v*.7,3)*.9,wy=warp(u*.7+5,v*.7+5,3)*.9;
    let h=nz(u+wx,v+wy,6);h=.5+h*.95;const ridge=1-Math.abs(nz(u*1.7+3,v*1.7+1,4));h=h*.72+ridge*ridge*.34;hm[y*W+x]=h}
  let mn=1e9,mx=-1e9;for(const h of hm){if(h<mn)mn=h;if(h>mx)mx=h}for(let i=0;i<hm.length;i++)hm[i]=(hm[i]-mn)/(mx-mn);
  const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d'),img=ctx.createImageData(W,H),d=img.data;
  const stops=[[0,hex('#C4DCC0')],[.22,hex('#B5D1AE')],[.4,hex('#9DBF93')],[.55,hex('#A9BE96')],[.68,hex('#CFC9B4')],[.8,hex('#DDD7C8')],[.9,hex('#EFEDE6')],[1,hex('#FBFBF8')]];
  const col=h=>{for(let i=1;i<stops.length;i++){if(h<=stops[i][0]){const t=(h-stops[i-1][0])/(stops[i][0]-stops[i-1][0]);return mix(stops[i-1][1],stops[i][1],t)}}return stops[stops.length-1][1]};
  const water=.12,lv=26;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x,h=hm[i],hx=hm[i+(x<W-1?1:0)]-hm[i-(x>0?1:0)],hy=hm[i+(y<H-1?W:0)]-hm[i-(y>0?W:0)];
    let shade=clamp(.9+(hx+hy)*42,.55,1.16);
    let c3;
    if(h<water){c3=mix(hex('#A8CFDF'),hex('#7FB3CB'),clamp((water-h)/water*2));shade=1}
    else{c3=col(h);if(h>.3&&h<.62){const t=warp(x*.05,y*.05,2);c3=mix(c3,hex('#86AE80'),clamp(t*1.5+.25)*.5)}}
    c3=c3.map(v=>v*shade);
    const band=Math.floor(h*lv),bx=Math.floor(hm[i+(x<W-1?1:0)]*lv),by=Math.floor(hm[i+(y<H-1?W:0)]*lv);
    if(h>=water&&(band!==bx||band!==by)){const major=Math.max(band,bx,by)%5===0;c3=mix(c3,hex('#5E6F52'),major?.55:.28)}
    if(h<water+.012&&h>=water-.004)c3=mix(c3,hex('#4E8FAF'),.6);
    d[i*4]=c3[0];d[i*4+1]=c3[1];d[i*4+2]=c3[2];d[i*4+3]=255}
  ctx.putImageData(img,0,0);
  const res={canvas:c,url:null,W,H,h:(px,py)=>hm[clamp(Math.round(py),0,H-1)*W+clamp(Math.round(px),0,W-1)],hm};
  terr.set(key,res);return res;
}
function terrainURL(seed,W,H){const t=terrain(seed,W,H);if(!t.url)t.url=t.canvas.toDataURL('image/jpeg',.88);return t.url}

/* Sentier : marche aléatoire lissée qui évite l'eau ; profil d'altitude réel échantillonné sur le terrain */
function trail(seed,t,o={}){
  const r=rng(seed),pts=[];let x=o.x??t.W*(.2+r()*.6),y=o.y??t.H*(.25+r()*.5),a=r()*Math.PI*2;const n=o.n||26,step=o.step||(t.W/26);
  for(let i=0;i<n;i++){pts.push([x,y]);a+=(r()-.5)*1.1;let nx=x+Math.cos(a)*step,ny=y+Math.sin(a)*step;
    if(nx<40||nx>t.W-40||ny<40||ny>t.H-40||t.h(nx,ny)<.13){a+=Math.PI*.7;nx=x+Math.cos(a)*step;ny=y+Math.sin(a)*step}x=clamp(nx,40,t.W-40);y=clamp(ny,40,t.H-40)}
  if(o.loop)pts.push(pts[0]);
  let d=`M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    d+=` C${(p1[0]+(p2[0]-p0[0])/6).toFixed(1)} ${(p1[1]+(p2[1]-p0[1])/6).toFixed(1)} ${(p2[0]-(p3[0]-p1[0])/6).toFixed(1)} ${(p2[1]-(p3[1]-p1[1])/6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`}
  const prof=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<4;k++){const q=k/4;prof.push(t.h(lerp(pts[i][0],pts[i+1][0],q),lerp(pts[i][1],pts[i+1][1],q)))}
  return{pts,d,prof};
}
function profileSVG(prof,w=320,h=70,o={}){
  const mn=Math.min(...prof),mx=Math.max(...prof),sx=w/(prof.length-1),Y=v=>h-6-((v-mn)/(mx-mn||1))*(h-14);
  let d=`M0 ${Y(prof[0]).toFixed(1)}`;prof.forEach((v,i)=>{if(i)d+=` L${(i*sx).toFixed(1)} ${Y(v).toFixed(1)}`});
  const id='pg'+Math.random().toString(36).slice(2,7),cur=o.cur!=null?o.cur:null;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.c||'#226148'}" stop-opacity=".35"/><stop offset="1" stop-color="${o.c||'#226148'}" stop-opacity="0"/></linearGradient></defs><path d="${d} L${w} ${h} L0 ${h}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${o.c||'#226148'}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>${cur!=null?`<line x1="${cur*w}" x2="${cur*w}" y1="0" y2="${h}" stroke="#17402C" stroke-dasharray="2 3"/><circle cx="${cur*w}" cy="${Y(prof[Math.round(cur*(prof.length-1))])}" r="4.5" fill="#fff" stroke="#17402C" stroke-width="2"/>`:''}</svg>`;
}

/* Avatars : monogramme sur dégradé organique */
const AVP=[['#CFE5D3','#5B7F55'],['#DCE7EE','#3F6F8A'],['#F3E2CF','#A0663C'],['#E8E2F0','#6B5A8C'],['#F4E6C6','#8F671E'],['#D6E9E3','#2E7A63']];
function avatar(name,seed){const k='a'+name+seed;if(cache.has(k))return cache.get(k);
  const p=AVP[(seed??name.length)%AVP.length],ini=name.split(/\s+/).map(s=>s[0]).join('').slice(0,2).toUpperCase();
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><radialGradient id="g" cx=".3" cy=".25" r="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></radialGradient></defs><rect width="80" height="80" fill="url(#g)"/><path d="M0 62 Q20 48 36 58 T80 54 V80 H0Z" fill="${p[1]}" opacity=".35"/><text x="40" y="47" text-anchor="middle" font-family="-apple-system,Inter,sans-serif" font-weight="700" font-size="26" fill="#fff">${ini}</text></svg>`;
  const u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);cache.set(k,u);return u}

window.Art={rng,makeNoise,scene,terrain,terrainURL,trail,profileSVG,avatar,PAL};
})();
