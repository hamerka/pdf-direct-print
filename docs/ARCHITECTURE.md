# Architecture / Architektura

[English README](../README.md) · [Polski README](../README.pl.md) · [Development](DEVELOPMENT.md) · [Benchmarks](BENCHMARKS.md)

The plugin uses a shared layout plan and PDF.js preview. The vector path uses a separate portable Node.js process with PDFium/Koffi and Windows GDI/EMF. The raster path uses PDF.js and Electron.

## Hybrid printing and limitations

PDFium runs in a separate portable Node.js process with Koffi, using Windows GDI/EMF and `FPDF_RenderPage`. It avoids intermediate PNG images in the vector path. A single-page Microsoft Print to PDF output was verified to contain vector outlines rather than raster images; this does not guarantee that every document or driver preserves all vector elements or selectable text.

The PDFium route currently requires a selected printer, Size layout and an unencrypted document without forms. Poster, booklet, multiple pages per sheet, current visible area, protected PDFs, forms, duplex with multiple copies and the system print dialog use raster printing. Color and duplex depend on the driver; hardware printable areas may clip content. Windows x64 is the only standalone target prepared so far.

Automatic fallback is allowed only for unsupported configurations or detected preparation failures **before** the worker receives the GO signal authorizing job submission. No automatic reprint occurs after GO, to avoid duplicate jobs. `FPDF_RenderPage` returns no success status, so visually incorrect output may require manually enabling the force-raster setting. Print submission is not proof of physical completion.

Documents are processed locally. Temporary PDF copies and raster images are normally removed after the job; an abnormal termination can leave temporary files. The original document is not modified. Local preferences in `data.json` are excluded from the repository.

## Szczegóły implementacji (PL)

## Druk hybrydowy (od 0.6.1)

PDFium + Koffi działa w osobnym procesie Node.js, korzystając z `FPDF_RenderPage` oraz Windows GDI/EMF. Otwiera kopię oryginalnego PDF i renderuje do kontekstu drukarki bez generowania pośrednich PNG. Użytkownik potwierdził instalację zależności oraz podstawowy wydruk PDF przez Microsoft Print to PDF w wersji 0.6.0. Analiza jednostronicowego pliku wynikowego wykazała 126 obiektów ścieżek wektorowych, brak obrazów rastrowych i brak osadzonych czcionek. Tekst został zapisany w postaci konturów, bez możliwości zaznaczenia. PDFium i sterownik mogą rasteryzować niektóre elementy innych dokumentów. Fizyczne drukarki oraz wszystkie konfiguracje wydruku nie zostały oddzielnie zweryfikowane.

- **Hybrydowy (domyślny):** PDFium przy obsługiwanej konfiguracji. Automatyczny fallback do dotychczasowego rastra PDF.js/Electron przy braku obsługi lub wykrytym błędzie przygotowania procesu albo GDI przed zatwierdzeniem zadania (GO). To wybór ścieżki dla całego zadania, nie ponawianie poszczególnych stron po rozpoczęciu wydruku.
- **Wymuś druk rastrowy:** przełącznik w Ustawienia → Wtyczki społecznościowe → PDF Direct Print (zakładka ustawień wtyczki). Pomija PDFium całkowicie, nawet gdy jest dostępny. Przydatny, gdy sterownik daje błędny wydruk. Usunięto wybór trzech silników z okna wydruku; pozostała krótka informacja o trybie.
- **Domyślna rozdzielczość rastra:** 300 DPI dla nowych instalacji; dostępne 150, 200, 300 i 600 DPI. Dotyczy również automatycznego fallbacku. Można ją zmienić na pojedynczy wydruk w oknie drukowania; nie zmienia to globalnej wartości, a ograniczenie uprawnień PDF nadal może wymusić 150 DPI. DPI wydruku PDFium zależy od sterownika.
- Dotychczasowe `data.json` pozostaje zgodne: zachowuje ostatnią drukarkę, papier i zapisane DPI. Stary wybór `engine` jest zastępowany trybem hybrydowym, ponieważ raster był wcześniej domyślny. Nowy przełącznik jest zapisywany jako `forceRaster`.

