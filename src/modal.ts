import {Modal,Setting,Notice} from './platform';
import type {App,Dropdown,Toggle,Button} from './platform';
import {PAPERS,SUPPORTED_DPI} from './settings';
import {listSystemPrinters} from './printers';
import {openPDF,releasePDF,detachPDF,checkBorrowedPDF,checkPrintQuality} from './pdf';
import {makePlan} from './layout';
import {renderSheet} from './render';
import type {PDFFile,PDFView,PrintSettings,LoadedPDF,VisiblePart,Printer,Size,PrintPlan,PDFSession,PDFDocument,PDFTask,BorrowedPDF,RenderTask,LayoutMode} from './types';
type BooleanKey = {[K in keyof PrintSettings]-?:PrintSettings[K] extends boolean ? K : never}[keyof PrintSettings];
type NumberKey = {[K in keyof PrintSettings]-?:PrintSettings[K] extends number ? K : never}[keyof PrintSettings];
export class PrintOptions extends Modal implements PDFSession {
  declare file:PDFFile; declare sourceView:PDFView|undefined; declare options:PrintSettings;
  declare submit:(opts:PrintSettings,loaded:LoadedPDF)=>void; declare done:()=>void;
  declare closed:boolean; declare loading:boolean; declare refreshId:number; declare printers:Printer[];
  declare cache:Map<number,Size>; declare index:number; declare generation:number; declare busy:boolean;
  declare plan:PrintPlan|null; declare pending:boolean; declare mtime:number|undefined;
  declare pdf:PDFDocument|null; declare task?:PDFTask|null; declare borrowed?:BorrowedPDF|null;
  declare printLimit?:number; declare cancelPDFLoad?:((error?:unknown)=>void)|null; declare render?:RenderTask|null;
  declare printerDropdown:Dropdown; declare refreshButton:Button; declare printerStatus:HTMLDivElement;
  declare copiesInput:HTMLInputElement; declare missingPrinter:boolean; declare pageMode:Dropdown;
  declare rangeInput:HTMLInputElement; declare reverseToggle:Toggle; declare tabs:Map<LayoutMode,HTMLButtonElement>;
  declare modePanels:Record<LayoutMode,HTMLDivElement>; declare percentInput:HTMLInputElement;
  declare orientationDropdown:Dropdown; declare duplexToggle:Toggle; declare edgeDropdown:Dropdown; declare dpiDropdown:Dropdown;
  declare summary:HTMLDivElement; declare stage:HTMLDivElement; declare prev:HTMLButtonElement; declare slider:HTMLInputElement;
  declare next:HTMLButtonElement; declare counter:HTMLDivElement; declare detail:HTMLDivElement; declare error:HTMLDivElement;
  declare goButton:HTMLButtonElement; declare passwordInput:HTMLInputElement|null; declare timer:ReturnType<typeof setTimeout>;

