import type { PDFFile, PDFView, PDFLibrary, PrinterInfo } from './types';
export interface NoticeInstance { hide():void; setMessage(message:string):void; }
export interface Dropdown { selectEl:HTMLSelectElement; addOption(value:string,label:string):this; setValue(value:string):this; onChange(cb:(value:string)=>void):this; setDisabled(disabled:boolean):this; }
export interface Toggle { setValue(value:boolean):this; onChange(cb:(value:boolean)=>void):this; setDisabled(disabled:boolean):this; }
export interface TextInput { inputEl:HTMLInputElement; setValue(value:string):this; setPlaceholder(value:string):this; onChange(cb:(value:string)=>void):this; }
export interface Button { setIcon(icon:string):this; setTooltip(text:string):this; onClick(cb:()=>void):this; setDisabled(disabled:boolean):this; }
interface SettingInstance { setName(name:string):this; setDesc(desc:string):this; addDropdown(cb:(d:Dropdown)=>void):this; addToggle(cb:(t:Toggle)=>void):this; addText(cb:(t:TextInput)=>void):this; addButton(cb:(b:Button)=>void):this; }
interface MenuItem { setTitle(title:string):this; setIcon(icon:string):this; onClick(cb:()=>void):this; }
interface Menu { addItem(cb:(item:MenuItem)=>void):void; }
interface Leaf { view:PDFView; }
interface Workspace { getActiveFile():PDFFile|null; getLeavesOfType(type:string):Leaf[]; activeLeaf?:Leaf|null; on(event:'file-menu',cb:(menu:Menu,file:PDFFile)=>void):unknown; on(event:'layout-change'|'active-leaf-change'|'file-open',cb:()=>void):unknown; onLayoutReady(cb:()=>void):void; }
export interface App { workspace:Workspace; vault:{readBinary(file:PDFFile):Promise<ArrayBuffer>;adapter?:{getFullPath?(path:string):string}}; }
interface SettingTabInstance { containerEl:HTMLElement; display():void; }
interface PluginInstance { addSettingTab(tab:SettingTabInstance):void; app:App; manifest?:{dir?:string}; loadData():Promise<any>; saveData(data:unknown):Promise<void>; addCommand(command:{id:string;name:string;checkCallback:(checking:boolean)=>boolean}):void; registerEvent(event:unknown):void; registerInterval(id:number):void; }
interface ModalInstance { app:App; contentEl:HTMLElement; titleEl:HTMLElement; modalEl:HTMLElement; open():void; close():void; }
interface ObsidianAPI { PluginSettingTab:new(app:App,plugin:PluginInstance)=>SettingTabInstance; Plugin:new (...args:any[])=>PluginInstance; Modal:new(app:App)=>ModalInstance; Setting:new(el:HTMLElement)=>SettingInstance; Notice:new(message:string,duration?:number)=>NoticeInstance; TFile:new(...args:any[])=>PDFFile; setIcon(el:HTMLElement,icon:string):void; loadPdfJs?:()=>Promise<PDFLibrary>; }
export const {Plugin,PluginSettingTab,Modal,Setting,Notice,TFile,setIcon,loadPdfJs}=require('obsidian') as ObsidianAPI;
export interface WebContents { getPrintersAsync?():Promise<PrinterInfo[]>; getPrinters?():PrinterInfo[]; executeJavaScript(code:string):Promise<unknown>; print(settings:unknown,callback:(success:boolean,reason?:string)=>void):void; }
export interface PrintWindow { webContents:WebContents; loadFile(path:string):Promise<void>; show():void; focus():void; once(event:'closed',cb:()=>void):void; isDestroyed():boolean; destroy():void; }
export interface ElectronRemote { BrowserWindow:new(options:unknown)=>PrintWindow; getCurrentWebContents?():WebContents; getCurrentWindow?():PrintWindow; }
export interface FileSystem { mkdtemp(prefix:string):Promise<string>; writeFile(path:string,data:Uint8Array|string,encoding?:string):Promise<void>; rm(path:string,options:{recursive:boolean;force:boolean;maxRetries:number;retryDelay:number}):Promise<void>; }
export const fs:FileSystem=require('fs').promises;
export const path:{join(...parts:string[]):string}=require('path');
export const os:{tmpdir():string}=require('os');