PDFium nadal wymaga konkretnej drukarki, trybu Rozmiar i niezabezpieczonego PDF bez formularzy. Zakres, kolejność, format A4/A3/Letter, orientacja, skala i marginesy korzystają z tego samego planu. Kolor i dupleks są przekazywane do sterownika; kopie są emitowane kolejno. Dupleks z wieloma kopiami, plakat, broszura, wiele stron na arkuszu, fragment strony i systemowy dialog korzystają z rastra. Sprzętowy obszar drukowalny może obciąć część strony.

**Granica bezpieczeństwa:** proces PDFium nie wywołuje `StartDocW` przed otrzymaniem GO. Po GO błąd może oznaczać częściowo wysłane zadanie, dlatego nie następuje automatyczne ponowienie; należy sprawdzić kolejkę, a w razie potrzeby ręcznie wymusić raster. `FPDF_RenderPage` ma typ zwracany `void`; brak wykrytego błędu nie potwierdza poprawności wizualnej. Wtyczka nie może wiarygodnie wykryć pustych, zniekształconych lub błędnie wydrukowanych stron. Nie jest to automatyczny fallback po dowolnej awarii GDI już w trakcie drukowania.

Anulowanie przed GO nie uruchamia rastra. Po GO anulowanie odbywa się w systemie Windows. Oryginalny PDF jest tymczasowo kopiowany na dysk; normalne zakończenie usuwa katalog, awaria może pozostawić kopię. Podgląd nadal korzysta z PDF.js. Nie ma dodatkowego okna Chromium.

Wersja 0.6.1 przechodzi kompilację strict i 66 testów automatycznych, w tym symulację fallbacku przed GO, blokady ponowienia po GO i migracji ustawień. W rzeczywistym Obsidianie potwierdzono wymuszenie rastra (65 stron: pojawia się etap przygotowania), powrót do PDFium po wyłączeniu przełącznika (okno zapisu pojawia się niemal od razu) oraz fallback po czasowej zmianie nazwy katalogu `native/`. Test niedostępności bibliotek nie jest testem rzeczywistego błędu GDI. Trwałości ustawień po restarcie nie sprawdzono osobno w udokumentowanym przebiegu.

## Pakiet Standalone (0.6.2)

Wtyczka uruchamia wyłącznie lokalny `native/node.exe`, niezależnie od systemowej instalacji Node.js i zmiennej PATH. Nie odczytuje już `native/node-path.json`. Nie pobiera ani nie instaluje zależności przy uruchomieniu. Gotowy pakiet Standalone zawiera przypięte wersje Node.js 24.22.3 LTS, PDFium 157.0.8086 i Koffi 3.3.8 wraz z prebuildem Windows x64 oraz plikami licencji. Drukowanie nadal odbywa się w osobnym procesie. Gdy brakuje lokalnego środowiska albo nie można załadować biblioteki przed GO, pozostaje bezpieczny fallback do rastra. Zasady wydruku i interfejs są takie jak w 0.6.1. Pierwszy pakiet jest przeznaczony dla Windows x64; pakiet ARM64 nie jest przygotowany.

## Podgląd wydruku (0.5.0)

Okno ustawień wykorzystuje do 96% szerokości i wysokości obszaru aplikacji (maksymalnie 1500 px szerokości). Po lewej znajdują się przewijane ustawienia, po prawej większy podgląd. Nagłówek i informacje o arkuszu oraz nawigacja zajmują mniej miejsca. Na wąskim ekranie sekcje są ułożone jedna pod drugą, a okno jest przewijane. Wysokość i szerokość rastra podglądu są wyznaczane na podstawie dostępnej przestrzeni, z zachowaniem proporcji papieru i uwzględnieniem gęstości ekranu (maksymalnie 2×). Każdy bok rastra podglądu jest ograniczony do 2048 pikseli, czyli główny bufor RGBA zajmuje maksymalnie 16 MiB (nie jest to limit całkowitej pamięci renderowania). Zmiana rozmiaru okna nie resetuje aktualnego numeru arkusza. Podgląd nie zmienia wybranego DPI, układu ani rozdzielczości końcowego wydruku. Nie dodano osobnego zoomu, wykrywania możliwości drukarki ani nowych opcji drukowania.

