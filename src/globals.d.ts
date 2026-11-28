// Narrow declarations for Obsidian DOM helpers and the desktop host. No runtime shim.
declare function require(id:string):any;
declare const Buffer:{from(data:ArrayBuffer):Uint8Array};
interface Window { pdfjsLib?:import('./types').PDFLibrary; }
interface ObsidianElementOptions { text?:string; cls?:string; attr?:Record<string,string>; }
interface HTMLElement {
 createEl<K extends keyof HTMLElementTagNameMap>(tag:K,options?:ObsidianElementOptions):HTMLElementTagNameMap[K];
 createDiv(options?:ObsidianElementOptions):HTMLDivElement; setText(text:string):void; empty():void;
}

