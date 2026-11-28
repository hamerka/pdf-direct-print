import {Modal} from './platform';
import type {App} from './platform';
import type {PrintJob} from './types';

// Cancellation is allowed up to (not after) handing the job to Electron.
export function cancelPreparation(job:PrintJob):boolean {
  if(job.cancelled||job.submitted)return false;
  job.cancelled=true;
  try{job.cancelPDFLoad?.();}catch(_){}
  try{job.render?.cancel();}catch(_){}
  try{if(job.win&&!job.win.isDestroyed())job.win.destroy();}catch(_){}
  return true;
}
export function renderPercent(completed:number,total:number,fraction=0):number {
  return total>0?Math.max(0,Math.min(100,Math.floor((completed+Math.max(0,Math.min(1,fraction)))*100/total))):0;
}
export class PreparationProgress extends Modal {
  private active=true;
  private message?:HTMLDivElement;
  private bar?:HTMLProgressElement;
  private label?:HTMLDivElement;
  constructor(app:App,private readonly filename:string,private readonly cancel:()=>void){super(app);}
  onOpen(){
    this.titleEl.setText('Przygotowywanie wydruku');
    const el=this.contentEl;el.classList.add('pdp-job-progress');
    el.createDiv({cls:'pdf-direct-print-info',text:this.filename});
    this.message=el.createDiv({text:'Odczytywanie dokumentu…',attr:{role:'status','aria-live':'polite'}});
    this.bar=el.createEl('progress',{attr:{max:'100','aria-label':'Postęp przygotowywania wydruku'}});
    this.label=el.createDiv({cls:'pdp-progress-label',text:'Proszę czekać…'});
    const footer=el.createDiv({cls:'pdp-progress-footer'});
    footer.createEl('button',{text:'Anuluj',attr:{type:'button'}}).onclick=()=>this.close();
  }
  update(message:string,percent?:number){
    if(!this.active||!this.bar||!this.message||!this.label)return;
    this.message.setText(message);
    if(percent===undefined){this.bar.removeAttribute('value');this.label.setText('Proszę czekać…');}
    else{this.bar.value=percent;this.label.setText(`${percent}%`);}
  }
  finish(){if(!this.active)return;this.active=false;this.close();}
  onClose(){const cancelled=this.active;this.active=false;this.contentEl.empty();if(cancelled)this.cancel();}
}
