(() => {
  // Local AI processing of the image supplied by the panel; drafts are kept separately.
  const graphicActions = $('uploadGraphic').parentNode;
  const element4k = document.createElement('button');
  const widescreen4k = document.createElement('button');
  element4k.textContent = 'Przeskaluj pod 4K';
  widescreen4k.textContent = 'Przeskaluj pod 4K 16:9';
  element4k.title = 'Wymiary oryginalnego elementu × 4,5; przezroczystość zachowana';
  widescreen4k.title = '3840 × 2160: AI outpainting + Real-ESRGAN';
  graphicActions.insertBefore(element4k, $('uploadGraphic'));
  graphicActions.insertBefore(widescreen4k, $('uploadGraphic'));
  $('uploadGraphic').textContent = 'Wgraj własną grafikę';
  const layoutInfo = document.createElement('div');
  layoutInfo.className = 'note';
  layoutInfo.setAttribute('role', 'status');
  const layoutResults = document.createElement('div');
  layoutResults.className = 'row';
  const layoutPreview = document.createElement('img');
  layoutPreview.hidden = true;
  layoutPreview.alt = 'Podgląd wygenerowanej wersji 4K';
  layoutPreview.style.cssText = 'max-width:100%;max-height:520px;object-fit:contain;background:#111;border:1px solid #48524c;margin-top:10px;image-rendering:auto;cursor:zoom-in';
  layoutPreview.onload = () => {
    if (layoutPreview.naturalWidth && layoutPreview.naturalHeight) {
      generatedLabel.textContent = `Wygenerowana wersja 4K (${layoutPreview.naturalWidth} × ${layoutPreview.naturalHeight} px)`;
    }
  };
  const originalLabel = document.createElement('div');
  originalLabel.textContent = 'Oryginał';
  originalLabel.className = 'note';
  const generatedLabel = document.createElement('div');
  generatedLabel.textContent = 'Wygenerowana wersja 4K';
  generatedLabel.className = 'note';
  const layoutProgress = document.createElement('progress');
  layoutProgress.max = 1; layoutProgress.value = 0; layoutProgress.hidden = true;
  layoutProgress.style.cssText = 'width:100%;margin-top:8px';
  const prompt = document.createElement('input');
  prompt.placeholder = 'Opcjonalny opis rozszerzenia obrazu (16:9)';
  prompt.maxLength = 2000; prompt.style.width = '100%';
  const versions4k = document.createElement('select');
  versions4k.setAttribute('aria-label', 'Wersja grafiki 4K');
  const approve4k = document.createElement('button'); approve4k.textContent = 'Zatwierdź wersję 4K'; approve4k.disabled = true;
  approve4k.onclick = () => {
    if (!selected || !versions4k.value || !versions4k.value.includes('_ai_')) return;
    updateEdit(selected.id, {hd_graphic: versions4k.value});
    approve4k.textContent = '✓ Zatwierdzona wersja HD';
    approve4k.disabled = true;
  };
  const syncApproval = () => {
    const approved = selected && current(selected).hd_graphic === versions4k.value && versions4k.value;
    approve4k.textContent = approved ? '✓ Zatwierdzona wersja 4K' : 'Zatwierdź wersję 4K';
    approve4k.disabled = !!approved || !versions4k.value.includes('_ai_');
  };
  const compare = document.createElement('div');
  compare.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px;margin-top:12px;align-items:start';
  const left = document.createElement('div'), right = document.createElement('div');
  const originalImage = $('graphicImage');
  left.append(originalLabel, originalImage, $('graphicEmpty'));
  right.append(generatedLabel, layoutPreview, versions4k, approve4k, layoutResults);
  compare.append(left,right);
  $('graphicPanel').append(prompt, layoutInfo, layoutProgress, compare);
  layoutPreview.onclick = () => { if (!layoutPreview.hidden) window.open(layoutPreview.src, '_blank', 'noopener'); };
  versions4k.onchange = () => { if (versions4k.value) {layoutPreview.src = versions4k.value;layoutPreview.hidden=false;} syncApproval(); };
  const runningLayouts = new Set();
  const setLayoutButtons = enabled => {
    element4k.disabled = widescreen4k.disabled = !enabled;
  };
  const showLayouts = async (id) => {
    try {
      const response = await fetch('/api/graphic-layout?id=' + encodeURIComponent(id), {cache:'no-store'});
      const result = await response.json();
      if (selected?.id !== id || !mode.startsWith('graphics') || !response.ok) return;
      layoutResults.replaceChildren();
      versions4k.replaceChildren();
      for (const file of result.files || []) {
        const link = document.createElement('a');
        link.href = file;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Otwórz PNG';
        link.title = file;
        const option = document.createElement('option'); option.value = file;
        option.textContent = `Wersja ${result.files.length - versions4k.options.length} · ${file.includes('_ai_') ? 'AI' : 'skalowanie geometryczne'} · ${file.includes('_wide_') ? '16:9' : 'element'}`;
        versions4k.append(option);
      }
      if (result.files?.length) {
        layoutPreview.src = result.files[0] + '?preview=' + Date.now();
        layoutPreview.hidden = false;
        versions4k.disabled = false;
        generatedLabel.textContent = 'Wygenerowana wersja 4K';
      } else {
        versions4k.disabled = true;
      }
      syncApproval();
    } catch { /* Panel can still be viewed when opened as a local HTML file. */ }
  };
  async function createLayout(kind) {
    if (!selected || !mode.startsWith('graphics')) return;
    const item = current(selected), id = item.id, image = $('graphicImage');
    if (image.hidden || !image.complete || !image.naturalWidth || runningLayouts.has(id)) return;
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
    const width = kind === 'wide' ? 3840 : Math.max(1, Math.round(sourceWidth * 4.5));
    const height = kind === 'wide' ? 2160 : Math.max(1, Math.round(sourceHeight * 4.5));
    if (width > 8192 || height > 8192 || width * height > 40000000) {
      layoutInfo.textContent = 'Za duży wynik PNG. Wybierz mniejszy obraz.'; return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = sourceWidth; canvas.height = sourceHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) { layoutInfo.textContent = 'Brak możliwości utworzenia obrazu.'; return; }
    ctx.drawImage(image, 0, 0);
    runningLayouts.add(id); setLayoutButtons(false);
    layoutProgress.hidden = false; layoutProgress.removeAttribute('value');
    layoutInfo.textContent = kind === 'wide' ? 'ComfyUI: generowanie krawędzi, następnie Real-ESRGAN…' : 'Real-ESRGAN: skalowanie AI…';
    try {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw Error('Nie udało się utworzyć PNG.');
      const response = await fetch('/api/graphic-ai?id=' + encodeURIComponent(id) + '&mode=' + kind + '&prompt=' + encodeURIComponent(kind === 'wide' ? prompt.value : ''), {
        method:'POST', headers:{'Content-Type':'image/png'}, body:blob
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Nie udało się zapisać obrazu.');
      if (selected?.id === id && mode.startsWith('graphics')) {
        layoutPreview.src = result.file + '?preview=' + Date.now();
        layoutPreview.hidden = false;
        layoutInfo.textContent = `Zapisano wynik AI: ${result.width} × ${result.height}. Oryginał zachowany.`;
        await showLayouts(id);
      }
    } catch (error) {
      if (selected?.id === id) layoutInfo.textContent = error.message || 'Uruchom lokalny serwer.';
    } finally {
      runningLayouts.delete(id);
      if (selected?.id === id && mode.startsWith('graphics')) {layoutProgress.hidden = true; layoutProgress.value = 0; setLayoutButtons(!image.hidden && image.complete);}
    }
  }
  element4k.onclick = () => createLayout('element');
  widescreen4k.onclick = () => createLayout('wide');
  setLayoutButtons(false);
  const updateProgress = () => {
    const items = d[mode].map(current);
    const done = items.filter(item => isDone(item.status)).length;
    const unchanged = items.filter(item => item.status === 'gotowe_bez_zmian').length;
    const allItems = [...new Map([...d.texts, ...d.audio, ...(d.graphics_all || d.graphics_known)].map(x => [x.id, current(x)])).values()];
    const allDone = allItems.filter(item => isDone(item.status)).length;
    $('progress').textContent = `${done} / ${items.length} gotowe · bez zmian ${unchanged} · cały projekt ${allDone} / ${allItems.length}`;
  };
  const originalRebuild = rebuild;
  rebuild = function fixedRebuild() {
    originalRebuild();
    updateProgress();
  };
  const originalOpen = open;
  open = function fixedOpen(item) {
    originalOpen(item);
    if (!mode.startsWith('graphics')) return;
    const value = current(item);
    originalLabel.textContent = 'Oryginał' + (value.width && value.height ? ` (${value.width} × ${value.height} px)` : '');
    generatedLabel.textContent = 'Wygenerowana wersja — pojawi się po zakończeniu';
    setLayoutButtons(false);
    layoutResults.replaceChildren();
    versions4k.replaceChildren(); versions4k.disabled = true;
    syncApproval();
    layoutPreview.hidden = true; layoutPreview.removeAttribute('src');
    layoutProgress.hidden = true; layoutProgress.value = 0;
    layoutInfo.textContent = runningLayouts.has(value.id) ? 'Trwa generowanie AI…' : '4K: Real-ESRGAN. 16:9: lokalny ComfyUI + Real-ESRGAN. Oryginał pozostaje bez zmian.';
    if (runningLayouts.has(value.id)) { layoutProgress.hidden=false; layoutProgress.removeAttribute('value'); }
    showLayouts(value.id);
    const image = $('graphicImage');
    const zoomButton = $('zoomGraphic');
    const empty = $('graphicEmpty');
    const sources = [value.uploaded_graphic, value.preview, `graphics_preview/${value.id}.png`].filter(Boolean);
    let index = 0;
    image.hidden = true;
    image.removeAttribute('src');
    image.style.cursor = 'zoom-in';
    const zoom = () => {
      if (image.hidden || !image.src) return;
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:24px;cursor:zoom-out';
      const enlarged = image.cloneNode();
      enlarged.hidden = false;
      enlarged.removeAttribute('id');
      enlarged.style.cssText = 'width:90vw;height:85vh;object-fit:contain;background:#111;box-shadow:0 10px 60px #000;cursor:default;margin:0;image-rendering:pixelated';
      const close = document.createElement('button');
      close.textContent = 'Zamknij ×';
      close.style.cssText = 'position:absolute;top:16px;right:16px;z-index:1';
      const dismiss = () => {
        overlay.remove();
        document.removeEventListener('keydown', onKey);
      };
      const onKey = event => { if (event.key === 'Escape') dismiss(); };
      document.addEventListener('keydown', onKey);
      close.onclick = dismiss;
      overlay.append(enlarged, close);
      overlay.onclick = event => { if (event.target === overlay) dismiss(); };
      document.body.append(overlay);
    };
    image.onclick = zoom;
    if (zoomButton) { zoomButton.onclick = zoom; zoomButton.disabled = true; }
    empty.hidden = false;
    empty.textContent = value.preview_error
      ? `Brak podglądu PNG: ${value.preview_error}. Zapis źródłowy: ${value.source || 'niedostępny'}.`
      : 'Brak podglądu PNG. Uruchom extract_graphics.py na obrazie płyty, aby wygenerować podglądy.';
    const tryNext = () => {
      if (index >= sources.length) return;
      image.onload = () => { image.hidden = false; empty.hidden = true; if (zoomButton) zoomButton.disabled = false; setLayoutButtons(!runningLayouts.has(value.id)); };
      image.onerror = () => { tryNext(); };
      image.src = sources[index++];
    };
    tryNext();
  };
  changeMode(mode);
  updateProgress();
  fetch('/api/health', {cache: 'no-store'}).then(response => response.json()).then(info => {
    const version = document.querySelector('.version');
    if (version && info.version) version.textContent = info.version;
  }).catch(() => {});
})();