W symulowanym oknie Chromium (zastępcze style hosta, przykładowa zawartość interfejsu) widoczny podgląd A4 osiągnął około 799 px wysokości przy 1920 × 1080 i 499 px przy 1366 × 768, bez obcięcia arkusza. Sprawdzono też 1280 × 720, wąskie i niskie okno oraz dostęp do przycisków poprzez przewijanie. Nie są to pomiary rzeczywistego Obsidiana; motyw i skalowanie aplikacji mogą zmienić rozmiary.

## PDF zabezpieczone hasłem

Otwórz zabezpieczony PDF w Obsidianie i wpisz jego hasło. Po odblokowaniu dokumentu kliknij ikonę drukarki. Wtyczka korzysta z już otwartego dokumentu PDF.js, bez ponownego wpisywania hasła, zarówno podczas podglądu, jak i przygotowania wydruku. Nie zamyka sesji należącej do Obsidiana. Jeżeli dokument nie został jeszcze odblokowany lub jego sesja nie jest dostępna przez wewnętrzne API, wtyczka wyświetli własne pole hasła. Nieprawidłowe hasło można poprawić, a okno można anulować. Nie zamykaj ani nie zmieniaj pliku w przeglądarce PDF podczas przygotowywania wydruku.

Hasło nie jest zapisywane w `data.json`, logach ani w plikach projektu. Oryginalny PDF pozostaje zaszyfrowany i niezmieniony. Jak w poprzedniej wersji, odblokowane obrazy stron są tymczasowo zapisywane lokalnie do wydruku; nie są szyfrowane, a normalne zakończenie zadania usuwa katalog. Awaria aplikacji może pozostawić pliki tymczasowe, a system może zachować dane w kolejce drukowania.

Wtyczka sprawdza uprawnienia drukowania zwracane przez PDF.js. Zakaz drukowania blokuje wydruk, a ograniczenie jakości umożliwia tylko 150 DPI. Nie obsługuje odzyskiwania haseł ani niestandardowych mechanizmów zabezpieczeń niewspieranych przez PDF.js.

## Rozdzielczość 600 DPI

Raster wyjściowy jest generowany w wybranym DPI, bez wcześniejszego cichego ograniczenia do 16 mln pikseli. Wymiary obrazu są zaokrąglone do najbliższego piksela:

| Papier | 600 DPI (pionowo) |
|---|---:|
| A4 | 4961 × 7016 px |
| A3 | 7016 × 9921 px |
| Letter | 5100 × 6600 px |

Przy rastrach przekraczających 16 mln pikseli wtyczka renderuje arkusz poziomymi pasami o dynamicznej wysokości: maksymalnie 2048 px i 32 MiB RGBA na pas. Od wersji 0.4.2 każda pozycja PDF przecinająca pas jest renderowana raz, bez dodatkowego kafelkowania poziomego. Tymczasowy canvas pozycji ma nie więcej niż rozmiar pasa. W wersji 0.4.3 piksele są odczytywane raz na pas przez getImageData, a canvas jest zwalniany jeszcze przed kodowaniem PNG. Kolorowe wiersze RGBA są kopiowane blokowo przez Uint8Array.set, bez pętli przeliczającej każdy piksel. W trybie szarości zapisujemy jeden kanał, zachowując dotychczasową formułę luminancji. PNG stosuje filtr None i bezstratny zlib (poziom 1), zapis w porcjach po maks. 256 wierszy i mechanizm backpressure strumienia. Rozdzielczość i wartości widocznych pikseli pozostają bez zmian; kolorowe pliki tymczasowe mogą być większe, a dodatkowy kanał może zwiększyć koszt kompresji i dekodowania. Mniejsze rastry zachowują dotychczasową ścieżkę; w 0.5.0 podgląd korzysta z tego samego kompozytora, lecz ma nowy dobór rozdzielczości ekranowej.

