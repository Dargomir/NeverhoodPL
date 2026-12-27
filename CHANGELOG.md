# Changelog Neverhood PL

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


