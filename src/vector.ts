import type {PrintSettings,PrintPlan} from './types';
export interface NativeRequest { file:string; title:string; opts:PrintSettings; plan:PrintPlan; pageCount:number; }
export function vectorReason(opts:PrintSettings,limit:number|undefined,platform:string):string|null {
  if(platform!=='win32')return 'PDFium: obsługiwany jest tylko Windows.';
  if(!opts.deviceName)return 'PDFium: wybierz konkretną drukarkę z listy.';
  if(opts.mode!=='size'||opts.pageMode==='view')return 'PDFium: dostępny jest tylko tryb Rozmiar bez fragmentu strony.';
  if(limit!==Infinity)return 'PDFium: dokument z ograniczeniami drukowania korzysta z rastra.';
  if(opts.duplex&&opts.copies>1)return 'PDFium: wiele kopii z dupleksem wymaga trybu rastrowego.';
  return null;
}
export interface NativeResult { status:'ok'|'unsupported'|'error'; message?:string; }
// The child must explicitly receive GO before any call to StartDocW. Never
// repeat a job after this boundary, even if a driver or child crashes.
export function runNative(root:string,request:NativeRequest,onReady:()=>void,check:()=>void):Promise<NativeResult>{
  const fs=require('fs'),path=require('path'),cp=require('child_process');
  // The standalone release is relocatable; never read a machine-specific path
  // or search PATH. Missing runtime is a safe pre-GO raster fallback.
  const node=path.join(root,'native','node.exe');
  if(!path.isAbsolute(node)||!fs.existsSync(node))return Promise.resolve({status:'unsupported',message:'Brak lokalnego Node.js. Zainstaluj pełny pakiet PDF Direct Print Standalone dla Windows x64.'});
  return new Promise((resolve,reject)=>{
    let child:any;
    try{child=cp.spawn(node,[path.join(root,'nativeworker.js')],{cwd:root,windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...require('process').env,NODE_OPTIONS:'',NODE_PATH:''}});}catch(e){resolve({status:'unsupported',message:'Nie można uruchomić PDFium: '+String(e)});return;}
    let ready=false,settled=false,output='',result:NativeResult|null=null,err='',failure:Error|null=null;
    const finish=(error?:Error)=>{if(settled)return;settled=true;clearInterval(poll);clearTimeout(timer);if(error)reject(error);else resolve(result||{status:'error',message:'Proces PDFium zakończył się bez potwierdzenia. Sprawdź kolejkę drukarki.'});};
    const stop=(e:Error)=>{failure=e;try{child.kill();}catch(_){} };
    const poll=setInterval(()=>{if(!ready)try{check();}catch(e){stop(e);}},100);
    let safeFailure=false;
    const timer=setTimeout(()=>{if(!ready){safeFailure=true;stop(Error('Przekroczono czas przygotowania PDFium.'));}},60000);
    child.on('error',(e:Error)=>{if(failure||ready)finish(failure||e);else{result={status:'unsupported',message:'Nie można uruchomić PDFium: '+e.message};finish();}});
    child.stdin.on('error',(e:Error)=>{if(!ready&&!failure){try{check();safeFailure=true;stop(Error('Komunikacja z PDFium: '+e.message));}catch(cancel){stop(cancel);}}});
    child.stderr.on('data',(b:any)=>{err=(err+String(b)).slice(-4000);});
    child.stdout.setEncoding('utf8');
    child.stdout.on('data',(chunk:string)=>{output+=chunk;let i:number;while((i=output.indexOf('\n'))>=0){const line=output.slice(0,i);output=output.slice(i+1);let msg:any;try{msg=JSON.parse(line);}catch(_){continue;}
      if(msg.status==='ready'&&!ready&&!failure){try{check();onReady();ready=true;child.stdin.end('GO\n');}catch(e){stop(e);}}
      else if(['ok','unsupported','error'].includes(msg.status)){result=msg;if(!ready)child.stdin.end();}
    }});
    child.on('close',(code:number|null)=>{if(failure){if(safeFailure&&!ready){try{check();result={status:'unsupported',message:failure.message};finish();}catch(e){finish(e);}}else finish(failure);return;}if(code!==0||!result){const message='Proces PDFium zakończył się nieprawidłowo'+(err?': '+err:'');if(!ready){result={status:'unsupported',message};finish();}else finish(Error(message+'. Nie ponawiaj przed sprawdzeniem kolejki.'));return;}if(!ready&&result.status==='error')result={...result,status:'unsupported'};if(!ready&&result.status==='ok')result={status:'error',message:'Nieprawidłowa odpowiedź PDFium przed zatwierdzeniem.'};if(ready&&result.status==='unsupported')result={status:'error',message:'Niepewny stan zadania PDFium. Sprawdź kolejkę.'};finish();});
    child.stdin.write(JSON.stringify(request)+'\n');
  });
}
