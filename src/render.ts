import {MAX_CANVAS_SIDE,MAX_CANVAS_PIXELS,TILE_SIZE} from './settings';
import {MM_PER_PT} from './layout';
import type {PDFDocument,PrintPlan,PrintSettings,PDFSession,Check,Size,PDFPage} from './types';
// The same raster compositor is used for preview and final output. Rendering only
// the visible part of each placement also keeps poster tiles memory-bounded.
export function rasterDimensions(width:number,height:number,ppm:number):Size {
  if(![width,height,ppm].every(n=>Number.isFinite(n)&&n>0)) throw Error('Nieprawidłowy rozmiar obrazu.');
  const w=Math.max(1,Math.round(width*ppm)), h=Math.max(1,Math.round(height*ppm));
  if(w>MAX_CANVAS_SIDE||h>MAX_CANVAS_SIDE||w*h>MAX_CANVAS_PIXELS) throw Error('Obraz przekracza limit pamięci. Wybierz niższe DPI.');
  return {w,h};
}
export interface RenderBand { y:number; height:number; pages:Set<PDFPage>; }
export async function renderSheet(pdf:PDFDocument,plan:PrintPlan,index:number,opts:PrintSettings,pixelsPerMM:number,owner:PDFSession,check:Check=()=>{},band?:RenderBand):Promise<HTMLCanvasElement> {
  const sheet=plan.sheets[index], ppm=pixelsPerMM, borrowed=!!owner.borrowed;
  const {w,h}=rasterDimensions(plan.width,plan.height,ppm);
  const offset=band?.y??0, height=band?.height??h;
  if(!Number.isInteger(offset)||!Number.isInteger(height)||offset<0||height<1||offset+height>h)throw Error('Nieprawidłowy pas obrazu.');
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=height;
  const ctx=canvas.getContext('2d',band?{alpha:false,willReadFrequently:true}:{alpha:false});
  if(!ctx){canvas.width=0;canvas.height=0;throw Error('Brak kontekstu Canvas.');}
  try {
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    for(const p of sheet.items){
      check();
      const c=p.clip;
      const l=Math.max(p.x,c.x),t=Math.max(p.y,c.y),r=Math.min(p.x+p.w,c.x+c.w),b=Math.min(p.y+p.h,c.y+c.h);
      if(r<=l||b<=t)continue;
      const x0=Math.max(0,Math.floor(l*ppm)), y0=Math.max(offset,Math.floor(t*ppm));
      const x1=Math.min(w,Math.ceil(r*ppm)), y1=Math.min(offset+height,Math.ceil(b*ppm));
      if(x1<=x0||y1<=y0){
        if(band&&opts.mode==='multiple'&&opts.border){ctx.strokeStyle='#333';ctx.lineWidth=Math.max(1,0.18*ppm);ctx.strokeRect(l*ppm,t*ppm-offset,(r-l)*ppm,(b-t)*ppm);}
        continue;
      }
      const page=await pdf.getPage(p.page);band?.pages.add(page);
      try {
      check();const viewport=page.getViewport({scale:p.scale*MM_PER_PT*ppm});
      // Integer pixel tile origins prevent gaps and repeated resampling between tiles.
      // Low resolution retains the original one-canvas rendering path.
      const tiled=!!band||w*h>16000000;
      // A streamed band already bounds the canvas area. Render each intersecting
      // placement once, instead of re-running PDF.js for every horizontal tile.
      const stepX=band?x1-x0:tiled?TILE_SIZE:Math.max(1,x1-x0), stepY=band?y1-y0:tiled?TILE_SIZE:Math.max(1,y1-y0);
      ctx.save();
      try {
        ctx.beginPath();ctx.rect(c.x*ppm,c.y*ppm-offset,c.w*ppm,c.h*ppm);ctx.clip();
        if(tiled){ctx.beginPath();ctx.rect(l*ppm,t*ppm-offset,(r-l)*ppm,(b-t)*ppm);ctx.clip();}
        for(let y=y0;y<y1;y+=stepY)for(let x=x0;x<x1;x+=stepX){
          check();
          const tx=tiled?x:l*ppm, ty=tiled?y:t*ppm;
          const temp=document.createElement('canvas');
          temp.width=tiled?Math.min(stepX,x1-x):Math.max(1,Math.ceil((r-l)*ppm));
          temp.height=tiled?Math.min(stepY,y1-y):Math.max(1,Math.ceil((b-t)*ppm));
          try {
            const tc=temp.getContext('2d',{alpha:false});if(!tc)throw Error('Brak kontekstu Canvas.');
            owner.render=page.render({canvasContext:tc,canvas:temp,viewport,transform:[1,0,0,1,p.x*ppm-tx,p.y*ppm-ty],intent:'print',background:'#ffffff'});
            await owner.render.promise;owner.render=null;check();ctx.drawImage(temp,tx,ty-offset);
          } finally {owner.render=null;temp.width=0;temp.height=0;}
        }
      } finally {ctx.restore();}
      if(opts.mode==='multiple'&&opts.border){ctx.strokeStyle='#333';ctx.lineWidth=Math.max(1,0.18*ppm);ctx.strokeRect(l*ppm,t*ppm-offset,(r-l)*ppm,(b-t)*ppm);}
      } finally {if(!borrowed&&!band)try{page.cleanup();}catch(_){} }
    }
    if(!opts.color&&!band){for(let y=0;y<canvas.height;y+=256){check();const img=ctx.getImageData(0,y,canvas.width,Math.min(256,canvas.height-y)),d=img.data;for(let i=0;i<d.length;i+=4){const g=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);d[i]=d[i+1]=d[i+2]=g;}ctx.putImageData(img,0,y);}}
    return canvas;
  } catch(e){canvas.width=0;canvas.height=0;throw e;}
}
export function escapeHTML(s:string){return String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));}
export function makeHTML(name:string,plan:PrintPlan){
  const {width:w,height:h}=plan;
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'"><title>${escapeHTML(name)}</title><style>
@page{size:${w}mm ${h}mm;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:white}.sheet{width:${w-.3}mm;height:${h-.3}mm;overflow:hidden;break-inside:avoid;break-after:page;page-break-after:always}.sheet:last-child{break-after:auto;page-break-after:auto}.sheet img{display:block;width:100%;height:100%;object-fit:fill}@media screen{.sheet{display:none}body::before{content:"Dokument przygotowany do drukowania";display:block;padding:24px;font:16px sans-serif;color:#333}}
</style></head><body>${plan.sheets.map((s,i)=>`<section class="sheet"><img src="page-${i+1}.png" alt="${escapeHTML(s.label)}"></section>`).join('')}</body></html>`;
}
export function canvasPNG(canvas:HTMLCanvasElement):Promise<Uint8Array>{return new Promise<Uint8Array>((resolve,reject)=>canvas.toBlob(blob=>{if(!blob)return reject(Error('Nie można utworzyć obrazu strony.'));blob.arrayBuffer().then(b=>resolve(Buffer.from(b)),reject);},'image/png'));}