Teoretyczne rozmiary głównego bufora RGBA i liczba wywołań PDF.js dla pojedynczej pozycji zajmującej pełny arkusz (600 DPI, orientacja pionowa):

| Papier | Pełny arkusz 0.4.0 | Pas 0.4.1 | Pas 0.4.2–0.4.3 | Wywołania 0.4.1 → 0.4.2 |
|---|---:|---:|---:|---:|
| A4 | ok. 133 MiB | ok. 19 MiB | do 32 MiB | 21 → 5 |
| A3 | ok. 266 MiB | ok. 27 MiB | do 32 MiB | 40 → 9 |

W czasie renderowania może istnieć równocześnie pas i tymczasowy canvas (do ok. 64 MiB łącznie), poza buforami odczytu pikseli, PDF.js, zlib, Chromium i sterownika. Nie jest to limit całkowitego RAM procesu. Wersja 0.4.2 świadomie zwiększa główny bufor względem 0.4.1, aby zmniejszyć liczbę powtórzeń renderowania. W 0.4.3 odczyt całego pasa może zajmować do 32 MiB (więcej niż odczyt 128 wierszy w 0.4.2); canvas jest zwalniany przed kodowaniem, a kolejna porcja kolorowych wierszy zajmuje maksymalnie 256 × (4 × szerokość + 1) bajtów. Faktyczny moment zwolnienia pamięci zależy od Chromium i GC.

## Przygotowanie wydruku i anulowanie

Po naciśnięciu przycisku drukowania pojawia się okno przygotowywania wydruku. Dla PDFium kończy się ono przed przekazaniem GO do procesu natywnego; dalsze operacje wykonuje Windows. Poniższy opis postępu rasteryzacji dotyczy ścieżki PDF.js/Electron. W trakcie wczytywania dokumentu i wyznaczania układu pasek jest nieokreślony. W trakcie renderowania pokazuje numer strony wydruku, liczbę wszystkich stron i procent przygotowania rastra (dla dużych stron również postęp poszczególnych pasów). Po renderowaniu następuje przygotowanie dokumentu dla drukarki. To postęp przygotowania, nie fizycznego drukowania.

Przycisk **Anuluj**, zamknięcie okna lub Escape przerywa przygotowanie przed przekazaniem zadania do Electron. Aktywne renderowanie PDF.js jest anulowane, kolejne strony nie są przygotowywane, a bufory i pliki tymczasowe są zwalniane w normalnym przebiegu obsługi anulowania. Operacje odczytu lub zapisu już rozpoczęte mogą wymagać zakończenia, zanim sprzątanie się zakończy. Nie można anulować zadania z tego okna po przekazaniu go systemowi — należy użyć kolejki drukowania Windows lub okna systemowego. Anulowanie nie zmienia ostatniej zapamiętanej drukarki.

Wtyczka zwalnia własną sesję PDF.js po przygotowaniu rastrów, zanim Chromium rozpocznie drukowanie. Sesji należących do Obsidiana nie niszczy. Zastępowane i zamykane podglądy zwalniają swoje canvasy. Wczytanie obrazów jest sprawdzane przed przekazaniem zadania do Electron; techniczne okno nie rysuje stron w trybie ekranowym.

## Architektura i ustawienia

Kod korzysta z Obsidian API, PDF.js oraz Electron. Wtyczka najpierw próbuje wykorzystać bieżącą sesję PDF.js z widoku Obsidiana. Jeśli nie jest dostępna, otwiera własną sesję. Odczyt PDF odbywa się lokalnie, a plan układu jest współdzielony przez podgląd i oba silniki. W ścieżce rastrowej wydruk jest przygotowywany jako obrazy PNG w tymczasowym folderze systemowym i przekazywany do technicznego okna Electron. W ścieżce wektorowej osobny proces Node.js ładuje PDFium i Koffi, otwiera tymczasową kopię oryginalnego PDF i przekazuje wydruk do Windows GDI/EMF. Folder tymczasowy jest usuwany po zakończeniu zadania w normalnym przebiegu. Oryginalny PDF pozostaje niezmieniony.

