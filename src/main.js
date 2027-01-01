import {chargerCarte,itineraire,preparerRecherche,chercher,chercherEnLigne} from './donnees.js';
import {creerCarte,habiller,paysDe} from './carte.js';
import {creerFilm,grandCercle} from './trajet.js';
import {creerImage} from './image.js';
import {THEMES} from './themes.js';
import {VEHICULES} from './dessin.js';
import {exporter} from './export.js';
import {creerSon} from './son.js';
const VERSION=__VERSION__, $=i=>document.getElementById(i), h=(t,p={},...e)=>{const n=Object.assign(document.createElement(t),p);n.append(...e);return n;};
const FORMATS={'16:9':[1280,720],'9:16':[720,1280],'1:1':[960,960]};
const DEFAUT={etapes:[{nom:'Nice',detail:'France',ll:[7.262,43.702]},{nom:'Paris',detail:'France',ll:[2.351,48.857],mode:'voiture'},{nom:'New York',detail:'États-Unis',ll:[-74.006,40.713],mode:'avion'}],
  v:32,theme:'prairie',coul:null,son:true,volume:.7,camera:'cinema',escales:true,zoomVille:170,zoomVol:.7,inclinaison:20,duree:12,taille:1,noms:true,decor:true,compteur:false,format:'16:9',def:1080,fps:25,projection:'globe'};
const CLE='carte-trajet-3';let E=structuredClone(DEFAUT);
try{const s=JSON.parse(localStorage.getItem(CLE));if(s?.etapes?.length>=2){if(!s.v&&s.theme==='recre')s.theme='prairie';E={...E,...s,v:32};}}catch{}
const garder=()=>{try{localStorage.setItem(CLE,JSON.stringify(E));}catch{}};
let map,image,film=null,t=0,joue=false,occupe=false,prechauffe=false,jeton=0;
const vue=$('vue'),ctx=vue.getContext('2d');
const reglages=()=>({...E,theme:THEMES[E.theme],coul:E.coul||THEMES[E.theme].trace});
const dire=(m,err)=>{$('etat').textContent=m||'';$('etat').classList.toggle('erreur',!!err);};
const souffler=()=>new Promise(r=>setTimeout(r,0));

function cadrer(){
  const[w,hh]=FORMATS[E.format],z=$('scene').getBoundingClientRect(),haut=innerWidth<=860?innerHeight*.46:z.height;
  const e=Math.max(.1,Math.min(z.width/w,haut/hh));$('cadre').style.cssText=`width:${w*e}px;height:${hh*e}px`;
  $('carte').style.cssText=`width:${w}px;height:${hh}px`;
  const k=Math.min(1.5,e*(devicePixelRatio||1));vue.width=Math.round(w*k);vue.height=Math.round(hh*k);
  if(map){map.setPixelRatio(vue.width/w+1e-6);map.resize();peindre();}
}
function peindre(c=ctx,k=vue.width/FORMATS[E.format][0]){
  if(!film||!map)return;const o=reglages(),f=film.a(t);image.camera(f,o);map.redraw();image.dessiner(c,film,f,o,k,map.getCanvas());
}
let neuf=true;                       // une donnée est arrivée depuis le dernier dessin
const px=new Uint8Array(4);
// Dessine et attend que la carte graphique ait VRAIMENT fini : sans ça les dessins s'empilent.
function dessinerCarte(){const d=performance.now();map.redraw();const g=map.getCanvas().getContext('webgl2')||map.getCanvas().getContext('webgl');g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return performance.now()-d;}
async function attendreTuiles(max=8000){
  const d=performance.now();neuf=false;let cout=dessinerCarte(),der=performance.now();
  while(!map.areTilesLoaded()){
    const n=performance.now();if(n-d>max)break;
    await new Promise(r=>setTimeout(r,4));
    if(n-der>(neuf?Math.max(50,cout*2):Math.max(400,cout*3))){neuf=false;cout=dessinerCarte();der=performance.now();}
  }
}
let attente=0;
function majCurseur(){$('temps').value=film?t/film.duree*1000:0;$('temps').style.setProperty('--p',film?t/film.duree*100+'%':'0%');$('chrono').textContent=`${t.toFixed(1)} s`;}
function aller(x){t=Math.max(0,Math.min(film.duree,x));majCurseur();cancelAnimationFrame(attente);attente=requestAnimationFrame(async()=>{if(occupe)return;peindre();await attendreTuiles(3000);if(!joue&&!occupe)peindre();});}

