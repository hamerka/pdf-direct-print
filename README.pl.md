# PDF Direct Print

[English README](README.md) · [Licencja MIT](LICENSE) · [Licencje zależności](THIRD_PARTY_NOTICES.md)

Wtyczka desktopowa do Obsidiana umożliwiająca drukowanie otwartego pliku PDF bez uruchamiania Adobe Acrobat, Edge ani innych zewnętrznych przeglądarek PDF.

**Wersja:** 0.6.2 · **Platforma pakietu Standalone:** Windows 10/11 x64 · **Język interfejsu:** polski

**Status:** kod 0.6.2 przechodzi 68 testów automatycznych. Pakiet binarny Standalone został pomyślnie zbudowany na Windows 11; oba testy ładowania zwróciły `PDFium EMF: OK`. Autor potwierdził instalację w Obsidianie, druk wektorowy, wymuszenie rastra, działanie bez internetu oraz uruchamianie lokalnego `native/node.exe`. Są to podstawowe testy funkcjonalne, nie pełny audyt kompatybilności. Wersja 0.6.1 została sprawdzona w Obsidianie na Windows 11 (Obsidian 1.15.1). Potwierdzono podstawowy wydruk przez PDFium i Microsoft Print to PDF w 0.6.0, a w 0.6.1 działanie wymuszenia rastra, powrót do trybu hybrydowego i automatyczne przejście na raster przy niedostępności zależności natywnych. Silnik rastrowy 0.4.3 oraz powiększony podgląd 0.5.0 pozostają zachowane. Nie zweryfikowano osobno rzeczywistej awarii GDI, wszystkich konfiguracji wydruku ani wydruku na fizycznej drukarce.

## Druk hybrydowy (od 0.6.1)

PDFium + Koffi działa w osobnym procesie Node.js, korzystając z `FPDF_RenderPage` oraz Windows GDI/EMF. Przekazuje oryginalny PDF bez generowania pośrednich PNG. Użytkownik potwierdził instalację zależności oraz podstawowy wydruk PDF przez Microsoft Print to PDF w wersji 0.6.0. Analiza jednostronicowego pliku wynikowego wykazała 126 obiektów ścieżek wektorowych, brak obrazów rastrowych i brak osadzonych czcionek. Tekst został zapisany w postaci konturów, bez możliwości zaznaczenia. PDFium i sterownik mogą rasteryzować niektóre elementy innych dokumentów. Fizyczne drukarki oraz wszystkie konfiguracje wydruku nie zostały oddzielnie zweryfikowane.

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

### Przygotowanie wydania (tylko dla autora pakietu)

