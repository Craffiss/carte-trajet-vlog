import maplibregl from 'maplibre-gl';
import {feature,mesh} from 'topojson-client';
import {RAD} from './trajet.js';
const geo=(t)=>feature(t,Object.values(t.objects)[0]);
const z=(...a)=>['interpolate',['linear'],['zoom'],...a];
let map,src;
const coucheVisite=(th,v)=>['case',['in',['get','a'],['literal',v]],th.visite,['match',['get','c'],...th.terres.flatMap((c,i)=>[i+1,c]),th.terres[0]]];
function style(d,th){
  if(!src){const c=Object.values(d.countries.objects)[0];
    src={pays:geo(d.countries),cote:mesh(d.countries,c,(a,b)=>a===b),front:mesh(d.countries,c,(a,b)=>a!==b),region:geo(d.admin1),lacs:geo(d.lakes),eau:geo(d.rivers),urbain:geo(d.urban),routes:geo(d.routes)};}
  const s=(data,tolerance=.45,maxzoom=6)=>({type:'geojson',data,maxzoom,tolerance,buffer:32});
  return{version:8,projection:{type:'globe'},transition:{duration:0,delay:0},sources:{sat:{type:'raster',tiles:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],tileSize:256,maxzoom:13},pays:s(src.pays),cote:s(src.cote),front:s(src.front),region:s(src.region,.8),lacs:s(src.lacs),eau:s(src.eau,.6),urbain:s(src.urbain,.8),routes:s(src.routes)},layers:[
    {id:'mer',type:'background',paint:{'background-color':th.mer}},
    {id:'sat',type:'raster',source:'sat',layout:{visibility:'none'},paint:{'raster-fade-duration':0,'raster-saturation':.28,'raster-brightness-min':.09,'raster-contrast':.1}},
    {id:'bord2',type:'line',source:'cote',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':th.bord,'line-opacity':.45,'line-width':z(1,8,4,30,8,80)}},
    {id:'bord1',type:'line',source:'cote',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':th.bord,'line-width':z(1,4,4,14,8,38)}},
    {id:'tranche',type:'fill',source:'pays',paint:{'fill-color':th.tranche,'fill-antialias':false,'fill-translate':z(1,['literal',[0,2]],4,['literal',[0,5]],8,['literal',[0,9]])}},
    {id:'pays',type:'fill',source:'pays',paint:{'fill-color':th.terres[0]}},
    {id:'urbain',type:'fill',source:'urbain',minzoom:4.5,paint:{'fill-color':th.ville,'fill-opacity':z(4.5,0,6,.75)}},
    {id:'region',type:'line',source:'region',minzoom:4,paint:{'line-color':th.region,'line-width':z(4,.6,8,2),'line-opacity':z(4,0,5.2,.9),'line-dasharray':[3,2]}},
    {id:'eau',type:'line',source:'eau',minzoom:3,filter:['<=',['get','z'],8],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':th.mer,'line-width':z(3,.6,8,4),'line-opacity':z(3,0,4.2,1)}},
    {id:'lacs',type:'fill',source:'lacs',paint:{'fill-color':th.mer}},
    {id:'routeB',type:'line',source:'routes',minzoom:4.8,layout:{'line-join':'round'},paint:{'line-color':th.routeB,'line-width':z(5,1.6,6.5,['match',['get','z'],0,4.2,3],9,['match',['get','z'],0,9,6.5]),'line-opacity':z(4.8,0,6,1)}},
    {id:'route',type:'line',source:'routes',minzoom:4.8,layout:{'line-join':'round'},paint:{'line-color':th.route,'line-width':z(5,.6,6.5,['match',['get','z'],0,2.4,1.4],9,['match',['get','z'],0,5.6,3.6]),'line-opacity':z(4.8,0,6,1)}},
    {id:'front',type:'line',source:'front',layout:{'line-join':'round'},paint:{'line-color':th.frontiere,'line-width':z(1,.7,4,2.2,8,5)}},
    {id:'cote',type:'line',source:'cote',layout:{'line-join':'round'},paint:{'line-color':th.cote,'line-width':z(1,.5,4,1.5,8,2.4)}},
  ]};
}
export const COTE=960;     // côté de référence du cadre, en pixels logiques
export async function creerCarte(el,d,th){
  map=new maplibregl.Map({container:el,style:style(d,th),interactive:false,attributionControl:false,fadeDuration:0,trackResize:false,maxPitch:60,pixelRatio:1,
    maxCanvasSize:[8192,8192],maxTileCacheSize:4000,maxTileCacheZoomLevels:12,renderWorldCopies:true,canvasContextAttributes:{antialias:true,preserveDrawingBuffer:true}});
  await new Promise((ok,ko)=>{map.once('load',ok);map.once('error',e=>ko(e.error));});
  return map;
}
export function habiller(th,visites){
  const p=(i,k,v)=>map.setPaintProperty(i,k,v),voir=(i,v)=>map.setLayoutProperty(i,'visibility',v?'visible':'none');
  voir('sat',th.sat);for(const i of['bord1','bord2','tranche','pays','urbain','eau','lacs','cote'])voir(i,!th.sat);
  for(const i of['route','routeB'])p(i,'line-opacity',z(4.8,0,6,th.sat?.55:1));p('region','line-opacity',z(4,0,5.2,th.sat?.35:.9));p('front','line-opacity',th.sat?.8:1);
  p('mer','background-color',th.mer);p('bord1','line-color',th.bord);p('bord2','line-color',th.bord);p('tranche','fill-color',th.tranche);
  p('pays','fill-color',coucheVisite(th,visites));p('urbain','fill-color',th.ville);p('route','line-color',th.route);p('routeB','line-color',th.routeB);p('region','line-color',th.region);p('eau','line-color',th.mer);p('lacs','fill-color',th.mer);p('front','line-color',th.frontiere);p('cote','line-color',th.cote);
}
export const zoomPour=(w,lat,H=1)=>Math.max(.3,Math.log2(COTE/w*2*Math.PI*Math.cos(lat*RAD)/512));
export function paysDe(p){
  const dans=(r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if(a[1]>p[1]!==b[1]>p[1]&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
  let proche=null,dm=.15;
  for(const f of src.pays.features){const g=f.geometry;if(!g)continue;for(const q of g.type==='Polygon'?[g.coordinates]:g.coordinates){if(dans(q[0])&&!q.slice(1).some(dans))return f.properties.a;
    for(const s of q[0]){const d=Math.hypot(s[0]-p[0],s[1]-p[1]);if(d<dm){dm=d;proche=f.properties.a;}}}}
  return proche;
}