/* ---------- son ---------- */
let ac=null,piste=null,filmSon=null,tampon=null;
async function bandeSon(){if(filmSon!==film){const f=film;tampon=null;const b=await creerSon(f);if(f!==film)return bandeSon();tampon=b;filmSon=f;}return tampon;}
function couperSon(){try{piste?.stop();}catch{}piste=null;}
function jouerSon(b,x){couperSon();if(!b||!ac||x>=b.duration)return;const g=ac.createGain();g.gain.value=E.volume;g.connect(ac.destination);piste=ac.createBufferSource();piste.buffer=b;piste.connect(g);piste.g=g;piste.start(0,x);}
async function sonExport(){const b=await bandeSon(),o=new AudioBuffer({numberOfChannels:2,length:b.length,sampleRate:b.sampleRate});for(let c=0;c<2;c++){const a=b.getChannelData(c),d=o.getChannelData(c);for(let i=0;i<a.length;i++)d[i]=a[i]*E.volume;}return o;}
// Prépare toute la carte du trajet avant de lancer la lecture.
async function prechauffer(){
  if(prechauffe)return true;const j=jeton,o=reglages(),n=Math.round(20+film.troncons.length*22);
  for(let i=0;i<=n;i++){if(j!==jeton)return false;image.camera(film.a(film.duree*i/n),o);await attendreTuiles(4000);if(i%4===0){dire(`Préparation de la carte, ${Math.round(i/n*100)} %`);await souffler();}}
  dire('');prechauffe=true;return true;
}
async function lire(){
  if(joue){joue=false;etatLecture();return;}if(!film||occupe)return;
  if(E.son){ac??=new AudioContext();ac.resume();}   // pendant le clic, sinon l'iPhone refuse
  joue=true;etatLecture();if(t>=film.duree-.05)t=0;
  if(!await prechauffer()||!joue){joue=false;etatLecture();return;}
  const bs=E.son?await bandeSon().catch(e=>(console.error(e),null)):null;if(!joue)return;jouerSon(bs,t);
  let av=performance.now();
  (function tour(n){if(!joue)return;t+=Math.min(.1,Math.max(0,n-av)/1000);av=n;if(t>=film.duree){t=film.duree;joue=false;etatLecture();}peindre();majCurseur();if(joue)requestAnimationFrame(tour);})(av);
}
const etatLecture=()=>{if(!joue)couperSon();$('lire').textContent=joue?'Pause':'Lire';$('lire').setAttribute('aria-pressed',joue);};

const traces=new Map();
async function recalculer(){
  const j=++jeton;joue=false;etatLecture();prechauffe=false;garder();const et=E.etapes.filter(e=>e.ll);
  $('exporter').disabled=et.length<2;if(et.length<2){dire('Choisis au moins deux lieux.');return;}
  const avis=[],lignes=[];
  for(let i=1;i<et.length;i++){const a=et[i-1].ll,b=et[i].ll,m=et[i].mode||'avion',r=VEHICULES[m].reseau;let pts=null;
    if(r){const c=m+a+b;if(!traces.has(c)){dire('Calcul de l’itinéraire…');traces.set(c,await itineraire(r,a,b));if(j!==jeton)return;}pts=traces.get(c);if(!pts)avis.push(`${et[i-1].nom} et ${et[i].nom}`);}
    lignes.push({mode:m,pts:pts||grandCercle(a,b)});}
  dire(avis.length?`Pas de liaison trouvée entre ${avis.join(', ')} : tracé direct à la place.`:'');
  E.etapes.forEach(e=>{if(e.ll&&e.pays===undefined)e.pays=paysDe(e.ll);});
  film=creerFilm(et,lignes,reglages());habiller(THEMES[E.theme],et.map(e=>e.pays).filter(Boolean));
  $('bilan').textContent=`${Math.round(film.km).toLocaleString('fr-FR')} km`;
  film.troncons.forEach((s,i)=>{const n=document.querySelector(`[data-km="${E.etapes.indexOf(et[i+1])}"]`);if(n)n.textContent=Math.round(s.L*6371).toLocaleString('fr-FR')+' km';});
  aller(Math.min(t,film.duree));
}
// Réglages qui ne touchent pas aux itinéraires.
function refaire(){if(!film)return;const et=film.etapes,l=film.troncons.map(s=>({mode:s.mode,pts:s.pts})),p=t/film.duree;film=creerFilm(et,l,reglages());prechauffe=false;jeton++;joue=false;etatLecture();garder();aller(p*film.duree);}

