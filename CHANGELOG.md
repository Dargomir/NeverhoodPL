## 0.3.42
- Removed the separate local 16:9 button.
- Renamed the external 16:9 action to show API and model name.
- Added visible engine/model labels for 4K and 16:9 processing.

## 0.3.41
- Replace discontinued Imagen endpoint with Gemini 3.1 Flash Image (Nano Banana 2).
- Migrate legacy European region settings to the EU multi-region endpoint.
- Verify model access using countTokens; generate from image and visual guide, restore center locally.

## 0.3.40
- Preserve extracted/ paths in update archives; verify core files before reporting success.
- Default outpainting prompt, automatically remembered globally and per graphic.
- Cache-busted panel script.

## 0.3.39
- Fixed external image test crashing on undefined token; show provider-specific progress and errors.
- Connection checks now use the server's POST endpoints; ADC needs no service account JSON.
- External results are upscaled to 3840 × 2160 and labeled by provider.

## 0.3.31
- Unified approval for text, audio, graphics and full video versions; green completed rows.
- Per-category percentage and proportional tab fill, red queue launch button and queue count.
- Recover existing approved graphic statuses; revert completion on deletion of approved version.
- Default video output 3840 x 2160.

## 0.3.30
- Video catalog with prefix groups, editable local names, SMK metadata and on-demand MP4 previews.
- Short 16:9 video test at 1080p/2160p; optional Real-ESRGAN per frame.
- Smooth feathered panorama seams, preserving the deep original center.

# Changelog Neverhood PL

## 0.3.29
- Zakładka Kolejka 16:9: lista zadań, liczniki, filtry, etap przetwarzania, błędy, porównanie grafik i zarządzanie wersjami.
- Ponowne generowanie podczas pracy kolejki dodaje zadanie na koniec; można zatrzymać kolejkę po bieżącej grafice.
- Ochrona portu serwera przed równoczesnymi instancjami Windows, komunikat o zajętym porcie zamiast uruchamiania drugiej kopii i poprawiony start BAT.

## 0.3.28
- Jedna zakładka Grafiki, rozwijane grupy według oryginalnej rozdzielczości z licznikami; 640 × 480 na początku.
- Globalny przycisk kolejki 16:9 w górnym pasku.
- Domyślna metoda Struktura: zachowawcza synteza tekstury tylko na bokach, bez generowania ComfyUI; zachowanie niezależnie skalowanego środka. Tryby AI korzystają z tekstury zamiast lustrzanego odbicia i niższego denoise.
- Usuwanie wersji aktualizuje listę od razu; trwałe wykluczenie wersji także przy blokadzie pliku przez Windows, z komunikatem przy dropdownie.

## 0.3.27
- Przeorganizowano widok grafik: status przy nazwie, brak pól tłumaczeniowych, lupy nad obrazami, kolejka między trybami skalowania, większe odstępy.
- Ponowne generowanie z zachowaniem historii, menu wersji z usuwaniem pojedynczych wyników i lokalnym koszem odzyskiwania.
- Wgrywanie własnej grafiki jako nowa wersja po prawej; oryginalny podgląd pozostaje bez zmian.
- Powiększenie zamyka się po kliknięciu poza obrazem, a status „Bez zmian” można cofnąć.
- Import JSON zachowuje kolejkę i zatwierdzenia wersji grafik.

## 0.3.26
- Domyślna metoda 16:9 dwuetapowa: globalna kompozycja, skalowanie AI, pełnokadrowy przebieg z maską krawędzi w 1536 × 864 i przywrócenie oryginalnego środka w 4K.
- Zachowano metodę szybką do porównania; kolejka zapisuje metodę każdej pozycji, a wersje wyników mają rozróżnialne etykiety.
- Panel informuje o aktualnym etapie przetwarzania.

## 0.3.25
- Osobne powiększenie oryginału i wyniku 4K, z zachowaniem wybranej pozycji i przełącznikiem 100%.
- Zapisywana kolejka 16:9 z oznaczeniami na liście, uruchamiana ręcznie, bez automatycznego zatwierdzania.
- Outpainting z teksturą kontekstową, maską krawędzi i warunkowaniem modelu inpainting zamiast jednolitego wypełnienia.