ZIP z kodem źródłowym nie zawiera binariów. Na komputerze Windows x64 z npm i dostępem do internetu uruchom w rozpakowanym katalogu projektu:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\build-standalone.ps1
```

Skrypt kopiuje skompilowane pliki wtyczki do czystego katalogu tymczasowego, pobiera archiwum Node.js z nodejs.org i porównuje jego SHA-256 z oficjalnym manifestem sum (bez osobnej weryfikacji podpisu GPG), pobiera PDFium z przypiętego wydania bblanchon/pdfium-binaries i porównuje jego SHA-256 z wartością w skrypcie, instaluje przypięte pakiety Koffi z rejestru npm bez uruchamiania skryptów instalacyjnych, zachowuje licencje i sprawdza ładowanie PDFium w przenośnym Node.js. Następnie tworzy ZIP, rozpakowuje go w innej ścieżce ze spacjami i ponownie sprawdza ładowanie biblioteki przy PATH ograniczonym do katalogów Windows. Skrypt nie drukuje dokumentu i nie ingeruje w zainstalowaną wtyczkę. Dopiero po przejściu obu kontroli zapisuje `dist/PDF-Direct-Print-0.6.2-Standalone-win-x64.zip`. Przy błędzie nie powstaje nowe wydanie; poprzednio istniejący ZIP może pozostać na dysku. Budowę oraz podstawowe działanie pakietu potwierdzono na Windows 11. Rozmiar pakietu zależy od dołączonych binariów.

### Instalacja gotowego pakietu (dla użytkownika)

Pobierz `PDF-Direct-Print-0.6.2-Standalone-win-x64.zip` z [GitHub Releases](https://github.com/hamerka/pdf-direct-print/releases). Zamknij Obsidiana i wypakuj zawartość gotowego ZIP-a Standalone do `.obsidian/plugins/pdf-direct-print/` tak, aby `main.js` i katalog `native/` znajdowały się bezpośrednio w katalogu wtyczki. Przy aktualizacji z 0.6.1 usuń stary katalog `native/` przed wypakowaniem nowego (nie łącz różnych wersji bibliotek); zachowaj `data.json`. Włącz wtyczkę. Nie trzeba instalować Node.js, npm ani wykonywać PowerShella. Internet nie jest potrzebny do instalacji z już pobranego ZIP-a ani do drukowania na lokalnej lub dostępnej sieciowo drukarce. Standardowy trzyplikowy pakiet Obsidiana nie zawiera zależności wektorowych; do pełnej funkcjonalności potrzebny jest ZIP Standalone.

## Funkcje

- Przycisk drukowania w widoku PDF, polecenie `Drukuj otwarty PDF` oraz opcja w menu kontekstowym pliku.
- Lista systemowych drukarek, odświeżanie, wybór urządzenia oraz 1–99 kopii. Obsługa drukarek zarejestrowanych w systemie, w tym USB, sieciowych, Wi-Fi i wirtualnych.
- Bezpośrednie wysyłanie do wybranej kolejki albo systemowe okno drukowania.
- Zapamiętywanie ostatniej drukarki po potwierdzeniu wysłania zadania bezpośredniego przez Electron lub PDFium. Anulowanie nie zmienia zapamiętanej drukarki. Brak automatycznego przekierowania na inną drukarkę.
- Zakres: wszystkie strony, bieżąca strona, wybrane strony (np. `1-3, 5, 8-10`) i widoczny fragment bieżącej strony; filtrowanie parzystych/nieparzystych, odwrócona kolejność.
- Tryby układu: Rozmiar (dopasowanie, faktyczny rozmiar, zmniejszanie, skala 10–500%), Plakat (skala i zakładka), Wiele (2, 4, 6, 9 lub 16 stron na arkuszu, kolejność i ramki), Broszura (lewa/prawa oprawa).
- Papier A4, A3 i Letter, orientacja, marginesy 0–30 mm, kolor/skala szarości, druk dwustronny z wyborem krawędzi.
- Rozdzielczość rasteryzacji 150, 200, 300 i 600 DPI. Domyślne DPI ustawia się w ustawieniach wtyczki; format, orientacja, margines i ustawienia dupleksu są zapisywane przed przygotowaniem wydruku.
- Duży, automatycznie dopasowywany podgląd układu aktualizowany po zmianie ustawień lub istotnej zmianie rozmiaru okna, z nawigacją i liczbą arkuszy.
- Strumieniowy zapis wysokorozdzielczych stron PNG, pasek postępu przygotowania wydruku i możliwość anulowania przed wysłaniem zadania do systemu drukowania.

## Podgląd wydruku (0.5.0)

Okno ustawień wykorzystuje do 96% szerokości i wysokości obszaru aplikacji (maksymalnie 1500 px szerokości). Po lewej znajdują się przewijane ustawienia, po prawej większy podgląd. Nagłówek i informacje o arkuszu oraz nawigacja zajmują mniej miejsca. Na wąskim ekranie sekcje są ułożone jedna pod drugą, a okno jest przewijane. Wysokość i szerokość rastra podglądu są wyznaczane na podstawie dostępnej przestrzeni, z zachowaniem proporcji papieru i uwzględnieniem gęstości ekranu (maksymalnie 2×). Każdy bok rastra podglądu jest ograniczony do 2048 pikseli, czyli główny bufor RGBA zajmuje maksymalnie 16 MiB (nie jest to limit całkowitej pamięci renderowania). Zmiana rozmiaru okna nie resetuje aktualnego numeru arkusza. Podgląd nie zmienia wybranego DPI, układu ani rozdzielczości końcowego wydruku. Nie dodano osobnego zoomu, wykrywania możliwości drukarki ani nowych opcji drukowania.

W symulowanym oknie Chromium (zastępcze style hosta, przykładowa zawartość interfejsu) widoczny podgląd A4 osiągnął około 799 px wysokości przy 1920 × 1080 i 499 px przy 1366 × 768, bez obcięcia arkusza. Sprawdzono też 1280 × 720, wąskie i niskie okno oraz dostęp do przycisków poprzez przewijanie. Nie są to pomiary rzeczywistego Obsidiana; motyw i skalowanie aplikacji mogą zmienić rozmiary.

## PDF zabezpieczone hasłem

Otwórz zabezpieczony PDF w Obsidianie i wpisz jego hasło. Po odblokowaniu dokumentu kliknij ikonę drukarki. Wtyczka korzysta z już otwartego dokumentu PDF.js, bez ponownego wpisywania hasła, zarówno podczas podglądu, jak i przygotowania wydruku. Nie zamyka sesji należącej do Obsidiana. Jeżeli dokument nie został jeszcze odblokowany lub jego sesja nie jest dostępna przez wewnętrzne API, wtyczka wyświetli własne pole hasła. Nieprawidłowe hasło można poprawić, a okno można anulować. Nie zamykaj ani nie zmieniaj pliku w przeglądarce PDF podczas przygotowywania wydruku.

Hasło nie jest zapisywane w `data.json`, logach ani w plikach projektu. Oryginalny PDF pozostaje zaszyfrowany i niezmieniony. Jak w poprzedniej wersji, odblokowane obrazy stron są tymczasowo zapisywane lokalnie do wydruku; nie są szyfrowane, a normalne zakończenie zadania usuwa katalog. Awaria aplikacji może pozostawić pliki tymczasowe, a system może zachować dane w kolejce drukowania.

Wtyczka sprawdza uprawnienia drukowania zwracane przez PDF.js. Zakaz drukowania blokuje wydruk, a ograniczenie jakości umożliwia tylko 150 DPI. Nie obsługuje odzyskiwania haseł ani niestandardowych mechanizmów zabezpieczeń niewspieranych przez PDF.js.

## Instalacja / aktualizacja

1. Zamknij Obsidiana i opcjonalnie wykonaj kopię istniejącego folderu wtyczki.
2. Utwórz folder `<sejf>/.obsidian/plugins/pdf-direct-print/`, jeśli go nie ma.
3. Wypakuj do niego pełny ZIP Standalone, łącznie z `native/`. Nie usuwaj istniejącego `data.json`, jeśli chcesz zachować ustawienia.
4. Uruchom Obsidiana, włącz wtyczki społecznościowe i aktywuj **PDF Direct Print**.
5. Otwórz PDF, kliknij ikonę drukarki i wybierz ustawienia. W ustawieniach skrótów klawiszowych możesz przypisać skrót poleceniu `PDF Direct Print: Drukuj otwarty PDF`.

Do druku rastrowego wystarczą trzy podstawowe pliki (`main.js`, `manifest.json`, `styles.css`). Do PDFium potrzebny jest gotowy pakiet Standalone; instrukcja przygotowania i instalacji znajduje się powyżej.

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

W ścieżce rastrowej w konsoli Obsidiana (`Ctrl+Shift+I`, Console) wpisy `PDF Direct Print 0.6.2` (wcześniej `PDF Direct Print 0.4.3`) pokazują czasy w ms: `layoutMs` (od rozpoczęcia przygotowania, także odczyt i plan), `rasterMs` (renderowanie i zapis rastrów), `pdfRenderMs` (część obejmująca kompozycję PDF), `pixelConversionMs` (suma czasu odczytu i kodowania w ścieżce strumieniowej), `pixelReadbackMs` (odczyt Canvas), `rowEncodingMs` (kodowanie wierszy), `readbackCalls` (liczba odczytów Canvas w ścieżce strumieniowej), `handoffMs` (zwolnienie sesji, HTML i ładowanie obrazów), `totalMs` (do przekazania do Electron). Drugi wpis mierzy czas do odpowiedzi systemu, obejmujący ewentualne oczekiwanie na użytkownika. Czasy częściowe nie są niezależnymi benchmarkami; nie należy ich dodawać do `rasterMs`. W logu nie zapisujemy nazw plików, drukarek ani haseł. Rzeczywisty RAM całej grupy procesów Obsidiana należy mierzyć w Menedżerze zadań.


DPI określa rozdzielczość rasteryzacji wtyczki, a nie gwarantowaną fizyczną rozdzielczość drukarki. Końcowy wydruk zależy od sterownika, sprzętu, źródłowej jakości PDF i ustawień systemowych.

## Przygotowanie wydruku i anulowanie

Po naciśnięciu przycisku drukowania pojawia się okno przygotowywania wydruku. Dla PDFium kończy się ono przed przekazaniem GO do procesu natywnego; dalsze operacje wykonuje Windows. Poniższy opis postępu rasteryzacji dotyczy ścieżki PDF.js/Electron. W trakcie wczytywania dokumentu i wyznaczania układu pasek jest nieokreślony. W trakcie renderowania pokazuje numer strony wydruku, liczbę wszystkich stron i procent przygotowania rastra (dla dużych stron również postęp poszczególnych pasów). Po renderowaniu następuje przygotowanie dokumentu dla drukarki. To postęp przygotowania, nie fizycznego drukowania.

Przycisk **Anuluj**, zamknięcie okna lub Escape przerywa przygotowanie przed przekazaniem zadania do Electron. Aktywne renderowanie PDF.js jest anulowane, kolejne strony nie są przygotowywane, a bufory i pliki tymczasowe są zwalniane w normalnym przebiegu obsługi anulowania. Operacje odczytu lub zapisu już rozpoczęte mogą wymagać zakończenia, zanim sprzątanie się zakończy. Nie można anulować zadania z tego okna po przekazaniu go systemowi — należy użyć kolejki drukowania Windows lub okna systemowego. Anulowanie nie zmienia ostatniej zapamiętanej drukarki.

Wtyczka zwalnia własną sesję PDF.js po przygotowaniu rastrów, zanim Chromium rozpocznie drukowanie. Sesji należących do Obsidiana nie niszczy. Zastępowane i zamykane podglądy zwalniają swoje canvasy. Wczytanie obrazów jest sprawdzane przed przekazaniem zadania do Electron; techniczne okno nie rysuje stron w trybie ekranowym.

## Struktura projektu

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
└── .gitignore
```

