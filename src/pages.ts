import {TFile} from './platform';
import type {PDFFile,PrintSettings} from './types';
export const isPDF = (f:unknown): f is PDFFile => f instanceof TFile && f.extension.toLowerCase() === 'pdf';
export function parseRange(input:string, total:number):number[] {
  if (!Number.isSafeInteger(total) || total < 1) throw new Error('PDF nie zawiera stron.');
  if (!input.trim()) return Array.from({length: total}, (_, i) => i + 1);
  const selected = new Set<number>();
  for (const part of input.split(',')) {
    const match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
    if (!match) throw new Error('Niepoprawny zakres. Przykład: 1-3, 5, 8-10.');
    const start = Number(match[1]), end = Number(match[2] || match[1]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end > total || end < start)
      throw new Error(`Wybierz strony od 1 do ${total}.`);
    for (let i = start; i <= end; i++) selected.add(i);
  }
  return [...selected].sort((a,b) => a-b);
}
export function chosenPages(opts:PrintSettings,total:number):number[] {
  let pages:number[];
  if(opts.pageMode==='current'||opts.pageMode==='view') {
    if(opts.currentPage===null||!Number.isInteger(opts.currentPage)||opts.currentPage<1||opts.currentPage>total) throw Error('Nie można ustalić bieżącej strony.');
    pages=[opts.currentPage];
  } else if(opts.pageMode==='range') {
    if(!opts.range.trim()) throw Error('Wpisz zakres stron.');
    pages=parseRange(opts.range,total);
  } else pages=parseRange('',total);
  if(opts.parity==='odd') pages=pages.filter(n=>n%2===1);
  if(opts.parity==='even') pages=pages.filter(n=>n%2===0);
  if(opts.reverse) pages.reverse();
  if(!pages.length) throw Error('Żadna strona nie spełnia wybranych kryteriów.');
  return pages;
}
export function bounded(value:number,min:number,max:number,label:string,integer=false) {
  if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value))) throw Error(`${label}: dopuszczalne wartości ${min}–${max}.`);
  return value;
}

