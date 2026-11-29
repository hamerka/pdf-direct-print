'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8');
function setup({password=null,permissions=null,fail=null}={}){
 let reads=0, opens=0, destroys=0, resolve,reject;
 const pdf={numPages:1,getPermissions:async()=>permissions};
 const task={promise:new Promise((a,b)=>{resolve=a;reject=b;}),async destroy(){destroys++;reject(Error('destroyed'));}};
 const lib={PasswordResponses:{NEED_PASSWORD:1,INCORRECT_PASSWORD:2},PermissionFlag:{PRINT:4,PRINT_HIGH_QUALITY:2048},getDocument(options){
   opens++;assert.equal(options.password,undefined);
   const update=(value)=>{if(value===password)resolve(pdf);else task.onPassword(update,2);};
   queueMicrotask(()=>{if(fail)reject(fail);else if(password===null)resolve(pdf);else task.onPassword(update,1);});
   return task;
 }};
 const context=vm.createContext({module:{exports:{}},require:id=>id==='obsidian'?{Plugin:class{},PluginSettingTab:class{},Modal:class{},TFile:class{},loadPdfJs:async()=>lib}:require(id)});
 vm.runInContext(source+"\nmodule.exports={PDFDirectPrint:module.exports,...__pdpLoad('./settings'),...__pdpLoad('./pages'),...__pdpLoad('./pdf'),...__pdpLoad('./layout'),...__pdpLoad('./render'),...__pdpLoad('./printers'),...__pdpLoad('./modal')};",context);
 const api=context.module.exports;
 const app={vault:{async readBinary(){reads++;return new ArrayBuffer(10);}}};
 return {api,app,pdf,task,counts:()=>({reads,opens,destroys})};
}
test('unprotected PDF opens without asking for a password',async()=>{
 const {api,app,pdf,counts}=setup();const owner={requestPassword(){assert.fail('Unexpected password prompt');}};
 assert.equal(await api.openPDF(app,{},owner),pdf);assert.equal(owner.printLimit,Infinity);
 await api.releasePDF(owner);assert.deepEqual(counts(),{reads:1,opens:1,destroys:1});
});
test('incorrect password triggers retry; correct password unlocks PDF',async()=>{
 const {api,app,pdf,counts,task}=setup({password:'test secret'});const reasons=[];
 const owner={requestPassword(update,incorrect){reasons.push(incorrect);update(incorrect?'test secret':'bad');}};
 owner.pdf=await api.openPDF(app,{},owner);assert.equal(owner.pdf,pdf);assert.deepEqual(reasons,[false,true]);
 assert.equal(task.onPassword,null);assert.equal(owner.cancelPDFLoad,null);assert.ok(!Object.hasOwn(owner,'password'));
 const loaded=api.detachPDF(owner);await api.releasePDF(owner);
 assert.equal(loaded.pdf,pdf);assert.equal(loaded.task,task);assert.equal(owner.pdf,null);assert.equal(counts().destroys,0);
 await api.releasePDF(loaded);assert.deepEqual(counts(),{reads:1,opens:1,destroys:1});
});
test('cancelling password prompt aborts opening and destroys task once',async()=>{
 const {api,app,counts}=setup({password:'secret'});const owner={requestPassword(){owner.closed=true;void api.releasePDF(owner);}};
 await assert.rejects(api.openPDF(app,{},owner),/Anulowano/);assert.equal(owner.task,null);assert.equal(counts().destroys,1);
});
test('PDF without printing permission is rejected and cleaned up',async()=>{
 const {api,app,counts}=setup({permissions:[16]});const owner={};
 await assert.rejects(api.openPDF(app,{},owner),/nie zezwala/);assert.equal(counts().destroys,1);
});
test('low-resolution printing only allows 150 DPI, with array and Set permission formats',async()=>{
 const {api,app}=setup({permissions:[4]});const owner={};await api.openPDF(app,{},owner);
 assert.equal(owner.printLimit,150);api.checkPrintQuality(owner.printLimit,150);
 for(const dpi of [200,300,600])assert.throws(()=>api.checkPrintQuality(owner.printLimit,dpi),/150 DPI/);
 assert.equal(await api.printLimitOf({getPermissions:async()=>new Set([4,2048])}),Infinity);
 await assert.rejects(api.printLimitOf({getPermissions:async()=>[2048]}),/nie zezwala/);await api.releasePDF(owner);
});
test('full printing permissions preserve 600 DPI for encrypted PDF',async()=>{
 const {api,app}=setup({password:'correct',permissions:[4,2048]});const owner={requestPassword(update){update('correct');}};
 await api.openPDF(app,{},owner);api.checkPrintQuality(owner.printLimit,600);await api.releasePDF(owner);
});
test('other PDF loading errors are propagated and release the task',async()=>{
 const {api,app,counts}=setup({fail:Error('invalid PDF')});await assert.rejects(api.openPDF(app,{},{}),/invalid PDF/);assert.equal(counts().destroys,1);
});
test('a transferred document is cleaned up if printing cannot start',async()=>{
 const {api,app,counts}=setup({password:'correct'});const owner={requestPassword(update){update('correct');}};
 owner.pdf=await api.openPDF(app,{},owner);const loaded=api.detachPDF(owner);const plugin=new api.PDFDirectPrint();plugin.stopped=true;
 await plugin.print({}, {},loaded);assert.equal(counts().destroys,1);
});

