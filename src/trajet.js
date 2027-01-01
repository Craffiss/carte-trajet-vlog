import {interpolateZoom} from 'd3-interpolate';
export const RAD=Math.PI/180, TERRE=6371;
export const vec=([l,a])=>{const c=Math.cos(a*RAD);return[c*Math.cos(l*RAD),c*Math.sin(l*RAD),Math.sin(a*RAD)];};
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const angle=(p,q)=>{const a=vec(p),b=vec(q);return 2*Math.asin(Math.min(1,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/2));};
const ll=v=>[Math.atan2(v[1],v[0])/RAD,Math.atan2(v[2],Math.hypot(v[0],v[1]))/RAD];
const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function grandCercle(a,b){
  const A=vec(a),B=vec(b),d=angle(a,b),n=Math.max(2,Math.ceil(d/.004)),o=[];
  for(let i=0;i<=n;i++){const t=i/n,s=Math.sin(d)||1,u=Math.sin((1-t)*d)/s,v=Math.sin(t*d)/s;o.push(d<1e-6?a:ll([A[0]*u+B[0]*v,A[1]*u+B[1]*v,A[2]*u+B[2]*v]));}
  return o;
}
// Un tracé sait donner son point à n'importe quelle distance.
function trace(pts){
  const p=[pts[0].slice()],cum=[0];
  for(let i=1;i<pts.length;i++){let[x,y]=pts[i];const q=p[p.length-1];while(x-q[0]>180)x-=360;while(x-q[0]<-180)x+=360;const d=angle(q,[x,y]);if(d<1e-7)continue;p.push([x,y]);cum.push(cum[cum.length-1]+d);}
  if(p.length<2){p.push([p[0][0]+1e-4,p[0][1]]);cum.push(angle(p[0],p[1]));}
  const L=cum[cum.length-1];
  const idx=d=>{let a=1,b=cum.length-1;while(a<b){const m=(a+b)>>1;cum[m]<d?a=m+1:b=m;}return a;};
  const at=d=>{d=lim(d,0,L);const i=idx(d),k=(d-cum[i-1])/(cum[i]-cum[i-1]);return[p[i-1][0]+(p[i][0]-p[i-1][0])*k,p[i-1][1]+(p[i][1]-p[i-1][1])*k];};
  return{pts:p,cum,L,idx,at,v:p.map(vec)};
}
const doux=x=>x<.5?2*x*x:1-2*(1-x)*(1-x);
/* Construit tout le film : pour chaque instant, position du véhicule et de la
   caméra. La trajectoire de zoom est celle de van Wijk et Nuij : le plan s'élargit
   et se resserre à vitesse PERÇUE constante, et le véhicule avance au même rythme. */
export function creerFilm(etapes,traces,o){
  const km=k=>k/TERRE, troncons=traces.map((t,i)=>({...trace(t.pts),mode:t.mode,i}));
  const serre=km(o.zoomVille), W=L=>Math.max(serre,L*o.zoomVol);
  troncons.forEach((t,i)=>{
    const d=i===0||o.escales?serre:Math.max(serre,.45*Math.min(W(t.L),W(troncons[i-1].L)));
    const f=i===troncons.length-1||o.escales?serre:Math.max(serre,.45*Math.min(W(t.L),W(troncons[i+1].L)));
    const rho=Math.max(.45,Math.sqrt(2*o.zoomVol));
    const z=interpolateZoom.rho(rho)([0,0,d],[t.L,0,f]);
    t.vue=k=>{const r=z(k);return{d:lim(r[0],0,t.L),w:r[2]};};
    t.S=Math.max(.8,Math.abs(z.duration)/1000*rho/Math.SQRT2);
  });
  const tous=troncons.flatMap(t=>t.v),m=[0,1,2].map(i=>tous.reduce((s,v)=>s+v[i],0)),h=Math.hypot(...m)||1,mv=m.map(x=>x/h);
  // centre de la vue d'ensemble : milieu de l'emprise, pas moyenne des points
  const xs=troncons.flatMap(t=>t.pts.map(p=>{let x=p[0]-ll(mv)[0];return x-360*Math.round(x/360);})),ys=troncons.flatMap(t=>t.pts.map(p=>p[1]));
  const mi=a=>a.reduce((x,y)=>Math.min(x,y),1e9),ma=a=>a.reduce((x,y)=>Math.max(x,y),-1e9);
  const centre=[ll(mv)[0]+(mi(xs)+ma(xs))/2,(mi(ys)+ma(ys))/2],cv=vec(centre);
  const rayon=Math.acos(lim(mi(tous.map(v=>dot(v,cv))),-1,1)), large=Math.max(serre,rayon*2.9);
  const suivi=Math.max(serre,Math.max(...troncons.map(t=>t.L))*o.zoomVol*.45);

  const INTRO=.5,FIN=1,PAUSE=o.escales&&o.camera==='cinema'?.55:.1;
  const roule=Math.max(troncons.length*.6,o.duree-INTRO-FIN-PAUSE*(troncons.length-1));
  const poids=troncons.map(t=>o.camera==='cinema'?t.S:Math.sqrt(t.L)),som=poids.reduce((a,b)=>a+b);
  let T=INTRO; troncons.forEach((t,i)=>{t.t0=T;T+=roule*poids[i]/som;t.t1=T;T+=PAUSE;});
  const duree=T-PAUSE+FIN;

  function a(t){
    t=lim(t,0,duree);
    let s=troncons[0];for(const x of troncons)if(t>=x.t0-PAUSE/2)s=x;
    const k=doux(lim((t-s.t0)/(s.t1-s.t0)));
    let d,w; if(o.camera==='cinema'){const r=s.vue(k);d=k<=0?0:k>=1?s.L:r.d;w=r.w;}else{d=k*s.L;w=o.camera==='ensemble'?large:suivi;}
    const pos=s.at(d); let c=centre;
    if(o.camera!=='ensemble'){           // la caméra lisse les virages, le véhicule non
      let x=0,y=0,n=0;const f=w*.16;for(let i=-4;i<=4;i++){const p=s.at(d+f*i/4*Math.min(1,Math.min(d,s.L-d)/f));x+=p[0];y+=p[1];n++;}c=[x/n,y/n];}
    return{t,s,d,k,pos,centre:c,w,parcouru:troncons.slice(0,s.i).reduce((q,x)=>q+x.L,d)*TERRE};
  }
  const arrivees=etapes.map((e,i)=>i===0?-1:troncons[i-1].t1);
  return{troncons,duree,a,arrivees,etapes,km:troncons.reduce((q,x)=>q+x.L,0)*TERRE};
}