## 0.3.24
- Aktualizator pobiera manifest także przez API GitHuba, wybiera najnowszy poprawny i nie ufa starej odpowiedzi CDN.

## 0.3.23
- Instalator sprawdza dostępność 7-Zip przed pobieraniem oraz poprawnie rozpoznaje wpisy ścieżek w archiwum.

## 0.3.22
- Instalator ComfyUI obsługuje teraz archiwa `.7z` przez 7-Zip; Windowsowy `tar.exe` nie jest już błędnie używany do ich rozpakowywania.

## 0.3.21
- Podgląd oryginału i wygenerowanej grafiki pokazuje teraz dokładną rozdzielczość w pikselach.

## 0.3.20
- Skrypty BAT przechodzą automatycznie na `python`, gdy launcher `py -3` nie ma aktywnej instalacji Pythona.

## 0.3.19
- Ujednolicono nazewnictwo: przycisk akceptacji nazywa się teraz „Zatwierdź wersję 4K”.

## 0.3.18
- Lokalna integracja Real-ESRGAN i ComfyUI dla obrazów, bez automatycznego zastępowania źródła.
- Porównanie obok siebie, wybór wersji i osobna akceptacja wariantu HD.
- Tryb 16:9 wymaga uruchomionego ComfyUI z lokalnym modelem inpainting; brak czarnych pasów jako awaryjnego wyniku.
- Konfiguracja: ComfyUI Portable (https://docs.comfy.org/installation/comfyui_portable_windows), port 8188, plik `512-inpainting-ema.safetensors` w `ComfyUI/models/checkpoints`; Python wymaga Pillow.
- Jednorazowy instalator dla GTX 10: `py -3 review_server.py --install-image-ai`. Panel sam uruchamia lokalny backend po instalacji.

## 0.3.16
- Wygenerowana wersja 4K pojawia się od razu w panelu pod oryginalnym podglądem.
- Dodano widoczny stan zapisu podczas tworzenia PNG.

## 0.3.15
- Dwa tryby geometrycznego podglądu PNG: element ×4,5 oraz 4K 16:9 3840×2160 bez rozciągania.
- Osobny zapis wersji w `extracted/graphics_4k`, bez zmiany oryginału i statusu tłumaczenia.

## 0.3.14
- Przycisk Bez zmian w nagłówku pozycji, zielony po zatwierdzeniu.
- Status Gotowe – bez zmian jest osobną opcją i liczy się do ukończenia projektu.
- Licznik ukończenia dla bieżącej zakładki oraz całego projektu.
- Usunięto podwójny przycisk powiększenia, poprawiono skalowanie podglądu i zamykanie klawiszem Esc.
- Ponowna kontrola połączenia po błędzie sieciowym AI bez automatycznego ponawiania płatnego tłumaczenia.

## 0.3.13 - 2026-12-28
- Aktualizator sprawdza SHA256 pobranego pliku i w razie problemu korzysta z zapasowego API GitHub.
- Komunikat diagnostyczny pokazuje otrzymana sume i rozmiar pliku.

## 0.3.12 - 2026-12-28
- Podgląd grafiki pokazuje rozdzielczość w pikselach i wymagany format podmiany PNG.
- Dodano przycisk „Powiększ” oraz powiększanie grafiki po kliknięciu podglądu.

## 0.3.11 - 2026-12-28
- Dodano przycisk „Bez zmian”.
- Dla tekstu kopiuje treść źródłową do tłumaczenia i ustawia status „gotowe”.
- Dla grafiki oznacza pozycję jako gotową z kategorią `bez_zmian`, bez potrzeby wgrywania nowej grafiki.
- Oznaczenie jest zapisywane w postępach JSON i pozostaje rozróżnialne od zwykłego zatwierdzenia.

## 0.3.10 - 2026-12-28
- Poprawiono dekodowanie bitmap NHI (RLE, wyrownanie wierszy i palety).
- Dodano podglad pierwszej widocznej klatki animacji, obsluge aliasow i kontenerow animacji.
- Zasoby niebedace grafikami nie sa juz dekodowane jako obrazy.
- Obrazy bez wlasnej palety maja podglad w skali szarosci, z oznaczeniem w parametrach.

## 0.3.9 - 2026-12-28
- Aktualizator omija cache manifestu i pobiera jego świeżą wersję przy każdym uruchomieniu.

## 0.3.8 - 2026-12-28
- `extract_graphics.bat` automatycznie używa obrazu `F:\NeverhoodPL\org\Neverhood.nrg`.
- Pytanie o ścieżkę pojawia się tylko wtedy, gdy domyślny plik nie istnieje.

## 0.3.7 - 2026-12-28
- Poprawiono dekoder grafik NHI: formaty 18, 22 i 26 są rozpoznawane zgodnie ze strukturą Neverhood.
- Ekstraktor zapisuje także źródłowy plik `.nhi`, aby każdą grafikę można było otworzyć zewnętrznym narzędziem.
- Panel pokazuje konkretny powód braku podglądu zamiast ogólnego komunikatu.

## 0.3.3 - 2026-12-27
- Dodano aktualizator uruchamiany przed startem panelu.
- Aktualizator porównuje wersje, sprawdza SHA256 paczki i podmienia wyłącznie pliki aplikacji.
- Zasoby gry, audio, modele i postępy użytkownika pozostają nietknięte.

## 0.3.2 - 2026-12-27
- Panel pokazuje wszystkie 1750 rekordów grafik, a nie tylko osiem priorytetowych.
- Dodano zakładkę „Wszystkie grafiki”, podgląd PNG, wymiary, format i upload gotowej grafiki.
- Dodano ekstraktor bitmap BLB oraz odbudowę danych panelu.

## 0.3.1 - 2026-12-27
- Dodano zatwierdzanie tłumaczenia oraz historię kolejnych wersji dla każdej pozycji.
- Kolejne tłumaczenie AI tworzy nową wersję bez pytania o nadpisanie.
- Dodano edytowalny prompt początkowy tłumaczenia.
- Klucz API i postępy/statusy są zapisywane lokalnie w pamięci przeglądarki; klucz nie trafia do eksportu JSON.

## 0.3.0 - 2026-12-27
- Lokalny skaner Whisper: automatyczne propozycje angielskiej transkrypcji i klasyfikacja całej listy audio, także krótkich próbek.
- Wznawianie skanu, zachowywanie źródeł i automatyczne wczytywanie wyników w panelu.
- Oznaczenia niepewnych wyników oraz braku rozpoznanego tekstu.
- Pobranie modelu na żądanie z weryfikacją SHA256.

## 0.2.0 — 2026-12-27
- Tłumaczenie pojedynczych pozycji przez AI na wyraźne żądanie użytkownika.
- Panel ustawień z domyślną Fabryka.ai oraz edytowalnym adresem i modelem.
- Adaptery OpenAI Chat Completions, Anthropic Messages i Gemini generateContent.
- Wynik jako edytowalna propozycja AI; ochrona istniejącego tłumaczenia przed przypadkowym nadpisaniem i zapis metadanych w JSON.
- Lokalny serwer Python bez zależności oraz uruchamianie przez `start_review.bat`. Klucz w pamięci strony, bez zapisu w postępach.
- Zachowano dotychczasowe zasoby, zakładki, odsłuch audio i import JSON.

## 0.1.0 — 2026-12-27
- Ekstrakcja zasobów BLB z obrazu płyty, indeks tekstów, audio i grafik.
- Pierwszy lokalny panel przeglądu i edycji z zapisem i importem JSON.
## 0.3.4

- poprawiony podgląd grafik: panel próbuje także `graphics_preview/<ID>.png`, gdy dane nie mają ścieżki podglądu;
- licznik postępu pokazuje pozycje rozpoczęte oraz liczbę zakończonych, a nie tylko rozmiar bieżącego filtra;
- dodany osobny skrypt korekty panelu ładowany po głównym interfejsie.

## 0.3.5

- wersja serwera jest pobierana z pliku `VERSION`, zamiast pozostawać na stałe jako 0.3.0;
- konsola, endpoint health i nagłówek panelu pokazują tę samą wersję.

## 0.3.6

- poprawka podglądu i licznika jest wbudowana bezpośrednio w `review.html`, więc aktualizuje się także ze starszego updatera;
- nie jest już zależna od osobnego pliku `review_fix.js`.

## 0.3.17
- Uporządkowano porównanie grafiki: etykieta oryginału wskazuje podstawowy podgląd, a wynik 4K ma osobną etykietę bezpośrednio nad wygenerowanym obrazem.

## 0.3.32
- Added opt-in Replicate FLUX Fill external outpainting test.
- Added external API provider selection and safe local result storage; originals remain unchanged.

## 0.3.33
- Split AI settings into Text, Audio, Graphics and Video tabs.
- Kept translation API settings separate from Replicate FLUX Fill graphics settings.
- Added a disabled Audio tab and a separate placeholder Video AI settings tab.

## 0.3.34
- Renamed media settings save action to "Zapisz ustawienia AI".
- Added a no-charge Replicate token/account connectivity check.
- Clarified that authentication success does not imply free credits for FLUX Fill Pro.

## 0.3.35
- Added Google Cloud Vertex AI / Imagen 3 Editing as the graphics provider option.
- Added Project ID, region and service-account JSON fields.
- Added local validation of Google credentials; Vertex generation remains disabled until OAuth transport is connected.

## 0.3.36
- Added working Google Vertex AI Imagen 3 outpainting through local gcloud ADC authentication.
- Uses the official masked outpainting request and keeps original graphics unchanged.

## 0.3.37
- Fixed Vertex ADC connection check so service-account JSON is not required.
- Added visible status and error feedback for external image tests.
- Reloads saved graphics provider settings before each external generation.

## 0.3.38
- Removed duplicate graphics settings save button.
- Kept one global "Zapisz ustawienia AI" action and added outside-click save/close.
- Graphics settings now show only "Sprawdź połączenie" inside the provider section.

## 0.3.43
- Generalized the graphics queue wording and added per-item method selection.
- PC/API actions now act as method toggles; execution happens via “Wykonaj teraz” or the queue.
- Added drag-and-drop ordering for queued graphics.

## 0.3.44
- Added per-item and bulk queue checkboxes, select-all, method/output controls and Q shortcut.
- Completed and approved items are hidden from the queue by default.
- Restored external two-stage queue option (outpainting + 4K).

## 0.3.45
- Rearranged graphics controls into a single left-to-right row above the prompt.
- Grouped each scaling button with its engine/API label below it.

## 0.3.46
- Changed “Wykonaj od razu” into an on/off toggle.
- Scaling buttons execute immediately only when that toggle is enabled; otherwise they only select a method for the queue.

## 0.3.47
- Added category-level graphics preview with side-by-side originals.
- Added per-image and select-all category checkboxes for queue submission.

## 0.3.48
- Moved graphic metadata under the “Podgląd grafiki” title to keep controls on one aligned row.
- Renamed the immediate-mode toggle to “Wykonuj od razu”.

## 0.3.49
- Added per-item X removal from the graphics queue.
- Added bulk removal for selected queue items.

## 0.3.50
- Category view now replaces the single-item preview instead of appearing below it.

## 0.3.51
- Added a green check mark to fully accepted graphics categories.

## 0.3.52
- Moved all graphics scaling/queue controls into a dedicated row directly above the prompt.

## 0.3.53
- Wrapped the gray graphics metadata into a compact two-line block.

## 0.3.54
- Added category colors: green for fully accepted, purple for queued, gray for untouched.

## 0.3.55
- Made queued category coloring robust and applied the color to the full category container.

## 0.3.56
- Applied purple queued styling to category headers and queued item rows.

## 0.3.57
- Added checkboxes to graphics category headers and a global “Zaznacz wszystkie kategorie” control.

## 0.3.58
- Fully completed categories now always take precedence over queue state: green color and checked category checkbox.

## 0.3.59
- Fix category status lookup to use actual graphics rather than row wrappers; evaluate all graphics even when filtered.
- Add regression tests for completed single-item categories and stale queue metadata.

## 0.3.60
- Show all checked graphics categories together, with selected-item counts and one-click batch enqueue.
- Add persistent per-graphic text/translation checkbox in individual and multi-category previews.

## 0.3.61
- Add local CPU-based Silero VAD (ONNX) to audio scanning, with an optional VAD-only first pass.
- Separate likely speech, likely non-speech, and uncertain results; do not mark any as approved automatically.
- Add audio detector labels and filters; keep the scanner and launcher in update packages.

## 0.3.62
- Add optional Whisper Large V3 Q5 second-pass audio transcription, verified download and resumable results.
- Preserve Base results and manual edits; add a separate Large V3 candidate and result filters.

