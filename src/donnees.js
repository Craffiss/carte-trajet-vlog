// Les données sont soit intégrées à la page (version fichier unique), soit à côté.
async function texte(nom){
  let flux; const el=document.getElementById('data-'+nom);
  if(el){const b=atob(el.textContent.trim()),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);flux=new Blob([u]).stream();}
  else{const r=await fetch('assets/'+nom+'.bin');if(!r.ok)throw new Error('Fichier '+nom+'.bin introuvable');flux=r.body;}
  return new Response(flux.pipeThrough(new DecompressionStream('gzip'))).text();
}
export const chargerCarte=async()=>JSON.parse(await texte('carte'));

import codeWorker from 'worker:./reseau.worker.js';
let w=null,n=0;const attente=new Map(),cache=new Map();
async function ouvrir(){
  const k=new Worker(URL.createObjectURL(new Blob([codeWorker],{type:'text/javascript'})));
  k.onmessage=e=>{attente.get(e.data.id)?.(e.data.r);attente.delete(e.data.id);};
  k.postMessage({texte:await texte('reseau')});return k;
}
export async function itineraire(nom,a,b){
  const c=nom+a+'/'+b; if(cache.has(c))return cache.get(c);
  w??=ouvrir(); const k=await w,id=++n;
  const r=await new Promise(ok=>{attente.set(id,ok);k.postMessage({id,nom,a,b});});
  cache.set(c,r);return r;
}
const net=s=>s.replace(/œ/gi,'oe').replace(/æ/gi,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\u0080-\uffff]+/g,' ').trim();
let index=null;
export function preparerRecherche(d){
  index=[...d.places.map(p=>({nom:p[0],ll:[p[1],p[2]],detail:d.iso[p[3]]||p[3],poids:p[4],c:net(p[0]),alt:p[5]?p[5].split('|').map(net):[]})),
    ...d.air.map(a=>({nom:a[0],ll:[a[2],a[3]],detail:a[1],poids:3e5,c:net(a[0]),alt:[net(a[1]),net(a[4])],air:1}))];
}
export function chercher(q){
  const s=net(q);if(s.length<2)return[];const r=[];
  for(const p of index){let n=0;
    if(p.c===s)n=p.air?3.5:4;else if(p.c.startsWith(s))n=2.5;else if(p.alt.some(a=>a===s))n=3.9;else if(p.alt.some(a=>a.startsWith(s)))n=2.3;else if(s.length>2&&(' '+p.c).includes(' '+s)||p.alt.some(a=>s.length>2&&(' '+a).includes(' '+s)))n=1.2;
    if(n)r.push([n+Math.log10(p.poids+10)*.32,p]);}
  return r.sort((a,b)=>b[0]-a[0]).slice(0,7).map(x=>x[1]);
}
export async function chercherEnLigne(q){
  const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=fr&q='+encodeURIComponent(q));
  return (await r.json()).map(p=>({nom:p.display_name.split(',')[0],ll:[+p.lon,+p.lat],detail:p.display_name.split(',').slice(1).join(',').trim()}));
}
