# PDF Direct Print

Wtyczka desktopowa do Obsidiana umożliwiająca drukowanie otwartego pliku PDF bez uruchamiania Adobe Acrobat, Edge ani innych zewnętrznych przeglądarek PDF.

**Wersja:** 0.4.1 · **Platforma docelowa:** Windows 10/11 · **Język interfejsu:** polski

**Status:** działanie wersji 0.4.0 w desktopowym Obsidianie na Windowsie zostało potwierdzone przez użytkownika. Wersja 0.4.1 rozwija ten kod o strumieniowe renderowanie, pasek postępu i anulowanie. Przeszła kompilację oraz 35 testów; nowy mechanizm wymaga jeszcze weryfikacji w rzeczywistym Obsidianie.

## Funkcje

- Przycisk drukowania w widoku PDF, polecenie `Drukuj otwarty PDF` oraz opcja w menu kontekstowym pliku.
- Lista systemowych drukarek, odświeżanie, wybór urządzenia oraz 1–99 kopii. Obsługa drukarek zarejestrowanych w systemie, w tym USB, sieciowych, Wi-Fi i wirtualnych.
- Bezpośrednie wysyłanie do wybranej kolejki albo systemowe okno drukowania.
- Zapamiętywanie ostatniej drukarki po potwierdzeniu wysłania zadania bezpośredniego przez Electron. Anulowanie nie zmienia zapamiętanej drukarki. Brak automatycznego przekierowania na inną drukarkę.
- Zakres: wszystkie strony, bieżąca strona, wybrane strony (np. `1-3, 5, 8-10`) i widoczny fragment bieżącej strony; filtrowanie parzystych/nieparzystych, odwrócona kolejność.
- Tryby układu: Rozmiar (dopasowanie, faktyczny rozmiar, zmniejszanie, skala 10–500%), Plakat (skala i zakładka), Wiele (2, 4, 6, 9 lub 16 stron na arkuszu, kolejność i ramki), Broszura (lewa/prawa oprawa).
- Papier A4, A3 i Letter, orientacja, marginesy 0–30 mm, kolor/skala szarości, druk dwustronny z wyborem krawędzi.
- Rozdzielczość rasteryzacji 150, 200, 300 i 600 DPI. Wybrana jakość oraz format, orientacja, margines i ustawienia dupleksu są zapisywane przed przygotowaniem wydruku.
- Podgląd układu aktualizowany po zmianie ustawień, z nawigacją i liczbą arkuszy.
- Strumieniowy zapis wysokorozdzielczych stron PNG, pasek postępu przygotowania wydruku i możliwość anulowania przed wysłaniem zadania do systemu drukowania.

## PDF zabezpieczone hasłem

Otwórz zabezpieczony PDF w Obsidianie i wpisz jego hasło. Po odblokowaniu dokumentu kliknij ikonę drukarki. Wtyczka korzysta z już otwartego dokumentu PDF.js, bez ponownego wpisywania hasła, zarówno podczas podglądu, jak i przygotowania wydruku. Nie zamyka sesji należącej do Obsidiana. Jeżeli dokument nie został jeszcze odblokowany lub jego sesja nie jest dostępna przez wewnętrzne API, wtyczka wyświetli własne pole hasła. Nieprawidłowe hasło można poprawić, a okno można anulować. Nie zamykaj ani nie zmieniaj pliku w przeglądarce PDF podczas przygotowywania wydruku.

Hasło nie jest zapisywane w `data.json`, logach ani w plikach projektu. Oryginalny PDF pozostaje zaszyfrowany i niezmieniony. Jak w poprzedniej wersji, odblokowane obrazy stron są tymczasowo zapisywane lokalnie do wydruku; nie są szyfrowane, a normalne zakończenie zadania usuwa katalog. Awaria aplikacji może pozostawić pliki tymczasowe, a system może zachować dane w kolejce drukowania.

Wtyczka sprawdza uprawnienia drukowania zwracane przez PDF.js. Zakaz drukowania blokuje wydruk, a ograniczenie jakości umożliwia tylko 150 DPI. Nie obsługuje odzyskiwania haseł ani niestandardowych mechanizmów zabezpieczeń niewspieranych przez PDF.js.

## Instalacja / aktualizacja

1. Zamknij Obsidiana i opcjonalnie wykonaj kopię istniejącego folderu wtyczki.
2. Utwórz folder `<sejf>/.obsidian/plugins/pdf-direct-print/`, jeśli go nie ma.
3. Skopiuj do niego `main.js`, `manifest.json` i `styles.css` z tego projektu. Nie usuwaj istniejącego `data.json`, jeśli chcesz zachować ustawienia.
4. Uruchom Obsidiana, włącz wtyczki społecznościowe i aktywuj **PDF Direct Print**.
5. Otwórz PDF, kliknij ikonę drukarki i wybierz ustawienia. W ustawieniach skrótów klawiszowych możesz przypisać skrót poleceniu `PDF Direct Print: Drukuj otwarty PDF`.

Nie trzeba instalować Node.js ani dodatkowych zależności, aby korzystać z wtyczki.

## Rozdzielczość 600 DPI

