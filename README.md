# PDF Direct Print

Wtyczka desktopowa do Obsidiana umożliwiająca drukowanie otwartego pliku PDF bez uruchamiania Adobe Acrobat, Edge ani innych zewnętrznych przeglądarek PDF.

**Wersja:** 0.4.0 · **Platforma docelowa:** Windows 10/11 · **Język interfejsu:** polski

**Status:** działanie wersji 0.3.4 w desktopowym Obsidianie na Windowsie zostało potwierdzone, w tym obsługa PDF zabezpieczonych hasłem i drukowanie bez ponownego wpisywania hasła. Wersja 0.4.0 przenosi dotychczasową implementację na TypeScript. Przeszła kompilację i testy symulacyjne; wymaga jeszcze sprawdzenia w działającym Obsidianie.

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

Przy dużych obrazach renderowanie odbywa się w kaflach do 2048 × 2048 px, a konwersja do szarości w pasach. Ogranicza to dodatkowe bufory, ale pełny arkusz A3 nadal zajmuje ok. 266 MiB nieskompresowanych danych RGBA. Wielostronicowe zadania mogą zużywać dużo pamięci i miejsca na dysku. W takim przypadku wybierz 300 DPI lub podziel wydruk na mniejsze zakresy. Podgląd pozostaje niskorozdzielczy.

DPI określa rozdzielczość rasteryzacji wtyczki, a nie gwarantowaną fizyczną rozdzielczość drukarki. Końcowy wydruk zależy od sterownika, sprzętu, źródłowej jakości PDF i ustawień systemowych.

## Struktura projektu

```text
pdf-direct-print/
├── src/
│   ├── main.ts         # Integracja i cykl życia wtyczki, zadanie wydruku
│   ├── modal.ts        # Okno ustawień, podgląd i obsługa hasła
│   ├── pdf.ts          # Sesje PDF.js, hasła i uprawnienia
│   ├── pages.ts        # Zakresy i wybór stron
│   ├── layout.ts       # Plan układu wydruku
│   ├── render.ts       # Rasteryzacja, PNG i HTML wydruku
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

Testy obejmują wymiary rastra, kafle, podgląd, wybór stron, układy, dupleks, wybór kolejki i odczyt zapisanych preferencji, obsługę żądań hasła, anulowanie, przekazanie sesji PDF, ponowne wykorzystanie sesji z Obsidiana bez ponownego hasła, jej własność i uprawnienia wydruku. API Obsidiana, PDF.js i Canvas są symulowane; testy nie zastępują fizycznego wydruku.

## Ograniczenia i kompatybilność

- Działanie wtyczki w Obsidianie zostało potwierdzone. Wersje 0.3.2–0.3.4 przeszły kontrolę składni i testy jednostkowe. Wersja 0.4.0 przeszła kompilację TypeScript i 25 testów symulacyjnych (23 dotychczasowe i 2 nowe testy pakietu). Wersja 0.4.0 nie była jeszcze uruchamiana w rzeczywistym Obsidianie. Obsługa haseł i wykorzystanie odblokowanego dokumentu w 0.3.4 zostały potwierdzone przez użytkownika w działającym Obsidianie. Fizyczny wydruk w 600 DPI nie został oddzielnie zweryfikowany.
- Obsługa PDF zabezpieczonych hasłem zależy od mechanizmów szyfrowania dostępnych w PDF.js; wymagane jest poprawne hasło, jeśli dokument go wymaga.
- Druk jest rastrowy, a nie wektorowy. Sterownik może zmieniać skalę i marginesy.
- Automatyczny dupleks wymaga obsługi przez drukarkę i sterownik. Ręczny dupleks nie jest automatyzowany przez wtyczkę.
- Lista drukarek oznacza zarejestrowane kolejki, a nie potwierdzony stan online. Sukces wysłania zadania nie oznacza potwierdzenia fizycznego wydruku.
- Zależność od desktopowych API Electron i wewnętrznych elementów widoku PDF Obsidiana może wymagać aktualizacji po zmianach aplikacji. Zgodność ze wszystkimi wersjami Obsidiana nie została zweryfikowana.
