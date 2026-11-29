# PDF Direct Print dla Obsidiana

[English version](README.md) · [Historia zmian](CHANGELOG.md) · [Wydania](https://github.com/hamerka/pdf-direct-print/releases)

Drukuj dokumenty PDF bezpośrednio z przeglądarki PDF w Obsidianie, bez uruchamiania zewnętrznego programu. Wtyczka łączy druk wektorowy i rastrowy z rozbudowanymi ustawieniami oraz dużym podglądem wydruku.

**Wersja 0.6.2 · Windows x64 · Licencja MIT**

**[Pobierz najnowsze wydanie Standalone](https://github.com/hamerka/pdf-direct-print/releases/latest)**

## Wymagania systemowe

- Windows x64. Przetestowano na Windows 11; zgodności z Windows 10 nie zweryfikowano osobno.
- Obsidian 1.5.0 lub nowszy (minimalna wersja deklarowana w manifeście; testy wykonano na Obsidianie 1.15.1).
- Interfejs wtyczki jest w języku polskim.

Pakiet Standalone zawiera Node.js, PDFium i Koffi. Po pobraniu pakietu nie trzeba instalować dodatkowego oprogramowania, używać npm ani wykonywać poleceń PowerShell. Drukowanie nie wymaga internetu (drukarka sieciowa musi być dostępna w sieci).

## Instalacja

1. Wejdź na stronę [GitHub Releases](https://github.com/hamerka/pdf-direct-print/releases/latest) i pobierz z sekcji Assets plik `PDF-Direct-Print-0.6.2-Standalone-win-x64.zip`. Nie wybieraj automatycznie generowanych archiwów `Source code`.
2. Zamknij Obsidiana. W katalogu `.obsidian/plugins/` swojego magazynu utwórz folder `pdf-direct-print`, jeśli jeszcze nie istnieje.
3. Wypakuj ZIP do `.obsidian/plugins/pdf-direct-print/`. Pliki `main.js`, `manifest.json`, `styles.css`, `nativeworker.js` oraz katalog `native/` powinny znajdować się bezpośrednio w tym folderze, bez dodatkowego poziomu katalogów.
4. Uruchom Obsidiana, w razie potrzeby włącz wtyczki społecznościowe, a następnie aktywuj **PDF Direct Print**.
5. Otwórz PDF i kliknij ikonę drukarki w jego podglądzie.

**Aktualizacja z 0.6.1:** przed wypakowaniem nowego pakietu zamknij Obsidiana i usuń stary katalog `native/`. Zachowaj `data.json`, aby nie utracić ustawień.

Wtyczka jest obecnie instalowana ręcznie i nie jest dostępna w oficjalnym katalogu wtyczek społecznościowych Obsidiana.

## Funkcje

- Druk bezpośredni na wybraną drukarkę systemową lub przez systemowe okno drukowania; odświeżanie listy i zapamiętywanie ostatniej drukarki, do której pomyślnie przekazano zadanie bezpośrednie.
- Druk hybrydowy (wektorowy i rastrowy) z możliwością wymuszenia rastra.
- Wszystkie strony, bieżąca strona, zakres stron, filtr parzystych i nieparzystych stron, odwrócona kolejność i bieżący widoczny fragment.
- Dopasowanie, faktyczny rozmiar, zmniejszanie i skala niestandardowa; plakat, wiele stron na arkuszu (2, 4, 6, 9, 16) i broszura.
- Papier A4, A3 i Letter, orientacja, marginesy, kopie, kolor/skala szarości oraz dupleks zależny od sterownika.
- Duży, automatycznie dopasowywany podgląd, anulowanie przygotowania rastra oraz rozdzielczość 150, 200, 300 lub 600 DPI (domyślnie 300 DPI dla nowych instalacji).
- Drukowanie PDF zabezpieczonych hasłem z respektowaniem uprawnień dokumentu.

## Druk hybrydowy

Domyślnie wtyczka wybiera PDFium, jeśli konfiguracja jest obsługiwana. Przy braku bibliotek natywnych, nieobsługiwanej konfiguracji lub wykrytym błędzie przygotowania przed zatwierdzeniem wysłania zadania automatycznie przechodzi na raster PDF.js/Electron.

W ustawieniach PDF Direct Print można włączyć **Wymuś druk rastrowy**, aby ominąć problemy ze sterownikiem lub wydrukiem wektorowym. Można tam również ustawić domyślną rozdzielczość rastra; da się ją zmienić dla pojedynczego wydruku w oknie drukowania.

Plakat, broszura, wiele stron na arkuszu, widoczny fragment, zabezpieczone PDF, formularze, dupleks z wieloma kopiami i systemowy dialog drukowania korzystają obecnie z rastra. Mechanizm awaryjny nie ponawia automatycznie zadania po zatwierdzeniu wysłania i nie wykrywa wszystkich błędów wizualnych wydruku.

## PDF zabezpieczone hasłem

Otwórz i odblokuj PDF w Obsidianie, a następnie rozpocznij drukowanie. Wtyczka próbuje wykorzystać już odblokowaną sesję; jeśli nie jest dostępna, może ponownie poprosić o hasło. Hasła nie są zapisywane. Zakaz druku blokuje wydruk, a ograniczenie do niskiej jakości wymusza raster 150 DPI.

## Wydajność i prywatność

We wcześniejszych testach 65-stronicowego PDF przez Microsoft Print to PDF okno zapisu pojawiało się po około 1 sekundzie z PDFium 0.6.0, wobec około 40 sekund z rastrem 0.4.3 w 600 DPI. **Nie jest to porównanie całkowitego czasu wydruku ani całkowitego zużycia RAM.** Szczegóły i ograniczenia pomiarów znajdują się w [BENCHMARKS.md](docs/BENCHMARKS.md).

Dokumenty są przetwarzane lokalnie, bez modyfikowania oryginału. Tymczasowe kopie PDF i obrazy rastra są usuwane w normalnym przebiegu zadania; awaria może pozostawić pliki tymczasowe. Windows może również zachowywać dane kolejki drukowania.

## Znane ograniczenia

- Gotowy pakiet Standalone jest przeznaczony wyłącznie dla Windows x64.
- Zachowanie wektorów, obszar drukowalny, kolor i dupleks zależą od sterownika oraz dokumentu. Tekst w wynikowym PDF nie musi być zaznaczalny.
- Rzeczywiste awarie GDI, drukarki fizyczne i wszystkie kombinacje ustawień nie zostały zweryfikowane osobno. Przekazanie zadania nie potwierdza fizycznego wydruku.
- W wersji 0.6.2 potwierdzono podstawowe działanie pakietu Standalone w Obsidianie, druk wektorowy, wymuszony raster, działanie offline i użycie dołączonego Node.js. Nie jest to pełny audyt kompatybilności.

## Dokumentacja dla programistów

- [Kompilacja, budowanie i testy](docs/DEVELOPMENT.md)
- [Architektura i szczegóły implementacji](docs/ARCHITECTURE.md)
- [Pomiary wydajności](docs/BENCHMARKS.md)

## Licencja i zgłoszenia błędów

Kod projektu jest udostępniany na licencji [MIT](LICENSE). Informacje o licencjach bibliotek znajdują się w [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Problemy zgłaszaj w [GitHub Issues](https://github.com/hamerka/pdf-direct-print/issues), podając wersję wtyczki, Windows i Obsidiana, model drukarki oraz kroki odtworzenia. Usuń z logów prywatne ścieżki i inne dane identyfikujące; nie dołączaj poufnych PDF ani haseł.
