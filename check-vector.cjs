'use strict';
const path=require('node:path');
const koffi=require(path.join(__dirname,'native','node_modules','koffi'));
const pdf=koffi.load(path.join(__dirname,'native','pdfium.dll'));
for(const name of ['FPDF_InitLibrary','FPDF_DestroyLibrary','FPDF_LoadDocument','FPDF_CloseDocument','FPDF_GetSecurityHandlerRevision','FPDF_GetPageCount','FPDF_GetFormType','FPDF_GetLastError','FPDF_SetPrintMode','FPDF_LoadPage','FPDF_ClosePage','FPDF_RenderPage'])pdf.func(name,'void',[]);
const init=pdf.func('void FPDF_InitLibrary()'),destroy=pdf.func('void FPDF_DestroyLibrary()');
init();try{if(!pdf.func('int FPDF_SetPrintMode(int mode)')(0))throw Error('PDFium EMF unavailable');}finally{destroy();}
console.log('PDFium EMF: OK');