## Architektura i ustawienia

Kod korzysta z Obsidian API, PDF.js oraz Electron. Wtyczka najpierw próbuje wykorzystać bieżącą sesję PDF.js z widoku Obsidiana. Jeśli nie jest dostępna, otwiera własną sesję. Odczyt PDF odbywa się lokalnie, a plan układu jest współdzielony przez podgląd i oba silniki. W ścieżce rastrowej wydruk jest przygotowywany jako obrazy PNG w tymczasowym folderze systemowym i przekazywany do technicznego okna Electron. W ścieżce wektorowej osobny proces Node.js ładuje PDFium i Koffi, otwiera tymczasową kopię oryginalnego PDF i przekazuje wydruk do Windows GDI/EMF. Folder tymczasowy jest usuwany po zakończeniu zadania w normalnym przebiegu. Oryginalny PDF pozostaje niezmieniony.

Obsidian zapisuje preferencje w `data.json` w katalogu wtyczki. Ten plik jest ignorowany przez Git, aby nie publikować lokalnych nazw drukarek. Systemowe okno drukowania nie zwraca wtyczce wybranego urządzenia; nie aktualizuje więc zapamiętanej drukarki.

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

## Ograniczenia i kompatybilność

- Działanie wersji 0.4.0 po migracji na TypeScript zostało potwierdzone przez użytkownika w rzeczywistym Obsidianie na Windowsie. Wersje 0.3.2–0.3.4 przeszły kontrolę składni i testy jednostkowe. Wersja 0.4.0 przeszła kompilację TypeScript i 25 testów symulacyjnych (23 dotychczasowe i 2 nowe testy pakietu). Porównanie 108 konfiguracji układu wydruku z wersją 0.3.4 dało identyczne wyniki. Obsługa haseł i wykorzystanie odblokowanego dokumentu bez ponownego wpisywania hasła zostały wcześniej potwierdzone w wersji 0.3.4. Fizyczny wydruk w 600 DPI nie został oddzielnie zweryfikowany.
- Wersja 0.4.1 przeszła 35 testów, a użytkownik potwierdził działanie i wykonał pomiar wydajności na 65-stronicowym PDF. Wersja 0.4.2 przeszła 39 testów, a jej wydajność do okna zapisu została zmierzona przez użytkownika. Wersja 0.4.3 przeszła 43 testy, kompilację strict i kontrolę składni; jej działanie w zakresie przygotowania wydruku oraz wydajność do pojawienia się okna zapisu zostały potwierdzone przez użytkownika w rzeczywistym Obsidianie na Windowsie. Test 65-stronicowego PDF w 600 DPI zakończył się po 40 s, z maksymalnym RAM podczas renderowania 540 MB i szczytowym RAM 1033 MB. Fizyczny wydruk w 600 DPI nie został oddzielnie zweryfikowany.
- Wersja 0.5.0 nie zmienia silnika rastrowego. Testy symulacyjne i układ w Chromium zostały zweryfikowane; użytkownik potwierdził działanie nowego okna w Obsidianie na Windowsie i zaakceptował rozmiar podglądu. Nie przeprowadzono oddzielnego pomiaru wydajności ani fizycznego wydruku w 600 DPI dla tej wersji.
- Obsługa PDF zabezpieczonych hasłem zależy od mechanizmów szyfrowania dostępnych w PDF.js; wymagane jest poprawne hasło, jeśli dokument go wymaga.
- Od 0.6.1 domyślny jest tryb hybrydowy: PDFium dla obsługiwanych konfiguracji i PDF.js/Electron dla pozostałych. PDF zabezpieczone, formularze i zaawansowane układy nadal korzystają z rastra. Sterownik może zmieniać skalę i marginesy, a PDFium nie gwarantuje zachowania wszystkich elementów wektorowych. Automatyczny fallback nie działa po GO ani w przypadku niewykrytego błędu wizualnego.
- Automatyczny dupleks wymaga obsługi przez drukarkę i sterownik. Ręczny dupleks nie jest automatyzowany przez wtyczkę.
- Lista drukarek oznacza zarejestrowane kolejki, a nie potwierdzony stan online. Sukces wysłania zadania nie oznacza potwierdzenia fizycznego wydruku.
- Zależność od desktopowych API Electron i wewnętrznych elementów widoku PDF Obsidiana może wymagać aktualizacji po zmianach aplikacji. Zgodność ze wszystkimi wersjami Obsidiana nie została zweryfikowana.