function nativeView(pdf, file={path:'secret.pdf',stat:{mtime:1}}){
  let destroys=0;
  const task={destroyed:false,async destroy(){destroys++;this.destroyed=true;}};
  pdf.loadingTask=task;pdf.getPage=async()=>({});
  const child={file,unloaded:false,pdfViewer:{pdfLoadingTask:task,pdfViewer:{pdfDocument:pdf}}};
  return {file,view:{file,viewer:{child}},child,task,destroys:()=>destroys};
}
test('unlocked viewer PDF is reused without reading file or requesting password',async()=>{
 const {api,app,pdf,counts}=setup({password:'secret'});const n=nativeView(pdf);
 const owner={requestPassword(){assert.fail('Password asked again');}};
 owner.pdf=await api.openPDF(app,n.file,owner,n.view);
 assert.equal(owner.pdf,pdf);assert.equal(owner.task,undefined);assert.equal(owner.printLimit,Infinity);
 const loaded=api.detachPDF(owner);assert.equal(loaded.borrowed.pdf,pdf);await api.releasePDF(owner);
 api.checkBorrowedPDF(loaded);await api.releasePDF(loaded);
 assert.deepEqual(counts(),{reads:0,opens:0,destroys:0});assert.equal(n.destroys(),0);
});
test('a closed print modal never destroys the native viewer task',async()=>{
 const {api,app,pdf}=setup();const n=nativeView(pdf);const owner={};owner.pdf=await api.openPDF(app,n.file,owner,n.view);
 owner.closed=true;await api.releasePDF(owner);assert.equal(n.destroys(),0);assert.equal(api.viewerPDF(n.view,n.file),pdf);
});
test('locked or mismatched views fall back to the original password prompt',async()=>{
 for(const mode of ['locked','different-file','stale-task','unloaded']){
  const {api,app,pdf,counts}=setup({password:'secret'});const n=nativeView(pdf);
  if(mode==='locked')n.child.pdfViewer.pdfViewer.pdfDocument=null;
  if(mode==='different-file')n.child.file={path:'other.pdf'};
  if(mode==='stale-task')n.child.pdfViewer.pdfLoadingTask={};
  if(mode==='unloaded')n.child.unloaded=true;
  let prompts=0;const owner={requestPassword(update){prompts++;update('secret');}};
  await api.openPDF(app,n.file,owner,n.view);assert.equal(prompts,1);assert.equal(counts().reads,1);
  await api.releasePDF(owner);assert.equal(n.destroys(),0);
 }
});
test('native document retains permission limits without reopening or asking for password',async()=>{
 for(const permissions of [[16],[4],[4,2048]]){
  const {api,app,pdf,counts}=setup({permissions});const n=nativeView(pdf);const owner={};
  if(permissions[0]===16)await assert.rejects(api.openPDF(app,n.file,owner,n.view),/nie zezwala/);
  else{await api.openPDF(app,n.file,owner,n.view);assert.equal(owner.printLimit,permissions.length===1?150:Infinity);}
  await api.releasePDF(owner);assert.equal(counts().reads,0);assert.equal(n.destroys(),0);
 }
});
test('switching or modifying a borrowed PDF aborts the operation',async()=>{
 const {api,app,pdf}=setup();const n=nativeView(pdf);const owner={};owner.pdf=await api.openPDF(app,n.file,owner,n.view);
 n.file.stat.mtime++;assert.throws(()=>api.checkBorrowedPDF(owner),/zamknięty lub zmieniony/);
 n.file.stat.mtime--;n.child.unloaded=true;assert.throws(()=>api.checkBorrowedPDF(owner),/zamknięty lub zmieniony/);
 await api.releasePDF(owner);assert.equal(n.destroys(),0);
});
test('native wrapper document is supported when nested viewer is absent',async()=>{
 const {api,app,pdf,counts}=setup();const n=nativeView(pdf);n.child.pdfViewer.pdfViewer=null;n.child.pdfViewer.pdfDocument=pdf;
 const owner={};assert.equal(await api.openPDF(app,n.file,owner,n.view),pdf);await api.releasePDF(owner);assert.equal(counts().opens,0);
});
test('cancellation while checking permissions does not destroy native task',async()=>{
 const {api,app,pdf}=setup();const n=nativeView(pdf);pdf.getPermissions=()=>new Promise(()=>{});
 const owner={};const opening=api.openPDF(app,n.file,owner,n.view);owner.closed=true;await api.releasePDF(owner);
 await assert.rejects(opening,/Anulowano/);assert.equal(n.destroys(),0);
});