  constructor(app:App,file:PDFFile,defaults:PrintSettings,currentPage:number|null,visiblePart:VisiblePart|null,submit:(opts:PrintSettings,loaded:LoadedPDF)=>void,done:()=>void,view?:PDFView){
    super(app);this.file=file;this.sourceView=view;this.options={...defaults,range:'',pageMode:'all',parity:'all',reverse:false,currentPage,visiblePart,copies:1};this.submit=submit;this.done=done;this.closed=false;this.loading=true;this.refreshId=0;this.printers=[];this.cache=new Map();this.index=0;this.generation=0;this.busy=false;this.plan=null;this.pending=false;this.mtime=file.stat?.mtime;
  }
  onOpen(){
    const el=this.contentEl;el.classList.add('pdf-direct-print-modal');this.titleEl.setText('Drukuj PDF');
    // Styles live in this file so the old styles.css can remain unchanged.
    this.modalEl.classList.add('pdf-direct-print-v3');
    this.modalEl.style.width='min(1060px, 94vw)';this.modalEl.style.maxWidth='94vw';
    el.createEl('style',{text:`
.pdf-direct-print-v3 .pdp-layout{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:18px;align-items:start}
.pdf-direct-print-v3 .pdp-controls{min-width:0;max-height:66vh;overflow:auto;padding-right:7px}
.pdf-direct-print-v3 .pdp-panel{border:1px solid var(--background-modifier-border);border-radius:8px;padding:10px;margin:0 0 10px}
.pdf-direct-print-v3 .pdp-panel h4{margin:0 0 5px;font-size:var(--font-ui-medium)}
.pdf-direct-print-v3 .setting-item{padding:7px 0;border-top:0;gap:8px}
.pdf-direct-print-v3 .setting-item-name{font-size:var(--font-ui-small)}
.pdf-direct-print-v3 .setting-item-description{font-size:var(--font-ui-smaller)}
.pdf-direct-print-v3 .setting-item-control{flex-wrap:wrap;min-width:0}
.pdf-direct-print-v3 .pdp-preview{min-width:0;display:flex;flex-direction:column;align-items:center;gap:10px;position:sticky;top:0}
.pdf-direct-print-v3 .pdp-stage{height:min(46vh,420px);width:100%;background:var(--background-secondary);border:1px solid var(--background-modifier-border);border-radius:6px;display:flex;align-items:center;justify-content:center;padding:12px;overflow:hidden}
.pdf-direct-print-v3 .pdp-stage canvas{max-width:100%;max-height:100%;object-fit:contain;background:#fff;box-shadow:0 2px 10px #0005}
.pdf-direct-print-v3 .pdp-nav{display:flex;align-items:center;gap:8px;width:100%}.pdf-direct-print-v3 .pdp-nav input[type=range]{flex:1;min-width:0}
.pdf-direct-print-v3 .pdp-label{text-align:center;color:var(--text-muted);font-size:var(--font-ui-small);overflow-wrap:anywhere}
.pdf-direct-print-v3 .pdp-tabs{display:flex;gap:4px;flex-wrap:wrap;margin:8px 0}.pdf-direct-print-v3 .pdp-tabs button{flex:1;font-size:var(--font-ui-small)}
.pdf-direct-print-v3 .pdp-footer{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}
@media(max-width:780px){.pdf-direct-print-v3 .pdp-layout{grid-template-columns:1fr}.pdf-direct-print-v3 .pdp-controls{max-height:40vh}.pdf-direct-print-v3 .pdp-stage{height:30vh}}
`});
    el.createDiv({cls:'pdf-direct-print-info',text:this.file.name});
    const layout=el.createDiv({cls:'pdp-layout'}),controls=layout.createDiv({cls:'pdp-controls'}),preview=layout.createDiv({cls:'pdp-preview'});
    const section=(name:string)=>{const s=controls.createDiv({cls:'pdp-panel'});s.createEl('h4',{text:name});return s;};
    const o=this.options;
    const change=<K extends keyof PrintSettings>(key:K,val:PrintSettings[K])=>{o[key]=val;this.syncControls();this.schedule(true);};
    const dropdown=<K extends keyof PrintSettings>(parent:HTMLElement,name:string,key:K,values:readonly (readonly [string|number,string])[],desc?:string):Dropdown=>{const s=new Setting(parent).setName(name);if(desc)s.setDesc(desc);let result!:Dropdown;s.addDropdown(d=>{result=d;for(const [v,label] of values)d.addOption(String(v),label);d.setValue(String(o[key])).onChange(v=>change(key,(typeof o[key]==='number'?Number(v):v) as PrintSettings[K]));});return result;};
    const toggle=(parent:HTMLElement,name:string,key:BooleanKey,desc?:string):Toggle=>{const s=new Setting(parent).setName(name);if(desc)s.setDesc(desc);let result!:Toggle;s.addToggle(t=>{result=t;t.setValue(o[key]).onChange(v=>change(key,v));});return result;};
    const number=(parent:HTMLElement,name:string,key:NumberKey,min:number,max:number,step=1):HTMLInputElement=>{let input!:HTMLInputElement;new Setting(parent).setName(name).addText(t=>{input=t.inputEl;input.type='number';input.min=String(min);input.max=String(max);input.step=String(step);t.setValue(String(o[key])).onChange(v=>change(key,v.trim()===''?NaN:Number(v)));});return input;};
    const printers=section('Drukarka');
    const ps=new Setting(printers).setName('Urządzenie');ps.addDropdown(d=>{this.printerDropdown=d;d.selectEl.classList.add('pdf-direct-print-printer');d.addOption('','Systemowe okno drukowania').setValue('').onChange(v=>{o.deviceName=v;this.missingPrinter=!!v&&!this.printers.some(p=>p.name===v);this.updatePrintMode();});});
    ps.addButton(b=>{this.refreshButton=b;b.setIcon('refresh-cw').setTooltip('Odśwież listę').onClick(()=>void this.refreshPrinters());});
    this.printerStatus=printers.createDiv({cls:'pdf-direct-print-printer-status'});this.printerStatus.setAttribute('role','status');
    this.copiesInput=number(printers,'Liczba kopii','copies',1,99);
    toggle(printers,'Drukuj w kolorze','color');
    const pages=section('Strony do wydruku');
    this.pageMode=dropdown(pages,'Zakres','pageMode',[['all','Wszystkie'],['current',o.currentPage?`Bieżąca (${o.currentPage})`:'Bieżąca (niedostępna)'],['range','Wybrane strony'],['view','Bieżący widok (fragment strony)']]);
    this.pageMode.selectEl.querySelector<HTMLOptionElement>('option[value=current]')!.disabled=!o.currentPage;this.pageMode.selectEl.querySelector<HTMLOptionElement>('option[value=view]')!.disabled=!o.visiblePart;
    const rangeSetting=new Setting(pages).setName('Numery stron').setDesc('Np. 1-3, 5, 8-10');rangeSetting.addText(t=>{this.rangeInput=t.inputEl;t.setPlaceholder('1-18').onChange(v=>change('range',v));});
    dropdown(pages,'Strony parzyste / nieparzyste','parity',[['all','Wszystkie z zakresu'],['odd','Tylko nieparzyste'],['even','Tylko parzyste']]);
    this.reverseToggle=toggle(pages,'Odwróć kolejność stron','reverse','Przed rozmieszczeniem na arkuszach.');
    const size=section('Rozmiar i obsługa stron');
    const tabs=size.createDiv({cls:'pdp-tabs'});this.tabs=new Map();
    for(const [v,label] of [['size','Rozmiar'],['poster','Plakat'],['multiple','Wiele'],['booklet','Broszura']] as const){const b=tabs.createEl('button',{text:label});b.onclick=()=>{o.mode=v;this.syncControls();this.schedule(true);};this.tabs.set(v,b);}
    this.modePanels={} as Record<LayoutMode,HTMLDivElement>;for(const m of this.tabs.keys())this.modePanels[m]=size.createDiv();
    const sz=this.modePanels.size;
    dropdown(sz,'Skalowanie','sizing',[['fit','Dopasuj'],['actual','Faktyczny rozmiar'],['shrink','Zmniejsz zbyt duże strony'],['custom','Skala niestandardowa']]);
    this.percentInput=number(sz,'Skala (%)','percent',10,500);
    const post=this.modePanels.poster;number(post,'Skala plakatu (%)','posterScale',10,500);number(post,'Zakładka (mm)','overlap',0,30);post.createDiv({cls:'pdp-label',text:'Duża strona zostanie podzielona na arkusze do sklejenia. Druk jednostronny.'});
    const multi=this.modePanels.multiple;dropdown(multi,'Stron na arkuszu','nup',[[2,'2'],[4,'4'],[6,'6'],[9,'9'],[16,'16']]);dropdown(multi,'Kolejność','order',[['row','Poziomo'],['reverseRow','Poziomo od prawej'],['column','Pionowo']]);toggle(multi,'Ramki wokół stron','border');
    const book=this.modePanels.booklet;dropdown(book,'Oprawa','binding',[['left','Lewa'],['right','Prawa']]);book.createDiv({cls:'pdp-label',text:'Automatyczne rozmieszczenie stron i pustych pól. Papier poziomo, druk dwustronny po krótkiej krawędzi.'});
    const paper=section('Papier i druk dwustronny');
    dropdown(paper,'Format papieru','paper',Object.keys(PAPERS).map(p=>[p,p] as const));
    this.orientationDropdown=dropdown(paper,'Orientacja','orientation',[['auto','Automatyczna'],['portrait','Pionowa'],['landscape','Pozioma']],'Automatyczna: według pierwszej strony z zakresu.');
    number(paper,'Margines (mm)','margin',0,30,0.5);
    this.duplexToggle=toggle(paper,'Drukowanie na obu stronach','duplex','Wymaga obsługi przez drukarkę i sterownik. Przy ręcznym dupleksie użyj okna systemowego i właściwości drukarki.');
    this.edgeDropdown=dropdown(paper,'Odwracanie arkusza','edge',[['longEdge','Długa krawędź'],['shortEdge','Krótka krawędź']]);
    this.dpiDropdown=dropdown(paper,'Jakość wydruku','dpi',SUPPORTED_DPI.map(dpi=>[dpi,`${dpi} DPI`]),'600 DPI: większe zużycie pamięci i dłuższe przygotowanie wydruku.');
    preview.createEl('h4',{text:'Podgląd wydruku'}).style.margin='0';
    this.summary=preview.createDiv({cls:'pdp-label',text:'Odczytywanie dokumentu…'});
    this.stage=preview.createDiv({cls:'pdp-stage'});this.stage.createDiv({text:'Ładowanie PDF…',cls:'pdp-label'});
    const nav=preview.createDiv({cls:'pdp-nav'});this.prev=nav.createEl('button',{text:'‹'});this.prev.setAttribute('aria-label','Poprzednia strona wydruku');this.prev.onclick=()=>this.move(this.index-1);
    this.slider=nav.createEl('input',{attr:{type:'range',min:'1',max:'1',value:'1','aria-label':'Strona podglądu'}});this.slider.oninput=()=>this.move(Number(this.slider.value)-1);
    this.next=nav.createEl('button',{text:'›'});this.next.setAttribute('aria-label','Następna strona wydruku');this.next.onclick=()=>this.move(this.index+1);
    this.counter=preview.createDiv({cls:'pdp-label'});this.detail=preview.createDiv({cls:'pdp-label'});
    preview.createDiv({cls:'pdp-label',text:'Podgląd układu; sterownik może zmienić marginesy lub skalę.'});
    this.error=el.createDiv({cls:'pdf-direct-print-error'});this.error.setAttribute('role','alert');
    const actions=el.createDiv({cls:'pdp-footer'});actions.createEl('button',{text:'Anuluj'}).onclick=()=>this.close();
    this.goButton=actions.createEl('button',{text:'Drukuj',cls:'mod-cta'});
    this.goButton.onclick=()=>{
      if(this.goButton.disabled||!this.plan)return;
      if(this.mtime!==this.file.stat?.mtime){this.error.setText('Plik został zmieniony. Zamknij okno i otwórz je ponownie.');return;}
      try{checkBorrowedPDF(this);}catch(e){this.error.setText(e.message);return;}
      if(o.deviceName&&!this.printers.some(p=>p.name===o.deviceName)){this.error.setText('Wybierz drukarkę z aktualnej listy.');return;}
      const opts={...o},loaded=detachPDF(this);this.close();this.submit(opts,loaded);
    };
    this.syncControls();this.updatePrintMode();void this.refreshPrinters();void this.load();
  }
  syncControls(){const o=this.options;if(!this.rangeInput)return;
    this.rangeInput.disabled=o.pageMode!=='range';this.percentInput.disabled=o.sizing!=='custom';
    for(const [m,b] of this.tabs){const selected=o.mode===m;b.classList.toggle('mod-cta',selected);b.setAttribute('aria-pressed',String(selected));this.modePanels[m].hidden=!selected;}
    this.orientationDropdown.setDisabled(o.mode==='booklet');this.orientationDropdown.setValue(o.mode==='booklet'?'landscape':o.orientation);
    this.duplexToggle.setDisabled(o.mode==='booklet'||o.mode==='poster');this.duplexToggle.setValue(o.mode==='booklet'||(o.mode!=='poster'&&o.duplex));
    this.edgeDropdown.setDisabled(o.mode==='booklet'||o.mode==='poster'||!o.duplex);this.edgeDropdown.setValue(o.mode==='booklet'?'shortEdge':o.edge);
  }
  updatePrintMode(){if(!this.goButton)return;this.goButton.disabled=this.loading||this.missingPrinter||!this.plan||this.busy||this.pending;this.goButton.setText(this.options.deviceName?'Drukuj':'Otwórz okno drukowania');}
  async refreshPrinters(){
    const id=++this.refreshId,selected=this.options.deviceName;this.loading=true;this.refreshButton.setDisabled(true);this.printerDropdown.setDisabled(true);this.printerStatus.setText('Wyszukiwanie drukarek…');this.updatePrintMode();let status='';
    try{const list=await listSystemPrinters();if(this.closed||id!==this.refreshId)return;this.printers=list;status=list.length?`Drukarki w systemie: ${list.length}. Nie oznacza to, że są online.`:'Nie znaleziono drukarek systemowych.';}
    catch(e){if(this.closed||id!==this.refreshId)return;this.printers=[];status='Nie udało się pobrać listy drukarek. Możesz wybrać systemowe okno drukowania.';console.warn('PDF Direct Print:',e);}
    finally{if(!this.closed&&id===this.refreshId){const d=this.printerDropdown;d.selectEl.replaceChildren();d.addOption('','Systemowe okno drukowania');for(const p of this.printers)d.addOption(p.name,p.label+(p.isDefault?' — domyślna':''));
      this.missingPrinter=!!selected&&!this.printers.some(p=>p.name===selected);if(this.missingPrinter){d.addOption(selected,`${selected} — niedostępna`);status+=' Wybierz inne urządzenie lub okno systemowe.';}
      d.setValue(selected);d.setDisabled(false);this.refreshButton.setDisabled(false);this.loading=false;this.printerStatus.setText(status);this.updatePrintMode();}}
  }
  requestPassword(updatePassword:(password:string)=>void,incorrect:boolean){
    if(this.closed)return;
    this.clearPassword();
    this.summary.setText('PDF zabezpieczony hasłem');
    this.clearStage();
    const form=this.stage.createEl('form');
    form.style.cssText='width:100%;max-width:340px;display:flex;flex-direction:column;gap:10px';
    form.createEl('strong',{text:'Wprowadź hasło do PDF'});
    form.createDiv({cls:'pdp-label',text:incorrect?'Nieprawidłowe hasło. Spróbuj ponownie.':'Podaj hasło, aby odblokować podgląd i drukowanie.'});
    const input=form.createEl('input',{attr:{type:'password',autocomplete:'off','aria-label':'Hasło do PDF',placeholder:'Hasło',required:'required'}});
    this.passwordInput=input;
    const actions=form.createDiv({cls:'pdp-footer'});
    actions.createEl('button',{text:'Anuluj',attr:{type:'button'}}).onclick=()=>this.close();
    actions.createEl('button',{text:'Odblokuj',cls:'mod-cta',attr:{type:'submit'}});
    form.onsubmit=e=>{
      e.preventDefault();if(this.closed||this.passwordInput!==input||!input.value.length)return;
      const password=input.value;
      this.clearPassword();this.clearStage();this.stage.createDiv({text:'Sprawdzanie hasła…',cls:'pdp-label'});
      this.summary.setText('Odczytywanie dokumentu…');
      try{updatePassword(password);}catch(_){this.error.setText('Nie udało się przekazać hasła. Otwórz okno ponownie.');void releasePDF(this);}
    };
    input.focus();
  }
  clearStage(){if(!this.stage)return;for(const canvas of this.stage.querySelectorAll('canvas')){canvas.width=0;canvas.height=0;}this.stage.empty();}
  clearPassword(){if(this.passwordInput){this.passwordInput.value='';this.passwordInput=null;}}
  async load(){try{this.pdf=await openPDF(this.app,this.file,this,this.sourceView);if(this.closed)return;
    if(this.printLimit===150){
      this.options.dpi=150;this.dpiDropdown.setValue('150');
      for(const opt of this.dpiDropdown.selectEl.options)opt.disabled=Number(opt.value)>150;
      new Notice('PDF zezwala wyłącznie na drukowanie w niskiej jakości (150 DPI).');
    }
if(this.options.currentPage!==null&&this.options.currentPage>this.pdf.numPages){this.options.currentPage=null;this.pageMode.selectEl.querySelector<HTMLOptionElement>('option[value=current]')!.disabled=true;this.pageMode.selectEl.querySelector<HTMLOptionElement>('option[value=view]')!.disabled=true;this.options.visiblePart=null;this.options.pageMode='all';this.pageMode.setValue('all');this.syncControls();}this.rangeInput.placeholder=`1-${this.pdf.numPages}`;this.schedule(true);}catch(e){if(!this.closed){this.clearStage();this.stage.createDiv({text:'Nie można otworzyć PDF.'});this.clearPassword();this.error.setText(e.name==='PasswordException'?'Nie udało się odblokować PDF.':e.message||String(e));}}}
  schedule(reset:boolean){if(this.closed)return;if(reset)this.index=0;this.generation++;this.pending=true;this.plan=null;this.updatePrintMode();clearTimeout(this.timer);try{this.render?.cancel();}catch(_){}if(!this.pdf)return;this.timer=setTimeout(()=>void this.drain(),140);}
  move(i:number){if(!this.plan)return;const next=Math.max(0,Math.min(this.plan.sheets.length-1,i));if(next===this.index)return;this.index=next;this.schedule(false);}
  async drain(){
    if(this.busy||this.closed||!this.pdf)return;this.busy=true;this.updatePrintMode();
    try{while(this.pending&&!this.closed){this.pending=false;const id=this.generation,opts={...this.options};const check=()=>{if(this.closed||id!==this.generation)throw Error('Podgląd nieaktualny.');checkBorrowedPDF(this);};let canvas:HTMLCanvasElement|null|undefined;
      try{this.error.setText('');checkPrintQuality(this.printLimit,opts.dpi);const plan=await makePlan(this.pdf,opts,this.cache,check);check();this.index=Math.min(this.index,plan.sheets.length-1);
        canvas=await renderSheet(this.pdf,plan,this.index,opts,Math.min(480/plan.width,650/plan.height),this,check);check();
        this.clearStage();this.stage.appendChild(canvas);canvas=null;this.plan=plan;
        const count=plan.sheets.length,physical=plan.duplex==='simplex'?count:Math.ceil(count/2);
        const item=plan.sheets[this.index].items[0];const scale=opts.mode==='size'&&item?` · skala ${Math.round(item.scale*100)}%`:'';
        this.summary.setText(`${opts.paper} · ${plan.width} × ${plan.height} mm${scale} · ${physical*opts.copies} ark. (${opts.copies} kop.)`);
        this.counter.setText(`Strona wydruku ${this.index+1} z ${count}`);this.detail.setText(plan.sheets[this.index].label);
        this.slider.max=String(count);this.slider.value=String(this.index+1);this.slider.disabled=count<2;this.prev.disabled=this.index===0;this.next.disabled=this.index===count-1;
      }catch(e){if(!this.closed&&id===this.generation){this.plan=null;this.clearStage();this.stage.createDiv({text:'Brak podglądu',cls:'pdp-label'});this.summary.setText('Sprawdź ustawienia');this.counter.setText('');this.detail.setText('');this.prev.disabled=this.next.disabled=this.slider.disabled=true;this.error.setText(e.message||String(e));}}finally{if(canvas){canvas.width=0;canvas.height=0;}}
    }}finally{this.busy=false;if(!this.closed)this.updatePrintMode();}
  }
  onClose(){this.closed=true;this.refreshId++;this.generation++;clearTimeout(this.timer);try{this.render?.cancel();}catch(_){}this.clearPassword();void releasePDF(this);this.pdf=null;this.clearStage();this.contentEl.empty();this.done();}
}

