# Historia zmian

## 0.4.1
- Strumieniowy zapis rastrów powyżej 16 mln pikseli do jednego PNG na stronę: pasy do 1024 px, kafle do 2048 px szerokości, kompresja RGB przez Node.js zlib, bez pełnego bufora arkusza lub PNG w pamięci.
- Zachowano pełne wymiary 600 DPI i dotychczasowe układy oraz uprawnienia PDF.
- Dodano okno postępu z numerem strony wydruku, procentem przygotowania i anulowaniem przed przekazaniem zadania systemowi.
- Zwalnianie tymczasowych buforów i plików po zakończeniu, błędzie lub anulowaniu; wcześniejsze zwolnienie własnej sesji PDF.js, bez niszczenia sesji Obsidiana.
- Zwalnianie zastępowanych podglądów i usunięcie wymuszania równoczesnego dekodowania wszystkich obrazów.
- 35 testów zaliczonych (25 poprzednich i 10 nowych); kompilacja strict i kontrola składni poprawne. Nowy mechanizm wymaga sprawdzenia w rzeczywistym Obsidianie oraz pomiaru zużycia RAM.
- Bez dodatkowych zależności npm w czasie działania. Druk wektorowy i powiększenie podglądu pozostają na późniejsze wersje.

## 0.4.0
- Migracja dotychczasowej wtyczki na TypeScript w trybie `strict`, podział na moduły oraz wspólne kontrakty danych.
- Kompilacja do pojedynczego `main.js`; bez dodatkowych zależności w czasie działania w Obsidianie.
- Zachowano ustawienia, identyfikator wtyczki, dotychczasowy wygląd i mechanizm wydruku rastrowego, w tym 600 DPI oraz obsługę odblokowanych sesji PDF.
- 23 dotychczasowe testy oraz 2 nowe testy pakietu przeszły pomyślnie. Działanie wersji po migracji w Obsidianie zostało potwierdzone przez użytkownika.
- Bez zmian funkcjonalnych planowanych dla kolejnych wersji (np. druk wektorowy).

## 0.3.4
- Wykorzystanie odblokowanej sesji PDF.js z widoku Obsidiana bez ponownego wpisywania hasła.
- Zachowanie otwartego dokumentu po wydruku; sprawdzanie zmiany lub zamknięcia pliku.
- Awaryjne okno hasła pozostaje dostępne, ograniczenia drukowania pozostają respektowane.
- Testy ponownego wykorzystania sesji i jej cyklu życia.
- Potwierdzono działanie obsługi PDF zabezpieczonych hasłem w Obsidianie, w tym drukowanie bez ponownego wpisywania hasła po odblokowaniu dokumentu.

## 0.3.3
- Obsługa dokumentów PDF wymagających hasła, ponowna próba po błędnym haśle i anulowanie.
- Współdzielenie odblokowanego dokumentu przez podgląd i wydruk; bez zapisu hasła.
- Sprawdzanie uprawnień wydruku i ograniczenie do 150 DPI, jeżeli PDF dopuszcza tylko niską jakość.
- Testy symulacyjne obsługi haseł i cyklu życia dokumentu.

## 0.3.2
- Dodano wybór 600 DPI i obsługę zapisywania oraz przywracania tej wartości.
- Usunięto ciche obniżanie rozdzielczości rastra dla obsługiwanych formatów papieru.
- Dodano kafelkowanie dużych rasteryzacji oraz konwersję do szarości w pasach, ograniczając dodatkowe zużycie pamięci.
- Zaktualizowano manifest, dokumentację oraz dodano testy i `.gitignore` dla prywatnego repozytorium.
- Domyślna jakość pozostaje 200 DPI; wcześniej zapisane ustawienia są zachowane.

## 0.3.1
- Zapamiętywanie ostatniej drukarki po udanym bezpośrednim wysłaniu zadania.
- Przywracanie urządzenia po ponownym uruchomieniu i ostrzeganie o niedostępnej kolejce.

## 0.3.0
- Podgląd wydruku i rozbudowane ustawienia stron, kolejności i skalowania.
- Tryby Rozmiar, Plakat, Wiele i Broszura.
- Dupleks, marginesy oraz druk kolorowy / w skali szarości.

## 0.2.0
- Lista drukarek systemowych, odświeżanie, bezpośredni druk, liczba kopii i weryfikacja kolejki.

## 0.1.0
- Pierwsza wersja: druk PDF z Obsidiana przez PDF.js i Electron, zakres stron, format, orientacja i DPI.
