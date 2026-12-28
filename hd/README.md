# Neverhood HD - eksperymentalna warstwa prezentacji

## Tryby filtrowania obrazu

Uruchom `start_hd_test.bat` (domy�lnie: 4�, �agodne wyostrzenie i interpolacja).
Por�wnanie z pozosta�ymi trybami:

```bat
start_hd_test.bat --filter nearest
start_hd_test.bat --filter linear
start_hd_test.bat --filter enhanced
start_hd_test.bat --scale 2 --filter enhanced
start_hd_test.bat --probe
```

Nak�adka diagnostyczna jest domy�lnie wy��czona. Filtry dzia�aj� na gotowej
klatce w czasie rzeczywistym, tak�e na filmach. Nie tworz� grafiki o nowych
szczeg��ach i nie podmieniaj� oryginalnych zasob�w. Dane i zapisy pozostaj�
w dotychczasowym katalogu testu.

Niezale�na od aplikacji t�umaczeniowej. Nie zawiera danych, grafik ani muzyki gry.
To prototyp, nie gotowa modyfikacja. Zachowuje logiczny ekran 640�480.
Opcjonalnie rysuje scen� na buforze RGBA 1280�960 lub 2560�1920 i kompozytuje
syntetyczny plik PNG bezpo�rednio w wysokiej rozdzielczo�ci. Pozycja testu:
(32,32) w wsp��rz�dnych logicznych, obszar 100�70.

## Test modelu na Pythonie

```sh
python -m pip install Pillow
python -m unittest test_probe
python probe.py --out probe-output
```

Wyniki s� sztuczn� plansz� geometryczn�, a nie zrzutami z gry.

## Modyfikacja �r�de�

Wymagana dok�adna rewizja ScummVM:
`385dc72fe302b4b09b967ab4fd9cb47e5c4ae647`.

```sh
git clone https://github.com/scummvm/scummvm.git
git -C scummvm checkout 385dc72fe302b4b09b967ab4fd9cb47e5c4ae647
python apply_scummvm_hd.py scummvm --check
python apply_scummvm_hd.py scummvm
```

Nast�pnie skonfiguruj kompilacj� ScummVM z obs�ug� Neverhood, SDL2 i PNG.
W konfiguracji w�a�ciwego celu gry ustaw `neverhood_hd_scale=4` (lub 2).
W�asny PNG z `probe-output/neverhood-hd-test.png` umie�� w katalogu danych
testowego celu gry. Brak pliku oznacza brak nak�adki. Usuni�cie tego ustawienia
przywraca pierwotny tryb.

## Ograniczenia

Eksperyment podnosi rozdzielczo�� prezentacji, a nie ka�dego elementu sceny.
PNG jest nak�adk� testow�, nie zamiennikiem zasobu gry. Nie gwarantuje prawid�owej
obs�ugi kursora, menu ScummVM, zapis�w, wszystkich przej�� palety ani wydajno�ci.
Przed u�yciem na w�a�ciwym projekcie konieczny jest test kompilacji i test gry
na legalnie posiadanych danych. Nie modyfikuje plik�w BLB ani NRG.