/* ---------- interface ---------- */
function icone(m){const c=h('canvas',{width:88,height:64});const x=c.getContext('2d');x.translate(44,32);const s=m==='avion'?.98:m==='train'?1.3:1.25;x.scale(s,s);if(m==='train')x.translate(-2,0);x.lineJoin='round';VEHICULES[m].f(x,null,1);return c;}
function champ(e,i){
  const n=E.etapes.length,inp=h('input',{type:'text',value:e.nom||'',placeholder:i?'Ville ou code aéroport':'Ville de départ',autocomplete:'off',spellcheck:false});
  inp.setAttribute('role','combobox');inp.setAttribute('aria-expanded','false');inp.setAttribute('aria-label',i===0?'Départ':i===n-1?'Arrivée':'Étape '+i);
  const liste=h('ul',{className:'liste',hidden:true});liste.setAttribute('role','listbox');let r=[],sel=0;
  const fermer=()=>{liste.hidden=true;inp.setAttribute('aria-expanded','false');};
  const choisir=p=>{const m=e.mode;for(const k in e)delete e[k];Object.assign(e,{nom:p.air?p.nom:p.nom,detail:p.detail,ll:p.ll,mode:m});fermer();etapes();recalculer();};
  const montrer=()=>{liste.replaceChildren(...r.map((p,k)=>{const l=h('li',{className:k===sel?'actif':'',onpointerdown:v=>{v.preventDefault();choisir(p);}},h('b',{textContent:p.nom}),h('span',{textContent:p.detail||''}));l.setAttribute('role','option');l.setAttribute('aria-selected',k===sel);return l;}),
    h('li',{className:'ligne',textContent:'Chercher un village ou une adresse en ligne',onpointerdown:async v=>{v.preventDefault();v.currentTarget.textContent='Recherche…';try{r=await chercherEnLigne(inp.value);sel=0;montrer();if(!r.length)dire('Aucun lieu trouvé pour « '+inp.value+' ».',1);}catch{dire('La recherche en ligne ne répond pas. Essaie une ville proche.',1);}}}));
    liste.hidden=false;inp.setAttribute('aria-expanded','true');};
  inp.oninput=()=>{r=chercher(inp.value);sel=0;inp.value.trim().length>1?montrer():fermer();};
  inp.onfocus=()=>inp.select();inp.onblur=()=>{fermer();inp.value=e.nom||'';};
  inp.onkeydown=v=>{if(liste.hidden)return;if(v.key==='ArrowDown'||v.key==='ArrowUp'){v.preventDefault();sel=(sel+(v.key==='ArrowDown'?1:-1)+r.length)%(r.length||1);montrer();}else if(v.key==='Enter'&&r[sel]){v.preventDefault();choisir(r[sel]);}else if(v.key==='Escape')fermer();};
  const boite=h('div',{className:'lieu'},h('i'),inp,liste);
  if(i>0){const b=h('button',{type:'button',className:'mini',textContent:'↑',title:'Monter',onclick:()=>{const m=E.etapes.map(x=>x.mode);[E.etapes[i-1],E.etapes[i]]=[E.etapes[i],E.etapes[i-1]];E.etapes.forEach((x,k)=>x.mode=m[k]);etapes();recalculer();}});b.setAttribute('aria-label','Monter '+(e.nom||'cette étape'));boite.append(b);}
  if(n>2){const b=h('button',{type:'button',className:'mini',textContent:'×',title:'Retirer',onclick:()=>{E.etapes.splice(i,1);etapes();recalculer();}});b.setAttribute('aria-label','Retirer '+(e.nom||'cette étape'));boite.append(b);}
  return boite;
}
function etapes(){
  const l=[];E.etapes.forEach((e,i)=>{if(i){e.mode??='avion';const g=h('div',{className:'modes'});g.setAttribute('role','radiogroup');g.setAttribute('aria-label','Transport');
      for(const m in VEHICULES){const b=h('button',{type:'button',title:VEHICULES[m].nom,onclick:()=>{e.mode=m;etapes();recalculer();}},icone(m));b.setAttribute('role','radio');b.setAttribute('aria-checked',e.mode===m);b.setAttribute('aria-label',VEHICULES[m].nom);g.append(b);}
      const k=h('span',{className:'km'});k.dataset.km=i;l.push(h('div',{className:'troncon'},g,k));}
    l.push(champ(e,i));});$('etapes').replaceChildren(...l);
}
function choix(id,cle,opts,fait){const g=$(id);g.setAttribute('role','radiogroup');const maj=()=>g.replaceChildren(...opts.map(([v,n,el])=>{const b=h('button',{type:'button',onclick:()=>{E[cle]=v;maj();fait();}},el?el():'',n);b.setAttribute('role','radio');b.setAttribute('aria-checked',E[cle]===v);return b;}));maj();return maj;}
function curseur(id,cle,txt,fait=refaire){const i=$(id),o=$(id+'-v'),m=()=>{i.value=E[cle];o.textContent=txt(E[cle]);i.style.setProperty('--p',(E[cle]-i.min)/(i.max-i.min)*100+'%');};i.oninput=()=>{E[cle]=+i.value;m();fait();};m();return m;}
function bascule(id,cle,fait=refaire){const i=$(id),m=()=>i.checked=E[cle];i.onchange=()=>{E[cle]=i.checked;fait();};m();return m;}
function monter(){
  const style=()=>{prechauffe=false;const o=$('coul');o.value=E.coul||THEMES[E.theme].trace;habiller(THEMES[E.theme],film?film.etapes.map(e=>e.pays).filter(Boolean):[]);garder();if(film)aller(t);};
  choix('themes','theme',Object.entries(THEMES).map(([k,v])=>[k,v.nom,()=>{const s=h('span',{className:'pastille'});s.style.background=`linear-gradient(135deg,${v.sat?'#1d4467':v.mer} 50%,${v.terres[0]} 50%)`;return s;}]),()=>{E.coul=null;style();});
  $('coul').oninput=e=>{E.coul=e.target.value;style();};$('coul').value=E.coul||THEMES[E.theme].trace;
  const cam=()=>{$('bloc-escales').hidden=$('bloc-ville').hidden=E.camera!=='cinema';$('bloc-vol').hidden=E.camera==='ensemble';};
  choix('camera','camera',[['cinema','Cinéma'],['suivi','Poursuite'],['ensemble','Vue d’ensemble']],()=>{cam();refaire();});cam();
  choix('projection','projection',[['globe','Globe'],['mercator','Carte plate']],()=>{map.setProjection({type:E.projection});refaire();});
  choix('format','format',[['16:9','16:9'],['9:16','9:16'],['1:1','1:1']],()=>{garder();prechauffe=false;cadrer();if(film)aller(t);});
  choix('def','def',[[720,'720p'],[1080,'1080p'],[2160,'4K']],garder);choix('fps','fps',[[25,'25'],[30,'30'],[50,'50'],[60,'60']],garder);
  curseur('zoomVille','zoomVille',v=>v+' km');curseur('zoomVol','zoomVol',v=>v<=.45?'serré':v<.95?'moyen':'large');curseur('inclinaison','inclinaison',v=>v+'°');curseur('duree','duree',v=>v+' s');curseur('taille','taille',v=>Math.round(v*100)+' %');
  const vol=()=>{$('bloc-volume').hidden=!E.son;};bascule('son','son',()=>{vol();garder();if(!E.son)couperSon();});vol();curseur('volume','volume',v=>Math.round(v*100)+' %',()=>{garder();if(piste)piste.g.gain.value=E.volume;});bascule('escales','escales');bascule('noms','noms');bascule('decor','decor');bascule('compteur','compteur');
  $('ajouter').onclick=()=>{E.etapes.push({nom:'',mode:'avion'});etapes();$('etapes').querySelector('.lieu:last-child input').focus();};
  $('lire').onclick=lire;$('temps').oninput=e=>{if(!film)return;joue=false;etatLecture();aller(e.target.value/1000*film.duree);};
  addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|BUTTON/.test(e.target.tagName)){e.preventDefault();lire();}});
  addEventListener('resize',()=>{if(!occupe)cadrer();});$('exporter').onclick=sortir;etapes();
}
let arret=false;
async function sortir(){
  if(occupe){arret=true;return;}if(!film)return;
  joue=false;etatLecture();occupe=true;arret=false;document.body.classList.add('calcul');$('reglages').inert=true;$('lecture').inert=true;const garde=t,[w,hh]=FORMATS[E.format],k=E.def/Math.min(w,hh),b=$('exporter');
  try{
    const larg=Math.round(w*k),haut=Math.round(hh*k);map.setPixelRatio(k+1e-6);map.resize();b.textContent='Annuler';$('partager').hidden=true;const son=E.son?await sonExport().catch(e=>(console.error(e),null)):null;
    const r=await exporter({larg,haut,fps:E.fps,duree:film.duree,son,stop:()=>arret,
      rendre:async(x,c)=>{await souffler();t=x;const o=reglages(),f=film.a(t);image.camera(f,o);await attendreTuiles();image.dessiner(c,film,f,o,k,map.getCanvas());if(Math.round(x*E.fps)%8===0){ctx.drawImage(c.canvas,0,0,vue.width,vue.height);majCurseur();}},
      progres:(p,s)=>{b.style.setProperty('--p',p*100+'%');dire(`Création de la vidéo ${larg} × ${haut}, ${Math.round(p*100)} %${p>.04?`, encore ${s>90?Math.round(s/60)+' min':Math.ceil(s)+' s'}`:''}`);}});
    if(!r)dire('Export annulé.');else{const n=s=>s.normalize('NFD').replace(/[^\w ]/g,'').trim().replace(/ +/g,'-').toLowerCase(),nom=`trajet-${n(film.etapes[0].nom)}-${n(film.etapes.at(-1).nom)}-${E.def===2160?'4k':E.def+'p'}.${r.ext}`,mo=`Vidéo prête, ${Math.max(1,Math.round(r.blob.size/1e6))} Mo`+(r.muet?', sans le son : ce navigateur ne sait pas l’ajouter.':'.');
      const fic=new File([r.blob],nom,{type:r.blob.type}),mobile=matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[fic]});
      if(mobile){$('partager').hidden=false;$('partager').onclick=()=>navigator.share({files:[fic]}).catch(e=>{if(e.name!=='AbortError')dire(e.message,1);});dire(mo+' Touche « Enregistrer ou partager ».');}
      else{const a=h('a',{href:URL.createObjectURL(r.blob),download:nom});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);dire(mo+' Elle est dans tes téléchargements.');}}
  }catch(e){console.error(e);dire(e.message,1);}
  occupe=false;document.body.classList.remove('calcul');$('reglages').inert=false;$('lecture').inert=false;b.textContent='Exporter la vidéo';b.style.removeProperty('--p');t=garde;cadrer();aller(t);
}
(async()=>{
  $('version').textContent='v'+VERSION;
  try{
    const[w,hh]=FORMATS[E.format];$('carte').style.cssText=`width:${w}px;height:${hh}px`;
    const d=await chargerCarte();preparerRecherche(d);await document.fonts.load('600 20px "Fredoka Variable"','Aé').catch(()=>{});
    map=await creerCarte($('carte'),d,THEMES[E.theme]);map.on('data',()=>neuf=true);let hs=0;map.on('error',e=>{if(e.sourceId==='sat'&&hs++===3)dire('Les images satellite ne répondent pas. Vérifie ta connexion.',1);});if(E.projection!=='globe')map.setProjection({type:E.projection});
    image=creerImage(map,d);monter();cadrer();await recalculer();document.body.classList.add('pret');
  }catch(e){console.error(e);$('attente').textContent=/webgl/i.test(e.message)?'Ton navigateur bloque l’affichage 3D (WebGL). Active l’accélération matérielle puis recharge la page.':'La carte n’a pas pu se charger : '+e.message;}
})();
if(__TEST__)Object.assign(window,{T:{E,bandeSon,habiller:()=>habiller(THEMES[E.theme],[]),get film(){return film},get t(){return t},set t(x){t=x},peindre,attendreTuiles,recalculer,refaire,cadrer,etapes,prechauffer,chercher,map:()=>map,aller}});