Raster wyjściowy jest generowany w wybranym DPI, bez wcześniejszego cichego ograniczenia do 16 mln pikseli. Wymiary obrazu są zaokrąglone do najbliższego piksela:

| Papier | 600 DPI (pionowo) |
|---|---:|
| A4 | 4961 × 7016 px |
| A3 | 7016 × 9921 px |
| Letter | 5100 × 6600 px |

Przy rastrach przekraczających 16 mln pikseli wtyczka renderuje arkusz poziomymi pasami o wysokości maksymalnie 1024 px. Każdy pas jest składany z kafli o szerokości maksymalnie 2048 px. Wiersze RGB (lub skala szarości) są kompresowane strumieniowo przez wbudowany moduł Node.js `zlib` i zapisywane w jednym pliku PNG na stronę wydruku. Nie powstaje pełny canvas arkusza ani pełny bufor zakodowanego PNG w pamięci. Przy mniejszych rastrach pozostaje dotychczasowa ścieżka Canvas. Podgląd pozostaje niskorozdzielczy.

Teoretyczny rozmiar głównego bufora RGBA w 600 DPI (nie całkowita pamięć procesu):

| Papier | Pełny arkusz (0.4.0) | Jeden pas (0.4.1) |
|---|---:|---:|
| A4 pionowo | ok. 133 MiB | ok. 19 MiB |
| A3 pionowo | ok. 266 MiB | ok. 27 MiB |

Dodatkowa pamięć jest używana przez kafle, odczyt pikseli, PDF.js, kompresję, Chromium i sterownik. Zwłaszcza Chromium może dekodować wiele stron podczas wydruku. Nie jest to gwarancja stałego zużycia RAM ani wynik pomiaru RSS. Renderowanie pasami może wymagać większej liczby wywołań PDF.js i wydłużyć przygotowywanie niektórych dokumentów. Przy problemach z bardzo dużymi plikami nadal można wybrać niższe DPI lub mniejszy zakres stron.

DPI określa rozdzielczość rasteryzacji wtyczki, a nie gwarantowaną fizyczną rozdzielczość drukarki. Końcowy wydruk zależy od sterownika, sprzętu, źródłowej jakości PDF i ustawień systemowych.

## Przygotowanie wydruku i anulowanie

Po naciśnięciu przycisku drukowania pojawia się okno przygotowywania wydruku. W trakcie wczytywania dokumentu i wyznaczania układu pasek jest nieokreślony. W trakcie renderowania pokazuje numer strony wydruku, liczbę wszystkich stron i procent przygotowania rastra (dla dużych stron również postęp poszczególnych pasów). Po renderowaniu następuje przygotowanie dokumentu dla drukarki. To postęp przygotowania, nie fizycznego drukowania.

Przycisk **Anuluj**, zamknięcie okna lub Escape przerywa przygotowanie przed przekazaniem zadania do Electron. Aktywne renderowanie PDF.js jest anulowane, kolejne strony nie są przygotowywane, a bufory i pliki tymczasowe są zwalniane w normalnym przebiegu obsługi anulowania. Operacje odczytu lub zapisu już rozpoczęte mogą wymagać zakończenia, zanim sprzątanie się zakończy. Nie można anulować zadania z tego okna po przekazaniu go systemowi — należy użyć kolejki drukowania Windows lub okna systemowego. Anulowanie nie zmienia ostatniej zapamiętanej drukarki.

Wtyczka zwalnia własną sesję PDF.js po przygotowaniu rastrów, zanim Chromium rozpocznie drukowanie. Sesji należących do Obsidiana nie niszczy. Zastępowane i zamykane podglądy zwalniają swoje canvasy. Nie wymuszamy jednoczesnego dekodowania wszystkich obrazów przez Chromium.

## Struktura projektu

```text
pdf-direct-print/
├── src/
│   ├── main.ts         # Integracja i cykl życia wtyczki, zadanie wydruku
│   ├── modal.ts        # Okno ustawień, podgląd i obsługa hasła
│   ├── pdf.ts          # Sesje PDF.js, hasła i uprawnienia
│   ├── pages.ts        # Zakresy i wybór stron
│   ├── layout.ts       # Plan układu wydruku
│   ├── render.ts       # Rasteryzacja, podgląd i HTML wydruku
│   ├── png.ts          # Strumieniowa kompresja PNG w pasach
│   ├── progress.ts     # Postęp i anulowanie przygotowania
│   ├── printers.ts     # Electron i kolejki drukarek
│   ├── settings.ts     # Ustawienia domyślne, papier i DPI
│   ├── types.ts        # Wspólne typy danych
│   ├── platform.ts     # Kontrakty z API hosta i systemu
│   └── globals.d.ts    # Deklaracje pomocnicze hosta
├── scripts/            # Czyszczenie i pakowanie kompilacji
├── tests/              # Testy wydruku, haseł i pakietu
├── main.js             # Wygenerowany plik instalacyjny (nie edytować ręcznie)
├── manifest.json
├── styles.css
├── tsconfig.json
├── package.json
├── README.md
├── CHANGELOG.md
└── .gitignore
```

