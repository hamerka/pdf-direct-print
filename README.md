# PDF Direct Print

[Polska dokumentacja](README.pl.md) · [Changelog](CHANGELOG.md) · [Releases](https://github.com/hamerka/pdf-direct-print/releases)

Print PDFs directly from the Obsidian desktop PDF viewer, without opening an external PDF application.

**Version 0.6.2 | Windows x64 standalone package | MIT license**

This is the first release prepared for public distribution. The current plugin interface is in Polish. The hybrid engine was tested in Obsidian 1.15.1 on Windows 11 in versions 0.6.0–0.6.1. Version 0.6.2 was built successfully on Windows 11; both portable-runtime checks returned `PDFium EMF: OK`. The maintainer confirmed installation in Obsidian, vector printing, forced raster printing, offline operation, and that the printing worker used the bundled `native/node.exe`. These are functional smoke tests, not a comprehensive compatibility audit.

## Installation

1. Download `PDF-Direct-Print-0.6.2-Standalone-win-x64.zip` from [GitHub Releases](https://github.com/hamerka/pdf-direct-print/releases). Do not use GitHub's automatically generated source-code ZIP as the standalone installer.
2. Close Obsidian. Extract the ZIP contents into `<vault>/.obsidian/plugins/pdf-direct-print/`, so `main.js`, `manifest.json`, `styles.css`, `nativeworker.js` and `native/` are directly inside that folder.
3. When upgrading from 0.6.1, remove the previous `native/` directory before extracting the new package. Keep your existing `data.json`.
4. Open Obsidian and enable PDF Direct Print in Community plugins. Open a PDF and select the print icon.

The complete Windows x64 package contains portable Node.js, PDFium and Koffi. No system Node.js installation, npm, PowerShell setup or internet connection is required by the end user once the complete ZIP has been downloaded. This is a manual installation; the plugin is not currently distributed through the official Obsidian community catalog. The source-only package does not contain native binaries.

## Features

- Direct printing to a selected Windows printer or printing through the system dialog; printer refresh and remembered last successfully submitted direct printer.
- Hybrid printing by default: PDFium/GDI where supported, PDF.js/Electron raster printing otherwise. A plugin setting allows forcing raster output.
- Page selection, ranges, odd/even filtering, reverse order and the currently visible page area.
- Fit, actual size, shrink and custom scaling; poster tiling, multiple pages per sheet (2, 4, 6, 9, 16) and booklet layouts.
- A4, A3 and Letter, margins, orientation, copies, color/grayscale and driver-supported duplex printing.
- Large responsive print preview and cancellable raster preparation; 150, 200, 300 or 600 DPI raster resolution (300 DPI default for new installations).
- Password-protected PDFs via PDF.js, with printing permissions respected; no stored passwords.

## Hybrid printing and limitations

PDFium runs in a separate portable Node.js process with Koffi, using Windows GDI/EMF and `FPDF_RenderPage`. It avoids intermediate PNG images in the vector path. A single-page Microsoft Print to PDF output was verified to contain vector outlines rather than raster images; this does not guarantee that every document or driver preserves all vector elements or selectable text.

The PDFium route currently requires a selected printer, Size layout and an unencrypted document without forms. Poster, booklet, multiple pages per sheet, current visible area, protected PDFs, forms, duplex with multiple copies and the system print dialog use raster printing. Color and duplex depend on the driver; hardware printable areas may clip content. Windows x64 is the only standalone target prepared so far.

Automatic fallback is allowed only for unsupported configurations or detected preparation failures **before** the worker receives the GO signal authorizing job submission. No automatic reprint occurs after GO, to avoid duplicate jobs. `FPDF_RenderPage` returns no success status, so visually incorrect output may require manually enabling the force-raster setting. Print submission is not proof of physical completion.

Documents are processed locally. Temporary PDF copies and raster images are normally removed after the job; an abnormal termination can leave temporary files. The original document is not modified. Local preferences in `data.json` are excluded from the repository.

## Performance observations

A 65-page PDF was tested using Microsoft Print to PDF on Windows 11. The figures below are observations from earlier versions, not a standardized end-to-end benchmark of 0.6.2.

| Measurement | Raster 0.4.3 (600 DPI) | PDFium 0.6.0 |
| --- | ---: | ---: |
| Time until save dialog | ~40 s | ~1 s |
| Peak Obsidian memory | 1033 MB | ~525 MiB |
| Peak Node.js worker memory | Not applicable | ~80 MB (manual observation) |
| Worker lifetime | Not measured | ~50 s |
| Peak monitored Windows printing processes | Not measured | 876.1 MiB |

Obsidian's memory remained approximately 522–525 MiB in the vector run. The Node.js and Windows measurements came from separate runs. The measurement scopes and units differ; these numbers do not establish a total-memory reduction or a 40-fold improvement in total print time. The 0.6.1 hybrid switch and fallback with missing native libraries were confirmed in Obsidian. Actual GDI failures and physical printers have not been separately verified.

## Development and building a release

The implementation is written in TypeScript. Node.js 18+ and npm are required for development, not for users of the standalone ZIP.

```sh
npm install
npm run build
npm run check
npm test
```

The build generates `main.js` and `nativeworker.js` from `src/`. Automated tests use simulated host APIs; they do not replace Windows printing tests.

To build the complete Windows x64 installer, run the following from the project directory on Windows with npm and internet access:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\build-standalone.ps1
```

The script downloads pinned runtime versions, verifies Node.js and PDFium archive hashes, installs Koffi with install scripts disabled, preserves license notices, and tests loading PDFium before and after moving the extracted ZIP to a different path. It produces `dist/PDF-Direct-Print-0.6.2-Standalone-win-x64.zip` on success. Perform a real print test before uploading this ZIP to Releases. Do not commit `native/`, `dist/`, `node_modules/` or `data.json`.

## License

The project's own code is licensed under [MIT](LICENSE). The standalone runtime includes third-party components under their respective licenses; see [Third-party notices](THIRD_PARTY_NOTICES.md). Obsidian, Electron and the PDF.js session supplied by the host are not redistributed in this ZIP.

Report issues via [GitHub Issues](https://github.com/hamerka/pdf-direct-print/issues). Include your Windows and Obsidian versions, plugin version, printer model and a description of the problem. Do not attach confidential PDF files or passwords.
