# PDF Direct Print for Obsidian

[Polska wersja](README.pl.md) · [Changelog](CHANGELOG.md) · [Releases](https://github.com/hamerka/pdf-direct-print/releases)

Print PDF documents directly from the Obsidian desktop PDF viewer without opening an external PDF application. PDF Direct Print combines vector printing with a raster fallback and a large print preview.

**Version 0.6.2 · Windows x64 · MIT license**

**[Download the latest standalone release](https://github.com/hamerka/pdf-direct-print/releases/latest)**

## System requirements

- Windows x64. Tested on Windows 11; Windows 10 compatibility has not been separately verified.
- Obsidian 1.5.0 or later (declared minimum in the manifest; tested with Obsidian 1.15.1).
- The current plugin interface is in Polish.

The standalone package includes Node.js, PDFium and Koffi. No additional software installation, npm, PowerShell commands or internet connection are required after downloading the package (network printers still need a reachable network).

## Installation

1. Open [GitHub Releases](https://github.com/hamerka/pdf-direct-print/releases/latest) and download `PDF-Direct-Print-0.6.2-Standalone-win-x64.zip` from Assets. Do not download the automatically generated `Source code` archives for a standalone installation.
2. Close Obsidian. Create the `pdf-direct-print` folder inside `.obsidian/plugins/` in your vault if it does not exist.
3. Extract the ZIP into `.obsidian/plugins/pdf-direct-print/` so that `main.js`, `manifest.json`, `styles.css`, `nativeworker.js` and the `native/` folder are directly inside it. Avoid an extra nested folder.
4. Restart Obsidian, enable Community plugins if necessary, and enable **PDF Direct Print**.
5. Open a PDF and click the print icon in the PDF viewer.

**Updating from 0.6.1:** close Obsidian, remove the old `native/` directory before extracting the new package and keep your existing `data.json` to preserve preferences.

The plugin is currently installed manually and is not listed in the official Obsidian community catalog.

## Features

- Direct printing to a selected system printer or through the system print dialog; printer refresh and remembered last successfully submitted direct printer.
- Hybrid vector and raster printing with a force-raster option.
- All pages, current page, custom page ranges, odd/even filtering, reverse order and current visible area.
- Fit, actual size, shrink and custom scaling; poster, multiple pages per sheet (2, 4, 6, 9, 16) and booklet layouts.
- A4, A3 and Letter paper, orientation, margins, copies, color/grayscale and driver-supported duplex.
- Large responsive preview, cancellable raster preparation and 150, 200, 300 or 600 DPI raster resolution (300 DPI by default for new installations).
- Password-protected PDF printing with document permissions respected.

## Hybrid printing

PDFium is preferred for supported configurations. If the required native libraries are unavailable, a configuration is unsupported, or a preparation failure is detected before job authorization, the plugin automatically uses the PDF.js/Electron raster engine.

To bypass driver or vector-output issues, open the PDF Direct Print plugin settings and enable **Wymuś druk rastrowy** (Force raster printing). Set the default raster resolution there or adjust it for an individual print in the print dialog.

Poster, booklet, multiple pages per sheet, current visible area, protected PDFs, forms, duplex with multiple copies and the system print dialog currently use raster printing. Automatic fallback does not retry a job once submission has been authorized, and cannot detect every visual printing error.

## Password-protected PDFs

Open and unlock the PDF in Obsidian, then print it. The plugin attempts to reuse the unlocked viewer session; if that session is unavailable it can request the password again. Passwords are not saved. Printing is blocked if prohibited by the document, and low-quality-only permissions limit raster resolution to 150 DPI.

## Performance and privacy

In earlier tests with a 65-page PDF and Microsoft Print to PDF, the save dialog appeared after about 1 second with PDFium 0.6.0, compared with about 40 seconds using raster 0.4.3 at 600 DPI. This is **not** a comparison of total print time or total system memory. See [benchmarks](docs/BENCHMARKS.md) for the measurements and their limitations.

PDFs are processed locally. The original PDF is not modified. Temporary PDF copies or raster images are normally deleted after printing; an abnormal termination can leave temporary data. Windows may also retain print-spool data.

## Known limitations

- Windows x64 is the only standalone target currently prepared.
- Vector fidelity, printable areas, color and duplex depend on the driver and document. Selectable text is not guaranteed in a virtual PDF output.
- Actual GDI failures, physical printers and all combinations of print settings have not been separately verified. A submitted job is not confirmation of physical completion.
- Version 0.6.2 passed basic standalone tests in Obsidian, including vector printing, forced raster printing, offline use and use of bundled Node.js. These are not a comprehensive compatibility audit.

## Documentation for developers

- [Development, building and tests](docs/DEVELOPMENT.md)
- [Architecture and implementation](docs/ARCHITECTURE.md)
- [Performance benchmarks](docs/BENCHMARKS.md)

## License and support

The project's own code is licensed under [MIT](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for the bundled libraries.

Report problems via [GitHub Issues](https://github.com/hamerka/pdf-direct-print/issues). Include the plugin, Windows and Obsidian versions, printer model and steps to reproduce. Remove personal paths and printer names where necessary; never attach confidential PDFs or passwords.
