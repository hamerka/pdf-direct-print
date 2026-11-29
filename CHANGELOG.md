# Historia zmian

## 0.5.0
- Powiększono okno drukowania (do 96% obszaru aplikacji i maks. 1500 px szerokości) oraz obszar podglądu. Przewijane ustawienia po lewej, większy podgląd po prawej; układ jednokolumnowy przy wąskim oknie.
- Uporządkowano nagłówek, informacje o arkuszu i nawigację. Przeniesiono style okna do `styles.css`.
- Dynamiczna rozdzielczość podglądu dopasowana do miejsca i gęstości ekranu, z limitem 2048 px na bok. Ponowne renderowanie przy istotnej zmianie rozmiaru, bez resetowania numeru arkusza; odłączenie obserwatora po zamknięciu.
- Silnik rastrowy 0.4.3, formaty, uprawnienia i 600 DPI pozostają bez zmian; nie dodano nowych opcji drukowania.
- 49/49 testów zaliczonych (43 poprzednie i 6 nowych), kompilacja strict i kontrola składni poprawne. Układ zweryfikowano w symulowanym oknie Chromium dla pięciu rozmiarów ekranu. Użytkownik potwierdził działanie nowego interfejsu w rzeczywistym Obsidianie na Windowsie i zaakceptował większy podgląd. Etap 0.5.0 zakończony.

## 0.4.3
- Jeden odczyt Canvas na pas zamiast odczytów co 128 wierszy; zwolnienie canvas przed kodowaniem PNG.
- Blokowe kopiowanie kolorowych wierszy RGBA i jednokanałowa skala szarości z dotychczasową formułą luminancji. Bezstratny PNG, filtr None, porcje do 256 wierszy; limit pasa 32 MiB i 600 DPI pozostają bez zmian.
- Rozdzielono diagnostykę na pixelReadbackMs, rowEncodingMs i readbackCalls, zachowując pixelConversionMs jako sumę obu czasów.
- Zachowano podgląd, układy, hasła, postęp, anulowanie i pojedyncze zadanie drukowania.
- 43/43 testy zaliczone, kompilacja TypeScript strict i kontrola składni poprawne. Benchmark użytkownika na Windowsie (65 stron, 600 DPI, do okna zapisu): 540 MB podczas renderowania, 1033 MB w szczycie, 40 s. Fizyczny wydruk nie został oddzielnie zweryfikowany. Odczyt pełnego pasa może przejściowo zwiększyć zużycie RAM; kolorowe PNG mogą być większe.

## 0.4.2
- Dynamiczna wysokość pasów do 2048 px, z limitem 32 MiB RGBA na pas. Usunięto dodatkowe kafelkowanie w ścieżce strumieniowej; jedna rasteryzacja na pozycję PDF w każdym pasie.
- Większe porcje wierszy PNG i szybsza bezstratna kompresja zlib (poziom 1); zachowano rozdzielczość i uprawnienia PDF.
- Ukrycie arkuszy wyłącznie w ekranowym widoku technicznego okna Electron, bez zmiany układu drukowanego.
- Dodano pomiary czasów przygotowania i odpowiedzi systemu w konsoli Obsidiana; bez haseł, nazw plików ani drukarek.
- Zachowano pasek postępu, anulowanie, obsługę haseł i istniejące ustawienia.
- 39 testów zaliczonych, kompilacja TypeScript strict i kontrola składni poprawne. Użytkownik zmierzył 524 MB podczas przygotowania, 950 MB w szczycie i 62 s do okna zapisu dla 65-stronicowego PDF; okno zapisu zostało anulowane. Fizyczny wydruk nie został potwierdzony.

## 0.4.1
- Strumieniowy zapis rastrów powyżej 16 mln pikseli do jednego PNG na stronę: pasy do 1024 px, kafle do 2048 px szerokości, kompresja RGB przez Node.js zlib, bez pełnego bufora arkusza lub PNG w pamięci.
- Zachowano pełne wymiary 600 DPI i dotychczasowe układy oraz uprawnienia PDF.
- Dodano okno postępu z numerem strony wydruku, procentem przygotowania i anulowaniem przed przekazaniem zadania systemowi.
- Zwalnianie tymczasowych buforów i plików po zakończeniu, błędzie lub anulowaniu; wcześniejsze zwolnienie własnej sesji PDF.js, bez niszczenia sesji Obsidiana.
- Zwalnianie zastępowanych podglądów i usunięcie wymuszania równoczesnego dekodowania wszystkich obrazów.
- 35 testów zaliczonych (25 poprzednich i 10 nowych); kompilacja strict i kontrola składni poprawne. Działanie potwierdzone w Obsidianie. Pomiar użytkownika na 65-stronicowym PDF: maks. 590 MB podczas przygotowania wobec 1143 MB w 0.4.0, chwilowy skok do 1018 MB przy oknie zapisu i czas 90 s wobec 28 s.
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
