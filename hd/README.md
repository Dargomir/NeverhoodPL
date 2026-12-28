# Neverhood HD — eksperymentalna warstwa prezentacji

Niezależna od aplikacji tłumaczeniowej. Nie zawiera danych, grafik ani muzyki gry.
To prototyp, nie gotowa modyfikacja. Zachowuje logiczny ekran 640×480.
Opcjonalnie rysuje scenę na buforze RGBA 1280×960 lub 2560×1920 i kompozytuje
syntetyczny plik PNG bezpośrednio w wysokiej rozdzielczości. Pozycja testu:
(32,32) w współrzędnych logicznych, obszar 100×70.

## Test modelu na Pythonie

```sh
python -m pip install Pillow
python -m unittest test_probe
python probe.py --out probe-output
```

Wyniki są sztuczną planszą geometryczną, a nie zrzutami z gry.

## Modyfikacja źródeł

Wymagana dokładna rewizja ScummVM:
`385dc72fe302b4b09b967ab4fd9cb47e5c4ae647`.

```sh
git clone https://github.com/scummvm/scummvm.git
git -C scummvm checkout 385dc72fe302b4b09b967ab4fd9cb47e5c4ae647
python apply_scummvm_hd.py scummvm --check
python apply_scummvm_hd.py scummvm
```

Następnie skonfiguruj kompilację ScummVM z obsługą Neverhood, SDL2 i PNG.
W konfiguracji właściwego celu gry ustaw `neverhood_hd_scale=4` (lub 2).
Własny PNG z `probe-output/neverhood-hd-test.png` umieść w katalogu danych
testowego celu gry. Brak pliku oznacza brak nakładki. Usunięcie tego ustawienia
przywraca pierwotny tryb.

## Ograniczenia

Eksperyment podnosi rozdzielczość prezentacji, a nie każdego elementu sceny.
PNG jest nakładką testową, nie zamiennikiem zasobu gry. Nie gwarantuje prawidłowej
obsługi kursora, menu ScummVM, zapisów, wszystkich przejść palety ani wydajności.
Przed użyciem na właściwym projekcie konieczny jest test kompilacji i test gry
na legalnie posiadanych danych. Nie modyfikuje plików BLB ani NRG.
