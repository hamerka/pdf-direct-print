import type {Size} from './types';

// Keep the interactive preview independent of the print DPI. Limit both sides
// to 2048 pixels (at most 16 MiB of RGBA for its main canvas).
export const PREVIEW_MAX_SIDE=2048;
export function previewPixelsPerMM(width:number,height:number,availableWidth:number,availableHeight:number,dpr=1):number {
  if(![width,height].every(n=>Number.isFinite(n)&&n>0))throw Error('Nieprawidłowy rozmiar podglądu.');
  const usable=(n:number,fallback:number)=>Number.isFinite(n)&&n>0?n:fallback;
  const ratio=Math.min(2,Math.max(1,usable(dpr,1)));
  const fit=Math.min(usable(availableWidth,480)/width,usable(availableHeight,650)/height);
  return Math.min(fit*ratio,PREVIEW_MAX_SIDE/width,PREVIEW_MAX_SIDE/height);
}
export function previewNeedsResize(previous:Size|null,next:Size):boolean {
  if(!previous)return false;
  // Ignore small layout changes from rounded pixels and status text.
  return Math.abs(previous.w-next.w)>=16||Math.abs(previous.h-next.h)>=16;
}
