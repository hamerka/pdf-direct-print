import {Plugin,Notice,setIcon,fs,path,os} from './platform';
import {DEFAULTS,PAPERS,SUPPORTED_DPI} from './settings';
import {isPDF} from './pages';
import {currentPageOf,visiblePartOf,destroyPDFTask,checkBorrowedPDF,openPDF,releasePDF,checkPrintQuality} from './pdf';
import {PrintOptions} from './modal';
import {getBrowserWindow,printSettings,verifyPrinter} from './printers';
import {makePlan} from './layout';
import {makeHTML} from './render';
import {writeSheetPNG,yieldToUI,rasterMetrics} from './png';
import {PreparationProgress,cancelPreparation,renderPercent} from './progress';
import type {PrintJob,PrintSettings,PDFFile,PDFView,LoadedPDF} from './types';
interface PrintButton extends HTMLButtonElement {_pdfPrintView?:PDFView;}
class PDFDirectPrint extends Plugin {
  declare buttons:Set<PrintButton>; declare job:PrintJob|null; declare optionsModal:PrintOptions|null;
  declare stopped:boolean; declare defaults:PrintSettings;

  async onload() {
    this.buttons = new Set(); this.job = null; this.optionsModal = null; this.stopped = false;
    this.defaults = {...DEFAULTS};
    try { const saved = await this.loadData(); if (saved) {
      if (Object.hasOwn(PAPERS,saved.paper)) this.defaults.paper=saved.paper;
      if (['auto','portrait','landscape'].includes(saved.orientation)) this.defaults.orientation=saved.orientation;
      if (SUPPORTED_DPI.includes(saved.dpi)) this.defaults.dpi=saved.dpi;
      if (typeof saved.deviceName==='string') this.defaults.deviceName=saved.deviceName;
      if(typeof saved.duplex==='boolean')this.defaults.duplex=saved.duplex;
      if(['longEdge','shortEdge'].includes(saved.edge))this.defaults.edge=saved.edge;
      if(typeof saved.margin==='number'&&saved.margin>=0&&saved.margin<=30)this.defaults.margin=saved.margin;
    }} catch (_) {}
    if (this.stopped) return;
    this.addCommand({id:'print-current-pdf',name:'Drukuj otwarty PDF',checkCallback:checking=>{
      const file=this.app.workspace.getActiveFile(); if (!isPDF(file)) return false;
      if (!checking) this.openOptions(file); return true;
    }});
    this.registerEvent(this.app.workspace.on('file-menu',(menu,file)=>{
      if (isPDF(file)) menu.addItem(item=>item.setTitle('Drukuj PDF').setIcon('printer').onClick(()=>this.openOptions(file)));
    }));
    this.registerEvent(this.app.workspace.on('layout-change',()=>this.refresh()));
    this.registerEvent(this.app.workspace.on('active-leaf-change',()=>this.refresh()));
    this.registerEvent(this.app.workspace.on('file-open',()=>this.refresh()));
    this.app.workspace.onLayoutReady(()=>{if (!this.stopped) this.refresh();});
    this.registerInterval(window.setInterval(()=>this.refresh(),1000));
  }
  refresh() {
    if (this.stopped) return;
    const current = new Set<PrintButton>();
    for (const leaf of this.app.workspace.getLeavesOfType('pdf')) {
      const view=leaf.view, root=view && view.containerEl;
      if (!root || !isPDF(view.file)) continue;
      const target=root.querySelector('.pdf-toolbar-right') || root.querySelector('.pdf-toolbar') || root.querySelector('.view-actions');
      if (!target) continue;
      let button = [...this.buttons].find(b=>b._pdfPrintView===view);
      if (!button) {
        button=root.ownerDocument.createElement('button') as PrintButton; button.type='button';
        button.className='clickable-icon pdf-direct-print-button'; button.title='Drukuj PDF'; button.setAttribute('aria-label','Drukuj PDF');
        setIcon(button,'printer'); button._pdfPrintView=view;
        button.onclick=e=>{e.preventDefault();e.stopPropagation(); if (isPDF(view.file)) this.openOptions(view.file,view);};
        this.buttons.add(button);
      }
      if (button.parentElement!==target) target.appendChild(button);
      current.add(button);
    }
    for (const button of this.buttons) if(!current.has(button)){button.remove();this.buttons.delete(button);}
  }
  openOptions(file:PDFFile,view?:PDFView) {
    if (this.stopped) return;
    if (this.job || this.optionsModal) {new Notice('Drukowanie PDF jest już w toku.');return;}
    view=view||this.app.workspace.getLeavesOfType('pdf').find(l=>l.view?.file?.path===file.path&&l===this.app.workspace.activeLeaf)?.view||this.app.workspace.getLeavesOfType('pdf').find(l=>l.view?.file?.path===file.path)?.view;
    this.optionsModal=new PrintOptions(this.app,file,this.defaults,currentPageOf(view),visiblePartOf(view,currentPageOf(view)),(opts,loaded)=>{void this.print(file,opts,loaded);},()=>{this.optionsModal=null;},view);
    this.optionsModal.open();
  }
  async print(file:PDFFile,opts:PrintSettings,loaded?:LoadedPDF){
    if(this.job||this.stopped){await destroyPDFTask(loaded?.task);return;}
    const job:PrintJob={cancelled:false,submitted:false,win:null,task:loaded?.task||null,borrowed:loaded?.borrowed||null,render:null,dir:null,progress:null};this.job=job;
    const check=()=>{if(job.cancelled||this.stopped)throw Error('Anulowano.');checkBorrowedPDF(job);};
    const started=Date.now(),metrics=rasterMetrics();
    try{
      job.progress=new PreparationProgress(this.app,file.name,()=>{cancelPreparation(job);});job.progress.open();
      await yieldToUI();check();
      const BrowserWindow=getBrowserWindow();
      this.defaults={...this.defaults,paper:opts.paper,orientation:opts.orientation,dpi:opts.dpi,duplex:opts.duplex,edge:opts.edge,margin:opts.margin};
      try{await this.saveData(this.defaults);}catch(_){}check();
      job.progress.update('Odczytywanie dokumentu…');
      const pdf=loaded?.pdf||await openPDF(this.app,file,job);check();
      checkPrintQuality(loaded?.printLimit??job.printLimit,opts.dpi);
      job.progress.update('Obliczanie układu stron…');
      const plan=await makePlan(pdf,opts,new Map(),check,yieldToUI);check();
      job.dir=await fs.mkdtemp(path.join(os.tmpdir(),'obsidian-pdf-print-'));check();
      const layoutMs=Date.now()-started,rasterStart=Date.now();
      for(let i=0;i<plan.sheets.length;i++){
        check();const message=`Przygotowywanie strony wydruku ${i+1} z ${plan.sheets.length}…`;
        job.progress.update(message,renderPercent(i,plan.sheets.length));await yieldToUI();check();
        await writeSheetPNG(path.join(job.dir,`page-${i+1}.png`),pdf,plan,i,opts,job,check,
          fraction=>job.progress?.update(message,renderPercent(i,plan.sheets.length,fraction)),metrics);
        check();
      }
      const rasterMs=Date.now()-rasterStart,finalStart=Date.now();
      // No further PDF.js operations are needed; release an owned session before
      // Chromium begins decoding page images. Never destroy a borrowed session.
      await releasePDF(job);if(loaded){loaded.pdf=null;loaded.task=null;loaded.borrowed=null;}check();
      job.progress.update('Przygotowywanie dokumentu dla drukarki…',100);await yieldToUI();check();
      const html=path.join(job.dir,'print.html');await fs.writeFile(html,makeHTML(file.name,plan),'utf8');check();
      const win=new BrowserWindow({width:900,height:750,show:false,autoHideMenuBar:true,title:'PDF Direct Print',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});job.win=win;
      await win.loadFile(html);check();await win.webContents.executeJavaScript(`Promise.all(Array.from(document.images,img=>new Promise((resolve,reject)=>{const ready=()=>img.naturalWidth>0?resolve(true):reject(new Error('Nie udało się wczytać obrazu wydruku.'));if(img.complete)ready();else{img.addEventListener('load',ready,{once:true});img.addEventListener('error',()=>reject(new Error('Nie udało się wczytać obrazu wydruku.')),{once:true});}}))).then(()=>true)`);check();
      const settings=printSettings(opts,plan);await verifyPrinter(win.webContents,settings.deviceName);check();
      const handoffMs=Date.now()-finalStart;
      console.info('PDF Direct Print 0.4.3 — przygotowanie (ms)', {sheets:plan.sheets.length,dpi:opts.dpi,layoutMs,rasterMs,pdfRenderMs:metrics.renderMs,pixelConversionMs:metrics.pixelsMs,pixelReadbackMs:metrics.readbackMs,rowEncodingMs:metrics.rowEncodingMs,readbackCalls:metrics.readbackCalls,handoffMs,totalMs:Date.now()-started});
      job.submitted=true;job.progress.finish();job.progress=null;
      if(!settings.silent){win.show();win.focus();}
      const printStart=Date.now();
      const result=await new Promise<{success:boolean;reason?:string}>((resolve,reject)=>{const closed=()=>resolve({success:false,reason:'cancelled'});win.once('closed',closed);try{win.webContents.print(settings,(success,reason)=>resolve({success,reason}));}catch(e){reject(e);}});check();
      console.info('PDF Direct Print 0.4.3 — odpowiedź systemu (ms)',{durationMs:Date.now()-printStart,success:result.success});
      if(result.success){
        if(settings.deviceName){
          this.defaults.deviceName=settings.deviceName;
          try{await this.saveData(this.defaults);}catch(e){console.warn('PDF Direct Print: nie udało się zapisać drukarki',e);if(!this.stopped)new Notice('Nie udało się zapamiętać drukarki na dysku.');}
        }
        if(!this.stopped)new Notice(settings.deviceName?`PDF Direct Print: wysłano zadanie do ${settings.deviceName}.`:'PDF Direct Print: wysłano zadanie drukowania.');
      }
      else if(/cancel/i.test(result.reason||''))new Notice('Drukowanie anulowane.');else throw Error(result.reason||'System nie potwierdził wydruku.');
    }catch(e){if(!job.cancelled&&!this.stopped){new Notice('PDF Direct Print: '+(e.name==='PasswordException'?'Nie udało się odblokować PDF.':e.message||String(e)),10000);console.error('PDF Direct Print:',e);}}
    finally{job.progress?.finish();job.progress=null;try{if(job.win&&!job.win.isDestroyed())job.win.destroy();}catch(_){}await releasePDF(job);if(job.dir)try{await fs.rm(job.dir,{recursive:true,force:true,maxRetries:4,retryDelay:150});}catch(e){console.warn('PDF Direct Print: nie udało się usunąć plików tymczasowych',e);}if(this.job===job)this.job=null;if(job.cancelled&&!this.stopped)new Notice('Przygotowywanie wydruku anulowane.');}
  }
  onunload(){this.stopped=true;if(this.optionsModal)this.optionsModal.close();for(const b of this.buttons||[])b.remove();this.buttons?.clear();const j=this.job;if(j){if(!j.submitted)cancelPreparation(j);else{j.cancelled=true;try{if(j.win&&!j.win.isDestroyed())j.win.destroy();}catch(_){}}j.progress?.finish();}}
}

export = PDFDirectPrint;
