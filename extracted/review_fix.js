(() => {
  // Layout-only PNG drafts: preserve aspect ratio and original pixels, never invent borders.
  const graphicActions = $('uploadGraphic').parentNode;
  const element4k = document.createElement('button');
  const widescreen4k = document.createElement('button');
  element4k.textContent = 'Przeskaluj pod 4K';
  widescreen4k.textContent = 'Przeskaluj pod 4K 16:9';
  element4k.title = 'Wymiary oryginalnego elementu � 4,5; przezroczysto�� zachowana';
  widescreen4k.title = '3840 � 2160, proporcje zachowane, czarne wolne obszary';
  graphicActions.insertBefore(element4k, $('uploadGraphic'));
  graphicActions.insertBefore(widescreen4k, $('uploadGraphic'));
  $('uploadGraphic').textContent = 'Wgraj w�asn� grafik�';
  const layoutInfo = document.createElement('div');
  layoutInfo.className = 'note';
  layoutInfo.setAttribute('role', 'status');
  const layoutResults = document.createElement('div');
  layoutResults.className = 'row';
  const layoutPreview = document.createElement('img');
  layoutPreview.hidden = true;
  layoutPreview.alt = 'Podgl�d wygenerowanej wersji 4K';
  layoutPreview.style.cssText = 'display:block;max-width:100%;max-height:520px;object-fit:contain;background:#111;border:1px solid #48524c;margin-top:10px;image-rendering:auto;cursor:zoom-in';
  const layoutProgress = document.createElement('progress');
  layoutProgress.max = 1; layoutProgress.value = 0; layoutProgress.hidden = true;
  layoutProgress.style.cssText = 'display:block;width:100%;margin-top:8px';
  $('graphicPanel').append(layoutInfo, layoutProgress, layoutPreview, layoutResults);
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
      for (const file of result.files || []) {
        const link = document.createElement('a');
        link.href = file;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = file.includes('_wide_') ? 'PNG 4K 16:9' : 'PNG element 4K';
        link.title = file;
        layoutResults.append(link);
      }
      if (result.files?.length) {
        layoutPreview.src = result.files[0] + '?preview=' + Date.now();
        layoutPreview.hidden = false;
      }
    } catch { /* Panel can still be viewed when opened as a local HTML file. */ }
  };
  async function createLayout(kind) {
    if (!selected || !mode.startsWith('graphics')) return;
    const item = current(selected), id = item.id, image = $('graphicImage');
    if (image.hidden || !image.complete || !image.naturalWidth || runningLayouts.has(id)) return;
    const sourceWidth = Number(item.width) || image.naturalWidth;
    const sourceHeight = Number(item.height) || image.naturalHeight;
    const width = kind === 'wide' ? 3840 : Math.max(1, Math.round(sourceWidth * 4.5));
    const height = kind === 'wide' ? 2160 : Math.max(1, Math.round(sourceHeight * 4.5));
    if (width > 8192 || height > 8192 || width * height > 40000000) {
      layoutInfo.textContent = 'Za du�y wynik PNG. Wybierz mniejszy obraz.'; return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) { layoutInfo.textContent = 'Brak mo�liwo�ci utworzenia obrazu.'; return; }
    const factor = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const w = Math.round(image.naturalWidth * factor), h = Math.round(image.naturalHeight * factor);
    if (kind === 'wide') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height); }
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, Math.floor((width-w)/2), Math.floor((height-h)/2), w, h);
    runningLayouts.add(id); setLayoutButtons(false);
    layoutProgress.hidden = false; layoutProgress.removeAttribute('value');
    layoutInfo.textContent = `Zapisuj� podgl�d ${width} � ${height}`;
    try {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw Error('Nie uda�o si� utworzy� PNG.');
      const response = await fetch('/api/graphic-layout?id=' + encodeURIComponent(id) + '&mode=' + kind, {
        method:'POST', headers:{'Content-Type':'image/png'}, body:blob
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Nie uda�o si� zapisa� obrazu.');
      if (selected?.id === id && mode.startsWith('graphics')) {
        layoutPreview.src = result.file + '?preview=' + Date.now();
        layoutPreview.hidden = false;
        layoutInfo.textContent = `Zapisano ${width} � ${height}. Jest to korekta rozmiaru, nie rekonstrukcja AI. Orygina� zachowany.`;
        await showLayouts(id);
      }
    } catch (error) {
      if (selected?.id === id) layoutInfo.textContent = error.message || 'Uruchom lokalny serwer.';
    } finally {
      runningLayouts.delete(id);
      layoutProgress.hidden = true; layoutProgress.value = 0;
      if (selected?.id === id && mode.startsWith('graphics')) setLayoutButtons(!image.hidden && image.complete);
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
    $('progress').textContent = `${done} / ${items.length} gotowe  bez zmian ${unchanged}  ca�y projekt ${allDone} / ${allItems.length}`;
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
    setLayoutButtons(false);
    layoutResults.replaceChildren();
    layoutPreview.hidden = true; layoutPreview.removeAttribute('src');
    layoutProgress.hidden = true; layoutProgress.value = 0;
    layoutInfo.textContent = '4K element: �4,5. 4K 16:9: dopasowanie bez rozci�gania i czarne boki. Zapis osobnego podgl�du PNG.';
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
      close.textContent = 'Zamknij �';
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
      ? `Brak podgl�du PNG: ${value.preview_error}. Zapis �r�d�owy: ${value.source || 'niedost�pny'}.`
      : 'Brak podgl�du PNG. Uruchom extract_graphics.py na obrazie p�yty, aby wygenerowa� podgl�dy.';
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

