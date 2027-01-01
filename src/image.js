import {RAD,vec,dot,angle} from './trajet.js';
import {VEHICULES,ENCRE,poser,montagne,nuage} from './dessin.js';
import {zoomPour} from './carte.js';
const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),pente=(x,a,b)=>lim((x-a)/(b-a));
const police=(t,g=600)=>`${g} ${t}px "Fredoka Variable",sans-serif`;
// mention exigée par la licence CC BY 4.0 des images satellite
const CREDIT='EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)';
let nuages=null;
function semer(){let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;nuages=[];for(let i=0;i<420;i++){const p=[r()*360-180,Math.asin(r()*1.8-.9)/RAD];nuages.push({p,v:vec(p),s:.6+r()*.7});}}
/* Dessine UNE image complète à l'instant t. L'aperçu et l'export passent tous les
   deux par ici : ce que tu vois est exactement ce que tu exportes. */
export function creerImage(map,d){
  semer();
  const etiq=d.labels.map(l=>({n:l[0],p:[l[1],l[2]],v:vec([l[1],l[2]]),z:l[3],c:l[4]})),monts=d.mont.map(m=>({p:[m[0],m[1]],v:vec(m),h:m[2]}));
  let L=1280,H=720,z=1,cv,cosH,cosV,clng,incl=1;
  const proj=p=>{let x=p[0];while(x-clng>180)x-=360;while(x-clng<-180)x+=360;const q=map.project([x,p[1]]);return[q.x,q.y];};
  const vu=v=>{const k=dot(v,cv);return k>cosH&&k>cosV;};
  const bord=v=>cosH<-1?1:pente(dot(v,cv),cosH+.03,cosH+.22*(1-cosH)+.05);   // s'efface vers le bord du globe
  const dedans=(q,m)=>q[0]>-m&&q[1]>-m&&q[0]<L+m&&q[1]<H+m;

  function camera(f,o){
    const lat=lim(f.centre[1],-80,80);z=zoomPour(f.w,lat);
    map.jumpTo({center:[f.centre[0],lat],zoom:z,pitch:o.inclinaison*pente(z,2,4.5),bearing:0});
  }
  function preparer(f){
    L=map.getContainer().clientWidth;H=map.getContainer().clientHeight;
    const c=map.getCenter();clng=c.lng;cv=vec([c.lng,c.lat]);z=map.getZoom();incl=Math.cos(map.getPitch()*RAD);
    const r=512*2**z/(2*Math.PI*Math.cos(c.lat*RAD));
    cosH=map.getProjection()?.type==='globe'?r/(r+1.5*H)+.004:-2;
    cosV=Math.cos(Math.min(Math.PI,Math.hypot(L,H)/r*(incl<.99?1.5:.75)));return r;
  }
  function fond(c,th,r,o){
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,th.fond[0]);g.addColorStop(1,th.fond[1]);c.fillStyle=g;c.fillRect(0,0,L,H);
    if(o.projection!=='globe'||r>Math.hypot(L,H)*.9)return;
    let s=11;const a=()=>(s=(s*16807)%2147483647)/2147483647;c.fillStyle='#fff';
    for(let i=0;i<90;i++){const x=a()*L,y=a()*H,q=.8+a()*1.8;c.globalAlpha=.35+a()*.5;c.beginPath();c.arc(x,y,q,0,7);c.fill();}c.globalAlpha=1;
    const R=r*1.5*H/Math.sqrt((1.5*H+r)**2-r*r),h=c.createRadialGradient(L/2,H/2,R*.96,L/2,H/2,R*1.16);h.addColorStop(0,'rgba(255,255,255,.55)');h.addColorStop(.25,'rgba(200,235,255,.28)');h.addColorStop(1,'rgba(200,235,255,0)');c.fillStyle=h;c.fillRect(0,0,L,H);
  }
  // Morceaux visibles du tracé entre deux distances, en pixels écran.
  function bouts(s,d0,d1){
    const o=[];let run=null,cumul=0,av=null;
    const a=s.idx(d0),b=s.idx(d1);
    const pts=[[s.at(d0),null]];for(let i=a;i<b;i++)pts.push([s.pts[i],s.v[i]]);pts.push([s.at(d1),null]);
    for(const[p,v]of pts){const ok=vu(v||vec(p));if(!ok){run=null;av=null;continue;}
      const q=proj(p);if(av){const e=Math.hypot(q[0]-av[0],q[1]-av[1]);if(e<1&&p!==pts[pts.length-1][0])continue;cumul+=e;}
      if(!run){run={p:[],c:cumul};o.push(run);}run.p.push(q);av=q;}
    return o;
  }
  const ligne=(c,p)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));};
  function tracer(c,s,d1,coul,e){
    const t=VEHICULES[s.mode].trait;c.lineJoin=c.lineCap='round';
    for(const r of bouts(s,0,d1)){if(r.p.length<2)continue;
      c.setLineDash([]);ligne(c,r.p);c.strokeStyle='#fff';c.lineWidth=(t==='rail'?11:10)*e;c.stroke();c.strokeStyle=coul;
      if(t==='plein'){c.lineWidth=5.6*e;c.stroke();}
      else if(t==='tirets'){c.lineWidth=5*e;c.setLineDash([12*e,11*e]);c.lineDashOffset=-r.c%(23*e);c.stroke();}
      else if(t==='points'){c.lineWidth=6.5*e;c.setLineDash([.1,12*e]);c.lineDashOffset=-r.c%(12.1*e);c.stroke();}
      else{c.lineWidth=2.6*e;c.stroke();c.lineCap='butt';c.lineWidth=9*e;c.setLineDash([3*e,9*e]);c.lineDashOffset=-r.c%(12*e);c.stroke();c.lineCap='round';}
    }c.setLineDash([]);
  }
  // Point situé à `px` pixels derrière (ou devant) le véhicule, en suivant la route.
  function aPixels(s,d,px,w){const u=w/960*Math.abs(px),p=lim(d+Math.sign(px)*u,0,s.L);return p;}
  function cap(s,d,px,w){const a=aPixels(s,d,-px,w),b=aPixels(s,d,px,w),A=proj(s.at(a)),B=proj(s.at(b));return Math.atan2((B[1]-A[1])/incl,B[0]-A[0]);}
  function texte(c,n,x,y,t,th,g=600,a=1){c.font=police(t,g);c.globalAlpha=a;c.lineJoin='round';c.strokeStyle=th.halo;c.lineWidth=t*.28;c.strokeText(n,x,y);c.fillStyle=th.texte;c.fillText(n,x,y);c.globalAlpha=1;}
  function point(c,q,pop,o){
    if(pop<=0)return;const e=o.taille;c.save();c.translate(q[0],q[1]);c.scale(1,incl);c.beginPath();c.arc(0,0,11*e*pop,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=3*e;c.strokeStyle=ENCRE;c.stroke();c.beginPath();c.arc(0,0,5*e*pop,0,7);c.fillStyle=o.coul;c.fill();c.restore();
  }
  function bulle(c,nom,q,pop,o,pris){
    if(pop<=0)return;const e=o.taille,t=25*e;c.save();c.font=police(t,650);const w=c.measureText(nom).width+30*e,h=40*e;
    const x=Math.max(16+w/2,Math.min(L-16-w/2,q[0]))-q[0];
    const choc=y=>pris.some(b=>Math.abs(b[0]-q[0]-x)<(b[2]+w)/2+4&&Math.abs(b[1]-q[1]-y)<h+4);
    const y=!choc(-62*e)?-62*e:!choc(62*e)?62*e:-108*e,sg=y<0?1:-1;pris.push([q[0]+x,q[1]+y,w]);
    c.translate(q[0],q[1]+y);c.scale(pop,pop);
    const forme=()=>{c.beginPath();c.roundRect(x-w/2,-h/2,w,h,h/2);c.moveTo(-8*e,sg*(h/2-2));c.lineTo(0,sg*(h/2+11*e));c.lineTo(8*e,sg*(h/2-2));};
    c.save();c.translate(0,4*e);forme();c.fillStyle='rgba(34,48,92,.25)';c.fill();c.restore();forme();c.fillStyle='#fff';c.fill();
    c.fillStyle=ENCRE;c.textAlign='center';c.textBaseline='middle';c.fillText(nom,x,1.5*e);c.restore();
  }
  const ressort=x=>{x=lim(x);return x<=0?0:1+2.2*(x-1)**3+1.2*(x-1)**2;};

  function dessiner(c,film,f,o,k,carte){
    const th=o.theme;c.setTransform(k,0,0,k,0,0);c.globalAlpha=1;const r=preparer(f);
    fond(c,th,r,o);c.drawImage(carte,0,0,L,H);
    const caches=film.etapes.map(e=>vec(e.ll));
    if(o.decor&&!th.sat){const a=pente(z,2.6,3.6);if(a>0)for(const m of monts){if(!vu(m.v))continue;const q=proj(m.p);if(!dedans(q,40))continue;c.globalAlpha=a;montagne(c,q[0],q[1],(.55+m.h/7000)*(.8+.16*Math.min(6,z-2.6)),th);}c.globalAlpha=1;}
    film.troncons.forEach(s=>{if(s.i<f.s.i)tracer(c,s,s.L,o.coul,o.taille);});if(f.d>0)tracer(c,f.s,f.d,o.coul,o.taille);
    if(o.noms){c.textAlign='center';c.textBaseline='middle';
      for(const l of etiq){const a=pente(z,l.z,l.z+.35)*(l.c?1-pente(z,6.2,6.8):1)*(z<5?bord(l.v):1);if(a<=0||!vu(l.v))continue;if(!l.c&&caches.some(v=>dot(v,l.v)>1-3e-6))continue;const q=proj(l.p);if(!dedans(q,90))continue;
        if(l.c)texte(c,l.n,q[0],q[1],20+Math.min(8,Math.max(0,z-l.z)*3),th,600,a*.92);
        else{c.globalAlpha=a;c.beginPath();c.arc(q[0],q[1],3.2,0,7);c.fillStyle=th.texte;c.fill();c.lineWidth=1.8;c.strokeStyle=th.halo;c.stroke();texte(c,l.n,q[0],q[1]-13,15,th,500,a);}}}
    const bulles=[];film.etapes.forEach((e,i)=>{if(!vu(vec(e.ll)))return;const pop=i===0?ressort(f.t/.45):ressort((f.t-film.arrivees[i]+.12)/.45);const q=proj(e.ll);if(dedans(q,60)){point(c,q,pop,o);bulles.push([e.nom,q,pop]);}});
    // véhicule
    const s=f.s,V=VEHICULES[s.mode],e=1.5*o.taille,leve=s.mode==='avion'?Math.sin(Math.PI*lim(f.d/s.L))**.5*pente(-z,-9,-5):0;
    if(vu(vec(f.pos))){
      if(V.wagon)for(const n of[2,1]){const px=40*e*n,w=aPixels(s,f.d,-px,f.w);if(s.L*960/f.w<px*1.2||w<=0)continue;const q=proj(s.at(w));poser(c,V.wagon,q[0],q[1],cap(s,w,12,f.w),e,incl);}
      const q=proj(f.pos);poser(c,V.f,q[0],q[1],cap(s,f.d,s.mode==='avion'?6:16,f.w),e,incl,leve,f.t*11);
    }
    if(o.decor){const a=pente(z,2.4,3.2)*(1-pente(z,5,6))*.92;if(a>0){const cx=f.t*.25;for(const n of nuages){const p=[n.p[0]+cx,n.p[1]];if(!vu(n.v))continue;const q=proj(p);if(!dedans(q,120))continue;const loin=Math.hypot(q[0]-L/2,q[1]-H/2)/Math.hypot(L,H);const g=bord(n.v);if(g>0)nuage(c,q[0],q[1],n.s*Math.min(1.5,.35+.42*(z-2.4)),a*g*pente(loin,.16,.3));}}}
    if(th.sat){c.font=police(11,500);c.textAlign='right';c.textBaseline='alphabetic';c.lineJoin='round';c.globalAlpha=.8;c.lineWidth=2.5;c.strokeStyle='rgba(8,16,32,.7)';c.fillStyle='#fff';for(const f of['strokeText','fillText'])c[f](CREDIT,L-12,H-10);c.globalAlpha=1;}
    const pris=[];bulles.reverse().forEach(b=>bulle(c,...b,o,pris));
    if(o.compteur){const t=Math.round(f.parcouru).toLocaleString('fr-FR')+' km';c.font=police(30,650);const w=c.measureText(Math.round(film.km).toLocaleString('fr-FR')+' km').width+44;c.fillStyle='rgba(34,48,92,.25)';c.beginPath();c.roundRect(32,H-88+4,w,56,28);c.fill();c.fillStyle='#fff';c.beginPath();c.roundRect(32,H-88,w,56,28);c.fill();c.fillStyle=ENCRE;c.textAlign='center';c.textBaseline='middle';c.fillText(t,32+w/2,H-58);}
  }
  return{camera,dessiner};
}
