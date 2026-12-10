
'use strict';
// Fixed versions. The CDN supplies only executable assets and language dictionaries.
const fitOcrSrc='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/';
let fitOcrLoad;
function loadFitOcr(){
 if(window.Tesseract?.createWorker)return Promise.resolve(window.Tesseract);
 if(!fitOcrLoad)fitOcrLoad=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src=fitOcrSrc+'tesseract.min.js';
   tag.integrity='sha384-r1ru3tcf6FhnCFR4B7pIFG+BhFF9LlFtz/P1y4pblWn3AGs9y3lBx5SKLNf4+rED';
   tag.crossOrigin='anonymous';tag.referrerPolicy='no-referrer';
   const timer=setTimeout(()=>{tag.remove();reject(new Error('engine timeout'));},25000);
   tag.onload=()=>{clearTimeout(timer);window.Tesseract?.createWorker?resolve(window.Tesseract):reject(new Error('engine missing'));};
   tag.onerror=()=>{clearTimeout(timer);tag.remove();reject(new Error('engine unavailable'));};
   document.head.append(tag);
 }).catch(e=>{fitOcrLoad=undefined;throw e;});
 return fitOcrLoad;
}
async function fitOcrCanvas(image){
 await image.decode();
 const canvas=document.createElement('canvas'),sourceW=image.naturalWidth,sourceH=image.naturalHeight;
 if(!sourceW||!sourceH)throw new Error('empty image');
 const scale=Math.min(1.35,1700/sourceW,3400/sourceH);
 canvas.width=Math.max(1,Math.round(sourceW*scale));canvas.height=Math.max(1,Math.round(sourceH*scale));
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 if(!ctx)throw new Error('image decode unavailable');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
 const gray=ctx.getImageData(0,0,canvas.width,canvas.height);
 const px=gray.data;let dark=0;
 for(let y=.12;y<.91;y+=.1)for(const x of [.025,.05,.97]){
   const i=(Math.floor(y*canvas.height)*canvas.width+Math.floor(x*canvas.width))*4;
   if((px[i]+px[i+1]+px[i+2])/3<95)dark++;
 }
 const invert=dark>=13;
 for(let i=0;i<px.length;i+=4){
   const g=(px[i]*3+px[i+1]*5+px[i+2]*2)/10;
   const shade=invert?255-g:g;
   const v=Math.max(0,Math.min(255,(shade-110)*1.5+110));
   px[i]=px[i+1]=px[i+2]=v;
 }
 ctx.putImageData(gray,0,0);return canvas;
}
async function recognizeFitPhotos(images,progress){
 const api=await loadFitOcr();
 let worker,cancelled=false,timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{cancelled=true;reject(new Error('recognition timeout'));},75000)});
 const task=(async()=>{
   worker=await api.createWorker('ell+eng',1,{
     workerPath:fitOcrSrc+'worker.min.js',
     corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0/tesseract-core-lstm.wasm.js',
     langPath:'https://cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@4.1.0',
     gzip:false,
     cacheMethod:'write',
     logger:m=>{if(!cancelled&&m.status==='loading language traineddata')progress('Φορτώνουν τα ελληνικά για την πρώτη ανάγνωση…');}
   });
   if(cancelled){await worker.terminate();throw new Error('cancelled');}
   await worker.setParameters({tessedit_pageseg_mode:api.PSM.SPARSE_TEXT,preserve_interword_spaces:'1'});
   const results=[];
   for(let i=0;i<images.length;i++){
     if(cancelled)throw new Error('cancelled');
     progress('Διάβασμα εικόνας '+(i+1)+' από '+images.length+'…');
     const canvas=await fitOcrCanvas(images[i]);
     const result=await worker.recognize(canvas,{}, {blocks:true});
     results.push({text:result?.data?.text||'',lines:(result?.data?.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines)).map(l=>({text:l.text.trim(),b:l.bbox,c:Math.round(l.confidence)}))});
     canvas.width=canvas.height=1;
   }
   return results;
 })();
 try{return await Promise.race([task,timeout]);}
 finally{clearTimeout(timer);if(worker)try{await worker.terminate();}catch{}}
}
