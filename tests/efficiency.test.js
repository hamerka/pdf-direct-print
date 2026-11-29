'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {inflateSync}=require('node:zlib');
const source=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8');
function setup({pending=false,nativeRoot}={}){
 const canvases=[],transforms=[],notices=[],updates=[],allocations=[],readbacks=[];let cleanups=0,cancels=0,destroys=0,prints=0,activeModal,dir,signalRender;
 const started=new Promise(resolve=>signalRender=resolve);
 const element=()=>({classList:{add(){}},setText(text){updates.push(text);},createDiv(){return element();},createEl(){return element();},removeAttribute(){},empty(){}});
 class Modal{constructor(){this.contentEl=element();this.titleEl=element();}open(){activeModal=this;this.onOpen();}close(){this.onClose();}}
 class BrowserWindow{constructor(){this.webContents={executeJavaScript:async()=>true,print:(settings,cb)=>{prints++;cb(true);},getPrintersAsync:async()=>[{name:'Brother'}]};}async loadFile(file){assert.ok(fs.existsSync(file));}isDestroyed(){return !!this.dead;}destroy(){this.dead=true;this.onclosed?.();}once(event,cb){this.onclosed=cb;}show(){}focus(){}}
 const fsp={...fs.promises,async mkdtemp(prefix){dir=await fs.promises.mkdtemp(prefix);return dir;}};
 const context=vm.createContext({module:{exports:{}},setTimeout,clearTimeout,setInterval,clearInterval,Buffer,console,
   require:id=>id==='process'&&nativeRoot?{...process,platform:'win32'}:id==='obsidian'?{Plugin:class{},PluginSettingTab:class{},Modal,TFile:class{},Notice:class{constructor(text){notices.push(text);}}}:id==='@electron/remote'?{BrowserWindow}:id==='fs'?{...fs,promises:fsp}:require(id),
   document:{createElement(){let w=0,h=0;const canvas={get width(){return w;},set width(value){w=value;if(w&&h)allocations.push([w,h]);},get height(){return h;},set height(value){h=value;if(w&&h)allocations.push([w,h]);}};canvases.push(canvas);
     const ctx={fillRect(){},save(){},restore(){},beginPath(){},rect(){},clip(){},drawImage(){},strokeRect(){},getImageData(x,y,w,h){readbacks.push([x,y,w,h]);const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4){data[i]=10;data[i+1]=20;data[i+2]=30;data[i+3]=255;}return {data};},putImageData(){}};
     canvas.getContext=()=>ctx;canvas.toBlob=cb=>cb({arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer});return canvas;
   }}
 });
 vm.runInContext(source+"\nmodule.exports={PDFDirectPrint:module.exports,...__pdpLoad('./settings'),...__pdpLoad('./layout'),...__pdpLoad('./render'),...__pdpLoad('./png'),...__pdpLoad('./progress')};",context);
 const api=context.module.exports;
 const page={getViewport:({scale})=>({width:210/25.4*72*scale,height:297/25.4*72*scale}),render(args){transforms.push({w:args.canvas.width,h:args.canvas.height,transform:Array.from(args.transform)});signalRender();let reject;const promise=pending?new Promise((_,r)=>reject=r):Promise.resolve();return {promise,cancel(){cancels++;reject?.(Error('render cancelled'));}};},cleanup(){cleanups++;}};
 const pdf={numPages:1,async getPage(){return page;}};
 const task={async destroy(){destroys++;}};
 const plugin=new api.PDFDirectPrint();plugin.app={};plugin.defaults={...api.DEFAULTS};plugin.saveData=async()=>{};plugin.stopped=false;
 if(nativeRoot){plugin.manifest={dir:"plugin"};plugin.app.vault={adapter:{getFullPath:()=>nativeRoot},readBinary:async()=>new Uint8Array([1,2,3]).buffer};}
 return {api,canvases,transforms,notices,updates,allocations,readbacks,pdf,task,plugin,started,modal:()=>activeModal,dir:()=>dir,counts:()=>({cleanups,cancels,destroys,prints})};
}
function parsePNG(bytes){
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');let w,h,ppm,colorType,offset=8;const chunks=[];
 function crc32(data){let crc=0xffffffff;for(const b of data){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
 while(offset<bytes.length){const len=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8),data=bytes.subarray(offset+8,offset+8+len);assert.equal(bytes.readUInt32BE(offset+8+len),crc32(bytes.subarray(offset+4,offset+8+len)));offset+=12+len;
  if(type==='IHDR'){w=data.readUInt32BE(0);h=data.readUInt32BE(4);assert.equal(data[8],8);colorType=data[9];assert.ok([0,6].includes(colorType));}
  if(type==='pHYs')ppm=data.readUInt32BE(0);
  if(type==='IDAT')chunks.push(data);
  if(type==='IEND'){assert.equal(offset,bytes.length);break;}
 }
 return {w,h,ppm,colorType,raw:inflateSync(Buffer.concat(chunks))};
}
test('RGBA row encoding uses None filter and preserves every channel including alpha',()=>{
 const {api}=setup();const rgba=new Uint8ClampedArray([10,20,30,255,5,40,30,255,200,10,20,255,0,0,0,255]);
 assert.deepEqual(Array.from(api.encodeRows(rgba,2,2)),[0,10,20,30,255,5,40,30,255,0,200,10,20,255,0,0,0,255]);
});
test('streamed PNG has valid CRC, full A4 dimensions at 600 DPI, correct pixels and bounded band canvases',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,dpi:600,margin:0};const plan=await api.makePlan(pdf,o,new Map());
 const dir=await fs.promises.mkdtemp(path.join(os.tmpdir(),'pdp-test-'));const file=path.join(dir,'page.png'),progress=[];
 try{await api.writeSheetPNG(file,pdf,plan,0,o,{},()=>{},f=>progress.push(f));const p=parsePNG(fs.readFileSync(file));
  assert.equal(p.w,4961);assert.equal(p.h,7016);assert.equal(p.ppm,23622);assert.equal(p.colorType,6);const stride=p.w*4+1;
  assert.equal(p.raw.length,stride*p.h);for(const row of [0,1023,1024,p.h-1]){assert.deepEqual(Array.from(p.raw.subarray(row*stride,row*stride+9)),[0,10,20,30,255,10,20,30,255]);}
  assert.ok(s.allocations.every(([w,h])=>w<=4961&&h<=api.bandHeight(4961)));assert.equal(s.transforms.length,Math.ceil(7016/api.bandHeight(4961)));assert.ok(s.transforms.every(t=>t.w<=4961&&t.h<=api.bandHeight(4961)));
  assert.ok(s.canvases.every(c=>c.width===0&&c.height===0));assert.equal(s.counts().cleanups,1);assert.equal(progress.at(-1),1);assert.ok(progress.every((p,i)=>i===0||p>progress[i-1]));
 }finally{await fs.promises.rm(dir,{recursive:true,force:true});}
});
test('cancel while rendering a band aborts PNG, cleans up buffers and cancels active task',async()=>{
 const s=setup({pending:true}),{api,pdf}=s,o={...api.DEFAULTS,dpi:600};const plan=await api.makePlan(pdf,o,new Map());
 const dir=await fs.promises.mkdtemp(path.join(os.tmpdir(),'pdp-test-'));const job={cancelled:false,submitted:false};
 try{const work=api.writeSheetPNG(path.join(dir,'page.png'),pdf,plan,0,o,job,()=>{if(job.cancelled)throw Error('Anulowano');},()=>{});await s.started;assert.equal(api.cancelPreparation(job),true);await assert.rejects(work,/cancel|Anulowano/);assert.equal(s.counts().cancels,1);assert.equal(s.counts().cleanups,1);assert.ok(s.canvases.every(c=>c.width===0&&c.height===0));}finally{await fs.promises.rm(dir,{recursive:true,force:true});}
});
test('borrowed PDF is never cleaned up by the band renderer',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,dpi:600};const plan=await api.makePlan(pdf,o,new Map());
 // Stop the row generator early; it must still release the current band.
 const gen=api.sheetRows(pdf,plan,0,o,{borrowed:{}},()=>{},()=>{});await gen.next();await gen.return();assert.equal(s.counts().cleanups,0);assert.ok(s.canvases.every(c=>c.width===0&&c.height===0));
});
test('cancel from progress modal prevents Electron print, removes job directory, destroys owned PDF exactly once',async()=>{
 const s=setup({pending:true});const opts={...s.api.DEFAULTS,dpi:600,deviceName:'Brother'};const loaded={pdf:s.pdf,task:s.task,printLimit:Infinity};
 const work=s.plugin.print({name:'test.pdf'},opts,loaded);await s.started;s.modal().close();await work;
 assert.equal(s.counts().prints,0);assert.equal(s.counts().cancels,1);assert.equal(s.counts().destroys,1);assert.equal(s.plugin.job,null);assert.ok(s.dir());assert.equal(fs.existsSync(s.dir()),false);assert.ok(s.notices.some(x=>x.includes('anulowane')));
});
test('completed print releases owned PDF, sends once and remembers queue; progress closes without cancelling',async()=>{
 const s=setup();const opts={...s.api.DEFAULTS,dpi:150,deviceName:'Brother'};const loaded={pdf:s.pdf,task:s.task,printLimit:Infinity};await s.plugin.print({name:'test.pdf'},opts,loaded);
 assert.equal(s.counts().prints,1);assert.equal(s.counts().destroys,1);assert.equal(s.counts().cancels,0);assert.equal(s.plugin.defaults.deviceName,'Brother');assert.equal(s.plugin.job,null);assert.equal(fs.existsSync(s.dir()),false);assert.ok(s.updates.includes('100%'));assert.equal(loaded.pdf,null);
});
test('submitted print cannot be cancelled through preparation control; percentages are bounded',()=>{
 const {api}=setup();assert.equal(api.cancelPreparation({submitted:true,cancelled:false}),false);assert.equal(api.renderPercent(0,0),0);assert.equal(api.renderPercent(1,4,0.5),37);assert.equal(api.renderPercent(4,4),100);
});
test('early stream destination error releases band and does not leave an active render',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,dpi:600};const plan=await api.makePlan(pdf,o,new Map());const owner={};
 await assert.rejects(api.writeSheetPNG(path.join(os.tmpdir(),'pdp-missing-'+process.pid,'page.png'),pdf,plan,0,o,owner,()=>{},()=>{}),/ENOENT/);assert.ok(s.canvases.every(c=>c.width===0&&c.height===0));assert.ok(!owner.render);
});
test('A3 at 600 DPI streams exactly all scanlines with bounded canvas allocation and grayscale',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,paper:'A3',dpi:600,color:false,margin:0,sizing:'fit'};const plan=await api.makePlan(pdf,o,new Map());
 let rows=0;const progress=[];const w=7016,h=9921,stride=w+1;
 for await(const batch of api.sheetRows(pdf,plan,0,o,{},()=>{},f=>progress.push(f))){
  assert.equal(batch.length%stride,0);assert.deepEqual(Array.from(batch.subarray(0,3)),[0,19,19]);rows+=batch.length/stride;
 }
 assert.equal(rows,h);assert.equal(progress.at(-1),1);assert.equal(Math.max(...s.allocations.map(([w,h])=>w*h)),7016*api.bandHeight(7016));assert.ok(s.canvases.every(c=>c.width===0&&c.height===0));
});
test('band placement transforms maintain global image coordinates at strip boundaries',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,dpi:600,margin:0,sizing:'fit'};const plan=await api.makePlan(pdf,o,new Map()),ppm=600/25.4;
 const p=plan.sheets[0].items[0],pages=new Set();
 const a=await api.renderSheet(pdf,plan,0,o,ppm,{},()=>{},{y:0,height:1024,pages});a.width=a.height=0;const before=s.transforms.length;
 const b=await api.renderSheet(pdf,plan,0,o,ppm,{},()=>{},{y:1024,height:1024,pages});b.width=b.height=0;
 assert.ok(before>0&&s.transforms.length>before);assert.equal(s.transforms[0].transform[5],p.y*ppm);assert.equal(s.transforms[before].transform[5],p.y*ppm-1024);assert.equal(s.transforms[0].transform[4],s.transforms[before].transform[4]);
});
test('adaptive bands stay within 32 MiB for every supported paper and orientation',()=>{
 const {api}=setup();for(const [w,h] of Object.values(api.PAPERS))for(const [x,y] of [[w,h],[h,w]]){
  const dims=api.rasterDimensions(x,y,600/25.4),step=api.bandHeight(dims.w);
  assert.ok(step>0&&step<=2048);assert.ok(dims.w*step*4<=32*1024*1024);
  const oldCalls=Math.ceil(dims.w/2048)*Math.ceil(dims.h/1024);
  assert.ok(Math.ceil(dims.h/step)<oldCalls);
 }
 assert.throws(()=>api.bandHeight(0));assert.throws(()=>api.bandHeight(NaN));
});
test('multiple-page layout renders each intersecting placement once per band',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,dpi:600,mode:'multiple',nup:4,border:true,margin:0};
 pdf.numPages=4;const plan=await api.makePlan(pdf,o,new Map()),ppm=600/25.4,{w,h}=api.rasterDimensions(plan.width,plan.height,ppm),step=api.bandHeight(w);
 const pages=new Set();let expected=0;
 for(let y=0;y<h;y+=step){const height=Math.min(step,h-y);
  for(const p of plan.sheets[0].items){const top=Math.max(p.y,p.clip.y),bottom=Math.min(p.y+p.h,p.clip.y+p.clip.h);if(Math.min(y+height,Math.ceil(bottom*ppm))>Math.max(y,Math.floor(top*ppm)))expected++;}
  const canvas=await api.renderSheet(pdf,plan,0,o,ppm,{},()=>{},{y,height,pages});canvas.width=canvas.height=0;
 }
 assert.equal(s.transforms.length,expected);assert.ok(s.allocations.every(([w,h])=>w*h*4<=api.MAX_BAND_BYTES));
 assert.ok(s.canvases.every(c=>c.width===0&&c.height===0));
});
test('screen-only placeholder does not remove sheets from print media or change page geometry',async()=>{
 const {api,pdf}=setup(),o={...api.DEFAULTS};pdf.numPages=3;const plan=await api.makePlan(pdf,o,new Map());const html=api.makeHTML('x < y',plan);
 assert.match(html,/@media screen\{\.sheet\{display:none\}/);assert.match(html,/@page\{size:210mm 297mm;margin:0\}/);
 assert.equal((html.match(/<section class="sheet">/g)||[]).length,3);assert.match(html,/page-3\.png/);assert.match(html,/x &lt; y/);
});
test('raster metrics collect nonnegative phase times without changing streamed scanlines',async()=>{
 const {api,pdf}=setup(),o={...api.DEFAULTS,dpi:600},plan=await api.makePlan(pdf,o,new Map());const metrics=api.rasterMetrics();
 const generator=api.sheetRows(pdf,plan,0,o,{},()=>{},()=>{},metrics);const first=await generator.next();assert.equal(first.done,false);assert.ok(first.value.length>0);await generator.return();
 assert.ok(Number.isFinite(metrics.renderMs)&&metrics.renderMs>=0);assert.ok(Number.isFinite(metrics.pixelsMs)&&metrics.pixelsMs>=0);assert.equal(metrics.pixelsMs,metrics.readbackMs+metrics.rowEncodingMs);assert.equal(metrics.readbackCalls,1);
});

test('grayscale rows preserve previous luminance calculation with a single channel',()=>{
 const {api}=setup();const rgba=new Uint8ClampedArray([255,0,0,255,0,255,0,255,0,0,255,255,255,255,255,255,0,0,0,255,17,123,231,255]);
 assert.deepEqual(Array.from(api.encodeRows(rgba,3,2,false)),[0,54,182,18,0,255,0,108]);
 assert.throws(()=>api.encodeRows(rgba,2,2));assert.throws(()=>api.encodeRows(rgba,0,0));
});
test('one full readback per band, bounded readback and freed canvas before first encoded batch',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,dpi:600},plan=await api.makePlan(pdf,o,new Map()),metrics=api.rasterMetrics();
 const {w,h}=api.rasterDimensions(plan.width,plan.height,600/25.4),step=api.bandHeight(w);
 const gen=api.sheetRows(pdf,plan,0,o,{},()=>{},()=>{},metrics);const first=await gen.next();
 assert.equal(first.done,false);assert.equal(s.readbacks.length,1);assert.ok(s.canvases.every(c=>c.width===0&&c.height===0));
 let rows=first.value.length/(w*4+1);for await(const batch of gen)rows+=batch.length/(w*4+1);
 assert.equal(rows,h);assert.equal(metrics.readbackCalls,Math.ceil(h/step));assert.deepEqual(s.readbacks.map(x=>x.slice(0,3)),Array.from({length:Math.ceil(h/step)},()=>[0,0,w]));assert.ok(s.readbacks.every(([, ,w,h])=>w*h*4<=api.MAX_BAND_BYTES));
});
test('grayscale streamed PNG has grayscale IHDR and exact decoded luminance',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,dpi:600,color:false,margin:0};const plan=await api.makePlan(pdf,o,new Map());
 const dir=await fs.promises.mkdtemp(path.join(os.tmpdir(),'pdp-test-'));const file=path.join(dir,'gray.png');
 try{await api.writeSheetPNG(file,pdf,plan,0,o,{},()=>{},()=>{});const p=parsePNG(fs.readFileSync(file));assert.equal(p.colorType,0);assert.equal(p.raw.length,(p.w+1)*p.h);for(const row of [0,1023,1024,p.h-1])assert.deepEqual(Array.from(p.raw.subarray(row*(p.w+1),row*(p.w+1)+3)),[0,19,19]);}finally{await fs.promises.rm(dir,{recursive:true,force:true});}
});
test('cancellation after readback stops encoding and releases all canvases',async()=>{
 const s=setup(),{api,pdf}=s,o={...api.DEFAULTS,dpi:600},plan=await api.makePlan(pdf,o,new Map());let cancelled=false;
 const gen=api.sheetRows(pdf,plan,0,o,{},()=>{if(cancelled)throw Error('Anulowano');},()=>{});await gen.next();cancelled=true;await assert.rejects(gen.next(),/Anulowano/);assert.equal(s.readbacks.length,1);assert.equal(s.counts().cleanups,1);assert.ok(s.canvases.every(c=>c.width===0&&c.height===0));
});

