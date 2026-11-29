// Public data contracts used by the print engine. All geometry is in millimetres
// except the normalised visible fragment and the PDF.js viewport (points/pixels).
export type DPI = 150 | 200 | 300 | 600;
export type Paper = 'A4' | 'A3' | 'Letter';
export type Orientation = 'auto' | 'portrait' | 'landscape';
export type Edge = 'longEdge' | 'shortEdge';
export type Duplex = 'simplex' | Edge;
export type LayoutMode = 'size' | 'multiple' | 'booklet' | 'poster';
export type Sizing = 'fit' | 'shrink' | 'actual' | 'custom';
export interface Rect { x:number; y:number; w:number; h:number; }
export interface Size { w:number; h:number; }
export interface VisiblePart extends Rect { ratio:number; }
export interface PrintSettings {
 engine?:'raster'|'vector'|'auto'; range:string; pageMode:'all'|'current'|'range'|'view'; parity:'all'|'odd'|'even'; reverse:boolean;
 currentPage:number|null; visiblePart?:VisiblePart|null; paper:Paper; orientation:Orientation;
 dpi:DPI; deviceName:string; copies:number; mode:LayoutMode; sizing:Sizing; percent:number;
 margin:number; duplex:boolean; edge:Edge; color:boolean; nup:number; order:'row'|'column'|'reverseRow';
 border:boolean; posterScale:number; overlap:number; binding:'left'|'right';
}
export interface Placement extends Rect { page:number; clip:Rect; scale:number; }
export interface Sheet { items:Placement[]; label:string; }
export interface PrintPlan { width:number; height:number; pages:number[]; sheets:Sheet[]; duplex:Duplex; landscape:boolean; }
export interface Printer { name:string; label:string; isDefault:boolean; }
export interface PrinterInfo { name?:string; displayName?:string; isDefault?:boolean; }
export interface RenderTask { promise:Promise<unknown>; cancel():void; }
export interface PDFPage { getViewport(options:{scale:number}):{width:number;height:number}; render(options:{canvasContext:CanvasRenderingContext2D;canvas:HTMLCanvasElement;viewport:{width:number;height:number};transform:number[];intent:'print';background:string}):RenderTask; cleanup():unknown; }
export interface PDFTask { promise:Promise<PDFDocument>; destroyed?:boolean; destroy():Promise<unknown>; onPassword?:((update:(password:string)=>void,reason:number)=>void)|null; }
export interface PDFDocument { numPages:number; loadingTask?:PDFTask; getPage(n:number):Promise<PDFPage>; getPermissions():Promise<Iterable<number>|null>; }
export interface PermissionFlags { PRINT?:number; PRINT_HIGH_QUALITY?:number; }
export interface PDFLibrary { getDocument(options:{data:Uint8Array;isEvalSupported:boolean}):PDFTask; PasswordResponses?:{INCORRECT_PASSWORD:number}; PermissionFlag?:PermissionFlags; }
// Obsidian's PDF viewer is private and varies across releases; only this adapter
// describes its optional fields. They are still checked at runtime.
export interface PDFFile { name:string; path:string; extension:string; stat?:{mtime:number}; }
export interface PDFViewer { currentPageNumber?:number; pdfDocument?:PDFDocument|null; }
export interface PDFViewerWrapper extends PDFViewer { pdfViewer?:PDFViewer|null; pdfLoadingTask?:PDFTask; }
export interface PDFViewerChild { file?:PDFFile; unloaded?:boolean; pdfViewer?:PDFViewerWrapper; }
export interface PDFView { file?:PDFFile; containerEl?:HTMLElement; viewer?:{child?:PDFViewerChild;pdfViewerChild?:PDFViewerChild;pdfViewer?:PDFViewer}; getState?():{page?:number}; }
export interface BorrowedPDF { view:PDFView; file:PDFFile; pdf:PDFDocument; mtime?:number; }
export interface PDFSession { pdf?:PDFDocument|null; task?:PDFTask|null; borrowed?:BorrowedPDF|null; printLimit?:number; cancelled?:boolean; closed?:boolean; render?:RenderTask|null; cancelPDFLoad?:((error?:unknown)=>void)|null; requestPassword?(update:(password:string)=>void,incorrect:boolean):void; }
export interface LoadedPDF extends PDFSession { pdf:PDFDocument|null|undefined; }
export type Check = ()=>void;
export interface PrintJob extends PDFSession { cancelled:boolean; submitted:boolean; win: import('./platform').PrintWindow|null; dir:string|null; progress:import('./progress').PreparationProgress|null; }

