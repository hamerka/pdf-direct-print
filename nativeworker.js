"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deviceRect = deviceRect;
exports.configureMode = configureMode;
exports.assertMode = assertMode;
function deviceRect(p, d) {
    const x = Math.round(p.x * d.dx / 25.4) - d.ox, y = Math.round(p.y * d.dy / 25.4) - d.oy;
    return { x, y, w: Math.round((p.x + p.w) * d.dx / 25.4) - d.ox - x, h: Math.round((p.y + p.h) * d.dy / 25.4) - d.oy - y };
}
// Public DEVMODEW layout (the driver's private tail is preserved).
function configureMode(b, o, p) {
    if (b.length < 220 || b.readUInt16LE(68) < 220 || b.readUInt16LE(68) + b.readUInt16LE(70) > b.length)
        throw Error('Nieprawidłowa struktura DEVMODEW.');
    let fields = b.readUInt32LE(72);
    const set = (flag, offset, value) => { fields |= flag; b.writeInt16LE(value, offset); };
    set(1, 76, p.landscape ? 2 : 1);
    set(2, 78, { A4: 9, A3: 8, Letter: 1 }[o.paper]);
    fields &= ~(4 | 8);
    // Driver copies = 1, helper emits collated copies; driver scaling = 100%.
    set(16, 84, 100);
    set(256, 86, 1);
    set(2048, 92, o.color ? 2 : 1);
    set(4096, 94, p.duplex === 'simplex' ? 1 : p.duplex === 'longEdge' ? 2 : 3);
    // Quality is the driver's own choice for vector output; no raster DPI override.
    b.writeUInt32LE(fields >>> 0, 72);
    return b;
}
function assertMode(b, o, p) {
    const fields = b.readUInt32LE(72);
    const verify = (flag, offset, value, label, required = true) => { if (((fields & flag) !== 0 && b.readInt16LE(offset) !== value) || (required && !(fields & flag)))
        throw Error('Sterownik nie zaakceptował ustawienia: ' + label); };
    verify(1, 76, p.landscape ? 2 : 1, 'orientacja');
    verify(2, 78, { A4: 9, A3: 8, Letter: 1 }[o.paper], 'papier');
    verify(16, 84, 100, 'skala', false);
    verify(256, 86, 1, 'kopie', false);
    verify(2048, 92, o.color ? 2 : 1, 'kolor', false);
    verify(4096, 94, p.duplex === 'simplex' ? 1 : p.duplex === 'longEdge' ? 2 : 3, 'dupleks', p.duplex !== 'simplex');
}
class Unsupported extends Error {
}
function assertPositive(n, label) { if (!(n > 0))
    throw Error(label + ' (kod ' + n + ').'); }
