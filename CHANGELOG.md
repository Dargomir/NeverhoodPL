# Changelog Neverhood PL

## 0.3.16
- Wygenerowana wersja 4K pojawia si� od razu w panelu pod oryginalnym podgl�dem.
- Dodano widoczny stan zapisu podczas tworzenia PNG.

## 0.3.15
- Dwa tryby geometrycznego podgl�du PNG: element �4,5 oraz 4K 16:9 3840�2160 bez rozci�gania.
- Osobny zapis wersji w `extracted/graphics_4k`, bez zmiany orygina�u i statusu t�umaczenia.

## 0.3.14
- Przycisk Bez zmian w nag��wku pozycji, zielony po zatwierdzeniu.
- Status Gotowe - bez zmian jest osobn� opcj� i liczy si� do uko�czenia projektu.
- Licznik uko�czenia dla bie��cej zak�adki oraz ca�ego projektu.
- Usuni�to podw�jny przycisk powi�kszenia, poprawiono skalowanie podgl�du i zamykanie klawiszem Esc.
- Ponowna kontrola po��czenia po b��dzie sieciowym AI bez automatycznego ponawiania p�atnego t�umaczenia.

## 0.3.13 - 2026-12-28
- Aktualizator sprawdza SHA256 pobranego pliku i w razie problemu korzysta z zapasowego API GitHub.
- Komunikat diagnostyczny pokazuje otrzymana sume i rozmiar pliku.

## 0.3.12 - 2026-12-28
- Podgl�d grafiki pokazuje rozdzielczo�� w pikselach i wymagany format podmiany PNG.
- Dodano przycisk "Powi�ksz" oraz powi�kszanie grafiki po klikni�ciu podgl�du.

## 0.3.11 - 2026-12-28
- Dodano przycisk "Bez zmian".
- Dla tekstu kopiuje tre�� �r�d�ow� do t�umaczenia i ustawia status "gotowe".
- Dla grafiki oznacza pozycj� jako gotow� z kategori� `bez_zmian`, bez potrzeby wgrywania nowej grafiki.
- Oznaczenie jest zapisywane w post�pach JSON i pozostaje rozr��nialne od zwyk�ego zatwierdzenia.

## 0.3.10 - 2026-12-28
- Poprawiono dekodowanie bitmap NHI (RLE, wyrownanie wierszy i palety).
- Dodano podglad pierwszej widocznej klatki animacji, obsluge aliasow i kontenerow animacji.
- Zasoby niebedace grafikami nie sa juz dekodowane jako obrazy.
- Obrazy bez wlasnej palety maja podglad w skali szarosci, z oznaczeniem w parametrach.

## 0.3.9 - 2026-12-28
- Aktualizator omija cache manifestu i pobiera jego �wie�� wersj� przy ka�dym uruchomieniu.

## 0.3.8 - 2026-12-28
- `extract_graphics.bat` automatycznie u�ywa obrazu `F:\NeverhoodPL\org\Neverhood.nrg`.
- Pytanie o �cie�k� pojawia si� tylko wtedy, gdy domy�lny plik nie istnieje.

## 0.3.7 - 2026-12-28
- Poprawiono dekoder grafik NHI: formaty 18, 22 i 26 s� rozpoznawane zgodnie ze struktur� Neverhood.
- Ekstraktor zapisuje tak�e �r�d�owy plik `.nhi`, aby ka�d� grafik� mo�na by�o otworzy� zewn�trznym narz�dziem.
- Panel pokazuje konkretny pow�d braku podgl�du zamiast og�lnego komunikatu.

## 0.3.3 - 2026-12-27
- Dodano aktualizator uruchamiany przed startem panelu.
- Aktualizator por�wnuje wersje, sprawdza SHA256 paczki i podmienia wy��cznie pliki aplikacji.
- Zasoby gry, audio, modele i post�py u�ytkownika pozostaj� nietkni�te.

## 0.3.2 - 2026-12-27
- Panel pokazuje wszystkie 1750 rekord�w grafik, a nie tylko osiem priorytetowych.
- Dodano zak�adk� "Wszystkie grafiki", podgl�d PNG, wymiary, format i upload gotowej grafiki.
- Dodano ekstraktor bitmap BLB oraz odbudow� danych panelu.

## 0.3.1 - 2026-12-27
- Dodano zatwierdzanie t�umaczenia oraz histori� kolejnych wersji dla ka�dej pozycji.
- Kolejne t�umaczenie AI tworzy now� wersj� bez pytania o nadpisanie.
- Dodano edytowalny prompt pocz�tkowy t�umaczenia.
- Klucz API i post�py/statusy s� zapisywane lokalnie w pami�ci przegl�darki; klucz nie trafia do eksportu JSON.

## 0.3.0 - 2026-12-27
- Lokalny skaner Whisper: automatyczne propozycje angielskiej transkrypcji i klasyfikacja ca�ej listy audio, tak�e kr�tkich pr�bek.
- Wznawianie skanu, zachowywanie �r�de� i automatyczne wczytywanie wynik�w w panelu.
- Oznaczenia niepewnych wynik�w oraz braku rozpoznanego tekstu.
- Pobranie modelu na ��danie z weryfikacj� SHA256.

## 0.2.0 - 2026-12-27
- T�umaczenie pojedynczych pozycji przez AI na wyra�ne ��danie u�ytkownika.
- Panel ustawie� z domy�ln� Fabryka.ai oraz edytowalnym adresem i modelem.
- Adaptery OpenAI Chat Completions, Anthropic Messages i Gemini generateContent.
- Wynik jako edytowalna propozycja AI; ochrona istniej�cego t�umaczenia przed przypadkowym nadpisaniem i zapis metadanych w JSON.
- Lokalny serwer Python bez zale�no�ci oraz uruchamianie przez `start_review.bat`. Klucz w pami�ci strony, bez zapisu w post�pach.
- Zachowano dotychczasowe zasoby, zak�adki, ods�uch audio i import JSON.

## 0.1.0 - 2026-12-27
- Ekstrakcja zasob�w BLB z obrazu p�yty, indeks tekst�w, audio i grafik.
- Pierwszy lokalny panel przegl�du i edycji z zapisem i importem JSON.
## 0.3.4

- poprawiony podgl�d grafik: panel pr�buje tak�e `graphics_preview/<ID>.png`, gdy dane nie maj� �cie�ki podgl�du;
- licznik post�pu pokazuje pozycje rozpocz�te oraz liczb� zako�czonych, a nie tylko rozmiar bie��cego filtra;
- dodany osobny skrypt korekty panelu �adowany po g��wnym interfejsie.

## 0.3.5

- wersja serwera jest pobierana z pliku `VERSION`, zamiast pozostawa� na sta�e jako 0.3.0;
- konsola, endpoint health i nag��wek panelu pokazuj� t� sam� wersj�.

## 0.3.6

- poprawka podgl�du i licznika jest wbudowana bezpo�rednio w `review.html`, wi�c aktualizuje si� tak�e ze starszego updatera;
- nie jest ju� zale�na od osobnego pliku `review_fix.js`.


