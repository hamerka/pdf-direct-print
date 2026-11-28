import {loadPdfJs} from './platform';
import type {App} from './platform';
import type {PDFView,PDFFile,VisiblePart,PDFDocument,PermissionFlags,PDFSession,PDFTask,LoadedPDF} from './types';
export function currentPageOf(view?:PDFView):number|null {
  if(!view) return null;
  // Prefer the PDF.js viewer's physical page index, not a custom PDF page label.
  const child=view.viewer?.child || view.viewer?.pdfViewerChild;
  const candidates=[child?.pdfViewer?.currentPageNumber, child?.pdfViewer?.pdfViewer?.currentPageNumber, view.viewer?.pdfViewer?.currentPageNumber];
  for(const n of candidates) if(typeof n==='number'&&Number.isInteger(n)&&n>0) return n;
  const root=view.containerEl;
  const box=root?.querySelector('.pdf-viewer-container, .pdf-container');
  if(box) {
    const b=box.getBoundingClientRect(); let best=null, area=0;
    for(const el of box.querySelectorAll<HTMLElement>('.page[data-page-number]')) {
      const r=el.getBoundingClientRect();
      const a=Math.max(0,Math.min(r.right,b.right)-Math.max(r.left,b.left))*Math.max(0,Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top));
      const n=Number(el.dataset.pageNumber);
      if(a>area&&typeof n==='number'&&Number.isInteger(n)&&n>0){area=a;best=n;}
    }
    if(best!==null) return best;
  }
  try {const n=view.getState?.()?.page;if(typeof n==='number'&&Number.isInteger(n)&&n>0)return n;}catch(_){}
  return null;
}
export function visiblePartOf(view:PDFView|undefined,n:number|null):VisiblePart|null {
  if(!view||!n)return null;
  const root=view.containerEl,box=root?.querySelector('.pdf-viewer-container, .pdf-container');
  const page=box?.querySelector(`.page[data-page-number="${n}"]`);
  if(!page||!box)return null;
  const r=page.getBoundingClientRect(),b=box.getBoundingClientRect();
  const l=Math.max(r.left,b.left),t=Math.max(r.top,b.top),right=Math.min(r.right,b.right),bottom=Math.min(r.bottom,b.bottom);
  if(r.width<=0||r.height<=0||right-l<2||bottom-t<2)return null;
  return {x:(l-r.left)/r.width,y:(t-r.top)/r.height,w:(right-l)/r.width,h:(bottom-t)/r.height,ratio:r.width/r.height};
}
// PDF.js permission flags are stable across versions; older builds return an array.
export async function printLimitOf(pdf:PDFDocument,flags:PermissionFlags={}) {
  if(typeof pdf.getPermissions!=='function') throw Error('PDF.js nie udostępnia informacji o uprawnieniach drukowania.');
  const permissions=await pdf.getPermissions();
  if(permissions===null)return Infinity;
  const allowed=new Set(permissions);
  if(!allowed.has(flags.PRINT??4))throw Error('Dokument nie zezwala na drukowanie.');
  return allowed.has(flags.PRINT_HIGH_QUALITY??2048)?Infinity:150;
}
export function checkPrintQuality(limit:number|undefined,dpi:number){
  if(limit!==undefined&&dpi>limit)throw Error(`Dokument zezwala na drukowanie maksymalnie w ${limit} DPI.`);
}
// Borrow only the current document from the matching PDF view. Never read or cache its password.
export function viewerPDF(view:PDFView|undefined,file:PDFFile):PDFDocument|null{
  if(!view||!file||view.file!==file)return null;
  try{
    const child=view.viewer?.child||view.viewer?.pdfViewerChild;
    if(!child||child.unloaded||child.file!==file)return null;
    const viewer=child.pdfViewer;
    if(!viewer)return null;
    const pdf=viewer.pdfViewer?.pdfDocument||viewer.pdfDocument;
    if(!pdf||!Number.isSafeInteger(pdf.numPages)||pdf.numPages<1||typeof pdf.getPage!=='function'||typeof pdf.getPermissions!=='function')return null;
    const task=viewer.pdfLoadingTask;
    if(task?.destroyed||pdf.loadingTask?.destroyed)return null;
    if(task&&pdf.loadingTask&&task!==pdf.loadingTask)return null;
    return pdf;
  }catch(_){return null;}
}
export function checkBorrowedPDF(owner:PDFSession){
  const source=owner.borrowed;
  if(source&&(source.file.stat?.mtime!==source.mtime||viewerPDF(source.view,source.file)!==source.pdf))
    throw Error('Otwarty PDF został zamknięty lub zmieniony. Otwórz dokument ponownie i uruchom drukowanie.');
}
export async function destroyPDFTask(task?:PDFTask|null){if(task)try{await task.destroy();}catch(_){} }
export function releasePDF(owner:PDFSession){
  owner.cancelPDFLoad?.();
  const task=owner.task;owner.task=null;owner.borrowed=null;
  return destroyPDFTask(task);
}
export function detachPDF(owner:PDFSession):LoadedPDF{
  const result={pdf:owner.pdf,task:owner.task,printLimit:owner.printLimit,borrowed:owner.borrowed||null};
  owner.task=null;owner.pdf=null;owner.borrowed=null;
  return result;
}
export async function openPDF(app:App,file:PDFFile,owner:PDFSession,view?:PDFView):Promise<PDFDocument> {
  if(owner.cancelled||owner.closed)throw Error('Anulowano.');
  const existing=viewerPDF(view,file);
  if(existing&&view){
    // This task belongs to Obsidian, not to our modal or print job.
    owner.borrowed={view,file,pdf:existing,mtime:file.stat?.mtime};
    const cancelled=new Promise<never>((_,reject)=>{owner.cancelPDFLoad=(error=Error('Anulowano.'))=>reject(error);});
    try{
      owner.printLimit=await Promise.race([printLimitOf(existing),cancelled]);
      if(owner.closed||owner.cancelled)throw Error('Anulowano.');
      checkBorrowedPDF(owner);
      return existing;
    }catch(e){owner.borrowed=null;throw e;}
    finally{owner.cancelPDFLoad=null;}
  }
  // Fallback for a file that is not already open or a different Obsidian implementation.
  const lib=typeof loadPdfJs==='function'?await loadPdfJs():window.pdfjsLib;
  if(!lib||typeof lib.getDocument!=='function') throw Error('Nie można załadować PDF.js.');
  const bytes=await app.vault.readBinary(file);
  if(owner.cancelled||owner.closed) throw Error('Anulowano.');
  const task=lib.getDocument({data:new Uint8Array(bytes),isEvalSupported:false});
  owner.task=task;
  const cancelled=new Promise<never>((_,reject)=>{owner.cancelPDFLoad=(error=Error('Anulowano.'))=>reject(error);});
  task.onPassword=(updatePassword,reason)=>{
    if(owner.closed||owner.cancelled){owner.cancelPDFLoad?.();return;}
    try{
      if(typeof owner.requestPassword!=='function')throw Error('Dokument wymaga hasła.');
      owner.requestPassword(updatePassword,reason===(lib.PasswordResponses?.INCORRECT_PASSWORD??2));
    }catch(e){owner.cancelPDFLoad?.(e);}
  };
  try{
    const pdf=await Promise.race([task.promise,cancelled]);
    if(owner.closed||owner.cancelled)throw Error('Anulowano.');
    owner.printLimit=await Promise.race([printLimitOf(pdf,lib.PermissionFlag),cancelled]);
    if(owner.closed||owner.cancelled)throw Error('Anulowano.');
    return pdf;
  }catch(e){if(owner.task===task)await releasePDF(owner);throw e;}
  finally{task.onPassword=null;owner.cancelPDFLoad=null;}

}

