import type {DPI,Paper,PrintSettings} from './types';
export const SUPPORTED_DPI: readonly DPI[] = [150, 200, 300, 600];
export const MAX_CANVAS_SIDE = 10000;
export const MAX_CANVAS_PIXELS = 72000000;
export const TILE_SIZE = 2048;
export const PAPERS: Record<Paper,[number,number]> = { A4: [210, 297], A3: [297, 420], Letter: [215.9, 279.4] };
export const DEFAULTS: PrintSettings = { engine:'auto', range: '', pageMode:'all', parity:'all', reverse:false, currentPage:null, paper:'A4', orientation:'auto', dpi:300, deviceName:'', copies:1, mode:'size', sizing:'shrink', percent:100, margin:7, duplex:false, edge:'longEdge', color:true, nup:2, order:'row', border:false, posterScale:100, overlap:5, binding:'left' };


// Legacy engine choice is deliberately not migrated: raster used to be the default.
export function savedEngine(saved:unknown):'auto'|'raster' {
  return typeof saved==='object'&&saved!==null&&(saved as {forceRaster?:unknown}).forceRaster===true?'raster':'auto';
}
