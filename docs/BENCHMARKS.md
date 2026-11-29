# Benchmarks / Pomiary wydajności

[English README](../README.md) · [Polski README](../README.pl.md) · [Architecture](ARCHITECTURE.md)

Historical observations; not a new benchmark of the standalone release. / Pomiary historyczne, nie nowy benchmark wersji Standalone.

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

## Pomiary wydajności

### PDFium (0.6.0, silnik zachowany w 0.6.1)

Pomiar użytkownika na Windows 11 z Microsoft Print to PDF, dokument 65-stronicowy. Wersja 0.6.1 nie zmienia procesu natywnego; potwierdzono w niej powrót do szybkiego otwierania okna zapisu po wyłączeniu wymuszenia rastra.

| Parametr | Wynik PDFium |
|---|---:|
| Czas do okna zapisu | ok. 1 s |
| Czas działania procesu pomocniczego Node.js | ok. 50 s |
| Szczytowy RAM Node.js (osobny pomiar ręczny) | ok. 80 MB |
| RAM Obsidiana przed wydrukiem | 524,6 MiB |
| RAM Obsidiana podczas wydruku (próbki logu) | ok. 522–524 MiB |
| RAM Obsidiana po wydruku | ok. 522 MiB |
| RAM monitorowanych procesów drukowania Windows przed wydrukiem | 39,0 MiB |
| Szczyt RAM monitorowanych procesów drukowania Windows | 876,1 MiB |
| RAM monitorowanych procesów drukowania Windows po wydruku | ok. 105 MiB |

W porównaniu z rastrem 0.4.3 (40 s do okna zapisu) okno zapisu pojawia się orientacyjnie 40 razy szybciej, czyli czas oczekiwania na nie spadł o około 97,5%. Nie jest to przyspieszenie całego wydruku: PDFium otwiera okno zapisu przed przetworzeniem wszystkich stron, a czas działania Node.js obejmuje też ewentualne oczekiwanie na użytkownika. Pełnego czasu wydruku rastrowego nie zmierzono.

Zużycie pamięci Obsidiana nie wzrosło zauważalnie podczas tego przebiegu. W chwili zarejestrowanego szczytu procesów drukowania Windows suma ich Working Set i Working Set Obsidiana wynosiła około 1398 MiB, bez procesu Node.js. Skrypt nie zidentyfikował procesu pomocniczego, a końcowy raport zakończył się błędem PowerShell 5.1; wartości Obsidiana i procesów Windows pochodzą z widocznych próbek konsoli. Wynik 80 MB pochodzi z osobnego ręcznego pomiaru Node.js i nie jest dodawany do tego szczytu. Working Set może zawierać pamięć współdzieloną liczoną więcej niż raz. Wcześniejsze pomiary rastra nie obejmowały wszystkich procesów drukowania Windows, dlatego nie pozwalają na bezpośrednie porównanie całkowitego RAM systemu. Nie zweryfikowano też struktury wszystkich 65 stron wynikowego PDF.

### Silnik rastrowy (0.4.0–0.4.3)

Test użytkownika w Obsidianie na Windowsie: ten sam PDF, 65 stron z tekstem i grafikami, 600 DPI. Czas mierzono do pojawienia się okna zapisu pliku. Główne wyniki pochodzą z pojedynczych pomiarów każdej wersji; fizyczny wydruk 600 DPI nie został oddzielnie zweryfikowany.

| Parametr | 0.4.0 | 0.4.1 | 0.4.2 | 0.4.3 |
|---|---:|---:|---:|---:|
| RAM przed drukowaniem | 251 MB | 226 MB | 211 MB | 215 MB |
| Maks. RAM przygotowania | 1143 MB | 590 MB | 524 MB | 540 MB |
| Dodatkowy RAM podczas przygotowania | 892 MB | 364 MB | 313 MB | 325 MB |
| RAM w szczycie z oknem zapisu | 1143 MB | 1018 MB | 950 MB | 1033 MB |
| Czas do okna zapisu | 28 s | 90 s | 62 s | 40 s |

Wersja 0.4.3 względem 0.4.2 skróciła czas przygotowania o 35,5% (22 s), przy wzroście maksymalnego RAM podczas renderowania o 16 MB (3,1%) i szczytowego RAM o 83 MB (8,7%). Względem 0.4.0 maksymalny RAM podczas renderowania spadł o 52,8%, dodatkowy RAM o 63,6%, a szczytowy RAM o 9,6%; czas przygotowania jest dłuższy o 12 s (42,9%). Osiągnięto cel 30–40 s i 500–700 MB podczas renderowania, ale nie cel szczytowego RAM poniżej 800 MB. Wersję 0.4.3 przyjęto jako kompromis między szybkością a zużyciem pamięci i zakończono ten etap optymalizacji silnika rastrowego.

Dwa dodatkowe pomiary diagnostyczne 0.4.2 (600 DPI, 65 arkuszy): średnio 60,93 s przygotowania, 9,31 s kompozycji PDF oraz 41,63 s odczytu i konwersji pikseli (68,3% czasu). Użytkownik anulował okno zapisu, dlatego odpowiedź systemu success: false nie oznaczała awarii.

W 0.4.1 maksymalna pamięć podczas przygotowania spadła o 48,4%, lecz czas wzrósł ponad trzykrotnie. W 0.4.2 ekran technicznego okna Electron nie rysuje wszystkich arkuszy w trybie ekranowym (CSS `@media screen`); arkusze pozostają w dokumencie do drukowania. Wciąż czekamy na wczytanie wszystkich obrazów przed drukiem. Chromium i sterownik mogą dekodować wiele stron przy tworzeniu wydruku, więc usunięcie końcowego skoku RAM nie jest gwarantowane. Nie dzielimy wydruku na osobne zadania, aby zachować kolejność, kopie i dupleks.

W ścieżce rastrowej w konsoli Obsidiana (`Ctrl+Shift+I`, Console) wpisy `PDF Direct Print 0.6.2` (wcześniej `PDF Direct Print 0.4.3`) pokazują czasy w ms: `layoutMs` (od rozpoczęcia przygotowania, także odczyt i plan), `rasterMs` (renderowanie i zapis rastrów), `pdfRenderMs` (część obejmująca kompozycję PDF), `pixelConversionMs` (suma czasu odczytu i kodowania w ścieżce strumieniowej), `pixelReadbackMs` (odczyt Canvas), `rowEncodingMs` (kodowanie wierszy), `readbackCalls` (liczba odczytów Canvas w ścieżce strumieniowej), `handoffMs` (zwolnienie sesji, HTML i ładowanie obrazów), `totalMs` (do przekazania do Electron). Drugi wpis mierzy czas do odpowiedzi systemu, obejmujący ewentualne oczekiwanie na użytkownika. Czasy częściowe nie są niezależnymi benchmarkami; nie należy ich dodawać do `rasterMs`. Standardowe wpisy diagnostyki wydajności nie zapisują celowo nazw plików, drukarek ani haseł. Komunikaty wyjątków mogą jednak zawierać ścieżki lub inne informacje lokalne; przed udostępnieniem logów usuń dane prywatne. Rzeczywisty RAM całej grupy procesów Obsidiana należy mierzyć w Menedżerze zadań.


DPI określa rozdzielczość rasteryzacji wtyczki, a nie gwarantowaną fizyczną rozdzielczość drukarki. Końcowy wydruk zależy od sterownika, sprzętu, źródłowej jakości PDF i ustawień systemowych.
