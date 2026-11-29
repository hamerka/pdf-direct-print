'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');

test('standalone main.js exports the Obsidian Plugin subclass with no external npm dependency',()=>{
 const requested=[];
 const Plugin=class{};
 const source=fs.readFileSync(path.join(root,'main.js'),'utf8');
 const context=vm.createContext({module:{exports:{}},require(id){
   requested.push(id);
   if(id==='obsidian')return {Plugin,PluginSettingTab:class{},Modal:class{},TFile:class{}};
   assert.ok(['fs','path','os'].includes(id),`Unexpected host dependency: ${id}`);
   return require(id);
 }});
 vm.runInContext(source,context);
 assert.equal(Object.getPrototypeOf(context.module.exports),Plugin);
 for(const method of ['onload','onunload','openOptions','print','refresh'])assert.equal(typeof context.module.exports.prototype[method],'function');
 assert.deepEqual(requested.sort(),['fs','obsidian','os','path']);
});

test('manifest identity stays compatible with existing installation and versions agree',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
 assert.equal(manifest.id,'pdf-direct-print');assert.equal(manifest.isDesktopOnly,true);
 assert.equal(manifest.version,'0.6.2');assert.equal(pkg.version,manifest.version);
});