function fakeNative(source){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'pdp-hybrid-'));
 fs.mkdirSync(path.join(root,'native'));try{fs.linkSync(process.execPath,path.join(root,'native','node.exe'));}catch(_){fs.copyFileSync(process.execPath,path.join(root,'native','node.exe'));}
 fs.writeFileSync(path.join(root,'nativeworker.js'),source);return root;
}
const nativeResponse=(first,second)=>`const rl=require('readline').createInterface({input:process.stdin});let n=0;rl.on('line',line=>{if(++n===1){console.log(JSON.stringify(${JSON.stringify(first)}));if(${JSON.stringify(first.status)}!=='ready')rl.close();}else{console.log(JSON.stringify(${JSON.stringify(second)}));rl.close();}});`;
test('hybrid uses raster exactly once when GDI preparation fails before GO',async()=>{
 const root=fakeNative(nativeResponse({status:'error',message:'CreateDCW failed'},{}));
 try{const s=setup({nativeRoot:root});const o={...s.api.DEFAULTS,dpi:150,deviceName:'Brother'};await s.plugin.print({name:'test.pdf'},o,{pdf:s.pdf,task:s.task,printLimit:Infinity});assert.equal(s.counts().prints,1);assert.ok(s.notices.some(x=>x.includes('CreateDCW failed')&&x.includes('rastrowy')));assert.equal(s.counts().destroys,1);}finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('hybrid never resubmits as bitmap after native GO, even if GDI fails',async()=>{
 const root=fakeNative(nativeResponse({status:'ready'},{status:'error',message:'EndPage failed'}));
 try{const s=setup({nativeRoot:root});const o={...s.api.DEFAULTS,dpi:150,deviceName:'Brother'};await s.plugin.print({name:'test.pdf'},o,{pdf:s.pdf,task:s.task,printLimit:Infinity});assert.equal(s.counts().prints,0);assert.equal(s.transforms.length,0);assert.ok(s.notices.some(x=>x.includes('EndPage failed')&&x.includes('kolejkę')));}finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('forced raster does not launch the native worker even if it is available',async()=>{
 const root=fakeNative(`require('fs').writeFileSync('launched','yes');process.exit(1);`);
 try{const s=setup({nativeRoot:root});const o={...s.api.DEFAULTS,engine:'raster',dpi:150,deviceName:'Brother'};await s.plugin.print({name:'test.pdf'},o,{pdf:s.pdf,task:s.task,printLimit:Infinity});assert.equal(s.counts().prints,1);assert.equal(fs.existsSync(path.join(root,'launched')),false);}finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('successful hybrid vector job skips bitmap creation and Electron print',async()=>{
 const root=fakeNative(nativeResponse({status:'ready'},{status:'ok'}));
 try{const s=setup({nativeRoot:root});const o={...s.api.DEFAULTS,dpi:150,deviceName:'Brother'};await s.plugin.print({name:'test.pdf'},o,{pdf:s.pdf,task:s.task,printLimit:Infinity});assert.equal(s.counts().prints,0);assert.equal(s.transforms.length,0);assert.equal(s.plugin.defaults.deviceName,'Brother');assert.ok(s.notices.some(x=>x.includes('zadanie wysłane')));}finally{fs.rmSync(root,{recursive:true,force:true});}
});
