# Development / Rozwój

[English README](../README.md) · [Polski README](../README.pl.md) · [Changelog](../CHANGELOG.md)

For contributors and release maintainers only. Users of the standalone release do not need these commands. / Instrukcja dla programistów i osób przygotowujących wydanie, nie dla użytkowników gotowego ZIP-a.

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

The documented automated test count for 0.6.2 is 68. This is a record of earlier tests, not a new CI result. Run the commands above from the repository root. The published ZIP must be tested separately on Windows x64.

## Szczegóły po polsku

### Przygotowanie wydania (tylko dla autora pakietu)

ZIP z kodem źródłowym nie zawiera binariów. Na komputerze Windows x64 z npm i dostępem do internetu uruchom w rozpakowanym katalogu projektu:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\build-standalone.ps1
```

Skrypt kopiuje skompilowane pliki wtyczki do czystego katalogu tymczasowego, pobiera archiwum Node.js z nodejs.org i porównuje jego SHA-256 z oficjalnym manifestem sum (bez osobnej weryfikacji podpisu GPG), pobiera PDFium z przypiętego wydania bblanchon/pdfium-binaries i porównuje jego SHA-256 z wartością w skrypcie, instaluje przypięte pakiety Koffi z rejestru npm bez uruchamiania skryptów instalacyjnych, zachowuje licencje i sprawdza ładowanie PDFium w przenośnym Node.js. Następnie tworzy ZIP, rozpakowuje go w innej ścieżce ze spacjami i ponownie sprawdza ładowanie biblioteki przy PATH ograniczonym do katalogów Windows. Skrypt nie drukuje dokumentu i nie ingeruje w zainstalowaną wtyczkę. Dopiero po przejściu obu kontroli zapisuje `dist/PDF-Direct-Print-0.6.2-Standalone-win-x64.zip`. Przy błędzie nie powstaje nowe wydanie; poprzednio istniejący ZIP może pozostać na dysku. Budowę oraz podstawowe działanie pakietu potwierdzono na Windows 11. Rozmiar pakietu zależy od dołączonych binariów.

## Kompilacja i rozwój

Kod źródłowy znajduje się w `src/`. TypeScript działa w trybie `strict`, a kompilacja generuje CommonJS. Własny niewielki skrypt pakujący łączy moduły w pojedynczy `main.js`. API Obsidiana, Node.js i Electron dla ścieżki rastrowej są dostarczane przez aplikację. Ścieżka PDFium uruchamia lokalny Node.js i biblioteki z katalogu `native/` gotowego pakietu. Deklaracje typów w `platform.ts` i `globals.d.ts` opisują używany zakres API hosta, nie zastępują oficjalnego API i nie gwarantują zgodności jego prywatnych elementów z każdą wersją aplikacji.

Do rozwoju potrzebny jest Node.js 18 lub nowszy i npm. Jednorazowo zainstaluj kompilator TypeScript:

```bash
npm install
```

Po zmianach w `src/` wykonaj:

```bash
npm run build
npm run check
npm test
```

`npm run build` czyści `.build/`, sprawdza typy i generuje `main.js` i `nativeworker.js`. `npm run check` sprawdza typy i składnię gotowego pliku. `npm test` najpierw przebudowuje wtyczkę, a następnie testuje skompilowany kod. Foldery `.build/` i główny deweloperski `node_modules/` nie są potrzebne do instalacji. Nie należy mylić ich z `native/node_modules/`, które zawiera zależności silnika PDFium. Gotowy `main.js` i `nativeworker.js` są dołączone. Druk rastrowy nie wymaga Node.js, npm ani kompilacji; PDFium wymaga gotowego katalogu `native/` z pakietu Standalone; systemowe Node.js i npm nie są potrzebne użytkownikowi. Nie edytuj wygenerowanego `main.js` ręcznie; zmiany wprowadza się w `src/`.

## Testy

Po zainstalowaniu zależności deweloperskiej:

```bash
npm run check
npm test
```

Testy obejmują wymiary rastra, kafle, podgląd, wybór stron, układy, dupleks, wybór kolejki i odczyt zapisanych preferencji, obsługę żądań hasła, anulowanie, przekazanie sesji PDF, ponowne wykorzystanie sesji z Obsidiana bez ponownego hasła, jej własność i uprawnienia wydruku. Wersja 0.4.3 przechodzi 43 testy (39 dotychczasowych, z dostosowanymi asercjami dla nowego kodowania PNG, i 4 nowe). Wersja 0.5.0 przechodzi 49 testów (43 dotychczasowe i 6 nowych dotyczących dopasowania podglądu, orientacji, limitu bufora, gęstości ekranu i zmiany rozmiaru okna bez resetowania arkusza). Testy sprawdzają także dokładność skali szarości, jeden odczyt na pas, zwolnienie Canvas przed kodowaniem i anulowanie po odczycie. Nowe testy weryfikują m.in. rzeczywisty strumień PNG (sumy CRC, dekompresję i dane pikseli z symulowanego Canvas), wymiary A4, liczbę wierszy A3 w 600 DPI, ograniczenie wielkości buforów, geometrię pasów, anulowanie, sprzątanie po błędzie i cykl życia sesji. Wersja 0.6.0 zawiera 58 testów, a 0.6.1 — 66, w tym wybór silnika, migrację ustawień, geometrię PDFium i protokół GO, błędy przed i po GO oraz brak automatycznego ponowienia zadania. Wersja 0.6.2 przechodzi 68 testów, w tym dwa nowe testy ścieżki lokalnej: brak użycia starej konfiguracji/systemowego PATH oraz relokacja do katalogu ze spacjami. API Obsidiana, PDF.js, Electron i Canvas są symulowane; testy nie zastępują fizycznego wydruku ani pomiaru pamięci rzeczywistej aplikacji.

## Struktura projektu / Project structure

```text
pdf-direct-print/
├── src/
│   ├── main.ts         # Integracja i cykl życia wtyczki, zadanie wydruku
│   ├── modal.ts        # Okno ustawień, podgląd i obsługa hasła
│   ├── preview.ts      # Dopasowanie rozdzielczości podglądu do okna
│   ├── pdf.ts          # Sesje PDF.js, hasła i uprawnienia
│   ├── pages.ts        # Zakresy i wybór stron
│   ├── layout.ts       # Plan układu wydruku
│   ├── render.ts       # Rasteryzacja, podgląd i HTML wydruku
│   ├── png.ts          # Strumieniowa kompresja PNG w pasach
│   ├── progress.ts     # Postęp i anulowanie przygotowania
│   ├── printers.ts     # Electron i kolejki drukarek
│   ├── vector.ts       # Wybór PDFium i protokół procesu pomocniczego
│   ├── nativeworker.ts # PDFium, Koffi i Windows GDI/EMF
│   ├── settings.ts     # Ustawienia domyślne, papier i DPI
│   ├── types.ts        # Wspólne typy danych
│   ├── platform.ts     # Kontrakty z API hosta i systemu
│   └── globals.d.ts    # Deklaracje pomocnicze hosta
├── scripts/            # Czyszczenie i pakowanie kompilacji
├── tests/              # Testy wydruku, haseł i pakietu
├── main.js             # Wygenerowany plik instalacyjny (nie edytować ręcznie)
├── nativeworker.js     # Wygenerowany proces pomocniczy PDFium
├── build-standalone.ps1 # Budowanie samodzielnego ZIP-a (tylko autor wydania)
├── check-vector.cjs    # Kontrola ładowania PDFium i Koffi
├── manifest.json
├── styles.css
├── tsconfig.json
├── package.json
├── README.md
├── CHANGELOG.md
├── README.pl.md
├── LICENSE
├── THIRD_PARTY_NOTICES.md
├── docs/              # Documentation for contributors
└── .gitignore
```
