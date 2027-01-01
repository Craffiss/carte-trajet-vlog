// Tous les véhicules sont vus du dessus et regardent vers la droite : ils peuvent
// donc suivre la route dans n'importe quelle direction sans finir sur le toit.
export const ENCRE='#22305c';
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r);};
const plein=(c,f,e=2)=>{c.fillStyle=f;c.fill();if(e){c.lineWidth=e;c.strokeStyle=ENCRE;c.stroke();}};
const poly=(c,p)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();};
function avion(c,g){
  const aile=s=>poly(c,[[7,4*s],[-7,27*s],[-13,27*s],[-6,4*s]]),q=s=>poly(c,[[-19,3*s],[-26,11*s],[-30,11*s],[-26,2*s]]);
  const corps=()=>{c.beginPath();c.moveTo(29,0);c.bezierCurveTo(27,-5,20,-5.5,14,-5.5);c.lineTo(-18,-4.5);c.quadraticCurveTo(-30,-2.5,-31,0);c.quadraticCurveTo(-30,2.5,-18,4.5);c.lineTo(14,5.5);c.bezierCurveTo(20,5.5,27,5,29,0);c.closePath();};
  if(g){for(const s of[1,-1]){aile(s);g();q(s);g();}corps();g();return;}
  for(const s of[1,-1]){aile(s);plein(c,'#ff5d47');q(s);plein(c,'#ff5d47');rr(c,-1,s*13-2.5,9,5,2.5);plein(c,'#ffc93c',1.6);}
  corps();plein(c,'#fff');c.beginPath();c.moveTo(22,-3.4);c.quadraticCurveTo(25.5,0,22,3.4);c.lineTo(18.5,3.6);c.quadraticCurveTo(20.5,0,18.5,-3.6);c.closePath();plein(c,'#5cc4ee',1.4);
  poly(c,[[-20,-1.3],[-31,-1.3],[-31,1.3],[-20,1.3]]);plein(c,'#ff5d47',1.4);
}
function auto(c,g,van){
  const L=van?23:20,l=van?10.5:9.5;
  if(g){rr(c,-L,-l,2*L,2*l,6);g();return;}
  c.fillStyle=ENCRE;for(const x of[-L+6,L-14])for(const y of[-l-2,l-2]){rr(c,x,y,8,4,1.6);c.fill();}
  rr(c,-L,-l,2*L,2*l,van?5:7);plein(c,van?'#35b6a6':'#ff5d47');
  if(van){rr(c,-L+4,-l+3,27,2*l-6,3);plein(c,'#fff6e0',1.6);rr(c,-L+8,-4,8,8,2);plein(c,'#5cc4ee',1.4);rr(c,-L+20,-5,6,10,1.5);plein(c,'#ffc93c',1.4);}
  else{rr(c,-11,-l+2.6,19,2*l-5.2,4);plein(c,'#ff8471',1.6);}
  const p=van?12:7;poly(c,[[p,-l+3],[p+5,-l+2.2],[p+5,l-2.2],[p,l-3]]);plein(c,'#5cc4ee',1.6);
  if(!van){poly(c,[[-11,-l+3.4],[-14.5,-l+2.8],[-14.5,l-2.8],[-11,l-3.4]]);plein(c,'#5cc4ee',1.4);}
  c.fillStyle='#ffe38a';for(const y of[-l+2,l-5]){rr(c,L-3,y,2.6,3,1);c.fill();}
}
function wagon(c,g,tete){
  if(g){rr(c,-17,-7.5,tete?38:34,15,tete?[5,11,11,5]:4);g();return;}
  rr(c,-17,-7.5,tete?38:34,15,tete?[4,11,11,4]:4);plein(c,tete?'#3d6df2':'#fff');
  rr(c,-17,-2.6,tete?28:34,5.2,1);plein(c,tete?'#ffc93c':'#3d6df2',1.4);
  if(tete){poly(c,[[12,-5],[16,-3.6],[16,3.6],[12,5]]);plein(c,'#bfe9fb',1.4);}
}
function bateau(c,g){
  const q=()=>{c.beginPath();c.moveTo(29,0);c.bezierCurveTo(20,-10,8,-11,-20,-10);c.quadraticCurveTo(-25,0,-20,10);c.bezierCurveTo(8,11,20,10,29,0);c.closePath();};
  q();if(g){g();return;}plein(c,'#fff');c.save();c.scale(.78,.7);q();plein(c,'#e9b872',1.8);c.restore();
  rr(c,-13,-5,19,10,3);plein(c,'#fff',1.8);rr(c,1,-4,3.5,8,1);plein(c,'#5cc4ee',1.2);c.beginPath();c.arc(-6,0,3.3,0,7);plein(c,'#ff5d47',1.6);
}
function velo(c,g){
  if(g){rr(c,-20,-3,40,6,3);g();c.beginPath();c.ellipse(-1,0,8,10,0,0,7);g();return;}
  for(const x of[-20,8]){rr(c,x,-2,13,4,2);c.fillStyle=ENCRE;c.fill();}rr(c,-10,-1.5,21,3,1);plein(c,'#ffc93c',1.3);
  c.beginPath();c.moveTo(7,-9);c.lineTo(9,0);c.lineTo(7,9);c.lineWidth=2.6;c.strokeStyle=ENCRE;c.stroke();
  c.beginPath();c.ellipse(-3,0,6.5,9.5,0,0,7);plein(c,'#35b6a6');c.beginPath();c.arc(1,0,6,0,7);plein(c,'#ff5d47');c.beginPath();c.moveTo(-3.5,-2);c.lineTo(5,-2);c.moveTo(-3.5,2);c.lineTo(5,2);c.lineWidth=1.4;c.stroke();
}
function marche(c,g,ph=0){
  if(g){c.beginPath();c.ellipse(-2,0,12,12.5,0,0,7);g();return;}
  const p=Math.sin(ph)*5;for(const s of[1,-1]){rr(c,-4+p*s,s*5-2.6,10,5.2,2.6);plein(c,'#fff',1.6);}
  c.beginPath();c.ellipse(-1,0,6.5,12,0,0,7);plein(c,'#3d6df2');rr(c,-13,-7,10,14,3.5);plein(c,'#ff8a3c');rr(c,-11.5,-3.5,4,7,1.5);plein(c,'#ffc93c',1.3);
  c.beginPath();c.arc(1.5,0,6.6,0,7);plein(c,'#ffd9b0');c.beginPath();c.arc(.5,0,6.6,Math.PI*.42,Math.PI*1.58);c.closePath();plein(c,'#8a4b2d',1.8);
}
export const VEHICULES={
  avion:{nom:'Avion',f:avion,reseau:null,trait:'tirets'},
  train:{nom:'Train',f:(c,g)=>wagon(c,g,1),wagon:(c,g)=>wagon(c,g,0),reseau:'rail',trait:'rail'},
  voiture:{nom:'Voiture',f:(c,g)=>auto(c,g,0),reseau:'road',trait:'plein'},
  van:{nom:'Van',f:(c,g)=>auto(c,g,1),reseau:'road',trait:'plein'},
  bateau:{nom:'Bateau',f:bateau,reseau:'sea',trait:'tirets'},
  velo:{nom:'Vélo',f:velo,reseau:'road',trait:'plein'},
  marche:{nom:'À pied',f:marche,reseau:'road',trait:'points'},
};
export function poser(c,f,x,y,a,ech,incl,leve=0,ph=0){
  const base=(dx,dy,s)=>{c.translate(x+dx,y+dy);c.scale(1,incl);c.rotate(a);c.scale(s,s);c.lineJoin=c.lineCap='round';};
  c.save();base(2+leve*9,4+leve*22,ech*(1-leve*.12));c.globalAlpha=.24-.08*leve;f(c,()=>{c.fillStyle=ENCRE;c.fill();},ph);c.restore();
  c.save();base(0,0,ech*(1+leve*.22));f(c,()=>{c.lineWidth=8;c.strokeStyle='#fff';c.stroke();},ph);f(c,null,ph);c.restore();
}
export function montagne(c,x,y,s,th){
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';
  poly(c,[[-13,0],[-2,-17],[10,0]]);c.fillStyle=th.mont[0];c.fill();poly(c,[[-2,-17],[10,0],[1,0]]);c.fillStyle=th.mont[1];c.fill();
  poly(c,[[-6,-11],[-2,-17],[2.4,-10.6],[-.5,-8.6],[-2.6,-10.8]]);c.fillStyle='#fff';c.fill();c.restore();
}
export function nuage(c,x,y,s,al){
  c.save();c.translate(x,y);c.scale(s,s);const f=(dx,dy)=>{c.beginPath();for(const[a,b,r]of[[-22,2,11],[-8,-6,15],[10,-3,13],[24,3,9]]){c.moveTo(a+r+dx,b+dy);c.arc(a+dx,b+dy,r,0,7);}c.roundRect(-30+dx,2+dy,62,10,5);c.fill();};
  c.globalAlpha=al*.13;c.fillStyle=ENCRE;f(10,34);c.globalAlpha=al;c.fillStyle='#fff';f(0,0);c.restore();
}
