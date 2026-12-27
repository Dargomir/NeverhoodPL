(() => {
  const initialStatuses = {
    texts: new Set(['do_tlumaczenia']),
    audio: new Set(['do_odsluchania']),
    graphics_known: new Set(['priorytet', 'do_przegladu']),
    graphics_all: new Set(['priorytet', 'do_przegladu'])
  };
  const worked = item => {
    const initial = initialStatuses[mode] || new Set();
    return !initial.has(String(item.status || '')) || ['polish', 'notes', 'uploaded_graphic', 'whisper_candidate']
      .some(key => String(item[key] || '').trim() !== '');
  };
  const updateProgress = () => {
    const items = d[mode].map(current);
    const done = items.filter(item => item.status === 'gotowe').length;
    const changed = items.filter(worked).length;
    $('progress').textContent = `${changed} / ${items.length}  gotowe ${done}  zmieniono ${Object.keys(edit).length}`;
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
    const image = $('graphicImage');
    const empty = $('graphicEmpty');
    const sources = [value.uploaded_graphic, value.preview, `graphics_preview/${value.id}.png`].filter(Boolean);
    let index = 0;
    image.hidden = true;
    image.removeAttribute('src');
    empty.hidden = false;
    const tryNext = () => {
      if (index >= sources.length) return;
      image.onload = () => { image.hidden = false; empty.hidden = true; };
      image.onerror = () => { index += 1; tryNext(); };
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

