import {Output,Mp4OutputFormat,WebMOutputFormat,BufferTarget,CanvasSource,getFirstEncodableVideoCodec} from 'mediabunny';
/* Export image par image : chaque image est calculée, attendue, puis encodée.
   La vitesse de l'ordinateur change la durée du calcul, jamais la fluidité. */
export async function exporter({larg,haut,fps,duree,rendre,progres,stop}){
  if(typeof VideoEncoder==='undefined')throw new Error("Ce navigateur ne sait pas créer de vidéo. Utilise Chrome, Edge, Safari ou Firefox à jour, sur une page en https ou un fichier local.");
  const debit=Math.round(larg*haut*fps*.28),opt={width:larg,height:haut,bitrate:debit};
  let codec=await getFirstEncodableVideoCodec(['avc','hevc'],opt),ext='mp4';
  if(!codec){codec=await getFirstEncodableVideoCodec(['vp9','av1','vp8'],opt);ext='webm';}
  if(!codec)throw new Error('Cette définition est trop grande pour ton appareil. Essaie en 1080p.');
  const toile=document.createElement('canvas');toile.width=larg;toile.height=haut;const c=toile.getContext('2d',{alpha:false});
  const cible=new BufferTarget(),sortie=new Output({format:ext==='mp4'?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat(),target:cible});
  const source=new CanvasSource(toile,{codec,bitrate:debit,keyFrameInterval:1});
  sortie.addVideoTrack(source,{frameRate:fps});await sortie.start();
  const n=Math.round(duree*fps),t0=performance.now();
  try{for(let i=0;i<n;i++){
    if(stop()){await sortie.cancel();return null;}
    await rendre(i/fps,c,larg);await source.add(i/fps,1/fps);
    const fait=(i+1)/n;progres(fait,(performance.now()-t0)/fait*(1-fait)/1000);
  }await sortie.finalize();}catch(e){if(sortie.state!=='canceled')await sortie.cancel().catch(()=>{});throw e;}
  return{blob:new Blob([cible.buffer],{type:ext==='mp4'?'video/mp4':'video/webm'}),ext,codec};
}
