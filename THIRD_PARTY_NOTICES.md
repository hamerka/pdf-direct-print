# Third-party notices

The MIT license in `LICENSE` applies to the project's own code, not to third-party components. The standalone Windows x64 release is designed to include the following unmodified upstream runtime components and their original license notices.

| Component | Pinned version | Upstream licensing / source | Notice location in the standalone package |
| --- | --- | --- | --- |
| Node.js | 24.22.3 | [Node.js license and bundled dependency notices](https://github.com/nodejs/node/blob/v24.22.3/LICENSE) (MIT and additional third-party terms) | `native/LICENSE-Node.js.txt` |
| PDFium | 157.0.8086 | [PDFium license](https://pdfium.googlesource.com/pdfium/+/refs/heads/main/LICENSE) (BSD-style and other included terms) | `native/pdfium-distribution/` |
| PDFium binary distribution | chromium/8086 | [bblanchon/pdfium-binaries](https://github.com/bblanchon/pdfium-binaries) (MIT build scripts; PDFium and third-party notices retain their own terms) | `native/pdfium-distribution/` |
| Koffi and Windows x64 prebuild | 3.3.8 | [Koffi](https://github.com/Koromix/koffi) (MIT; retain all included notices) | `native/node_modules/koffi/` and `native/node_modules/@koromix/koffi-win32-x64/` |

The build script preserves upstream notices from the downloaded archives and npm packages. This file is an index, not a substitute for those notices. Before publishing a binary release, inspect the generated archive and confirm that all required notices, including those for bundled transitive components, are present. Do not distribute binaries with missing required licenses.

Obsidian, Electron and PDF.js provided by the installed host application are used at runtime but are not included in this package. TypeScript is a development dependency and its compiler is not distributed in the standalone package.