async function nativePrint(r, waitGo, send) {
    const proc = require('process'), path = require('path');
    if (proc.platform !== 'win32' || !['x64', 'arm64'].includes(proc.arch))
        throw new Unsupported('PDFium wymaga Windows x64 lub ARM64.');
    const o = r.opts, p = r.plan;
    if (!o.deviceName || o.mode !== 'size' || o.pageMode === 'view' || !Number.isInteger(o.copies) || o.copies < 1 || o.copies > 99 || p.sheets.length < 1 || p.sheets.length > 2000 || p.sheets.some(s => s.items.length !== 1))
        throw new Unsupported('Nieobsługiwany układ PDFium.');
    let k, pdf, gdi, spool;
    try {
        k = require(path.join(__dirname, 'native', 'node_modules', 'koffi'));
        pdf = k.load(path.join(__dirname, 'native', 'pdfium.dll'));
        gdi = k.load('gdi32.dll');
        spool = k.load('winspool.drv');
    }
    catch (e) {
        throw new Unsupported('Nie można załadować PDFium/Koffi: ' + e.message);
    }
    const f = (lib, name, ret, args) => lib.func(name, ret, args); // Windows x64/ARM64 have one ABI.
    const init = f(pdf, 'FPDF_InitLibrary', 'void', []), destroy = f(pdf, 'FPDF_DestroyLibrary', 'void', []), load = f(pdf, 'FPDF_LoadDocument', 'void *', ['str', 'str']), close = f(pdf, 'FPDF_CloseDocument', 'void', ['void *']), revision = f(pdf, 'FPDF_GetSecurityHandlerRevision', 'int', ['void *']), count = f(pdf, 'FPDF_GetPageCount', 'int', ['void *']), form = f(pdf, 'FPDF_GetFormType', 'int', ['void *']), last = f(pdf, 'FPDF_GetLastError', 'uint32', []), setMode = f(pdf, 'FPDF_SetPrintMode', 'int', ['int']);
    const loadPage = f(pdf, 'FPDF_LoadPage', 'void *', ['void *', 'int']), closePage = f(pdf, 'FPDF_ClosePage', 'void', ['void *']);
    // Older PDFium builds expose a void return. We don't rely on a return value.
    const render = f(pdf, 'FPDF_RenderPage', 'void', ['void *', 'void *', 'int', 'int', 'int', 'int', 'int', 'int']);
    const open = spool.func('OpenPrinterW', 'int', ['str16', k.out(k.pointer('void', 2)), 'void *']), closePrinter = f(spool, 'ClosePrinter', 'int', ['void *']), props = f(spool, 'DocumentPropertiesW', 'int', ['void *', 'void *', 'str16', 'void *', 'void *', 'uint32']);
    const create = f(gdi, 'CreateDCW', 'void *', ['str16', 'str16', 'void *', 'void *']), del = f(gdi, 'DeleteDC', 'int', ['void *']), caps = f(gdi, 'GetDeviceCaps', 'int', ['void *', 'int']), save = f(gdi, 'SaveDC', 'int', ['void *']), restore = f(gdi, 'RestoreDC', 'int', ['void *', 'int']), clip = f(gdi, 'IntersectClipRect', 'int', ['void *', 'int', 'int', 'int', 'int']);
    const Doc = k.struct('PDP_DOCINFO', { cbSize: 'int', lpszDocName: 'str16', lpszOutput: 'str16', lpszDatatype: 'str16', fwType: 'uint32' });
    const startDoc = gdi.func('StartDocW', 'int', ['void *', k.pointer(Doc)]), startPage = f(gdi, 'StartPage', 'int', ['void *']), endPage = f(gdi, 'EndPage', 'int', ['void *']), endDoc = f(gdi, 'EndDoc', 'int', ['void *']), abort = f(gdi, 'AbortDoc', 'int', ['void *']);
    let doc = null, printer = null, dc = null, started = false;
    init();
    try {
        doc = load(r.file, null);
        if (!doc)
            throw new Unsupported('PDFium nie otworzył dokumentu (kod ' + last() + '). Użyj rastra.');
        if (revision(doc) !== -1)
            throw new Unsupported('Zaszyfrowany PDF: użyj druku rastrowego bez ponownego hasła.');
        if (form(doc) !== 0)
            throw new Unsupported('PDF z formularzem: użyj druku rastrowego.');
        if (count(doc) !== r.pageCount)
            throw new Unsupported('PDFium i PDF.js odczytały różną liczbę stron.');
        for (const s of p.sheets) {
            const n = s.items[0].page;
            if (!Number.isInteger(n) || n < 1 || n > r.pageCount)
                throw Error('Nieprawidłowa strona.');
            const pg = loadPage(doc, n - 1);
            if (!pg)
                throw new Unsupported('PDFium nie odczytał strony ' + n);
            closePage(pg);
        }
        assertPositive(setMode(0), 'FPDF_SetPrintMode EMF');
        const handle = [null];
        if (!open(o.deviceName, handle, null) || !handle[0])
            throw Error('Nie można otworzyć wybranej drukarki.');
        printer = handle[0];
        const n = props(null, printer, o.deviceName, null, null, 0);
        if (n < 220 || n > 16 * 1024 * 1024)
            throw Error('Nieprawidłowy rozmiar DEVMODE.');
        const B = require('buffer').Buffer, b = B.alloc(n);
        assertPositive(props(null, printer, o.deviceName, b, null, 2), 'DocumentPropertiesW');
        configureMode(b, o, p);
        const merged = B.alloc(n);
        assertPositive(props(null, printer, o.deviceName, merged, b, 10), 'DocumentPropertiesW (merge)');
        assertMode(merged, o, p);
        dc = create('WINSPOOL', o.deviceName, null, merged);
        if (!dc)
            throw Error('Nie można utworzyć kontekstu drukarki.');
        const d = { dx: caps(dc, 88), dy: caps(dc, 90), ox: caps(dc, 112), oy: caps(dc, 113) };
        const width = caps(dc, 110), height = caps(dc, 111);
        if (d.dx <= 0 || d.dy <= 0 || width <= 0 || height <= 0 || Math.abs(width * 25.4 / d.dx - p.width) > 3 || Math.abs(height * 25.4 / d.dy - p.height) > 3)
            throw Error('Sterownik zwrócił inny rozmiar lub orientację papieru.');
        // Precompute and validate coordinate bounds before submitting anything.
        const placements = p.sheets.map(s => { const q = s.items[0], a = deviceRect(q, d), c = deviceRect(q.clip, d); if (![a.x, a.y, a.w, a.h, c.x, c.y, c.w, c.h].every(v => Number.isSafeInteger(v) && Math.abs(v) < 1e8) || a.w <= 0 || a.h <= 0 || c.w <= 0 || c.h <= 0)
            throw Error('Nieprawidłowa geometria wydruku.'); return { q, a, c }; });
        send({ status: 'ready' });
        if (!await waitGo())
            throw Error('Anulowano przed drukowaniem.');
        const id = startDoc(dc, { cbSize: k.sizeof(Doc), lpszDocName: r.title, lpszOutput: null, lpszDatatype: null, fwType: 0 });
        assertPositive(id, 'StartDocW');
        started = true;
        for (let copy = 0; copy < o.copies; copy++)
            for (const { q, a, c } of placements) {
                assertPositive(startPage(dc), 'StartPage');
                const pg = loadPage(doc, q.page - 1);
                if (!pg)
                    throw Error('Nie można odczytać strony ' + q.page);
                let saved = 0;
                try {
                    saved = save(dc);
                    assertPositive(saved, 'SaveDC');
                    assertPositive(clip(dc, c.x, c.y, c.x + c.w, c.y + c.h), 'IntersectClipRect');
                    render(dc, pg, a.x, a.y, a.w, a.h, 0, 0x800 | 1 | (o.color ? 0 : 8));
                }
                finally {
                    try {
                        if (saved)
                            restore(dc, saved);
                    }
                    finally {
                        closePage(pg);
                    }
                }
                assertPositive(endPage(dc), 'EndPage');
            }
        assertPositive(endDoc(dc), 'EndDoc');
        started = false;
        send({ status: 'ok' });
    }
    finally {
        if (started && dc)
            try {
                abort(dc);
            }
            catch (_) { }
        if (dc)
            del(dc);
        if (printer)
            closePrinter(printer);
        if (doc)
            close(doc);
        destroy();
    }
}
if (require.main === module) {
    const proc = require('process'), rl = require('readline').createInterface({ input: proc.stdin, crlfDelay: Infinity });
    const it = rl[Symbol.asyncIterator]();
    const send = (m) => proc.stdout.write(JSON.stringify(m) + '\n');
    (async () => { try {
        const first = await it.next();
        if (first.done)
            throw Error('Brak zadania.');
        await nativePrint(JSON.parse(first.value), async () => { const next = await it.next(); return !next.done && next.value === 'GO'; }, send);
    }
    catch (e) {
        send({ status: e instanceof Unsupported ? 'unsupported' : 'error', message: e.message || String(e) });
    }
    finally {
        rl.close();
        proc.stdin.pause();
    } })();
}