Obsidian zapisuje preferencje w `data.json` w katalogu wtyczki. Ten plik jest ignorowany przez Git, aby nie publikować lokalnych nazw drukarek. Systemowe okno drukowania nie zwraca wtyczce wybranego urządzenia; nie aktualizuje więc zapamiętanej drukarki.

## Ograniczenia i kompatybilność

- Działanie wersji 0.4.0 po migracji na TypeScript zostało potwierdzone przez użytkownika w rzeczywistym Obsidianie na Windowsie. Wersje 0.3.2–0.3.4 przeszły kontrolę składni i testy jednostkowe. Wersja 0.4.0 przeszła kompilację TypeScript i 25 testów symulacyjnych (23 dotychczasowe i 2 nowe testy pakietu). Porównanie 108 konfiguracji układu wydruku z wersją 0.3.4 dało identyczne wyniki. Obsługa haseł i wykorzystanie odblokowanego dokumentu bez ponownego wpisywania hasła zostały wcześniej potwierdzone w wersji 0.3.4. Fizyczny wydruk w 600 DPI nie został oddzielnie zweryfikowany.
- Wersja 0.4.1 przeszła 35 testów, a użytkownik potwierdził działanie i wykonał pomiar wydajności na 65-stronicowym PDF. Wersja 0.4.2 przeszła 39 testów, a jej wydajność do okna zapisu została zmierzona przez użytkownika. Wersja 0.4.3 przeszła 43 testy, kompilację strict i kontrolę składni; jej działanie w zakresie przygotowania wydruku oraz wydajność do pojawienia się okna zapisu zostały potwierdzone przez użytkownika w rzeczywistym Obsidianie na Windowsie. Test 65-stronicowego PDF w 600 DPI zakończył się po 40 s, z maksymalnym RAM podczas renderowania 540 MB i szczytowym RAM 1033 MB. Fizyczny wydruk w 600 DPI nie został oddzielnie zweryfikowany.
- Wersja 0.5.0 nie zmienia silnika rastrowego. Testy symulacyjne i układ w Chromium zostały zweryfikowane; użytkownik potwierdził działanie nowego okna w Obsidianie na Windowsie i zaakceptował rozmiar podglądu. Nie przeprowadzono oddzielnego pomiaru wydajności ani fizycznego wydruku w 600 DPI dla tej wersji.
- Obsługa PDF zabezpieczonych hasłem zależy od mechanizmów szyfrowania dostępnych w PDF.js; wymagane jest poprawne hasło, jeśli dokument go wymaga.
- Od 0.6.1 domyślny jest tryb hybrydowy: PDFium dla obsługiwanych konfiguracji i PDF.js/Electron dla pozostałych. PDF zabezpieczone, formularze i zaawansowane układy nadal korzystają z rastra. Sterownik może zmieniać skalę i marginesy, a PDFium nie gwarantuje zachowania wszystkich elementów wektorowych. Automatyczny fallback nie działa po GO ani w przypadku niewykrytego błędu wizualnego.
- Automatyczny dupleks wymaga obsługi przez drukarkę i sterownik. Ręczny dupleks nie jest automatyzowany przez wtyczkę.
- Lista drukarek oznacza zarejestrowane kolejki, a nie potwierdzony stan online. Sukces wysłania zadania nie oznacza potwierdzenia fizycznego wydruku.
- Zależność od desktopowych API Electron i wewnętrznych elementów widoku PDF Obsidiana może wymagać aktualizacji po zmianach aplikacji. Zgodność ze wszystkimi wersjami Obsidiana nie została zweryfikowana.
