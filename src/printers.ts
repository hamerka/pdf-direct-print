import type {ElectronRemote,WebContents} from './platform';
import type {Printer,PrinterInfo,PrintSettings,PrintPlan} from './types';
export function getElectronRemote():ElectronRemote {
  try { const remote = require('@electron/remote'); if (remote.BrowserWindow) return remote; } catch (_) {}
  try { const remote = require('electron').remote; if (remote && remote.BrowserWindow) return remote; } catch (_) {}
  throw new Error('Obsidian nie udostępnia Electron BrowserWindow. Spróbuj zaktualizować instalator Obsidiana.');
}
export function getBrowserWindow() { return getElectronRemote().BrowserWindow; }
export function normalizePrinters(list:PrinterInfo[]):Printer[] {
  if (!Array.isArray(list)) throw new Error('System nie zwrócił listy drukarek.');
  const unique = new Map<string,Printer>();
  for (const p of list) {
    if (!p || typeof p.name !== 'string' || !p.name.trim() || unique.has(p.name)) continue;
    const label = (typeof p.displayName === 'string' && p.displayName.trim()) || p.name;
    unique.set(p.name, {name:p.name, label, isDefault:p.isDefault === true});
  }
  const printers = [...unique.values()];
  return printers.sort((a,b) => Number(b.isDefault)-Number(a.isDefault) || a.label.localeCompare(b.label,'pl') || a.name.localeCompare(b.name));
}
export async function readPrinters(contents:WebContents) {
  if (!contents) throw new Error('Brak dostępu do Electron webContents.');
  if (typeof contents.getPrintersAsync === 'function') return normalizePrinters(await contents.getPrintersAsync());
  if (typeof contents.getPrinters === 'function') return normalizePrinters(contents.getPrinters());
  throw new Error('Ta wersja Electron nie udostępnia listy drukarek.');
}
export async function listSystemPrinters() {
  const remote = getElectronRemote();
  if (typeof remote.getCurrentWebContents === 'function') return readPrinters(remote.getCurrentWebContents());
  if (typeof remote.getCurrentWindow === 'function') return readPrinters(remote.getCurrentWindow().webContents);
  throw new Error('Nie można odczytać listy drukarek.');
}
export function printSettings(opts:PrintSettings,plan:PrintPlan) {
  const direct=!!opts.deviceName;
  return {silent:direct,printBackground:true,landscape:plan.landscape,pageSize:opts.paper,margins:{marginType:'none'},scaleFactor:100,duplexMode:plan.duplex,color:opts.color,copies:opts.copies,collate:true,...(direct?{deviceName:opts.deviceName}:{})};
}
export async function verifyPrinter(contents:WebContents,name?:string){if(name&&!(await readPrinters(contents)).some(p=>p.name===name))throw Error('Wybrana drukarka nie jest już na liście systemowej. Wybierz urządzenie ponownie.');}

