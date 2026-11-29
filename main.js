// GENERATED from src/*.ts by npm run build. Do not edit directly.
'use strict';
const __pdpLoad = (() => {
  const hostRequire = require;
  const factories = {
"./layout": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MM_PER_PT = void 0;
exports.getSize = getSize;
exports.gridShape = gridShape;
exports.placement = placement;
exports.makePlan = makePlan;
const settings_1 = require("./settings");
const pages_1 = require("./pages");
exports.MM_PER_PT = 25.4 / 72;
const MAX_SIDES = 2000;
const rect = (x, y, w, h) => ({ x, y, w, h });
async function getSize(pdf, n, cache) {
    if (!cache.has(n)) {
        const page = await pdf.getPage(n), v = page.getViewport({ scale: 1 });
        if (!(v.width > 0 && v.height > 0 && Number.isFinite(v.width) && Number.isFinite(v.height)))
            throw Error(`Nieprawidłowy rozmiar strony ${n}.`);
        cache.set(n, { w: v.width * exports.MM_PER_PT, h: v.height * exports.MM_PER_PT });
    }
    return cache.get(n);
}
function gridShape(n, landscape) {
    if (n === 2)
        return landscape ? [2, 1] : [1, 2];
    if (n === 4)
        return [2, 2];
    if (n === 6)
        return landscape ? [3, 2] : [2, 3];
    if (n === 9)
        return [3, 3];
    if (n === 16)
        return [4, 4];
    throw Error('Nieobsługiwana liczba stron na arkuszu.');
}
function placement(page, size, cell, mode = 'fit', percent = 100) {
    const fit = Math.min(cell.w / size.w, cell.h / size.h);
    const scale = mode === 'fit' ? fit : mode === 'shrink' ? Math.min(1, fit) : mode === 'actual' ? 1 : percent / 100;
    const w = size.w * scale, h = size.h * scale;
    return { page, x: cell.x + (cell.w - w) / 2, y: cell.y + (cell.h - h) / 2, w, h, clip: cell, scale };
}
async function makePlan(pdf, opts, cache, check = () => { }, yieldWork) {
    const pages = (0, pages_1.chosenPages)(opts, pdf.numPages);
    if (!Object.hasOwn(settings_1.PAPERS, opts.paper))
        throw Error('Nieznany format papieru.');
    (0, pages_1.bounded)(opts.margin, 0, 30, 'Margines');
    (0, pages_1.bounded)(opts.copies, 1, 99, 'Liczba kopii', true);
    if (!settings_1.SUPPORTED_DPI.includes(opts.dpi))
        throw Error('Nieprawidłowa rozdzielczość.');
    if (opts.mode === 'size' && opts.sizing === 'custom')
        (0, pages_1.bounded)(opts.percent, 10, 500, 'Skala');
    if (opts.mode === 'poster') {
        (0, pages_1.bounded)(opts.posterScale, 10, 500, 'Skala plakatu');
        (0, pages_1.bounded)(opts.overlap, 0, 30, 'Zakładka');
    }
    const crop = opts.pageMode === 'view' ? opts.visiblePart : null;
    if (opts.pageMode === 'view' && !crop)
        throw Error('Nie można ustalić widocznego fragmentu.');
    let measured = 0;
    const sizeFor = async (n) => {
        check();
        if (yieldWork && ++measured % 16 === 0) {
            await yieldWork();
            check();
        }
        const size = await getSize(pdf, n, cache);
        check();
        if (!crop)
            return size;
        if (Math.abs(crop.ratio / (size.w / size.h) - 1) > 0.03)
            throw Error('Bieżący widok ma inną orientację niż PDF. Przywróć oryginalny obrót strony.');
        return { w: size.w * crop.w, h: size.h * crop.h };
    };
    const first = await sizeFor(pages[0]);
    check();
    const landscape = opts.mode === 'booklet' || opts.orientation === 'landscape' || (opts.orientation === 'auto' && first.w > first.h);
    const paper = settings_1.PAPERS[opts.paper];
    const [width, height] = landscape ? [paper[1], paper[0]] : paper;
    const area = rect(opts.margin, opts.margin, width - 2 * opts.margin, height - 2 * opts.margin);
    const sheets = [];
    const push = (items, label) => { if (sheets.length >= MAX_SIDES)
        throw Error(`Limit ${MAX_SIDES} stron wydruku. Zmniejsz zakres lub skalę.`); sheets.push({ items, label }); };
    const fitInto = async (n, cell) => { if (n === null)
        return null; const s = await sizeFor(n); check(); return placement(n, s, cell); };
    if (opts.mode === 'size') {
        for (const n of pages) {
            const size = await sizeFor(n);
            check();
            push([placement(n, size, area, opts.sizing, opts.percent)], `Strona PDF ${n}`);
        }
    }
    else if (opts.mode === 'multiple') {
        const [cols, rows] = gridShape(opts.nup, landscape), gap = 2;
        const w = (area.w - gap * (cols - 1)) / cols, h = (area.h - gap * (rows - 1)) / rows;
        for (let i = 0; i < pages.length; i += opts.nup) {
            const group = pages.slice(i, i + opts.nup), items = [];
            for (let j = 0; j < group.length; j++) {
                const c = opts.order === 'column' ? Math.floor(j / rows) : opts.order === 'reverseRow' ? cols - 1 - j % cols : j % cols;
                const r = opts.order === 'column' ? j % rows : Math.floor(j / cols);
                items.push((await fitInto(group[j], rect(area.x + c * (w + gap), area.y + r * (h + gap), w, h))));
            }
            push(items, `Strony PDF: ${group.join(', ')}`);
        }
    }
    else if (opts.mode === 'booklet') {
        const padded = pages.slice();
        while (padded.length % 4)
            padded.push(null);
        const cells = [rect(area.x, area.y, area.w / 2, area.h), rect(area.x + area.w / 2, area.y, area.w / 2, area.h)];
        for (let i = 0; i < padded.length / 4; i++) {
            const pairs = [[padded[padded.length - 1 - 2 * i], padded[2 * i]], [padded[2 * i + 1], padded[padded.length - 2 - 2 * i]]];
            for (let side = 0; side < 2; side++) {
                const pair = opts.binding === 'right' ? pairs[side].slice().reverse() : pairs[side];
                const items = [];
                for (let j = 0; j < 2; j++) {
                    const item = await fitInto(pair[j], cells[j]);
                    if (item)
                        items.push(item);
                }
                push(items, `Arkusz ${i + 1}, ${side ? 'tył' : 'przód'}: ${pair.map(n => n ?? 'pusta').join(' | ')}`);
            }
        }
    }
    else if (opts.mode === 'poster') {
        const scale = opts.posterScale / 100, dx = area.w - opts.overlap, dy = area.h - opts.overlap;
        if (dx <= 0 || dy <= 0)
            throw Error('Zakładka jest zbyt duża.');
        for (const n of pages) {
            const size = await sizeFor(n);
            check();
            const w = size.w * scale, h = size.h * scale;
            const cols = Math.max(1, Math.ceil((w - opts.overlap) / dx - 1e-9)), rows = Math.max(1, Math.ceil((h - opts.overlap) / dy - 1e-9));
            if (cols * rows > MAX_SIDES - sheets.length)
                throw Error('Zbyt wiele arkuszy plakatu. Zmniejsz skalę.');
            for (let r = 0; r < rows; r++)
                for (let c = 0; c < cols; c++) {
                    const x = area.x - c * dx + (cols === 1 ? Math.max(0, (area.w - w) / 2) : 0), y = area.y - r * dy + (rows === 1 ? Math.max(0, (area.h - h) / 2) : 0);
                    push([{ page: n, x, y, w, h, clip: area, scale }], `PDF ${n} · kafel ${r * cols + c + 1}/${rows * cols}`);
                }
        }
    }
    else
        throw Error('Nieznany tryb układu.');
    if (crop)
        for (const sheet of sheets)
            for (const p of sheet.items) {
                const c = p.clip, l = Math.max(p.x, c.x), t = Math.max(p.y, c.y), r = Math.min(p.x + p.w, c.x + c.w), b = Math.min(p.y + p.h, c.y + c.h);
                p.clip = rect(l, t, Math.max(0, r - l), Math.max(0, b - t));
                p.w /= crop.w;
                p.h /= crop.h;
                p.x -= crop.x * p.w;
                p.y -= crop.y * p.h;
            }
    const duplex = opts.mode === 'booklet' ? 'shortEdge' : opts.mode === 'poster' || !opts.duplex ? 'simplex' : opts.edge;
    return { width, height, pages, sheets, duplex, landscape };
}

},
"./main": function(module, exports, require) {
"use strict";
const platform_1 = require("./platform");
const settings_1 = require("./settings");
const pages_1 = require("./pages");
const pdf_1 = require("./pdf");
const modal_1 = require("./modal");
const printers_1 = require("./printers");
const layout_1 = require("./layout");
const render_1 = require("./render");
const png_1 = require("./png");
const vector_1 = require("./vector");
const progress_1 = require("./progress");
class PDFDirectPrint extends platform_1.Plugin {
    async onload() {
        this.buttons = new Set();
        this.job = null;
        this.optionsModal = null;
        this.stopped = false;
        this.defaults = { ...settings_1.DEFAULTS };
        try {
            const saved = await this.loadData();
            if (saved) {
                this.defaults.engine = (0, settings_1.savedEngine)(saved);
                if (Object.hasOwn(settings_1.PAPERS, saved.paper))
                    this.defaults.paper = saved.paper;
                if (['auto', 'portrait', 'landscape'].includes(saved.orientation))
                    this.defaults.orientation = saved.orientation;
                if (settings_1.SUPPORTED_DPI.includes(saved.dpi))
                    this.defaults.dpi = saved.dpi;
                if (typeof saved.deviceName === 'string')
                    this.defaults.deviceName = saved.deviceName;
                if (typeof saved.duplex === 'boolean')
                    this.defaults.duplex = saved.duplex;
                if (['longEdge', 'shortEdge'].includes(saved.edge))
                    this.defaults.edge = saved.edge;
                if (typeof saved.margin === 'number' && saved.margin >= 0 && saved.margin <= 30)
                    this.defaults.margin = saved.margin;
            }
        }
        catch (_) { }
        if (this.stopped)
            return;
        this.addSettingTab(new PrintPreferences(this));
        this.addCommand({ id: 'print-current-pdf', name: 'Drukuj otwarty PDF', checkCallback: checking => {
                const file = this.app.workspace.getActiveFile();
                if (!(0, pages_1.isPDF)(file))
                    return false;
                if (!checking)
                    this.openOptions(file);
                return true;
            } });
        this.registerEvent(this.app.workspace.on('file-menu', (menu, file) => {
            if ((0, pages_1.isPDF)(file))
                menu.addItem(item => item.setTitle('Drukuj PDF').setIcon('printer').onClick(() => this.openOptions(file)));
        }));
        this.registerEvent(this.app.workspace.on('layout-change', () => this.refresh()));
        this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.refresh()));
        this.registerEvent(this.app.workspace.on('file-open', () => this.refresh()));
        this.app.workspace.onLayoutReady(() => { if (!this.stopped)
            this.refresh(); });
        this.registerInterval(window.setInterval(() => this.refresh(), 1000));
    }
    async persistPreferences() {
        const { engine, ...rest } = this.defaults;
        await this.saveData({ ...rest, forceRaster: engine === 'raster' });
    }
    async updatePreference(engine, dpi) {
        if (engine !== undefined)
            this.defaults.engine = engine;
        if (dpi !== undefined)
            this.defaults.dpi = dpi;
        try {
            await this.persistPreferences();
        }
        catch (e) {
            new platform_1.Notice('Nie udało się zapisać ustawień PDF Direct Print.');
            console.warn(e);
        }
    }
    refresh() {
        if (this.stopped)
            return;
        const current = new Set();
        for (const leaf of this.app.workspace.getLeavesOfType('pdf')) {
            const view = leaf.view, root = view && view.containerEl;
            if (!root || !(0, pages_1.isPDF)(view.file))
                continue;
            const target = root.querySelector('.pdf-toolbar-right') || root.querySelector('.pdf-toolbar') || root.querySelector('.view-actions');
            if (!target)
                continue;
            let button = [...this.buttons].find(b => b._pdfPrintView === view);
            if (!button) {
                button = root.ownerDocument.createElement('button');
                button.type = 'button';
                button.className = 'clickable-icon pdf-direct-print-button';
                button.title = 'Drukuj PDF';
                button.setAttribute('aria-label', 'Drukuj PDF');
                (0, platform_1.setIcon)(button, 'printer');
                button._pdfPrintView = view;
                button.onclick = e => { e.preventDefault(); e.stopPropagation(); if ((0, pages_1.isPDF)(view.file))
                    this.openOptions(view.file, view); };
                this.buttons.add(button);
            }
            if (button.parentElement !== target)
                target.appendChild(button);
            current.add(button);
        }
        for (const button of this.buttons)
            if (!current.has(button)) {
                button.remove();
                this.buttons.delete(button);
            }
    }
    openOptions(file, view) {
        if (this.stopped)
            return;
        if (this.job || this.optionsModal) {
            new platform_1.Notice('Drukowanie PDF jest już w toku.');
            return;
        }
        view = view || this.app.workspace.getLeavesOfType('pdf').find(l => l.view?.file?.path === file.path && l === this.app.workspace.activeLeaf)?.view || this.app.workspace.getLeavesOfType('pdf').find(l => l.view?.file?.path === file.path)?.view;
        this.optionsModal = new modal_1.PrintOptions(this.app, file, this.defaults, (0, pdf_1.currentPageOf)(view), (0, pdf_1.visiblePartOf)(view, (0, pdf_1.currentPageOf)(view)), (opts, loaded) => { void this.print(file, opts, loaded); }, () => { this.optionsModal = null; }, view);
        this.optionsModal.open();
    }
    async print(file, opts, loaded) {
        if (this.job || this.stopped) {
            await (0, pdf_1.destroyPDFTask)(loaded?.task);
            return;
        }
        const job = { cancelled: false, submitted: false, win: null, task: loaded?.task || null, borrowed: loaded?.borrowed || null, render: null, dir: null, progress: null };
        this.job = job;
        const check = () => { if (job.cancelled || this.stopped)
            throw Error('Anulowano.'); (0, pdf_1.checkBorrowedPDF)(job); };
        const started = Date.now(), metrics = (0, png_1.rasterMetrics)();
        try {
            job.progress = new progress_1.PreparationProgress(this.app, file.name, () => { (0, progress_1.cancelPreparation)(job); });
            job.progress.open();
            await (0, png_1.yieldToUI)();
            check();
            this.defaults = { ...this.defaults, paper: opts.paper, orientation: opts.orientation, duplex: opts.duplex, edge: opts.edge, margin: opts.margin };
            try {
                await this.persistPreferences();
            }
            catch (_) { }
            check();
            job.progress.update('Odczytywanie dokumentu…');
            const pdf = loaded?.pdf || await (0, pdf_1.openPDF)(this.app, file, job);
            check();
            (0, pdf_1.checkPrintQuality)(loaded?.printLimit ?? job.printLimit, opts.dpi);
            job.progress.update('Obliczanie układu stron…');
            const plan = await (0, layout_1.makePlan)(pdf, opts, new Map(), check, png_1.yieldToUI);
            check();
            job.dir = await platform_1.fs.mkdtemp(platform_1.path.join(platform_1.os.tmpdir(), 'obsidian-pdf-print-'));
            check();
            if (opts.engine !== 'raster') {
                const limit = loaded?.printLimit ?? job.printLimit;
                let reason = (0, vector_1.vectorReason)(opts, limit, require('process').platform);
                const dir = this.manifest?.dir;
                const root = dir && this.app.vault.adapter?.getFullPath?.(dir);
                if (!root && !reason)
                    reason = 'Nie można ustalić folderu wtyczki PDFium.';
                if (!reason && root) {
                    job.progress.update('PDFium: przygotowanie oryginalnego dokumentu…');
                    const stamp = file.stat?.mtime, original = await this.app.vault.readBinary(file);
                    check();
                    if (stamp !== file.stat?.mtime)
                        throw Error('Plik zmienił się podczas odczytu.');
                    const source = platform_1.path.join(job.dir, 'original.pdf');
                    await platform_1.fs.writeFile(source, new Uint8Array(original));
                    check();
                    const result = await (0, vector_1.runNative)(root, { file: source, title: file.name, opts, plan, pageCount: pdf.numPages }, () => {
                        check();
                        job.submitted = true;
                        job.progress?.finish();
                        job.progress = null;
                        new platform_1.Notice('PDFium: przekazywanie wydruku do systemu Windows…', 5000);
                    }, check);
                    if (result.status === 'ok') {
                        this.defaults.deviceName = opts.deviceName;
                        try {
                            await this.persistPreferences();
                        }
                        catch (_) { }
                        if (!this.stopped)
                            new platform_1.Notice('PDFium: zadanie wysłane do systemu Windows.');
                        return;
                    }
                    if (job.submitted || result.status === 'error')
                        throw Error((result.message || 'PDFium: błąd wydruku.') + ' Sprawdź kolejkę przed ponowieniem. W razie potrzeby włącz Wymuś druk rastrowy w ustawieniach.');
                    reason = result.message || 'PDFium niedostępny.';
                }
                check();
                new platform_1.Notice((reason || 'PDFium niedostępny.') + ' Przełączono na druk rastrowy.', 7000);
            }
            const BrowserWindow = (0, printers_1.getBrowserWindow)();
            const layoutMs = Date.now() - started, rasterStart = Date.now();
            for (let i = 0; i < plan.sheets.length; i++) {
                check();
                const message = `Przygotowywanie strony wydruku ${i + 1} z ${plan.sheets.length}…`;
                job.progress.update(message, (0, progress_1.renderPercent)(i, plan.sheets.length));
                await (0, png_1.yieldToUI)();
                check();
                await (0, png_1.writeSheetPNG)(platform_1.path.join(job.dir, `page-${i + 1}.png`), pdf, plan, i, opts, job, check, fraction => job.progress?.update(message, (0, progress_1.renderPercent)(i, plan.sheets.length, fraction)), metrics);
                check();
            }
            const rasterMs = Date.now() - rasterStart, finalStart = Date.now();
            // No further PDF.js operations are needed; release an owned session before
            // Chromium begins decoding page images. Never destroy a borrowed session.
            await (0, pdf_1.releasePDF)(job);
            if (loaded) {
                loaded.pdf = null;
                loaded.task = null;
                loaded.borrowed = null;
            }
            check();
            job.progress.update('Przygotowywanie dokumentu dla drukarki…', 100);
            await (0, png_1.yieldToUI)();
            check();
            const html = platform_1.path.join(job.dir, 'print.html');
            await platform_1.fs.writeFile(html, (0, render_1.makeHTML)(file.name, plan), 'utf8');
            check();
            const win = new BrowserWindow({ width: 900, height: 750, show: false, autoHideMenuBar: true, title: 'PDF Direct Print', webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true } });
            job.win = win;
            await win.loadFile(html);
            check();
            await win.webContents.executeJavaScript(`Promise.all(Array.from(document.images,img=>new Promise((resolve,reject)=>{const ready=()=>img.naturalWidth>0?resolve(true):reject(new Error('Nie udało się wczytać obrazu wydruku.'));if(img.complete)ready();else{img.addEventListener('load',ready,{once:true});img.addEventListener('error',()=>reject(new Error('Nie udało się wczytać obrazu wydruku.')),{once:true});}}))).then(()=>true)`);
            check();
            const settings = (0, printers_1.printSettings)(opts, plan);
            await (0, printers_1.verifyPrinter)(win.webContents, settings.deviceName);
            check();
            const handoffMs = Date.now() - finalStart;
            console.info('PDF Direct Print 0.6.2 — przygotowanie (ms)', { sheets: plan.sheets.length, dpi: opts.dpi, layoutMs, rasterMs, pdfRenderMs: metrics.renderMs, pixelConversionMs: metrics.pixelsMs, pixelReadbackMs: metrics.readbackMs, rowEncodingMs: metrics.rowEncodingMs, readbackCalls: metrics.readbackCalls, handoffMs, totalMs: Date.now() - started });
            job.submitted = true;
            job.progress.finish();
            job.progress = null;
            if (!settings.silent) {
                win.show();
                win.focus();
            }
            const printStart = Date.now();
            const result = await new Promise((resolve, reject) => { const closed = () => resolve({ success: false, reason: 'cancelled' }); win.once('closed', closed); try {
                win.webContents.print(settings, (success, reason) => resolve({ success, reason }));
            }
            catch (e) {
                reject(e);
            } });
            check();
            console.info('PDF Direct Print 0.6.2 — odpowiedź systemu (ms)', { durationMs: Date.now() - printStart, success: result.success });
            if (result.success) {
                if (settings.deviceName) {
                    this.defaults.deviceName = settings.deviceName;
                    try {
                        await this.persistPreferences();
                    }
                    catch (e) {
                        console.warn('PDF Direct Print: nie udało się zapisać drukarki', e);
                        if (!this.stopped)
                            new platform_1.Notice('Nie udało się zapamiętać drukarki na dysku.');
                    }
                }
                if (!this.stopped)
                    new platform_1.Notice(settings.deviceName ? `PDF Direct Print: wysłano zadanie do ${settings.deviceName}.` : 'PDF Direct Print: wysłano zadanie drukowania.');
            }
            else if (/cancel/i.test(result.reason || ''))
                new platform_1.Notice('Drukowanie anulowane.');
            else
                throw Error(result.reason || 'System nie potwierdził wydruku.');
        }
        catch (e) {
            if (!job.cancelled && !this.stopped) {
                new platform_1.Notice('PDF Direct Print: ' + (e.name === 'PasswordException' ? 'Nie udało się odblokować PDF.' : e.message || String(e)), 10000);
                console.error('PDF Direct Print:', e);
            }
        }
        finally {
            job.progress?.finish();
            job.progress = null;
            try {
                if (job.win && !job.win.isDestroyed())
                    job.win.destroy();
            }
            catch (_) { }
            await (0, pdf_1.releasePDF)(job);
            if (job.dir)
                try {
                    await platform_1.fs.rm(job.dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 });
                }
                catch (e) {
                    console.warn('PDF Direct Print: nie udało się usunąć plików tymczasowych', e);
                }
            if (this.job === job)
                this.job = null;
            if (job.cancelled && !this.stopped)
                new platform_1.Notice('Przygotowywanie wydruku anulowane.');
        }
    }
    onunload() { this.stopped = true; if (this.optionsModal)
        this.optionsModal.close(); for (const b of this.buttons || [])
        b.remove(); this.buttons?.clear(); const j = this.job; if (j) {
        if (!j.submitted)
            (0, progress_1.cancelPreparation)(j);
        else {
            j.cancelled = true;
            try {
                if (j.win && !j.win.isDestroyed())
                    j.win.destroy();
            }
            catch (_) { }
        }
        j.progress?.finish();
    } }
}
class PrintPreferences extends platform_1.PluginSettingTab {
    plugin;
    constructor(plugin) {
        super(plugin.app, plugin);
        this.plugin = plugin;
    }
    display() {
        const el = this.containerEl;
        el.empty();
        new platform_1.Setting(el).setName('Wymuś druk rastrowy').setDesc('Wyłączone: tryb hybrydowy (PDFium, a w razie braku obsługi lub wykrytego błędu przed wysłaniem — raster). Włączone: zawsze PDF.js.').addToggle(t => t.setValue(this.plugin.defaults.engine === 'raster').onChange(v => void this.plugin.updatePreference(v ? 'raster' : 'auto')));
        new platform_1.Setting(el).setName('Domyślna rozdzielczość rastra').setDesc('Dotyczy wydruku rastrowego i automatycznego przejścia na raster. W oknie drukowania można ją zmienić dla pojedynczego wydruku.').addDropdown(d => { for (const dpi of settings_1.SUPPORTED_DPI)
            d.addOption(String(dpi), `${dpi} DPI`); d.setValue(String(this.plugin.defaults.dpi)).onChange(v => { const dpi = Number(v); if (settings_1.SUPPORTED_DPI.includes(dpi))
            void this.plugin.updatePreference(undefined, dpi); }); });
    }
}
module.exports = PDFDirectPrint;

},
"./modal": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrintOptions = void 0;
const platform_1 = require("./platform");
const settings_1 = require("./settings");
const printers_1 = require("./printers");
const pdf_1 = require("./pdf");
const layout_1 = require("./layout");
const render_1 = require("./render");
const preview_1 = require("./preview");
class PrintOptions extends platform_1.Modal {
    constructor(app, file, defaults, currentPage, visiblePart, submit, done, view) {
        super(app);
        this.file = file;
        this.sourceView = view;
        this.options = { ...defaults, range: '', pageMode: 'all', parity: 'all', reverse: false, currentPage, visiblePart, copies: 1 };
        this.submit = submit;
        this.done = done;
        this.closed = false;
        this.loading = true;
        this.refreshId = 0;
        this.printers = [];
        this.cache = new Map();
        this.index = 0;
        this.generation = 0;
        this.busy = false;
        this.plan = null;
        this.pending = false;
        this.mtime = file.stat?.mtime;
        this.previewObserver = null;
        this.previewSize = null;
    }
    onOpen() {
        const el = this.contentEl;
        el.classList.add('pdf-direct-print-modal');
        this.titleEl.setText('Drukuj PDF');
        this.modalEl.classList.add('pdf-direct-print-v5');
        el.createDiv({ cls: 'pdf-direct-print-info', text: this.file.name });
        const layout = el.createDiv({ cls: 'pdp-layout' }), controls = layout.createDiv({ cls: 'pdp-controls' }), preview = layout.createDiv({ cls: 'pdp-preview' });
        const section = (name) => { const s = controls.createDiv({ cls: 'pdp-panel' }); s.createEl('h4', { text: name }); return s; };
        const o = this.options;
        const change = (key, val) => { o[key] = val; this.syncControls(); this.schedule(true); };
        const dropdown = (parent, name, key, values, desc) => { const s = new platform_1.Setting(parent).setName(name); if (desc)
            s.setDesc(desc); let result; s.addDropdown(d => { result = d; for (const [v, label] of values)
            d.addOption(String(v), label); d.setValue(String(o[key])).onChange(v => change(key, (typeof o[key] === 'number' ? Number(v) : v))); }); return result; };
        const toggle = (parent, name, key, desc) => { const s = new platform_1.Setting(parent).setName(name); if (desc)
            s.setDesc(desc); let result; s.addToggle(t => { result = t; t.setValue(o[key]).onChange(v => change(key, v)); }); return result; };
        const number = (parent, name, key, min, max, step = 1) => { let input; new platform_1.Setting(parent).setName(name).addText(t => { input = t.inputEl; input.type = 'number'; input.min = String(min); input.max = String(max); input.step = String(step); t.setValue(String(o[key])).onChange(v => change(key, v.trim() === '' ? NaN : Number(v))); }); return input; };
        const printers = section('Drukarka');
        new platform_1.Setting(printers).setName(o.engine === 'raster' ? 'Tryb wydruku: rastrowy' : 'Tryb wydruku: hybrydowy').setDesc(o.engine === 'raster' ? 'Wymuszony w ustawieniach wtyczki.' : 'PDFium, jeśli obsługiwany; w przeciwnym razie raster. Zmiana trybu w ustawieniach wtyczki.');
        const ps = new platform_1.Setting(printers).setName('Urządzenie');
        ps.addDropdown(d => { this.printerDropdown = d; d.selectEl.classList.add('pdf-direct-print-printer'); d.addOption('', 'Systemowe okno drukowania').setValue('').onChange(v => { o.deviceName = v; this.missingPrinter = !!v && !this.printers.some(p => p.name === v); this.updatePrintMode(); }); });
        ps.addButton(b => { this.refreshButton = b; b.setIcon('refresh-cw').setTooltip('Odśwież listę').onClick(() => void this.refreshPrinters()); });
        this.printerStatus = printers.createDiv({ cls: 'pdf-direct-print-printer-status' });
        this.printerStatus.setAttribute('role', 'status');
        this.copiesInput = number(printers, 'Liczba kopii', 'copies', 1, 99);
        toggle(printers, 'Drukuj w kolorze', 'color');
        const pages = section('Strony do wydruku');
        this.pageMode = dropdown(pages, 'Zakres', 'pageMode', [['all', 'Wszystkie'], ['current', o.currentPage ? `Bieżąca (${o.currentPage})` : 'Bieżąca (niedostępna)'], ['range', 'Wybrane strony'], ['view', 'Bieżący widok (fragment strony)']]);
        this.pageMode.selectEl.querySelector('option[value=current]').disabled = !o.currentPage;
        this.pageMode.selectEl.querySelector('option[value=view]').disabled = !o.visiblePart;
        const rangeSetting = new platform_1.Setting(pages).setName('Numery stron').setDesc('Np. 1-3, 5, 8-10');
        rangeSetting.addText(t => { this.rangeInput = t.inputEl; t.setPlaceholder('1-18').onChange(v => change('range', v)); });
        dropdown(pages, 'Strony parzyste / nieparzyste', 'parity', [['all', 'Wszystkie z zakresu'], ['odd', 'Tylko nieparzyste'], ['even', 'Tylko parzyste']]);
        this.reverseToggle = toggle(pages, 'Odwróć kolejność stron', 'reverse', 'Przed rozmieszczeniem na arkuszach.');
        const size = section('Rozmiar i obsługa stron');
        const tabs = size.createDiv({ cls: 'pdp-tabs' });
        this.tabs = new Map();
        for (const [v, label] of [['size', 'Rozmiar'], ['poster', 'Plakat'], ['multiple', 'Wiele'], ['booklet', 'Broszura']]) {
            const b = tabs.createEl('button', { text: label });
            b.onclick = () => { o.mode = v; this.syncControls(); this.schedule(true); };
            this.tabs.set(v, b);
        }
        this.modePanels = {};
        for (const m of this.tabs.keys())
            this.modePanels[m] = size.createDiv();
        const sz = this.modePanels.size;
        dropdown(sz, 'Skalowanie', 'sizing', [['fit', 'Dopasuj'], ['actual', 'Faktyczny rozmiar'], ['shrink', 'Zmniejsz zbyt duże strony'], ['custom', 'Skala niestandardowa']]);
        this.percentInput = number(sz, 'Skala (%)', 'percent', 10, 500);
        const post = this.modePanels.poster;
        number(post, 'Skala plakatu (%)', 'posterScale', 10, 500);
        number(post, 'Zakładka (mm)', 'overlap', 0, 30);
        post.createDiv({ cls: 'pdp-label', text: 'Duża strona zostanie podzielona na arkusze do sklejenia. Druk jednostronny.' });
        const multi = this.modePanels.multiple;
        dropdown(multi, 'Stron na arkuszu', 'nup', [[2, '2'], [4, '4'], [6, '6'], [9, '9'], [16, '16']]);
        dropdown(multi, 'Kolejność', 'order', [['row', 'Poziomo'], ['reverseRow', 'Poziomo od prawej'], ['column', 'Pionowo']]);
        toggle(multi, 'Ramki wokół stron', 'border');
        const book = this.modePanels.booklet;
        dropdown(book, 'Oprawa', 'binding', [['left', 'Lewa'], ['right', 'Prawa']]);
        book.createDiv({ cls: 'pdp-label', text: 'Automatyczne rozmieszczenie stron i pustych pól. Papier poziomo, druk dwustronny po krótkiej krawędzi.' });
        const paper = section('Papier i druk dwustronny');
        dropdown(paper, 'Format papieru', 'paper', Object.keys(settings_1.PAPERS).map(p => [p, p]));
        this.orientationDropdown = dropdown(paper, 'Orientacja', 'orientation', [['auto', 'Automatyczna'], ['portrait', 'Pionowa'], ['landscape', 'Pozioma']], 'Automatyczna: według pierwszej strony z zakresu.');
        number(paper, 'Margines (mm)', 'margin', 0, 30, 0.5);
        this.duplexToggle = toggle(paper, 'Drukowanie na obu stronach', 'duplex', 'Wymaga obsługi przez drukarkę i sterownik. Przy ręcznym dupleksie użyj okna systemowego i właściwości drukarki.');
        this.edgeDropdown = dropdown(paper, 'Odwracanie arkusza', 'edge', [['longEdge', 'Długa krawędź'], ['shortEdge', 'Krótka krawędź']]);
        this.dpiDropdown = dropdown(paper, 'Rozdzielczość rastra', 'dpi', settings_1.SUPPORTED_DPI.map(dpi => [dpi, `${dpi} DPI`]), 'Dotyczy tylko rastra (także awaryjnego). W PDFium jakość określa sterownik. 600 DPI wymaga więcej pamięci.');
        const heading = preview.createDiv({ cls: 'pdp-preview-heading' });
        heading.createEl('h4', { text: 'Podgląd wydruku' });
        this.summary = heading.createDiv({ cls: 'pdp-label', text: 'Odczytywanie dokumentu…' });
        this.stage = preview.createDiv({ cls: 'pdp-stage' });
        this.stage.createDiv({ text: 'Ładowanie PDF…', cls: 'pdp-label' });
        const nav = preview.createDiv({ cls: 'pdp-nav' });
        this.prev = nav.createEl('button', { text: '‹' });
        this.prev.setAttribute('aria-label', 'Poprzednia strona wydruku');
        this.prev.onclick = () => this.move(this.index - 1);
        this.slider = nav.createEl('input', { attr: { type: 'range', min: '1', max: '1', value: '1', 'aria-label': 'Strona podglądu' } });
        this.slider.oninput = () => this.move(Number(this.slider.value) - 1);
        this.next = nav.createEl('button', { text: '›' });
        this.next.setAttribute('aria-label', 'Następna strona wydruku');
        this.next.onclick = () => this.move(this.index + 1);
        this.counter = nav.createDiv({ cls: 'pdp-label pdp-counter' });
        const meta = preview.createDiv({ cls: 'pdp-preview-meta' });
        this.detail = meta.createDiv({ cls: 'pdp-label' });
        meta.createDiv({ cls: 'pdp-label', text: 'Sterownik może zmienić marginesy lub skalę.' });
        this.error = el.createDiv({ cls: 'pdf-direct-print-error' });
        this.error.setAttribute('role', 'alert');
        const actions = el.createDiv({ cls: 'pdp-footer' });
        actions.createEl('button', { text: 'Anuluj' }).onclick = () => this.close();
        this.goButton = actions.createEl('button', { text: 'Drukuj', cls: 'mod-cta' });
        this.goButton.onclick = () => {
            if (this.goButton.disabled || !this.plan)
                return;
            if (this.mtime !== this.file.stat?.mtime) {
                this.error.setText('Plik został zmieniony. Zamknij okno i otwórz je ponownie.');
                return;
            }
            try {
                (0, pdf_1.checkBorrowedPDF)(this);
            }
            catch (e) {
                this.error.setText(e.message);
                return;
            }
            if (o.deviceName && !this.printers.some(p => p.name === o.deviceName)) {
                this.error.setText('Wybierz drukarkę z aktualnej listy.');
                return;
            }
            const opts = { ...o }, loaded = (0, pdf_1.detachPDF)(this);
            this.close();
            this.submit(opts, loaded);
        };
        if (typeof ResizeObserver !== 'undefined') {
            this.previewObserver = new ResizeObserver(() => this.refreshPreviewSize());
            this.previewObserver.observe(this.stage);
        }
        this.syncControls();
        this.updatePrintMode();
        void this.refreshPrinters();
        void this.load();
    }
    syncControls() {
        const o = this.options;
        if (!this.rangeInput)
            return;
        this.rangeInput.disabled = o.pageMode !== 'range';
        this.percentInput.disabled = o.sizing !== 'custom';
        for (const [m, b] of this.tabs) {
            const selected = o.mode === m;
            b.classList.toggle('mod-cta', selected);
            b.setAttribute('aria-pressed', String(selected));
            this.modePanels[m].hidden = !selected;
        }
        this.orientationDropdown.setDisabled(o.mode === 'booklet');
        this.orientationDropdown.setValue(o.mode === 'booklet' ? 'landscape' : o.orientation);
        this.duplexToggle.setDisabled(o.mode === 'booklet' || o.mode === 'poster');
        this.duplexToggle.setValue(o.mode === 'booklet' || (o.mode !== 'poster' && o.duplex));
        this.edgeDropdown.setDisabled(o.mode === 'booklet' || o.mode === 'poster' || !o.duplex);
        this.edgeDropdown.setValue(o.mode === 'booklet' ? 'shortEdge' : o.edge);
    }
    updatePrintMode() { if (!this.goButton)
        return; this.goButton.disabled = this.loading || this.missingPrinter || !this.plan || this.busy || this.pending; this.goButton.setText(this.options.deviceName ? 'Drukuj' : 'Otwórz okno drukowania'); }
    async refreshPrinters() {
        const id = ++this.refreshId, selected = this.options.deviceName;
        this.loading = true;
        this.refreshButton.setDisabled(true);
        this.printerDropdown.setDisabled(true);
        this.printerStatus.setText('Wyszukiwanie drukarek…');
        this.updatePrintMode();
        let status = '';
        try {
            const list = await (0, printers_1.listSystemPrinters)();
            if (this.closed || id !== this.refreshId)
                return;
            this.printers = list;
            status = list.length ? `Drukarki w systemie: ${list.length}. Nie oznacza to, że są online.` : 'Nie znaleziono drukarek systemowych.';
        }
        catch (e) {
            if (this.closed || id !== this.refreshId)
                return;
            this.printers = [];
            status = 'Nie udało się pobrać listy drukarek. Możesz wybrać systemowe okno drukowania.';
            console.warn('PDF Direct Print:', e);
        }
        finally {
            if (!this.closed && id === this.refreshId) {
                const d = this.printerDropdown;
                d.selectEl.replaceChildren();
                d.addOption('', 'Systemowe okno drukowania');
                for (const p of this.printers)
                    d.addOption(p.name, p.label + (p.isDefault ? ' — domyślna' : ''));
                this.missingPrinter = !!selected && !this.printers.some(p => p.name === selected);
                if (this.missingPrinter) {
                    d.addOption(selected, `${selected} — niedostępna`);
                    status += ' Wybierz inne urządzenie lub okno systemowe.';
                }
                d.setValue(selected);
                d.setDisabled(false);
                this.refreshButton.setDisabled(false);
                this.loading = false;
                this.printerStatus.setText(status);
                this.updatePrintMode();
            }
        }
    }
    requestPassword(updatePassword, incorrect) {
        if (this.closed)
            return;
        this.clearPassword();
        this.summary.setText('PDF zabezpieczony hasłem');
        this.clearStage();
        const form = this.stage.createEl('form');
        form.style.cssText = 'width:100%;max-width:340px;display:flex;flex-direction:column;gap:10px';
        form.createEl('strong', { text: 'Wprowadź hasło do PDF' });
        form.createDiv({ cls: 'pdp-label', text: incorrect ? 'Nieprawidłowe hasło. Spróbuj ponownie.' : 'Podaj hasło, aby odblokować podgląd i drukowanie.' });
        const input = form.createEl('input', { attr: { type: 'password', autocomplete: 'off', 'aria-label': 'Hasło do PDF', placeholder: 'Hasło', required: 'required' } });
        this.passwordInput = input;
        const actions = form.createDiv({ cls: 'pdp-footer' });
        actions.createEl('button', { text: 'Anuluj', attr: { type: 'button' } }).onclick = () => this.close();
        actions.createEl('button', { text: 'Odblokuj', cls: 'mod-cta', attr: { type: 'submit' } });
        form.onsubmit = e => {
            e.preventDefault();
            if (this.closed || this.passwordInput !== input || !input.value.length)
                return;
            const password = input.value;
            this.clearPassword();
            this.clearStage();
            this.stage.createDiv({ text: 'Sprawdzanie hasła…', cls: 'pdp-label' });
            this.summary.setText('Odczytywanie dokumentu…');
            try {
                updatePassword(password);
            }
            catch (_) {
                this.error.setText('Nie udało się przekazać hasła. Otwórz okno ponownie.');
                void (0, pdf_1.releasePDF)(this);
            }
        };
        input.focus();
    }
    clearStage() { this.previewSize = null; if (!this.stage)
        return; for (const canvas of this.stage.querySelectorAll('canvas')) {
        canvas.width = 0;
        canvas.height = 0;
    } this.stage.empty(); }
    clearPassword() { if (this.passwordInput) {
        this.passwordInput.value = '';
        this.passwordInput = null;
    } }
    async load() {
        try {
            this.pdf = await (0, pdf_1.openPDF)(this.app, this.file, this, this.sourceView);
            if (this.closed)
                return;
            if (this.printLimit === 150) {
                this.options.dpi = 150;
                this.dpiDropdown.setValue('150');
                for (const opt of this.dpiDropdown.selectEl.options)
                    opt.disabled = Number(opt.value) > 150;
                new platform_1.Notice('PDF zezwala wyłącznie na drukowanie w niskiej jakości (150 DPI).');
            }
            if (this.options.currentPage !== null && this.options.currentPage > this.pdf.numPages) {
                this.options.currentPage = null;
                this.pageMode.selectEl.querySelector('option[value=current]').disabled = true;
                this.pageMode.selectEl.querySelector('option[value=view]').disabled = true;
                this.options.visiblePart = null;
                this.options.pageMode = 'all';
                this.pageMode.setValue('all');
                this.syncControls();
            }
            this.rangeInput.placeholder = `1-${this.pdf.numPages}`;
            this.schedule(true);
        }
        catch (e) {
            if (!this.closed) {
                this.clearStage();
                this.stage.createDiv({ text: 'Nie można otworzyć PDF.' });
                this.clearPassword();
                this.error.setText(e.name === 'PasswordException' ? 'Nie udało się odblokować PDF.' : e.message || String(e));
            }
        }
    }
    schedule(reset) { if (this.closed)
        return; if (reset)
        this.index = 0; this.generation++; this.pending = true; this.plan = null; this.updatePrintMode(); clearTimeout(this.timer); try {
        this.render?.cancel();
    }
    catch (_) { } if (!this.pdf)
        return; this.timer = setTimeout(() => void this.drain(), 140); }
    move(i) { if (!this.plan)
        return; const next = Math.max(0, Math.min(this.plan.sheets.length - 1, i)); if (next === this.index)
        return; this.index = next; this.schedule(false); }
    previewScale(plan) {
        const view = this.stage.ownerDocument.defaultView;
        const style = view?.getComputedStyle(this.stage);
        const px = (value) => parseFloat(value || '0') || 0;
        const w = this.stage.clientWidth - px(style?.paddingLeft) - px(style?.paddingRight);
        const h = this.stage.clientHeight - px(style?.paddingTop) - px(style?.paddingBottom);
        return (0, preview_1.previewPixelsPerMM)(plan.width, plan.height, w, h, view?.devicePixelRatio);
    }
    refreshPreviewSize() {
        if (this.closed || this.busy || this.pending || !this.plan || !this.previewSize || !this.stage.clientWidth || !this.stage.clientHeight)
            return;
        const size = (0, render_1.rasterDimensions)(this.plan.width, this.plan.height, this.previewScale(this.plan));
        if ((0, preview_1.previewNeedsResize)(this.previewSize, size))
            this.schedule(false);
    }
    async drain() {
        if (this.busy || this.closed || !this.pdf)
            return;
        this.busy = true;
        this.updatePrintMode();
        try {
            while (this.pending && !this.closed) {
                this.pending = false;
                const id = this.generation, opts = { ...this.options };
                const check = () => { if (this.closed || id !== this.generation)
                    throw Error('Podgląd nieaktualny.'); (0, pdf_1.checkBorrowedPDF)(this); };
                let canvas;
                try {
                    this.error.setText('');
                    (0, pdf_1.checkPrintQuality)(this.printLimit, opts.dpi);
                    const plan = await (0, layout_1.makePlan)(this.pdf, opts, this.cache, check);
                    check();
                    this.index = Math.min(this.index, plan.sheets.length - 1);
                    canvas = await (0, render_1.renderSheet)(this.pdf, plan, this.index, opts, this.previewScale(plan), this, check);
                    check();
                    this.clearStage();
                    this.previewSize = { w: canvas.width, h: canvas.height };
                    this.stage.appendChild(canvas);
                    canvas = null;
                    this.plan = plan;
                    const count = plan.sheets.length, physical = plan.duplex === 'simplex' ? count : Math.ceil(count / 2);
                    const item = plan.sheets[this.index].items[0];
                    const scale = opts.mode === 'size' && item ? ` · skala ${Math.round(item.scale * 100)}%` : '';
                    this.summary.setText(`${opts.paper} · ${plan.width} × ${plan.height} mm${scale} · ${physical * opts.copies} ark. (${opts.copies} kop.)`);
                    this.counter.setText(`Strona wydruku ${this.index + 1} z ${count}`);
                    this.detail.setText(plan.sheets[this.index].label);
                    this.slider.max = String(count);
                    this.slider.value = String(this.index + 1);
                    this.slider.disabled = count < 2;
                    this.prev.disabled = this.index === 0;
                    this.next.disabled = this.index === count - 1;
                }
                catch (e) {
                    if (!this.closed && id === this.generation) {
                        this.plan = null;
                        this.clearStage();
                        this.stage.createDiv({ text: 'Brak podglądu', cls: 'pdp-label' });
                        this.summary.setText('Sprawdź ustawienia');
                        this.counter.setText('');
                        this.detail.setText('');
                        this.prev.disabled = this.next.disabled = this.slider.disabled = true;
                        this.error.setText(e.message || String(e));
                    }
                }
                finally {
                    if (canvas) {
                        canvas.width = 0;
                        canvas.height = 0;
                    }
                }
            }
        }
        finally {
            this.busy = false;
            if (!this.closed) {
                this.updatePrintMode();
                this.refreshPreviewSize();
            }
        }
    }
    onClose() { this.closed = true; this.previewObserver?.disconnect(); this.previewObserver = null; this.refreshId++; this.generation++; clearTimeout(this.timer); try {
        this.render?.cancel();
    }
    catch (_) { } this.clearPassword(); void (0, pdf_1.releasePDF)(this); this.pdf = null; this.clearStage(); this.contentEl.empty(); this.done(); }
}
exports.PrintOptions = PrintOptions;

},
"./pages": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPDF = void 0;
exports.parseRange = parseRange;
exports.chosenPages = chosenPages;
exports.bounded = bounded;
const platform_1 = require("./platform");
const isPDF = (f) => f instanceof platform_1.TFile && f.extension.toLowerCase() === 'pdf';
exports.isPDF = isPDF;
function parseRange(input, total) {
    if (!Number.isSafeInteger(total) || total < 1)
        throw new Error('PDF nie zawiera stron.');
    if (!input.trim())
        return Array.from({ length: total }, (_, i) => i + 1);
    const selected = new Set();
    for (const part of input.split(',')) {
        const match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
        if (!match)
            throw new Error('Niepoprawny zakres. Przykład: 1-3, 5, 8-10.');
        const start = Number(match[1]), end = Number(match[2] || match[1]);
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end > total || end < start)
            throw new Error(`Wybierz strony od 1 do ${total}.`);
        for (let i = start; i <= end; i++)
            selected.add(i);
    }
    return [...selected].sort((a, b) => a - b);
}
function chosenPages(opts, total) {
    let pages;
    if (opts.pageMode === 'current' || opts.pageMode === 'view') {
        if (opts.currentPage === null || !Number.isInteger(opts.currentPage) || opts.currentPage < 1 || opts.currentPage > total)
            throw Error('Nie można ustalić bieżącej strony.');
        pages = [opts.currentPage];
    }
    else if (opts.pageMode === 'range') {
        if (!opts.range.trim())
            throw Error('Wpisz zakres stron.');
        pages = parseRange(opts.range, total);
    }
    else
        pages = parseRange('', total);
    if (opts.parity === 'odd')
        pages = pages.filter(n => n % 2 === 1);
    if (opts.parity === 'even')
        pages = pages.filter(n => n % 2 === 0);
    if (opts.reverse)
        pages.reverse();
    if (!pages.length)
        throw Error('Żadna strona nie spełnia wybranych kryteriów.');
    return pages;
}
function bounded(value, min, max, label, integer = false) {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value)))
        throw Error(`${label}: dopuszczalne wartości ${min}–${max}.`);
    return value;
}

},
"./pdf": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentPageOf = currentPageOf;
exports.visiblePartOf = visiblePartOf;
exports.printLimitOf = printLimitOf;
exports.checkPrintQuality = checkPrintQuality;
exports.viewerPDF = viewerPDF;
exports.checkBorrowedPDF = checkBorrowedPDF;
exports.destroyPDFTask = destroyPDFTask;
exports.releasePDF = releasePDF;
exports.detachPDF = detachPDF;
exports.openPDF = openPDF;
const platform_1 = require("./platform");
function currentPageOf(view) {
    if (!view)
        return null;
    // Prefer the PDF.js viewer's physical page index, not a custom PDF page label.
    const child = view.viewer?.child || view.viewer?.pdfViewerChild;
    const candidates = [child?.pdfViewer?.currentPageNumber, child?.pdfViewer?.pdfViewer?.currentPageNumber, view.viewer?.pdfViewer?.currentPageNumber];
    for (const n of candidates)
        if (typeof n === 'number' && Number.isInteger(n) && n > 0)
            return n;
    const root = view.containerEl;
    const box = root?.querySelector('.pdf-viewer-container, .pdf-container');
    if (box) {
        const b = box.getBoundingClientRect();
        let best = null, area = 0;
        for (const el of box.querySelectorAll('.page[data-page-number]')) {
            const r = el.getBoundingClientRect();
            const a = Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top));
            const n = Number(el.dataset.pageNumber);
            if (a > area && typeof n === 'number' && Number.isInteger(n) && n > 0) {
                area = a;
                best = n;
            }
        }
        if (best !== null)
            return best;
    }
    try {
        const n = view.getState?.()?.page;
        if (typeof n === 'number' && Number.isInteger(n) && n > 0)
            return n;
    }
    catch (_) { }
    return null;
}
function visiblePartOf(view, n) {
    if (!view || !n)
        return null;
    const root = view.containerEl, box = root?.querySelector('.pdf-viewer-container, .pdf-container');
    const page = box?.querySelector(`.page[data-page-number="${n}"]`);
    if (!page || !box)
        return null;
    const r = page.getBoundingClientRect(), b = box.getBoundingClientRect();
    const l = Math.max(r.left, b.left), t = Math.max(r.top, b.top), right = Math.min(r.right, b.right), bottom = Math.min(r.bottom, b.bottom);
    if (r.width <= 0 || r.height <= 0 || right - l < 2 || bottom - t < 2)
        return null;
    return { x: (l - r.left) / r.width, y: (t - r.top) / r.height, w: (right - l) / r.width, h: (bottom - t) / r.height, ratio: r.width / r.height };
}
// PDF.js permission flags are stable across versions; older builds return an array.
async function printLimitOf(pdf, flags = {}) {
    if (typeof pdf.getPermissions !== 'function')
        throw Error('PDF.js nie udostępnia informacji o uprawnieniach drukowania.');
    const permissions = await pdf.getPermissions();
    if (permissions === null)
        return Infinity;
    const allowed = new Set(permissions);
    if (!allowed.has(flags.PRINT ?? 4))
        throw Error('Dokument nie zezwala na drukowanie.');
    return allowed.has(flags.PRINT_HIGH_QUALITY ?? 2048) ? Infinity : 150;
}
function checkPrintQuality(limit, dpi) {
    if (limit !== undefined && dpi > limit)
        throw Error(`Dokument zezwala na drukowanie maksymalnie w ${limit} DPI.`);
}
// Borrow only the current document from the matching PDF view. Never read or cache its password.
function viewerPDF(view, file) {
    if (!view || !file || view.file !== file)
        return null;
    try {
        const child = view.viewer?.child || view.viewer?.pdfViewerChild;
        if (!child || child.unloaded || child.file !== file)
            return null;
        const viewer = child.pdfViewer;
        if (!viewer)
            return null;
        const pdf = viewer.pdfViewer?.pdfDocument || viewer.pdfDocument;
        if (!pdf || !Number.isSafeInteger(pdf.numPages) || pdf.numPages < 1 || typeof pdf.getPage !== 'function' || typeof pdf.getPermissions !== 'function')
            return null;
        const task = viewer.pdfLoadingTask;
        if (task?.destroyed || pdf.loadingTask?.destroyed)
            return null;
        if (task && pdf.loadingTask && task !== pdf.loadingTask)
            return null;
        return pdf;
    }
    catch (_) {
        return null;
    }
}
function checkBorrowedPDF(owner) {
    const source = owner.borrowed;
    if (source && (source.file.stat?.mtime !== source.mtime || viewerPDF(source.view, source.file) !== source.pdf))
        throw Error('Otwarty PDF został zamknięty lub zmieniony. Otwórz dokument ponownie i uruchom drukowanie.');
}
async function destroyPDFTask(task) { if (task)
    try {
        await task.destroy();
    }
    catch (_) { } }
