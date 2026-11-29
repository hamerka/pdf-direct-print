import {renderSheet,rasterDimensions,canvasPNG} from './render';
import {fs} from './platform';
import type {PDFDocument,PDFPage,PrintPlan,PrintSettings,PDFSession,Check} from './types';

// The high-resolution path never allocates a full-sheet canvas or PNG buffer.
// Only one horizontal band is rendered at a time. Read back once per band,
// release its canvas, then encode scanlines in bounded batches with backpressure.
export const MAX_BAND_BYTES=32*1024*1024;
export const MAX_BAND_HEIGHT=2048;
// Bound the RGBA size of both the band and each temporary placement canvas.
export function bandHeight(width:number):number {
  if(!Number.isSafeInteger(width)||width<1||width*4>MAX_BAND_BYTES)throw Error('Nieprawidłowa szerokość pasa.');
  return Math.min(MAX_BAND_HEIGHT,Math.floor(MAX_BAND_BYTES/(width*4)));
}
export interface RasterMetrics {renderMs:number; pixelsMs:number; readbackMs:number; rowEncodingMs:number; readbackCalls:number;}
export const rasterMetrics=():RasterMetrics=>({renderMs:0,pixelsMs:0,readbackMs:0,rowEncodingMs:0,readbackCalls:0});
export const STREAM_THRESHOLD=16_000_000;
const ROW_BATCH=256;
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  let c=i;for(let j=0;j<8;j++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);return c>>>0;
});
const signature=Uint8Array.of(137,80,78,71,13,10,26,10);
export function pngChunk(type:string,data:Uint8Array):Uint8Array {
  const result=new Uint8Array(data.length+12),view=new DataView(result.buffer);
  view.setUint32(0,data.length);for(let i=0;i<4;i++)result[i+4]=type.charCodeAt(i);
  result.set(data,8);let crc=0xffffffff;
  for(let i=4;i<result.length-4;i++)crc=crcTable[(crc^result[i])&255]^(crc>>>8);
  view.setUint32(result.length-4,(crc^0xffffffff)>>>0);return result;
}
export function pngHeader(w:number,h:number,ppm:number,color=true):Uint8Array[] {
  const ihdr=new Uint8Array(13),v=new DataView(ihdr.buffer);v.setUint32(0,w);v.setUint32(4,h);
  ihdr[8]=8;ihdr[9]=color?6:0; // RGBA or grayscale, non-interlaced
  const phys=new Uint8Array(9),p=new DataView(phys.buffer);p.setUint32(0,Math.round(ppm*1000));p.setUint32(4,Math.round(ppm*1000));phys[8]=1;
  return [signature,pngChunk('IHDR',ihdr),pngChunk('pHYs',phys)];
}
// PNG None filter: use the native typed-array bulk copy for RGBA rows.
// Canvas has alpha:false, so color pixels are already opaque. For grayscale,
// keep the previous luminance formula but write one channel, not three.
export function encodeRows(rgba:Uint8ClampedArray,width:number,rows:number,color=true):Uint8Array {
  if(!Number.isSafeInteger(width)||width<1||!Number.isSafeInteger(rows)||rows<1||rgba.length!==width*rows*4)throw Error('Nieprawidłowe dane obrazu.');
  const sourceStride=width*4,stride=1+width*(color?4:1),out=new Uint8Array(stride*rows);
  if(color){
    for(let y=0;y<rows;y++)out.set(rgba.subarray(y*sourceStride,(y+1)*sourceStride),y*stride+1);
  }else{
    let i=0;
    for(let y=0;y<rows;y++){
      const end=(y+1)*stride;
      for(let j=y*stride+1;j<end;j++,i+=4)out[j]=Math.round(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2]);
    }
  }
  return out;
}
export const yieldToUI=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
export async function* sheetRows(pdf:PDFDocument,plan:PrintPlan,index:number,opts:PrintSettings,owner:PDFSession,check:Check,report:(fraction:number)=>void,metrics?:RasterMetrics):AsyncGenerator<Uint8Array> {
  const ppm=opts.dpi/25.4,{w,h}=rasterDimensions(plan.width,plan.height,ppm);
  const pages=new Set<PDFPage>(),borrowed=!!owner.borrowed,step=bandHeight(w);
  try{
    for(let y=0;y<h;y+=step){
      check();const height=Math.min(step,h-y);
      const start=Date.now();
      const canvas=await renderSheet(pdf,plan,index,opts,ppm,owner,check,{y,height,pages});
      if(metrics)metrics.renderMs+=Date.now()-start;
      let rgba:Uint8ClampedArray;
      try{
        check();
        const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});if(!ctx)throw Error('Brak kontekstu Canvas.');
        const start=Date.now();
        // One synchronous readback per band, not one per small batch. The
        // canvas and readback are each bounded by MAX_BAND_BYTES.
        rgba=ctx.getImageData(0,0,w,height).data;
        if(metrics){const elapsed=Date.now()-start;metrics.readbackMs+=elapsed;metrics.pixelsMs+=elapsed;metrics.readbackCalls++;}
      }finally{canvas.width=0;canvas.height=0;}
      for(let row=0;row<height;row+=ROW_BATCH){
        check();const count=Math.min(ROW_BATCH,height-row),start=Date.now();
        const bytes=encodeRows(rgba.subarray(row*w*4,(row+count)*w*4),w,count,opts.color);
        if(metrics){const elapsed=Date.now()-start;metrics.rowEncodingMs+=elapsed;metrics.pixelsMs+=elapsed;}
        yield bytes;
      }
      check();report((y+height)/h);await yieldToUI();
    }
  }finally{if(!borrowed)for(const page of pages)try{page.cleanup();}catch(_){}pages.clear();}
}
export async function writeSheetPNG(file:string,pdf:PDFDocument,plan:PrintPlan,index:number,opts:PrintSettings,owner:PDFSession,check:Check,report:(fraction:number)=>void,metrics?:RasterMetrics){
  const ppm=opts.dpi/25.4,{w,h}=rasterDimensions(plan.width,plan.height,ppm);
  check();
  if(w*h<=STREAM_THRESHOLD){
    const start=Date.now();const canvas=await renderSheet(pdf,plan,index,opts,ppm,owner,check);
    if(metrics)metrics.renderMs+=Date.now()-start;
    try{check();const bytes=await canvasPNG(canvas);check();await fs.writeFile(file,bytes);check();}finally{canvas.width=0;canvas.height=0;}
    report(1);return;
  }
  const {Readable}=require('stream');const {pipeline}=require('stream/promises');
  const {createDeflate}=require('zlib');const {createWriteStream}=require('fs');
  const rows=sheetRows(pdf,plan,index,opts,owner,check,report,metrics);
  try{
    await pipeline(Readable.from(rows,{objectMode:false,highWaterMark:64*1024}),createDeflate({level:1}),
      async function* (source:AsyncIterable<Uint8Array>){
        for(const part of pngHeader(w,h,ppm,opts.color)){check();yield part;}
        for await(const bytes of source){check();yield pngChunk('IDAT',bytes);}
        check();yield pngChunk('IEND',new Uint8Array(0));
      },createWriteStream(file,{flags:'wx'}));
    check();
  }finally{
    // In particular, do not clean up the PDF while a generator is still rendering.
    await rows.return(undefined);
  }
}
