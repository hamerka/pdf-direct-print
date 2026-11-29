'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8');
const renderCalls=[],drawCalls=[];
const context=vm.createContext({module:{exports:{}},require:id=>id==='obsidian'?{Plugin:class{},PluginSettingTab:class{},Modal:class{},TFile:class{}}:require(id),document:{createElement:()=>{const canvas={width:0,height:0};const ctx={fillRect(){},save(){},restore(){},beginPath(){},rect(){},clip(){},drawImage(img,x,y){drawCalls.push([img.width,img.height,x,y]);},strokeRect(){},getImageData(x,y,w,h){return {data:new Uint8ClampedArray([100,150,200,255])};},putImageData(){}};canvas.getContext=()=>ctx;return canvas;}}});
vm.runInContext(source+"\nmodule.exports={PDFDirectPrint:module.exports,...__pdpLoad('./settings'),...__pdpLoad('./pages'),...__pdpLoad('./pdf'),...__pdpLoad('./layout'),...__pdpLoad('./render'),...__pdpLoad('./printers'),...__pdpLoad('./modal')};",context);
const api=context.module.exports;
const plain=x=>JSON.parse(JSON.stringify(x));
const opts=overrides=>({...api.DEFAULTS,...overrides});
const pdf={numPages:8,async getPage(){return {getViewport:({scale})=>({width:210/25.4*72*scale,height:297/25.4*72*scale}),render(args){renderCalls.push({width:args.canvas.width,height:args.canvas.height,transform:args.transform,scale:args.viewport.width});return {promise:Promise.resolve()};},cleanup(){}};}};
test('all supported DPI values fit all paper sizes in both orientations',()=>{
 assert.deepEqual(plain(api.SUPPORTED_DPI),[150,200,300,600]);
 for(const [w,h] of Object.values(api.PAPERS))for(const dpi of api.SUPPORTED_DPI)for(const [x,y] of [[w,h],[h,w]])assert.deepEqual(plain(api.rasterDimensions(x,y,dpi/25.4)),{w:Math.round(x*dpi/25.4),h:Math.round(y*dpi/25.4)});
 assert.deepEqual(plain(api.rasterDimensions(210,297,600/25.4)),{w:4961,h:7016});
 assert.deepEqual(plain(api.rasterDimensions(297,420,600/25.4)),{w:7016,h:9921});
 assert.throws(()=>api.rasterDimensions(297,420,1200/25.4),/limit/);
});
test('600 DPI renders at full size and tiles cover the printable region',async()=>{
 for(const paper of ['A4','A3','Letter']){
  renderCalls.length=drawCalls.length=0;
  const o=opts({paper,dpi:600,pageMode:'range',range:'1',margin:0,sizing:'fit'});
  const plan=await api.makePlan(pdf,o,new Map());
  const canvas=await api.renderSheet(pdf,plan,0,o,600/25.4,{});
  assert.equal(canvas.width,Math.round(plan.width*600/25.4));assert.equal(canvas.height,Math.round(plan.height*600/25.4));
  assert.ok(renderCalls.length>1);assert.equal(renderCalls.length,drawCalls.length);
  const p=plan.sheets[0].items[0], ppm=600/25.4;
  const x0=Math.max(0,Math.floor(p.x*ppm)), y0=Math.max(0,Math.floor(p.y*ppm));
  const x1=Math.min(canvas.width,Math.ceil((p.x+p.w)*ppm)),y1=Math.min(canvas.height,Math.ceil((p.y+p.h)*ppm));
  const sum=drawCalls.reduce((a,[w,h,x,y])=>{assert.ok(w<=2048&&h<=2048&&x>=x0&&y>=y0&&x+w<=x1&&y+h<=y1);return a+w*h;},0);
  assert.equal(sum,(x1-x0)*(y1-y0));
 }
});
test('preview stays small and uses a single render',async()=>{renderCalls.length=0;const o=opts({dpi:600,pageMode:'range',range:'1'});const plan=await api.makePlan(pdf,o,new Map());const canvas=await api.renderSheet(pdf,plan,0,o,Math.min(480/plan.width,650/plan.height),{});assert.ok(canvas.width<=480&&canvas.height<=650);assert.equal(renderCalls.length,1);});
test('range, parity, reverse, and invalid range',()=>{assert.deepEqual(plain(api.parseRange('1-3, 3, 5',8)),[1,2,3,5]);assert.deepEqual(plain(api.chosenPages(opts({pageMode:'range',range:'1-8',parity:'even',reverse:true}),8)),[8,6,4,2]);assert.throws(()=>api.parseRange('8-9',8));});
test('all layout modes and duplex',async()=>{for(const [mode,count,duplex] of [['size',8,'longEdge'],['multiple',2,'longEdge'],['booklet',4,'shortEdge'],['poster',8,'simplex']]){const o=opts({mode,duplex:true,nup:4,posterScale:50,dpi:600});const plan=await api.makePlan(pdf,o,new Map());assert.equal(plan.sheets.length,count);assert.equal(plan.duplex,duplex);}});
test('direct printing uses selected queue and unavailable queue is rejected',async()=>{const o=opts({deviceName:'Brother',dpi:600});const plan=await api.makePlan(pdf,o,new Map());assert.equal(api.printSettings(o,plan).deviceName,'Brother');assert.equal(api.printSettings(o,plan).silent,true);await assert.rejects(api.verifyPrinter({getPrintersAsync:async()=>[{name:'Other'}]},'Brother'));});
test('saved printer and 600 DPI are restored on plugin load',async()=>{const p=new api.PDFDirectPrint();p.loadData=async()=>({deviceName:'Brother',dpi:600});p.addCommand=()=>{};p.addSettingTab=()=>{};p.registerEvent=()=>{};p.registerInterval=()=>{};p.app={workspace:{on(){},onLayoutReady(){}}};context.window={setInterval:()=>1};await p.onload();assert.equal(p.defaults.dpi,600);assert.equal(p.defaults.deviceName,'Brother');});

test('rendering a borrowed page does not call cleanup on the native viewer page',async()=>{
 let cleanups=0;const doc={numPages:1,async getPage(){return {getViewport:({scale})=>({width:595*scale,height:842*scale}),render:()=>({promise:Promise.resolve()}),cleanup(){cleanups++;}};}};
 const o=opts({dpi:150});const plan=await api.makePlan(doc,o,new Map());
 await api.renderSheet(doc,plan,0,o,2,{borrowed:{}});assert.equal(cleanups,0);
 await api.renderSheet(doc,plan,0,o,2,{});assert.equal(cleanups,1);
});

test('settings force-raster switch persists independently of legacy engine and DPI remains configurable',async()=>{
 const p=new api.PDFDirectPrint();let saved;let tab;p.loadData=async()=>({engine:'raster',deviceName:'Brother',dpi:600});p.saveData=async data=>{saved=data;};p.addCommand=()=>{};p.addSettingTab=t=>{tab=t;};p.registerEvent=()=>{};p.registerInterval=()=>{};p.app={workspace:{on(){},onLayoutReady(){}}};context.window={setInterval:()=>1};await p.onload();assert.ok(tab);assert.equal(p.defaults.engine,'auto');assert.equal(p.defaults.dpi,600);
 await p.updatePreference('raster',300);assert.equal(saved.forceRaster,true);assert.equal(saved.dpi,300);assert.equal(saved.deviceName,'Brother');assert.equal('engine' in saved,false);
 p.loadData=async()=>saved;await p.onload();assert.equal(p.defaults.engine,'raster');await p.updatePreference('auto');assert.equal(saved.forceRaster,false);assert.equal(saved.dpi,300);
});
