import {PAPERS,SUPPORTED_DPI} from './settings';
import {chosenPages,bounded} from './pages';
import type {PDFDocument,PrintSettings,Size,Rect,Placement,Sizing,PrintPlan,Sheet,Check} from './types';
export const MM_PER_PT=25.4/72;
const MAX_SIDES=2000;
const rect=(x:number,y:number,w:number,h:number):Rect=>({x,y,w,h});
export async function getSize(pdf:PDFDocument,n:number,cache:Map<number,Size>):Promise<Size> {
  if(!cache.has(n)) {
    const page=await pdf.getPage(n), v=page.getViewport({scale:1});
    if(!(v.width>0&&v.height>0&&Number.isFinite(v.width)&&Number.isFinite(v.height))) throw Error(`Nieprawidłowy rozmiar strony ${n}.`);
    cache.set(n,{w:v.width*MM_PER_PT,h:v.height*MM_PER_PT});
  }
  return cache.get(n)!;
}
export function gridShape(n:number,landscape:boolean):[number,number] {
  if(n===2) return landscape?[2,1]:[1,2];
  if(n===4) return [2,2];
  if(n===6) return landscape?[3,2]:[2,3];
  if(n===9) return [3,3];
  if(n===16) return [4,4];
  throw Error('Nieobsługiwana liczba stron na arkuszu.');
}
export function placement(page:number,size:Size,cell:Rect,mode:Sizing='fit',percent=100):Placement {
  const fit=Math.min(cell.w/size.w,cell.h/size.h);
  const scale=mode==='fit'?fit:mode==='shrink'?Math.min(1,fit):mode==='actual'?1:percent/100;
  const w=size.w*scale,h=size.h*scale;
  return {page, x:cell.x+(cell.w-w)/2,y:cell.y+(cell.h-h)/2,w,h,clip:cell,scale};
}
export async function makePlan(pdf:PDFDocument,opts:PrintSettings,cache:Map<number,Size>,check:Check=()=>{},yieldWork?:()=>Promise<void>):Promise<PrintPlan> {
  const pages=chosenPages(opts,pdf.numPages);
  if(!Object.hasOwn(PAPERS,opts.paper)) throw Error('Nieznany format papieru.');
  bounded(opts.margin,0,30,'Margines');
  bounded(opts.copies,1,99,'Liczba kopii',true);
  if(!SUPPORTED_DPI.includes(opts.dpi)) throw Error('Nieprawidłowa rozdzielczość.');
  if(opts.mode==='size'&&opts.sizing==='custom') bounded(opts.percent,10,500,'Skala');
  if(opts.mode==='poster') {bounded(opts.posterScale,10,500,'Skala plakatu');bounded(opts.overlap,0,30,'Zakładka');}
  const crop=opts.pageMode==='view'?opts.visiblePart:null;
  if(opts.pageMode==='view'&&!crop)throw Error('Nie można ustalić widocznego fragmentu.');
  let measured=0;
  const sizeFor=async (n:number)=>{check();if(yieldWork&&++measured%16===0){await yieldWork();check();}const size=await getSize(pdf,n,cache);check();if(!crop)return size;
    if(Math.abs(crop.ratio/(size.w/size.h)-1)>0.03)throw Error('Bieżący widok ma inną orientację niż PDF. Przywróć oryginalny obrót strony.');
    return {w:size.w*crop.w,h:size.h*crop.h};};
  const first=await sizeFor(pages[0]);check();
  const landscape=opts.mode==='booklet'||opts.orientation==='landscape'||(opts.orientation==='auto'&&first.w>first.h);
  const paper=PAPERS[opts.paper];const [width,height]=landscape?[paper[1],paper[0]]:paper;
  const area=rect(opts.margin,opts.margin,width-2*opts.margin,height-2*opts.margin);
  const sheets:Sheet[]=[];
  const push=(items:Placement[],label:string)=>{if(sheets.length>=MAX_SIDES) throw Error(`Limit ${MAX_SIDES} stron wydruku. Zmniejsz zakres lub skalę.`);sheets.push({items,label});};
  const fitInto=async(n:number|null,cell:Rect)=>{if(n===null)return null;const s=await sizeFor(n);check();return placement(n,s,cell);};
  if(opts.mode==='size') {
    for(const n of pages){const size=await sizeFor(n);check();push([placement(n,size,area,opts.sizing,opts.percent)],`Strona PDF ${n}`);}
  } else if(opts.mode==='multiple') {
    const [cols,rows]=gridShape(opts.nup,landscape), gap=2;
    const w=(area.w-gap*(cols-1))/cols,h=(area.h-gap*(rows-1))/rows;
    for(let i=0;i<pages.length;i+=opts.nup){const group=pages.slice(i,i+opts.nup),items=[];
      for(let j=0;j<group.length;j++){
        const c=opts.order==='column'?Math.floor(j/rows):opts.order==='reverseRow'?cols-1-j%cols:j%cols;
        const r=opts.order==='column'?j%rows:Math.floor(j/cols);
        items.push((await fitInto(group[j],rect(area.x+c*(w+gap),area.y+r*(h+gap),w,h)))!);
      }
      push(items,`Strony PDF: ${group.join(', ')}`);
    }
  } else if(opts.mode==='booklet') {
    const padded:(number|null)[]=pages.slice();while(padded.length%4)padded.push(null);
    const cells=[rect(area.x,area.y,area.w/2,area.h),rect(area.x+area.w/2,area.y,area.w/2,area.h)];
    for(let i=0;i<padded.length/4;i++){
      const pairs=[[padded[padded.length-1-2*i],padded[2*i]],[padded[2*i+1],padded[padded.length-2-2*i]]];
      for(let side=0;side<2;side++){
        const pair=opts.binding==='right'?pairs[side].slice().reverse():pairs[side];
        const items=[];for(let j=0;j<2;j++){const item=await fitInto(pair[j],cells[j]);if(item)items.push(item);}
        push(items,`Arkusz ${i+1}, ${side?'tył':'przód'}: ${pair.map(n=>n??'pusta').join(' | ')}`);
      }
    }
  } else if(opts.mode==='poster') {
    const scale=opts.posterScale/100, dx=area.w-opts.overlap,dy=area.h-opts.overlap;
    if(dx<=0||dy<=0)throw Error('Zakładka jest zbyt duża.');
    for(const n of pages){
      const size=await sizeFor(n);check();const w=size.w*scale,h=size.h*scale;
      const cols=Math.max(1,Math.ceil((w-opts.overlap)/dx-1e-9)),rows=Math.max(1,Math.ceil((h-opts.overlap)/dy-1e-9));
      if(cols*rows>MAX_SIDES-sheets.length)throw Error('Zbyt wiele arkuszy plakatu. Zmniejsz skalę.');
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
        const x=area.x-c*dx+(cols===1?Math.max(0,(area.w-w)/2):0),y=area.y-r*dy+(rows===1?Math.max(0,(area.h-h)/2):0);
        push([{page:n,x,y,w,h,clip:area,scale}],`PDF ${n} · kafel ${r*cols+c+1}/${rows*cols}`);
      }
    }
  } else throw Error('Nieznany tryb układu.');
  if(crop)for(const sheet of sheets)for(const p of sheet.items){
    const c=p.clip,l=Math.max(p.x,c.x),t=Math.max(p.y,c.y),r=Math.min(p.x+p.w,c.x+c.w),b=Math.min(p.y+p.h,c.y+c.h);
    p.clip=rect(l,t,Math.max(0,r-l),Math.max(0,b-t));p.w/=crop.w;p.h/=crop.h;p.x-=crop.x*p.w;p.y-=crop.y*p.h;
  }
  const duplex=opts.mode==='booklet' ?'shortEdge':opts.mode==='poster'||!opts.duplex?'simplex':opts.edge;
  return {width,height,pages,sheets,duplex,landscape};
}

