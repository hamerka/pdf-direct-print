# Historia zmian

## 0.6.2
- Prepared the first public distribution: English README, preserved detailed Polish README, MIT license for project code and third-party notices. The standalone builder includes these documents in the release ZIP. No printing-engine or UI changes. Windows standalone build and basic print verification were confirmed by the maintainer.
- Lokalny `native/node.exe` zamiast systemowej ścieżki Node.js. Nie odczytuje `node-path.json` i nie szuka Node.js w PATH. Zachowano izolację procesu, tryb hybrydowy, raster i granicę GO.
- Dodano `build-standalone.ps1` do tworzenia pakietu Windows x64: Node.js 24.22.3 LTS, PDFium 157.0.8086, Koffi 3.3.8 i prebuild x64, licencje, kontrola sum archiwów, test ładowania oraz relokacji ZIP-a przy ograniczonym PATH. Użytkownik gotowego ZIP-a nie uruchamia instalatora ani npm.
- Usunięto stary `setup-vector.ps1`. Kod źródłowy nie zawiera binariów, a katalogi native/ i dist/ są ignorowane.
- 68/68 testów automatycznych w środowisku Linux (66 dotychczasowych i 2 nowe). Kompilacja TypeScript strict i składnia poprawne. Generator wydania poprawiono pod kątem inicjalizacji ścieżek w Windows PowerShell 5.1. Na Windows 11 potwierdzono pomyślną budowę i oba testy `PDFium EMF: OK`. Autor potwierdził instalację gotowego ZIP-a w Obsidianie, druk wektorowy, wymuszenie rastra, druk offline oraz uruchamianie dołączonego `native/node.exe`. Nie przeprowadzono pełnych testów zgodności fizycznych drukarek ani rzeczywistych awarii GDI.

## 0.6.1
- Domyślny tryb hybrydowy: PDFium/GDI/EMF, automatyczny raster PDF.js przy nieobsługiwanej konfiguracji i wykrytych błędach przed GO. Po GO brak automatycznego ponowienia, również w razie awarii GDI. `FPDF_RenderPage` zwraca void, więc poprawność wizualna nie jest automatycznie potwierdzana.
- Usunięto ucinane menu wyboru silnika z okna drukowania; dodano zakładkę ustawień wtyczki z przełącznikiem Wymuś druk rastrowy i domyślnym DPI (300 dla nowych instalacji, dostępne także 150, 200 i 600). DPI pojedynczego zadania pozostaje regulowane; nie zmienia domyślnego ustawienia.
- Migracja starych ustawień do trybu hybrydowego, zachowanie drukarki i zapisanej jakości; nowy przełącznik `forceRaster` zapamiętywany w data.json. Niezmienione biblioteki, proces natywny i silnik rasteryzacji.
- 66/66 testów automatycznych, kompilacja strict, kontrola składni. Testy symulują błędy przed i po GO, anulowanie, wybór silnika, zachowanie preferencji i brak powtórnego wydruku. Potwierdzono w rzeczywistym Obsidianie na Windows 11 działanie wymuszenia rastra, powrót do trybu hybrydowego oraz automatyczny fallback po czasowej zmianie nazwy katalogu native/. Rzeczywisty błąd GDI i trwałość preferencji po restarcie nie zostały osobno zweryfikowane.

## 0.6.0
- Nowy silnik PDFium + Koffi (Windows GDI/EMF), wykonywany w osobnym procesie Node.js. Bazuje na stabilnej 0.5.0; nie zawiera eksperymentu drukowania PDF przez Chromium.
- Wybór silnika Rastrowy, Wektorowy, Automatyczny; raster pozostaje domyślny. Nowy silnik obsługuje standardowy rozmiar i konkretną drukarkę; dokumenty szyfrowane, formularze, bardziej złożone układy oraz systemowy dialog pozostają w ścieżce rastrowej w trybie automatycznym.
- Instalacja natywnych zależności przez setup-vector.ps1, z przypiętymi wersjami i kontrolą SHA-256 archiwum PDFium. Brak powtórnego drukowania po rozpoczęciu zadania.
- Kompilacja strict oraz 58/58 testów (49 wcześniejszych i 9 nowych, w tym symulacja protokołu procesu pomocniczego); użytkownik potwierdził instalację PDFium i Koffi oraz wydruk przez Microsoft Print to PDF na Windows 11. Analiza jednostronicowego pliku wynikowego: 126 ścieżek wektorowych, 0 obrazów rastrowych, 0 czcionek; tekst w postaci konturów. Fizyczna drukarka i wszystkie konfiguracje pozostają niezweryfikowane.
- Pomiar 65 stron: około 1 s do okna zapisu, około 50 s działania Node.js i około 80 MB jego szczytowego RAM (pomiar ręczny). W osobnym przebiegu Obsidian zużywał około 522–525 MiB bez istotnego wzrostu, a monitorowane procesy drukowania Windows osiągnęły 876,1 MiB. Skrypt nie wykrył Node.js; wyniki pochodzą z próbek logu i pomiaru ręcznego. Nie porównywano całkowitego czasu wydruku ani całkowitego RAM obu silników.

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