## Architektura i ustawienia

Kod korzysta z Obsidian API, PDF.js oraz Electron. Wtyczka najpierw próbuje wykorzystać bieżącą sesję PDF.js z widoku Obsidiana. Jeśli nie jest dostępna, otwiera własną sesję. Odczyt PDF odbywa się lokalnie, a układ wydruku jest współdzielony przez podgląd i finalny raster. Wydruk przygotowywany jest jako obrazy PNG w tymczasowym folderze systemowym i przekazywany do ukrytego okna Electron. Folder tymczasowy jest usuwany po zakończeniu zadania w normalnym przebiegu. Oryginalny PDF pozostaje niezmieniony.

Obsidian zapisuje preferencje w `data.json` w katalogu wtyczki. Ten plik jest ignorowany przez Git, aby nie publikować lokalnych nazw drukarek. Systemowe okno drukowania nie zwraca wtyczce wybranego urządzenia; nie aktualizuje więc zapamiętanej drukarki.

## Kompilacja i rozwój

Kod źródłowy znajduje się w `src/`. TypeScript działa w trybie `strict`, a kompilacja generuje CommonJS. Własny niewielki skrypt pakujący łączy moduły w pojedynczy `main.js`. API Obsidiana, Node.js i Electron są nadal dostarczane przez aplikację; kod nie wymaga dodatkowych bibliotek w czasie działania. Deklaracje typów w `platform.ts` i `globals.d.ts` opisują używany zakres API hosta, nie zastępują oficjalnego API i nie gwarantują zgodności jego prywatnych elementów z każdą wersją aplikacji.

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

`npm run build` czyści `.build/`, sprawdza typy i generuje `main.js`. `npm run check` sprawdza typy i składnię gotowego pliku. `npm test` najpierw przebudowuje wtyczkę, a następnie testuje skompilowany kod. Foldery `.build/` i `node_modules/` nie są potrzebne do instalacji. Gotowy `main.js` jest dołączony do projektu, więc samo korzystanie z wtyczki nie wymaga Node.js, npm ani kompilacji. Nie edytuj wygenerowanego `main.js` ręcznie; zmiany wprowadza się w `src/`.

## Testy

Po zainstalowaniu zależności deweloperskiej:

```bash
npm run check
npm test
```

Testy obejmują wymiary rastra, kafle, podgląd, wybór stron, układy, dupleks, wybór kolejki i odczyt zapisanych preferencji, obsługę żądań hasła, anulowanie, przekazanie sesji PDF, ponowne wykorzystanie sesji z Obsidiana bez ponownego hasła, jej własność i uprawnienia wydruku. Wersja 0.4.1 przechodzi 35 testów (25 dotychczasowych i 10 nowych). Nowe testy weryfikują m.in. rzeczywisty strumień PNG (sumy CRC, dekompresję i dane pikseli z symulowanego Canvas), wymiary A4, liczbę wierszy A3 w 600 DPI, ograniczenie wielkości buforów, geometrię pasów, anulowanie, sprzątanie po błędzie i cykl życia sesji. API Obsidiana, PDF.js, Electron i Canvas są symulowane; testy nie zastępują fizycznego wydruku ani pomiaru pamięci rzeczywistej aplikacji.

## Ograniczenia i kompatybilność

- Działanie wersji 0.4.0 po migracji na TypeScript zostało potwierdzone przez użytkownika w rzeczywistym Obsidianie na Windowsie. Wersje 0.3.2–0.3.4 przeszły kontrolę składni i testy jednostkowe. Wersja 0.4.0 przeszła kompilację TypeScript i 25 testów symulacyjnych (23 dotychczasowe i 2 nowe testy pakietu). Porównanie 108 konfiguracji układu wydruku z wersją 0.3.4 dało identyczne wyniki. Obsługa haseł i wykorzystanie odblokowanego dokumentu bez ponownego wpisywania hasła zostały wcześniej potwierdzone w wersji 0.3.4. Fizyczny wydruk w 600 DPI nie został oddzielnie zweryfikowany.
- Wersja 0.4.1 przeszła kompilację TypeScript w trybie strict, kontrolę składni i 35 testów. Działanie nowego mechanizmu na Windowsie oraz rzeczywiste zużycie RAM wymagają jeszcze weryfikacji.
- Obsługa PDF zabezpieczonych hasłem zależy od mechanizmów szyfrowania dostępnych w PDF.js; wymagane jest poprawne hasło, jeśli dokument go wymaga.
- Druk jest rastrowy, a nie wektorowy. Sterownik może zmieniać skalę i marginesy.
- Automatyczny dupleks wymaga obsługi przez drukarkę i sterownik. Ręczny dupleks nie jest automatyzowany przez wtyczkę.
- Lista drukarek oznacza zarejestrowane kolejki, a nie potwierdzony stan online. Sukces wysłania zadania nie oznacza potwierdzenia fizycznego wydruku.
- Zależność od desktopowych API Electron i wewnętrznych elementów widoku PDF Obsidiana może wymagać aktualizacji po zmianach aplikacji. Zgodność ze wszystkimi wersjami Obsidiana nie została zweryfikowana.
