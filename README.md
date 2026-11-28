# PDF Direct Print

Wtyczka desktopowa do Obsidiana umożliwiająca drukowanie otwartego pliku PDF bez uruchamiania Adobe Acrobat, Edge ani innych zewnętrznych przeglądarek PDF.

**Wersja:** 0.3.2 · **Platforma docelowa:** Windows 10/11 · **Język interfejsu:** polski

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
├── main.js             # Kod wtyczki (JavaScript, bez kompilacji)
├── manifest.json       # Metadane Obsidiana
├── styles.css          # Style wspólne; rozbudowane okno ma też style w main.js
├── package.json        # Polecenia testowe, bez zależności npm
├── tests/
│   └── print.test.js   # Testy jednostkowe z symulowanymi API
├── README.md
├── CHANGELOG.md
└── .gitignore
```

## Architektura i ustawienia

Kod korzysta z Obsidian API, PDF.js oraz Electron. Odczyt PDF odbywa się lokalnie, a układ wydruku jest współdzielony przez podgląd i finalny raster. Wydruk przygotowywany jest jako obrazy PNG w tymczasowym folderze systemowym i przekazywany do ukrytego okna Electron. Folder tymczasowy jest usuwany po zakończeniu zadania w normalnym przebiegu. Oryginalny PDF pozostaje niezmieniony.

Obsidian zapisuje preferencje w `data.json` w katalogu wtyczki. Ten plik jest ignorowany przez Git, aby nie publikować lokalnych nazw drukarek. Systemowe okno drukowania nie zwraca wtyczce wybranego urządzenia; nie aktualizuje więc zapamiętanej drukarki.

## Testy

Do pracy nad projektem potrzebny jest Node.js 18 lub nowszy (bez instalowania zależności):

```bash
npm run check
npm test
```

Testy obejmują wymiary rastra, kafle, podgląd, wybór stron, układy, dupleks, wybór kolejki i odczyt zapisanych preferencji. API Obsidiana, PDF.js i Canvas są symulowane; testy nie zastępują fizycznego wydruku.

## Git – prywatne repozytorium

Utwórz puste prywatne repozytorium w wybranej usłudze Git, a w rozpakowanym katalogu projektu uruchom:

```bash
git init
git add .
git commit -m "PDF Direct Print 0.3.2 - 600 DPI"
git branch -M main
git remote add origin <URL-prywatnego-repozytorium>
git push -u origin main
```

Wstaw własny URL zamiast placeholdera. Gdy repozytorium już istnieje lokalnie, skopiuj pliki do niego i wykonaj zwykły commit, bez ponownego `git init`.

## Ograniczenia i status

- Wersja 0.3.1 została potwierdzona przez użytkownika jako działająca. Wersja 0.3.2 przeszła kontrolę składni i testy jednostkowe; wymaga jeszcze testu w Obsidianie na Windowsie i rzeczywistego wydruku 600 DPI.
- PDF zabezpieczone hasłem nie są obsługiwane.
- Druk jest rastrowy, a nie wektorowy. Sterownik może zmieniać skalę i marginesy.
- Automatyczny dupleks wymaga obsługi przez drukarkę i sterownik. Ręczny dupleks nie jest automatyzowany przez wtyczkę.
- Lista drukarek oznacza zarejestrowane kolejki, a nie potwierdzony stan online. Sukces wysłania zadania nie oznacza potwierdzenia fizycznego wydruku.
- Zależność od desktopowych API Electron i wewnętrznych elementów widoku PDF Obsidiana może wymagać aktualizacji po zmianach aplikacji. Minimalna wersja w manifeście jest odziedziczona z poprzedniej wersji; zgodność ze wszystkimi nowszymi wydaniami nie jest potwierdzona.