function releasePDF(owner) {
    owner.cancelPDFLoad?.();
    const task = owner.task;
    owner.task = null;
    owner.borrowed = null;
    return destroyPDFTask(task);
}
function detachPDF(owner) {
    const result = { pdf: owner.pdf, task: owner.task, printLimit: owner.printLimit, borrowed: owner.borrowed || null };
    owner.task = null;
    owner.pdf = null;
    owner.borrowed = null;
    return result;
}
async function openPDF(app, file, owner, view) {
    if (owner.cancelled || owner.closed)
        throw Error('Anulowano.');
    const existing = viewerPDF(view, file);
    if (existing && view) {
        // This task belongs to Obsidian, not to our modal or print job.
        owner.borrowed = { view, file, pdf: existing, mtime: file.stat?.mtime };
        const cancelled = new Promise((_, reject) => { owner.cancelPDFLoad = (error = Error('Anulowano.')) => reject(error); });
        try {
            owner.printLimit = await Promise.race([printLimitOf(existing), cancelled]);
            if (owner.closed || owner.cancelled)
                throw Error('Anulowano.');
            checkBorrowedPDF(owner);
            return existing;
        }
        catch (e) {
            owner.borrowed = null;
            throw e;
        }
        finally {
            owner.cancelPDFLoad = null;
        }
    }
    // Fallback for a file that is not already open or a different Obsidian implementation.
    const lib = typeof platform_1.loadPdfJs === 'function' ? await (0, platform_1.loadPdfJs)() : window.pdfjsLib;
    if (!lib || typeof lib.getDocument !== 'function')
        throw Error('Nie można załadować PDF.js.');
    const bytes = await app.vault.readBinary(file);
    if (owner.cancelled || owner.closed)
        throw Error('Anulowano.');
    const task = lib.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false });
    owner.task = task;
    const cancelled = new Promise((_, reject) => { owner.cancelPDFLoad = (error = Error('Anulowano.')) => reject(error); });
    task.onPassword = (updatePassword, reason) => {
        if (owner.closed || owner.cancelled) {
            owner.cancelPDFLoad?.();
            return;
        }
        try {
            if (typeof owner.requestPassword !== 'function')
                throw Error('Dokument wymaga hasła.');
            owner.requestPassword(updatePassword, reason === (lib.PasswordResponses?.INCORRECT_PASSWORD ?? 2));
        }
        catch (e) {
            owner.cancelPDFLoad?.(e);
        }
    };
    try {
        const pdf = await Promise.race([task.promise, cancelled]);
        if (owner.closed || owner.cancelled)
            throw Error('Anulowano.');
        owner.printLimit = await Promise.race([printLimitOf(pdf, lib.PermissionFlag), cancelled]);
        if (owner.closed || owner.cancelled)
            throw Error('Anulowano.');
        return pdf;
    }
    catch (e) {
        if (owner.task === task)
            await releasePDF(owner);
        throw e;
    }
    finally {
        task.onPassword = null;
        owner.cancelPDFLoad = null;
    }
}

},
"./platform": function(module, exports, require) {
"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.os = exports.path = exports.fs = exports.loadPdfJs = exports.setIcon = exports.TFile = exports.Notice = exports.Setting = exports.Modal = exports.PluginSettingTab = exports.Plugin = void 0;
_a = require('obsidian'), exports.Plugin = _a.Plugin, exports.PluginSettingTab = _a.PluginSettingTab, exports.Modal = _a.Modal, exports.Setting = _a.Setting, exports.Notice = _a.Notice, exports.TFile = _a.TFile, exports.setIcon = _a.setIcon, exports.loadPdfJs = _a.loadPdfJs;
exports.fs = require('fs').promises;
exports.path = require('path');
exports.os = require('os');

},
"./png": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.yieldToUI = exports.STREAM_THRESHOLD = exports.rasterMetrics = exports.MAX_BAND_HEIGHT = exports.MAX_BAND_BYTES = void 0;
exports.bandHeight = bandHeight;
exports.pngChunk = pngChunk;
exports.pngHeader = pngHeader;
exports.encodeRows = encodeRows;
exports.sheetRows = sheetRows;
exports.writeSheetPNG = writeSheetPNG;
const render_1 = require("./render");
const platform_1 = require("./platform");
// The high-resolution path never allocates a full-sheet canvas or PNG buffer.
// Only one horizontal band is rendered at a time. Read back once per band,
// release its canvas, then encode scanlines in bounded batches with backpressure.
exports.MAX_BAND_BYTES = 32 * 1024 * 1024;
exports.MAX_BAND_HEIGHT = 2048;
// Bound the RGBA size of both the band and each temporary placement canvas.
function bandHeight(width) {
    if (!Number.isSafeInteger(width) || width < 1 || width * 4 > exports.MAX_BAND_BYTES)
        throw Error('Nieprawidłowa szerokość pasa.');
    return Math.min(exports.MAX_BAND_HEIGHT, Math.floor(exports.MAX_BAND_BYTES / (width * 4)));
}
const rasterMetrics = () => ({ renderMs: 0, pixelsMs: 0, readbackMs: 0, rowEncodingMs: 0, readbackCalls: 0 });
exports.rasterMetrics = rasterMetrics;
exports.STREAM_THRESHOLD = 16_000_000;
const ROW_BATCH = 256;
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
    let c = i;
    for (let j = 0; j < 8; j++)
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    return c >>> 0;
});
const signature = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
function pngChunk(type, data) {
    const result = new Uint8Array(data.length + 12), view = new DataView(result.buffer);
    view.setUint32(0, data.length);
    for (let i = 0; i < 4; i++)
        result[i + 4] = type.charCodeAt(i);
    result.set(data, 8);
    let crc = 0xffffffff;
    for (let i = 4; i < result.length - 4; i++)
        crc = crcTable[(crc ^ result[i]) & 255] ^ (crc >>> 8);
    view.setUint32(result.length - 4, (crc ^ 0xffffffff) >>> 0);
    return result;
}
function pngHeader(w, h, ppm, color = true) {
    const ihdr = new Uint8Array(13), v = new DataView(ihdr.buffer);
    v.setUint32(0, w);
    v.setUint32(4, h);
    ihdr[8] = 8;
    ihdr[9] = color ? 6 : 0; // RGBA or grayscale, non-interlaced
    const phys = new Uint8Array(9), p = new DataView(phys.buffer);
    p.setUint32(0, Math.round(ppm * 1000));
    p.setUint32(4, Math.round(ppm * 1000));
    phys[8] = 1;
    return [signature, pngChunk('IHDR', ihdr), pngChunk('pHYs', phys)];
}
// PNG None filter: use the native typed-array bulk copy for RGBA rows.
// Canvas has alpha:false, so color pixels are already opaque. For grayscale,
// keep the previous luminance formula but write one channel, not three.
function encodeRows(rgba, width, rows, color = true) {
    if (!Number.isSafeInteger(width) || width < 1 || !Number.isSafeInteger(rows) || rows < 1 || rgba.length !== width * rows * 4)
        throw Error('Nieprawidłowe dane obrazu.');
    const sourceStride = width * 4, stride = 1 + width * (color ? 4 : 1), out = new Uint8Array(stride * rows);
    if (color) {
        for (let y = 0; y < rows; y++)
            out.set(rgba.subarray(y * sourceStride, (y + 1) * sourceStride), y * stride + 1);
    }
    else {
        let i = 0;
        for (let y = 0; y < rows; y++) {
            const end = (y + 1) * stride;
            for (let j = y * stride + 1; j < end; j++, i += 4)
                out[j] = Math.round(.2126 * rgba[i] + .7152 * rgba[i + 1] + .0722 * rgba[i + 2]);
        }
    }
    return out;
}
const yieldToUI = () => new Promise(resolve => setTimeout(resolve, 0));
exports.yieldToUI = yieldToUI;
async function* sheetRows(pdf, plan, index, opts, owner, check, report, metrics) {
    const ppm = opts.dpi / 25.4, { w, h } = (0, render_1.rasterDimensions)(plan.width, plan.height, ppm);
    const pages = new Set(), borrowed = !!owner.borrowed, step = bandHeight(w);
    try {
        for (let y = 0; y < h; y += step) {
            check();
            const height = Math.min(step, h - y);
            const start = Date.now();
            const canvas = await (0, render_1.renderSheet)(pdf, plan, index, opts, ppm, owner, check, { y, height, pages });
            if (metrics)
                metrics.renderMs += Date.now() - start;
            let rgba;
            try {
                check();
                const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
                if (!ctx)
                    throw Error('Brak kontekstu Canvas.');
                const start = Date.now();
                // One synchronous readback per band, not one per small batch. The
                // canvas and readback are each bounded by MAX_BAND_BYTES.
                rgba = ctx.getImageData(0, 0, w, height).data;
                if (metrics) {
                    const elapsed = Date.now() - start;
                    metrics.readbackMs += elapsed;
                    metrics.pixelsMs += elapsed;
                    metrics.readbackCalls++;
                }
            }
            finally {
                canvas.width = 0;
                canvas.height = 0;
            }
            for (let row = 0; row < height; row += ROW_BATCH) {
                check();
                const count = Math.min(ROW_BATCH, height - row), start = Date.now();
                const bytes = encodeRows(rgba.subarray(row * w * 4, (row + count) * w * 4), w, count, opts.color);
                if (metrics) {
                    const elapsed = Date.now() - start;
                    metrics.rowEncodingMs += elapsed;
                    metrics.pixelsMs += elapsed;
                }
                yield bytes;
            }
            check();
            report((y + height) / h);
            await (0, exports.yieldToUI)();
        }
    }
    finally {
        if (!borrowed)
            for (const page of pages)
                try {
                    page.cleanup();
                }
                catch (_) { }
        pages.clear();
    }
}
async function writeSheetPNG(file, pdf, plan, index, opts, owner, check, report, metrics) {
    const ppm = opts.dpi / 25.4, { w, h } = (0, render_1.rasterDimensions)(plan.width, plan.height, ppm);
    check();
    if (w * h <= exports.STREAM_THRESHOLD) {
        const start = Date.now();
        const canvas = await (0, render_1.renderSheet)(pdf, plan, index, opts, ppm, owner, check);
        if (metrics)
            metrics.renderMs += Date.now() - start;
        try {
            check();
            const bytes = await (0, render_1.canvasPNG)(canvas);
            check();
            await platform_1.fs.writeFile(file, bytes);
            check();
        }
        finally {
            canvas.width = 0;
            canvas.height = 0;
        }
        report(1);
        return;
    }
    const { Readable } = require('stream');
    const { pipeline } = require('stream/promises');
    const { createDeflate } = require('zlib');
    const { createWriteStream } = require('fs');
    const rows = sheetRows(pdf, plan, index, opts, owner, check, report, metrics);
    try {
        await pipeline(Readable.from(rows, { objectMode: false, highWaterMark: 64 * 1024 }), createDeflate({ level: 1 }), async function* (source) {
            for (const part of pngHeader(w, h, ppm, opts.color)) {
                check();
                yield part;
            }
            for await (const bytes of source) {
                check();
                yield pngChunk('IDAT', bytes);
            }
            check();
            yield pngChunk('IEND', new Uint8Array(0));
        }, createWriteStream(file, { flags: 'wx' }));
        check();
    }
    finally {
        // In particular, do not clean up the PDF while a generator is still rendering.
        await rows.return(undefined);
    }
}

},
"./preview": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PREVIEW_MAX_SIDE = void 0;
exports.previewPixelsPerMM = previewPixelsPerMM;
exports.previewNeedsResize = previewNeedsResize;
// Keep the interactive preview independent of the print DPI. Limit both sides
// to 2048 pixels (at most 16 MiB of RGBA for its main canvas).
exports.PREVIEW_MAX_SIDE = 2048;
function previewPixelsPerMM(width, height, availableWidth, availableHeight, dpr = 1) {
    if (![width, height].every(n => Number.isFinite(n) && n > 0))
        throw Error('Nieprawidłowy rozmiar podglądu.');
    const usable = (n, fallback) => Number.isFinite(n) && n > 0 ? n : fallback;
    const ratio = Math.min(2, Math.max(1, usable(dpr, 1)));
    const fit = Math.min(usable(availableWidth, 480) / width, usable(availableHeight, 650) / height);
    return Math.min(fit * ratio, exports.PREVIEW_MAX_SIDE / width, exports.PREVIEW_MAX_SIDE / height);
}
function previewNeedsResize(previous, next) {
    if (!previous)
        return false;
    // Ignore small layout changes from rounded pixels and status text.
    return Math.abs(previous.w - next.w) >= 16 || Math.abs(previous.h - next.h) >= 16;
}

},
"./printers": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getElectronRemote = getElectronRemote;
exports.getBrowserWindow = getBrowserWindow;
exports.normalizePrinters = normalizePrinters;
exports.readPrinters = readPrinters;
exports.listSystemPrinters = listSystemPrinters;
exports.printSettings = printSettings;
exports.verifyPrinter = verifyPrinter;
function getElectronRemote() {
    try {
        const remote = require('@electron/remote');
        if (remote.BrowserWindow)
            return remote;
    }
    catch (_) { }
    try {
        const remote = require('electron').remote;
        if (remote && remote.BrowserWindow)
            return remote;
    }
    catch (_) { }
    throw new Error('Obsidian nie udostępnia Electron BrowserWindow. Spróbuj zaktualizować instalator Obsidiana.');
}
function getBrowserWindow() { return getElectronRemote().BrowserWindow; }
function normalizePrinters(list) {
    if (!Array.isArray(list))
        throw new Error('System nie zwrócił listy drukarek.');
    const unique = new Map();
    for (const p of list) {
        if (!p || typeof p.name !== 'string' || !p.name.trim() || unique.has(p.name))
            continue;
        const label = (typeof p.displayName === 'string' && p.displayName.trim()) || p.name;
        unique.set(p.name, { name: p.name, label, isDefault: p.isDefault === true });
    }
    const printers = [...unique.values()];
    return printers.sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.label.localeCompare(b.label, 'pl') || a.name.localeCompare(b.name));
}
async function readPrinters(contents) {
    if (!contents)
        throw new Error('Brak dostępu do Electron webContents.');
    if (typeof contents.getPrintersAsync === 'function')
        return normalizePrinters(await contents.getPrintersAsync());
    if (typeof contents.getPrinters === 'function')
        return normalizePrinters(contents.getPrinters());
    throw new Error('Ta wersja Electron nie udostępnia listy drukarek.');
}
async function listSystemPrinters() {
    const remote = getElectronRemote();
    if (typeof remote.getCurrentWebContents === 'function')
        return readPrinters(remote.getCurrentWebContents());
    if (typeof remote.getCurrentWindow === 'function')
        return readPrinters(remote.getCurrentWindow().webContents);
    throw new Error('Nie można odczytać listy drukarek.');
}
function printSettings(opts, plan) {
    const direct = !!opts.deviceName;
    return { silent: direct, printBackground: true, landscape: plan.landscape, pageSize: opts.paper, margins: { marginType: 'none' }, scaleFactor: 100, duplexMode: plan.duplex, color: opts.color, copies: opts.copies, collate: true, ...(direct ? { deviceName: opts.deviceName } : {}) };
}
async function verifyPrinter(contents, name) { if (name && !(await readPrinters(contents)).some(p => p.name === name))
    throw Error('Wybrana drukarka nie jest już na liście systemowej. Wybierz urządzenie ponownie.'); }

},
"./progress": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PreparationProgress = void 0;
exports.cancelPreparation = cancelPreparation;
exports.renderPercent = renderPercent;
const platform_1 = require("./platform");
// Cancellation is allowed up to (not after) handing the job to Electron.
function cancelPreparation(job) {
    if (job.cancelled || job.submitted)
        return false;
    job.cancelled = true;
    try {
        job.cancelPDFLoad?.();
    }
    catch (_) { }
    try {
        job.render?.cancel();
    }
    catch (_) { }
    try {
        if (job.win && !job.win.isDestroyed())
            job.win.destroy();
    }
    catch (_) { }
    return true;
}
function renderPercent(completed, total, fraction = 0) {
    return total > 0 ? Math.max(0, Math.min(100, Math.floor((completed + Math.max(0, Math.min(1, fraction))) * 100 / total))) : 0;
}
class PreparationProgress extends platform_1.Modal {
    filename;
    cancel;
    active = true;
    message;
    bar;
    label;
    constructor(app, filename, cancel) {
        super(app);
        this.filename = filename;
        this.cancel = cancel;
    }
    onOpen() {
        this.titleEl.setText('Przygotowywanie wydruku');
        const el = this.contentEl;
        el.classList.add('pdp-job-progress');
        el.createDiv({ cls: 'pdf-direct-print-info', text: this.filename });
        this.message = el.createDiv({ text: 'Odczytywanie dokumentu…', attr: { role: 'status', 'aria-live': 'polite' } });
        this.bar = el.createEl('progress', { attr: { max: '100', 'aria-label': 'Postęp przygotowywania wydruku' } });
        this.label = el.createDiv({ cls: 'pdp-progress-label', text: 'Proszę czekać…' });
        const footer = el.createDiv({ cls: 'pdp-progress-footer' });
        footer.createEl('button', { text: 'Anuluj', attr: { type: 'button' } }).onclick = () => this.close();
    }
    update(message, percent) {
        if (!this.active || !this.bar || !this.message || !this.label)
            return;
        this.message.setText(message);
        if (percent === undefined) {
            this.bar.removeAttribute('value');
            this.label.setText('Proszę czekać…');
        }
        else {
            this.bar.value = percent;
            this.label.setText(`${percent}%`);
        }
    }
    finish() { if (!this.active)
        return; this.active = false; this.close(); }
    onClose() { const cancelled = this.active; this.active = false; this.contentEl.empty(); if (cancelled)
        this.cancel(); }
}
exports.PreparationProgress = PreparationProgress;

},
"./render": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rasterDimensions = rasterDimensions;
exports.renderSheet = renderSheet;
exports.escapeHTML = escapeHTML;
exports.makeHTML = makeHTML;
exports.canvasPNG = canvasPNG;
const settings_1 = require("./settings");
const layout_1 = require("./layout");
// The same raster compositor is used for preview and final output. Rendering only
// the visible part of each placement also keeps poster tiles memory-bounded.
function rasterDimensions(width, height, ppm) {
    if (![width, height, ppm].every(n => Number.isFinite(n) && n > 0))
        throw Error('Nieprawidłowy rozmiar obrazu.');
    const w = Math.max(1, Math.round(width * ppm)), h = Math.max(1, Math.round(height * ppm));
    if (w > settings_1.MAX_CANVAS_SIDE || h > settings_1.MAX_CANVAS_SIDE || w * h > settings_1.MAX_CANVAS_PIXELS)
        throw Error('Obraz przekracza limit pamięci. Wybierz niższe DPI.');
    return { w, h };
}
async function renderSheet(pdf, plan, index, opts, pixelsPerMM, owner, check = () => { }, band) {
    const sheet = plan.sheets[index], ppm = pixelsPerMM, borrowed = !!owner.borrowed;
    const { w, h } = rasterDimensions(plan.width, plan.height, ppm);
    const offset = band?.y ?? 0, height = band?.height ?? h;
    if (!Number.isInteger(offset) || !Number.isInteger(height) || offset < 0 || height < 1 || offset + height > h)
        throw Error('Nieprawidłowy pas obrazu.');
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = height;
    const ctx = canvas.getContext('2d', band ? { alpha: false, willReadFrequently: true } : { alpha: false });
    if (!ctx) {
        canvas.width = 0;
        canvas.height = 0;
        throw Error('Brak kontekstu Canvas.');
    }
    try {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        for (const p of sheet.items) {
            check();
            const c = p.clip;
            const l = Math.max(p.x, c.x), t = Math.max(p.y, c.y), r = Math.min(p.x + p.w, c.x + c.w), b = Math.min(p.y + p.h, c.y + c.h);
            if (r <= l || b <= t)
                continue;
            const x0 = Math.max(0, Math.floor(l * ppm)), y0 = Math.max(offset, Math.floor(t * ppm));
            const x1 = Math.min(w, Math.ceil(r * ppm)), y1 = Math.min(offset + height, Math.ceil(b * ppm));
            if (x1 <= x0 || y1 <= y0) {
                if (band && opts.mode === 'multiple' && opts.border) {
                    ctx.strokeStyle = '#333';
                    ctx.lineWidth = Math.max(1, 0.18 * ppm);
                    ctx.strokeRect(l * ppm, t * ppm - offset, (r - l) * ppm, (b - t) * ppm);
                }
                continue;
            }
            const page = await pdf.getPage(p.page);
            band?.pages.add(page);
            try {
                check();
                const viewport = page.getViewport({ scale: p.scale * layout_1.MM_PER_PT * ppm });
                // Integer pixel tile origins prevent gaps and repeated resampling between tiles.
                // Low resolution retains the original one-canvas rendering path.
                const tiled = !!band || w * h > 16000000;
                // A streamed band already bounds the canvas area. Render each intersecting
                // placement once, instead of re-running PDF.js for every horizontal tile.
                const stepX = band ? x1 - x0 : tiled ? settings_1.TILE_SIZE : Math.max(1, x1 - x0), stepY = band ? y1 - y0 : tiled ? settings_1.TILE_SIZE : Math.max(1, y1 - y0);
                ctx.save();
                try {
                    ctx.beginPath();
                    ctx.rect(c.x * ppm, c.y * ppm - offset, c.w * ppm, c.h * ppm);
                    ctx.clip();
                    if (tiled) {
                        ctx.beginPath();
                        ctx.rect(l * ppm, t * ppm - offset, (r - l) * ppm, (b - t) * ppm);
                        ctx.clip();
                    }
                    for (let y = y0; y < y1; y += stepY)
                        for (let x = x0; x < x1; x += stepX) {
                            check();
                            const tx = tiled ? x : l * ppm, ty = tiled ? y : t * ppm;
                            const temp = document.createElement('canvas');
                            temp.width = tiled ? Math.min(stepX, x1 - x) : Math.max(1, Math.ceil((r - l) * ppm));
                            temp.height = tiled ? Math.min(stepY, y1 - y) : Math.max(1, Math.ceil((b - t) * ppm));
                            try {
                                const tc = temp.getContext('2d', { alpha: false });
                                if (!tc)
                                    throw Error('Brak kontekstu Canvas.');
                                owner.render = page.render({ canvasContext: tc, canvas: temp, viewport, transform: [1, 0, 0, 1, p.x * ppm - tx, p.y * ppm - ty], intent: 'print', background: '#ffffff' });
                                await owner.render.promise;
                                owner.render = null;
                                check();
                                ctx.drawImage(temp, tx, ty - offset);
                            }
                            finally {
                                owner.render = null;
                                temp.width = 0;
                                temp.height = 0;
                            }
                        }
                }
                finally {
                    ctx.restore();
                }
                if (opts.mode === 'multiple' && opts.border) {
                    ctx.strokeStyle = '#333';
                    ctx.lineWidth = Math.max(1, 0.18 * ppm);
                    ctx.strokeRect(l * ppm, t * ppm - offset, (r - l) * ppm, (b - t) * ppm);
                }
            }
            finally {
                if (!borrowed && !band)
                    try {
                        page.cleanup();
                    }
                    catch (_) { }
            }
        }
        if (!opts.color && !band) {
            for (let y = 0; y < canvas.height; y += 256) {
                check();
                const img = ctx.getImageData(0, y, canvas.width, Math.min(256, canvas.height - y)), d = img.data;
                for (let i = 0; i < d.length; i += 4) {
                    const g = Math.round(.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]);
                    d[i] = d[i + 1] = d[i + 2] = g;
                }
                ctx.putImageData(img, 0, y);
            }
        }
        return canvas;
    }
    catch (e) {
        canvas.width = 0;
        canvas.height = 0;
        throw e;
    }
}
function escapeHTML(s) { return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
function makeHTML(name, plan) {
    const { width: w, height: h } = plan;
    return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'"><title>${escapeHTML(name)}</title><style>
@page{size:${w}mm ${h}mm;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:white}.sheet{width:${w - .3}mm;height:${h - .3}mm;overflow:hidden;break-inside:avoid;break-after:page;page-break-after:always}.sheet:last-child{break-after:auto;page-break-after:auto}.sheet img{display:block;width:100%;height:100%;object-fit:fill}@media screen{.sheet{display:none}body::before{content:"Dokument przygotowany do drukowania";display:block;padding:24px;font:16px sans-serif;color:#333}}
</style></head><body>${plan.sheets.map((s, i) => `<section class="sheet"><img src="page-${i + 1}.png" alt="${escapeHTML(s.label)}"></section>`).join('')}</body></html>`;
}
function canvasPNG(canvas) { return new Promise((resolve, reject) => canvas.toBlob(blob => { if (!blob)
    return reject(Error('Nie można utworzyć obrazu strony.')); blob.arrayBuffer().then(b => resolve(Buffer.from(b)), reject); }, 'image/png')); }

},
"./settings": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULTS = exports.PAPERS = exports.TILE_SIZE = exports.MAX_CANVAS_PIXELS = exports.MAX_CANVAS_SIDE = exports.SUPPORTED_DPI = void 0;
exports.savedEngine = savedEngine;
exports.SUPPORTED_DPI = [150, 200, 300, 600];
exports.MAX_CANVAS_SIDE = 10000;
exports.MAX_CANVAS_PIXELS = 72000000;
exports.TILE_SIZE = 2048;
exports.PAPERS = { A4: [210, 297], A3: [297, 420], Letter: [215.9, 279.4] };
exports.DEFAULTS = { engine: 'auto', range: '', pageMode: 'all', parity: 'all', reverse: false, currentPage: null, paper: 'A4', orientation: 'auto', dpi: 300, deviceName: '', copies: 1, mode: 'size', sizing: 'shrink', percent: 100, margin: 7, duplex: false, edge: 'longEdge', color: true, nup: 2, order: 'row', border: false, posterScale: 100, overlap: 5, binding: 'left' };
// Legacy engine choice is deliberately not migrated: raster used to be the default.
function savedEngine(saved) {
    return typeof saved === 'object' && saved !== null && saved.forceRaster === true ? 'raster' : 'auto';
}

},
"./types": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });

},
"./vector": function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.vectorReason = vectorReason;
exports.runNative = runNative;
function vectorReason(opts, limit, platform) {
    if (platform !== 'win32')
        return 'PDFium: obsługiwany jest tylko Windows.';
    if (!opts.deviceName)
        return 'PDFium: wybierz konkretną drukarkę z listy.';
    if (opts.mode !== 'size' || opts.pageMode === 'view')
        return 'PDFium: dostępny jest tylko tryb Rozmiar bez fragmentu strony.';
    if (limit !== Infinity)
        return 'PDFium: dokument z ograniczeniami drukowania korzysta z rastra.';
    if (opts.duplex && opts.copies > 1)
        return 'PDFium: wiele kopii z dupleksem wymaga trybu rastrowego.';
    return null;
}
// The child must explicitly receive GO before any call to StartDocW. Never
// repeat a job after this boundary, even if a driver or child crashes.
function runNative(root, request, onReady, check) {
    const fs = require('fs'), path = require('path'), cp = require('child_process');
    // The standalone release is relocatable; never read a machine-specific path
    // or search PATH. Missing runtime is a safe pre-GO raster fallback.
    const node = path.join(root, 'native', 'node.exe');
    if (!path.isAbsolute(node) || !fs.existsSync(node))
        return Promise.resolve({ status: 'unsupported', message: 'Brak lokalnego Node.js. Zainstaluj pełny pakiet PDF Direct Print Standalone dla Windows x64.' });
    return new Promise((resolve, reject) => {
        let child;
        try {
            child = cp.spawn(node, [path.join(root, 'nativeworker.js')], { cwd: root, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: { ...require('process').env, NODE_OPTIONS: '', NODE_PATH: '' } });
        }
        catch (e) {
            resolve({ status: 'unsupported', message: 'Nie można uruchomić PDFium: ' + String(e) });
            return;
        }
        let ready = false, settled = false, output = '', result = null, err = '', failure = null;
        const finish = (error) => { if (settled)
            return; settled = true; clearInterval(poll); clearTimeout(timer); if (error)
            reject(error);
        else
            resolve(result || { status: 'error', message: 'Proces PDFium zakończył się bez potwierdzenia. Sprawdź kolejkę drukarki.' }); };
        const stop = (e) => { failure = e; try {
            child.kill();
        }
        catch (_) { } };
        const poll = setInterval(() => { if (!ready)
            try {
                check();
            }
            catch (e) {
                stop(e);
            } }, 100);
        let safeFailure = false;
        const timer = setTimeout(() => { if (!ready) {
            safeFailure = true;
            stop(Error('Przekroczono czas przygotowania PDFium.'));
        } }, 60000);
        child.on('error', (e) => { if (failure || ready)
            finish(failure || e);
        else {
            result = { status: 'unsupported', message: 'Nie można uruchomić PDFium: ' + e.message };
            finish();
        } });
        child.stdin.on('error', (e) => { if (!ready && !failure) {
            try {
                check();
                safeFailure = true;
                stop(Error('Komunikacja z PDFium: ' + e.message));
            }
            catch (cancel) {
                stop(cancel);
            }
        } });
        child.stderr.on('data', (b) => { err = (err + String(b)).slice(-4000); });
        child.stdout.setEncoding('utf8');
        child.stdout.on('data', (chunk) => {
            output += chunk;
            let i;
            while ((i = output.indexOf('\n')) >= 0) {
                const line = output.slice(0, i);
                output = output.slice(i + 1);
                let msg;
                try {
                    msg = JSON.parse(line);
                }
                catch (_) {
                    continue;
                }
                if (msg.status === 'ready' && !ready && !failure) {
                    try {
                        check();
                        onReady();
                        ready = true;
                        child.stdin.end('GO\n');
                    }
                    catch (e) {
                        stop(e);
                    }
                }
                else if (['ok', 'unsupported', 'error'].includes(msg.status)) {
                    result = msg;
                    if (!ready)
                        child.stdin.end();
                }
            }
        });
        child.on('close', (code) => { if (failure) {
            if (safeFailure && !ready) {
                try {
                    check();
                    result = { status: 'unsupported', message: failure.message };
                    finish();
                }
                catch (e) {
                    finish(e);
                }
            }
            else
                finish(failure);
            return;
        } if (code !== 0 || !result) {
            const message = 'Proces PDFium zakończył się nieprawidłowo' + (err ? ': ' + err : '');
            if (!ready) {
                result = { status: 'unsupported', message };
                finish();
            }
            else
                finish(Error(message + '. Nie ponawiaj przed sprawdzeniem kolejki.'));
            return;
        } if (!ready && result.status === 'error')
            result = { ...result, status: 'unsupported' }; if (!ready && result.status === 'ok')
            result = { status: 'error', message: 'Nieprawidłowa odpowiedź PDFium przed zatwierdzeniem.' }; if (ready && result.status === 'unsupported')
            result = { status: 'error', message: 'Niepewny stan zadania PDFium. Sprawdź kolejkę.' }; finish(); });
        child.stdin.write(JSON.stringify(request) + '\n');
    });
}

}
  };
  const cache = Object.create(null);
  function load(id) {
    if (!Object.hasOwn(factories, id)) {
      if (id.startsWith('.')) throw new Error('Unknown bundled module: ' + id);
      return hostRequire(id);
    }
    if (Object.hasOwn(cache, id)) return cache[id].exports;
    const m = {exports:{}};
    cache[id] = m;
    try { factories[id](m, m.exports, load); } catch (error) { delete cache[id]; throw error; }
    return m.exports;
  }
  return load;
})();
module.exports = __pdpLoad('./main');
