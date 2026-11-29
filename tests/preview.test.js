'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8');
const context=vm.createContext({module:{exports:{}},require:id=>id==='obsidian'?{Plugin:class{},PluginSettingTab:class{},Modal:class{},TFile:class{}}:require(id)});
vm.runInContext(source+"\nmodule.exports={...__pdpLoad('./preview'),...__pdpLoad('./render'),...__pdpLoad('./modal')};",context);
const {previewPixelsPerMM,previewNeedsResize,rasterDimensions,PrintOptions}=context.module.exports;
const dims=(w,h,aw,ah,dpr)=>rasterDimensions(w,h,previewPixelsPerMM(w,h,aw,ah,dpr));
test('larger portrait preview uses available height and preserves A4 proportions',()=>{
 const s=dims(210,297,780,720,1);
 assert.equal(s.h,720);assert.equal(s.w,509);assert.ok(s.h>650);
});
test('landscape preview fits the available width without clipping',()=>{
 const s=dims(297,210,740,640,1);assert.equal(s.w,740);assert.equal(s.h,523);
});
test('high density preview gets more pixels but has a 2048 px side limit',()=>{
 const low=dims(210,297,900,800,1),high=dims(210,297,900,800,2);
 assert.equal(high.h,low.h*2);
 for(const [w,h] of [[210,297],[297,420],[420,297],[215.9,279.4]]){
  const s=dims(w,h,5000,5000,4);assert.ok(s.w<=2048&&s.h<=2048&&s.w*s.h*4<=16*1024*1024);
 }
});
test('unmeasurable stage falls back to a valid preview and invalid paper fails',()=>{
 const s=dims(210,297,0,NaN,NaN);assert.equal(s.h,650);assert.ok(s.w<=480);
 assert.throws(()=>previewPixelsPerMM(0,297,100,100),/rozmiar/);
});
test('preview accounts for stage padding and device pixel ratio',()=>{
 const modal=Object.create(PrintOptions.prototype);
 modal.stage={clientWidth:800,clientHeight:744,ownerDocument:{defaultView:{devicePixelRatio:2,getComputedStyle(){return {paddingTop:'12px',paddingBottom:'12px',paddingLeft:'12px',paddingRight:'12px'};}}}};
 const s=rasterDimensions(210,297,modal.previewScale({width:210,height:297}));assert.equal(s.h,1440);
});
test('resize triggers a new preview without resetting sheet index; ignores minor changes or pending/closed state',()=>{
 const modal=Object.create(PrintOptions.prototype);let calls=[];
 Object.assign(modal,{closed:false,busy:false,pending:false,index:12,plan:{width:210,height:297},previewSize:{w:509,h:720},stage:{clientWidth:800,clientHeight:744},previewScale:()=>720/297,schedule:reset=>calls.push(reset)});
 assert.equal(previewNeedsResize(null,{w:100,h:100}),false);
 modal.refreshPreviewSize();assert.deepEqual(calls,[]);
 modal.previewScale=()=>728/297;modal.refreshPreviewSize();assert.deepEqual(calls,[]);
 modal.previewScale=()=>900/297;modal.refreshPreviewSize();assert.deepEqual(calls,[false]);assert.equal(modal.index,12);
 for(const prop of ['closed','busy','pending']){modal[prop]=true;modal.refreshPreviewSize();modal[prop]=false;}
 modal.plan=null;modal.refreshPreviewSize();assert.deepEqual(calls,[false]);
});
