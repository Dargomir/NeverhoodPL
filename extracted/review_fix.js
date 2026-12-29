(() => {
  // Optional external test provider. It is intentionally opt-in and uses the
  // existing API-key field from Settings; no request is sent automatically.
  let graphicConfig={provider:'vertex',apiKey:'',model:'gemini-3.1-flash-image',projectId:'',location:'eu',serviceAccountJson:''};
  try{graphicConfig={...graphicConfig,...JSON.parse(localStorage.getItem('neverhoodpl-graphic-ai-v1')||'{}')}}catch{}
  function migrateVertexSettings(){
    if(graphicConfig.provider!=='vertex')return;
    graphicConfig.model='gemini-3.1-flash-image';
    if(!['eu','us','global'].includes(graphicConfig.location))graphicConfig.location='eu';
    try{localStorage.setItem('neverhoodpl-graphic-ai-v1',JSON.stringify(graphicConfig))}catch{}
  }
  migrateVertexSettings();
  function setupAiSettingsTabs(){
    const form=$('settingsForm'),grid=document.querySelector?.('.settings-grid');
    if(!form||!grid||$('aiSettingsTabs'))return;
    const textSave=form.querySelector?.('button[type="submit"]');if(textSave)textSave.textContent='Zapisz ustawienia AI';
    const style=document.createElement('style');style.textContent='.settings-tabs{display:flex;gap:6px;margin:0 0 14px;border-bottom:1px solid #3a423c;padding-bottom:8px}.settings-tabs .settings-tab.active{background:#4a3c2b;border-color:#c49c64;color:#f5dcba}.settings-tabs .settings-tab:disabled{opacity:.45;cursor:not-allowed}';document.head?.append(style);
    const tabs=document.createElement('div');tabs.id='aiSettingsTabs';tabs.className='settings-tabs';
    const make=(id,label,disabled=false)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;b.disabled=disabled;b.className='settings-tab';return b};
    const textTab=make('settingsTextTab','Teksty'),audioTab=make('settingsAudioTab','Audio',true),graphicsTab=make('settingsGraphicsTab','Grafiki'),videoTab=make('settingsVideoTab','Wideo');
    tabs.append(textTab,audioTab,graphicsTab,videoTab);form.insertBefore(tabs,grid);
    const graphic=document.createElement('div');graphic.id='graphicAiSettings';graphic.className='settings-grid';graphic.hidden=true;
    graphic.innerHTML='<div class="full"><label>Dostawca grafik</label><select id="graphicProvider"><option value="vertex">Google Cloud Vertex AI — Gemini 3.1 Flash Image (Nano Banana 2)</option><option value="replicate">Replicate FLUX Fill (płatny test)</option></select><small>To osobne API od tłumaczeń tekstu. Używane wyłącznie po kliknięciu testu grafiki.</small></div><div class="full"><label>Model</label><input id="graphicModel" value="gemini-3.1-flash-image" readonly></div><div class="full" id="vertexFields"><label>Google Cloud Project ID</label><input id="graphicProjectId" spellcheck="false" placeholder="np. neverhood-hd-123456"><label>Region</label><select id="graphicLocation"><option value="eu">Unia Europejska (eu)</option><option value="global">Global</option><option value="us">USA (us)</option></select><label>Service account JSON</label><textarea id="graphicServiceAccount" rows="6" spellcheck="false" placeholder="Niepotrzebne przy logowaniu gcloud ADC"></textarea><small>Przy ADC pozostaw puste. Dane wpisane tutaj są zapisywane lokalnie w przeglądarce.</small></div><div class="full" id="replicateFields" hidden><label>Token Replicate</label><input id="graphicApiKey" type="password" autocomplete="off" placeholder="Wklej token Replicate"><small>Replicate FLUX Fill wymaga własnych kredytów.</small></div><div class="full"><p id="graphicSettingsMessage" class="note"></p><button type="button" id="checkGraphicSettings">Sprawdź połączenie</button></div>';
    form.insertBefore(graphic,grid.nextSibling);
    const video=document.createElement('div');video.id='videoAiSettings';video.className='settings-grid';video.hidden=true;
    video.innerHTML='<div class="full"><p class="note">Ustawienia AI dla wideo zostaną dodane osobno. Na tym etapie nie są aktywne.</p></div>';
    form.insertBefore(video,graphic.nextSibling);
    const activate=(active)=>{for(const [b,on] of [[textTab,active==='text'],[audioTab,false],[graphicsTab,active==='graphics'],[videoTab,active==='video']])b.classList.toggle('active',on);grid.hidden=active!=='text';graphic.hidden=active!=='graphics';video.hidden=active!=='video'};
    textTab.onclick=()=>activate('text');graphicsTab.onclick=()=>activate('graphics');videoTab.onclick=()=>activate('video');activate('text');
    $('graphicApiKey').value=graphicConfig.apiKey||'';$('graphicModel').value=graphicConfig.model||'gemini-3.1-flash-image';$('graphicProjectId').value=graphicConfig.projectId||'';$('graphicLocation').value=graphicConfig.location||'eu';$('graphicServiceAccount').value=graphicConfig.serviceAccountJson||'';$('graphicProvider').value=graphicConfig.provider||'vertex';
    const syncProvider=()=>{$('vertexFields').hidden=$('graphicProvider').value!=='vertex';$('replicateFields').hidden=$('graphicProvider').value!=='replicate';$('graphicModel').value=$('graphicProvider').value==='vertex'?'gemini-3.1-flash-image':'black-forest-labs/flux-fill-pro'};syncProvider();$('graphicProvider').onchange=syncProvider;
    const saveGraphicSettings=()=>{graphicConfig={provider:$('graphicProvider').value,apiKey:$('graphicApiKey').value.trim(),model:$('graphicModel').value,projectId:$('graphicProjectId').value.trim(),location:$('graphicLocation').value.trim()||'eu',serviceAccountJson:$('graphicServiceAccount').value.trim()};localStorage.setItem('neverhoodpl-graphic-ai-v1',JSON.stringify(graphicConfig));};
    form.addEventListener('submit',()=>{saveGraphicSettings()});
    const dialog=$('settingsDialog');dialog.addEventListener('click',event=>{if(event.target===dialog){saveGraphicSettings();if(form.requestSubmit)form.requestSubmit();else dialog.close()}});
    $('checkGraphicSettings').onclick=async()=>{
      const button=$('checkGraphicSettings'),message=$('graphicSettingsMessage');button.disabled=true;message.textContent='Sprawdzam konfigurację…';
      try{
        const vertex=$('graphicProvider').value==='vertex',headers={'Content-Type':'application/json'};
        if(vertex){if(!$('graphicProjectId').value.trim())throw Error('Podaj Google Cloud Project ID.');headers['X-Vertex-Project']=$('graphicProjectId').value.trim();headers['X-Vertex-Location']=$('graphicLocation').value||'eu';}
        else{const token=$('graphicApiKey').value.trim();if(!token)throw Error('Wklej token Replicate przed sprawdzeniem.');headers['X-Replicate-Token']=token;}
        const response=await fetch(vertex?'/api/vertex-check':'/api/replicate-check',{method:'POST',headers,body:'{}'});
        let result;try{result=await response.json()}catch{throw Error('Serwer nie zwrócił JSON (HTTP '+response.status+'). Zrestartuj panel po aktualizacji.')}
        if(!response.ok||result.error)throw Error(result.error||'Błąd połączenia');
        message.textContent=vertex?(result.message||'Lokalne poświadczenia ADC działają.'):'Połączenie z Replicate działa'+(result.username?' — konto: '+result.username:'')+'.';
      }catch(error){message.textContent=error.message}finally{button.disabled=false}
    };
  }
  setupAiSettingsTabs();
  // Local AI processing of the image supplied by the panel; drafts are kept separately.
  const graphicActions = $('graphicToolbar');
  graphicActions.style.alignItems='flex-start';
  const graphicTitle=graphicActions.querySelector('strong'),graphicDetails=$('graphicDetails');
  if(graphicTitle&&graphicDetails){
    const titleGroup=document.createElement('span');titleGroup.className='graphic-title-group';
    titleGroup.style.cssText='display:inline-flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;max-width:320px';
    graphicDetails.style.whiteSpace='normal';graphicDetails.style.lineHeight='1.25';
    titleGroup.append(graphicTitle,graphicDetails);graphicActions.insertBefore(titleGroup,graphicActions.firstChild);
  }
  const versionBadge=document.querySelector('.version'); if(versionBadge) versionBadge.textContent='0.3.61';
  if($('tabQueue')?.firstChild) $('tabQueue').firstChild.textContent='Kolejka';
  const uploadGraphic = $('uploadGraphic'), graphicUpload = $('graphicUpload');
  const originalZoom = $('zoomGraphic');
  const element4k = document.createElement('button');
  const wideMethod = document.createElement('select');
  wideMethod.setAttribute('aria-label','Metoda obróbki grafiki w kolejce');
  for (const [value,label] of [['element','PC - Real-ESRGAN x4plus - 4K'],['external','API - Gemini 3.1 Flash Image - 4K 16:9'],['external_detail','API - dwuetapowy: outpainting + 4K'],['wide_texture','PC - struktura - 4K 16:9'],['wide_detail','PC - AI dwuetapowy - 4K 16:9'],['wide','PC - AI szybki - 4K 16:9']]) {
    const option=document.createElement('option'); option.value=value; option.textContent=label; wideMethod.append(option);
  }
  wideMethod.value='wide_texture';
  element4k.textContent = 'Doskaluj do 4K';
  const element4kInfo=document.createElement('small');element4kInfo.className='note';element4kInfo.textContent='PC Real-ESRGAN x4plus';
  const external4k=document.createElement('button'); external4k.type='button'; external4k.title='Rozszerzenie 16:9 przez dostawcę wybranego w Ustawieniach AI → Grafiki.';
  const external4kInfo=document.createElement('small');external4kInfo.className='note';
  const updateExternalLabel=()=>{const provider=graphicConfig.provider==='replicate'?'Replicate FLUX Fill Pro':'Google Vertex AI';external4k.textContent='Doskaluj do 4K 16:9';external4kInfo.textContent='API - '+provider};
  updateExternalLabel();
  element4k.title = 'Wymiary oryginalnego elementu × 4,5; przezroczystość zachowana';
  graphicActions.insertBefore(wideMethod, $('uploadGraphic'));
  const elementAction=document.createElement('span');elementAction.className='graphic-action-group';elementAction.append(element4k,element4kInfo);
  const externalAction=document.createElement('span');externalAction.className='graphic-action-group';externalAction.append(external4k,external4kInfo);
  elementAction.style.cssText='display:inline-flex;flex-direction:column;align-items:flex-start;gap:2px;vertical-align:top';
  externalAction.style.cssText='display:inline-flex;flex-direction:column;align-items:flex-start;gap:2px;vertical-align:top';
  graphicActions.insertBefore(elementAction, $('uploadGraphic'));
  graphicActions.insertBefore(externalAction, $('uploadGraphic'));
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
  const prompt = document.createElement('textarea');
  prompt.rows=4;
  prompt.setAttribute('aria-label','Prompt rozszerzenia obrazu 16:9');
  const defaultGraphicPrompt='Extend the image horizontally to 16:9 by outpainting only the masked side areas. Preserve the existing composition and all unmasked pixels. Continue the adjacent handcrafted clay surface, texture, color, lighting, shadows, perspective and edges seamlessly. Match the original stop-motion material and detail. Do not duplicate objects or introduce new buttons, screens, characters, text, patterns or decorative elements. Keep plain clay surfaces plain and existing dark areas dark. No visible seams.';
  const promptStorageKey='neverhoodpl-graphic-prompt-v1';
  let rememberedPrompt=defaultGraphicPrompt;
  try{rememberedPrompt=localStorage.getItem(promptStorageKey)?.trim()||defaultGraphicPrompt}catch{}
  prompt.placeholder = 'Opis rozszerzenia obrazu (16:9) — zapamiętywany automatycznie';
  prompt.maxLength = 2000; prompt.style.width = '100%';
  const queueLabel = document.createElement('label');
  queueLabel.className='graphic-queue-check'; queueLabel.id='graphicQueueLabel';
  const queueCheck = document.createElement('input'); queueCheck.type = 'checkbox';
  const queueText = document.createElement('span'); queueText.textContent = ' Dodaj do kolejki';
  queueLabel.append(queueCheck, queueText);
  const queueStart = document.createElement('button'); queueStart.type = 'button'; queueStart.id='queueStart'; queueStart.textContent = 'Uruchom kolejkę';
  const runNow = document.createElement('button'); runNow.type='button'; runNow.id='runGraphicNow'; runNow.textContent='Wykonuj od razu'; runNow.setAttribute('aria-pressed','false');
  const queueStop = document.createElement('button');queueStop.type='button';queueStop.className='queue-stop';queueStop.textContent='Zatrzymaj po bieżącym';queueStop.hidden=true;
  const queueInfo = document.createElement('span'); queueInfo.className = 'note'; queueInfo.setAttribute('role','status');
  graphicActions.insertBefore(queueLabel,$('uploadGraphic'));
  graphicActions.insertBefore(runNow,$('uploadGraphic'));
  const graphicControlRow=document.createElement('div');graphicControlRow.className='graphic-control-row';
  graphicControlRow.style.cssText='display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px;margin:10px 0 8px;width:100%';
  graphicControlRow.append(wideMethod,elementAction,externalAction,queueLabel,runNow);
  $('queueHeader').append(queueStart,queueStop,queueInfo);
  const versions4k = document.createElement('select');
  versions4k.setAttribute('aria-label', 'Wersja grafiki 4K');
  versions4k.hidden=true;
  const versionMenu=document.createElement('details');versionMenu.className='graphic-version-menu';
  const versionSummary=document.createElement('summary');versionSummary.textContent='Brak wersji';
  const versionList=document.createElement('div');versionList.className='graphic-version-list';
  versionMenu.append(versionSummary,versionList);
  const retry4k=document.createElement('button');retry4k.textContent='↻ Generuj ponownie';retry4k.disabled=true;
  const resultActions=document.createElement('div');resultActions.className='graphic-version-actions';
  const versionNotice=document.createElement('div');versionNotice.className='note graphic-version-notice';versionNotice.setAttribute('role','status');
  const approve4k = document.createElement('button'); approve4k.textContent = 'Zatwierdź wersję 4K'; approve4k.className='primary';approve4k.disabled = true;
  approve4k.onclick = () => {
    if (!selected || !versions4k.value) return;
    updateEdit(selected.id, {hd_graphic: versions4k.value,status:'gotowe',no_change:'false',no_change_previous:null,approval_state:'approved'});
    $('status').value='gotowe';refreshAI();
    approve4k.textContent = '✓ Zatwierdzona wersja 4K';
    approve4k.disabled = true;approve4k.className='primary is-done';
    syncItemApproval();updateVersionMenu();
    rebuild();
  };
  const syncApproval = () => {
    const approved = selected && current(selected).status==='gotowe' && current(selected).hd_graphic === versions4k.value && versions4k.value;
    approve4k.textContent = approved ? '✓ Zatwierdzona wersja 4K' : 'Zatwierdź wersję 4K';
    approve4k.disabled = !!approved || !versions4k.value;approve4k.className='primary'+(approved?' is-done':'');syncItemApproval();
    syncRetry();
  };
  const compare = document.createElement('div');
  compare.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px;margin-top:12px;align-items:start';
  const left = document.createElement('div'), right = document.createElement('div');
  const originalImage = $('graphicImage');
  const resultZoom = document.createElement('button');
  resultZoom.type = 'button'; resultZoom.textContent = '🔍 Powiększ wynik'; resultZoom.disabled = true;
  const originalHead=document.createElement('div');originalHead.className='graphic-preview-head';
  const resultHead=document.createElement('div');resultHead.className='graphic-preview-head';
  originalHead.append(originalLabel,originalZoom);
  resultHead.append(generatedLabel,resultZoom);
  resultActions.append(versions4k,versionMenu,retry4k,approve4k,uploadGraphic,graphicUpload);
  left.append(originalHead, originalImage, $('graphicEmpty'));
  right.append(resultHead, layoutPreview, resultActions, versionNotice, layoutResults);
  compare.append(left,right);
  const categoryPreview=document.createElement('section');categoryPreview.id='categoryPreview';categoryPreview.hidden=true;
  categoryPreview.style.cssText='margin-top:14px;padding:12px;border:1px solid var(--edge);border-radius:8px;background:#202521';
  $('graphicPanel').append(prompt, layoutInfo, layoutProgress, compare, categoryPreview);
  $('graphicPanel').insertBefore(graphicControlRow,prompt);
  const singleTextFlag=document.createElement('div');singleTextFlag.style.cssText='margin:10px 0';singleTextFlag.hidden=true;
  $('graphicPanel').insertBefore(singleTextFlag,compare);
  const categorySelection=new Set(), selectedCategoryKeys=new Set(), categoryChecks=new Map();
  function graphicTextCheckbox(entry){
    const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;cursor:pointer';
    const check=document.createElement('input');check.type='checkbox';check.checked=current(entry).graphic_needs_translation===true;
    check.setAttribute('aria-label','Zawiera tekst – do tłumaczenia: '+entry.id);
    check.onchange=()=>{updateEdit(entry.id,{graphic_needs_translation:check.checked});rebuild();};
    label.append(check,document.createTextNode('Zawiera tekst – do tłumaczenia'));return label;
  }
  let categoryView=null, categoryMaster=null, categoryNotice='';
  function categoryItems(key){return graphicsItems().filter(item=>resolutionKey(item)===key);}
  function selectCategories(keys,checked){
    const wasOpen=!!categoryView;
    for(const key of keys){
      if(checked)selectedCategoryKeys.add(key);else selectedCategoryKeys.delete(key);
      for(const item of categoryItems(key)){if(checked)categorySelection.add(item.id);else categorySelection.delete(item.id);}
    }
    if(!wasOpen)prompt.value=rememberedPrompt;
    categoryView={bulk:true};categoryNotice='';showCategoryPreview();
  }
  function syncCategoryChecks(){
    for(const [key,check] of categoryChecks){
      if(check.disabled)continue;
      const items=categoryItems(key).filter(item=>!isDone(current(item).status));
      const count=items.filter(item=>categorySelection.has(item.id)).length;
      check.checked=items.length>0&&count===items.length;check.indeterminate=count>0&&count<items.length;
    }
    if(categoryMaster){
      const items=graphicsItems().filter(item=>!isDone(current(item).status));
      const count=items.filter(item=>categorySelection.has(item.id)).length;
      categoryMaster.checked=items.length>0&&count===items.length;categoryMaster.indeterminate=count>0&&count<items.length;
    }
  }
  function showCategoryPreview(key){
    if(key!==undefined){if(!categoryView)prompt.value=rememberedPrompt;categoryView={key};categoryNotice='';}
    if(!categoryView||mode!=='graphics_all')return;
    const entries=categoryView.bulk?graphicsItems().filter(item=>selectedCategoryKeys.has(resolutionKey(item))):categoryItems(categoryView.key);
    selected=null;
    singleTextFlag.hidden=true;
    for(const row of $('list').querySelectorAll?.('button.active')||[])row.classList.remove('active');
    $('title').textContent=categoryView.bulk?'Zaznaczone kategorie':'Kategoria '+categoryView.key.replace('x',' × ');
    $('meta').textContent='';$('status').disabled=true;$('notes').disabled=true;$('notes').value='';
    $('graphicDetails').textContent='Podgląd zbiorczy';$('graphicPanel').hidden=false;
    compare.hidden=true;prompt.hidden=false;layoutInfo.hidden=true;layoutProgress.hidden=true;
    categoryPreview.replaceChildren();categoryPreview.hidden=false;
    const head=document.createElement('div');head.style.cssText='display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px';
    const title=document.createElement('strong');
    const all=document.createElement('input');all.type='checkbox';all.setAttribute('aria-label','Zaznacz wszystkie grafiki');
    const allLabel=document.createElement('label');allLabel.append(all,document.createTextNode(' Zaznacz wszystkie grafiki'));
    const send=document.createElement('button');send.type='button';send.className='primary';send.textContent='Dodaj zaznaczone do kolejki';
    const state=document.createElement('span');state.className='note';state.textContent=categoryNotice;
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;align-items:start';
    const cards=[];
    const eligible=entry=>{const item=current(entry);return !isDone(item.status)&&!runningLayouts.has(item.id);};
    const refreshSelection=()=>{
      const available=entries.filter(eligible),count=available.filter(item=>categorySelection.has(item.id)).length;
      if(!categoryView.bulk){if(count)selectedCategoryKeys.add(categoryView.key);else selectedCategoryKeys.delete(categoryView.key);}
      const complete=entries.filter(item=>isDone(current(item).status)).length;
      title.textContent='Grafiki: '+entries.length+' · zaznaczone do kolejki: '+count+(complete?' · gotowe: '+complete:'');
      all.checked=available.length>0&&count===available.length;all.indeterminate=count>0&&count<available.length;
      all.disabled=!available.length;send.disabled=!count;syncCategoryChecks();
    };
    for(const entry of entries){
      const item=current(entry),card=document.createElement('div');card.style.cssText='padding:8px;border:1px solid var(--edge);border-radius:6px;background:#171b18;min-width:0';
      const check=document.createElement('input');check.type='checkbox';check.checked=isDone(item.status)||categorySelection.has(item.id);check.disabled=!eligible(entry);check.setAttribute('aria-label','Zaznacz '+item.id);
      check.onchange=()=>{check.checked?categorySelection.add(item.id):categorySelection.delete(item.id);refreshSelection();};
      const label=document.createElement('div');label.className='note';label.textContent=item.id;
      const img=document.createElement('img');img.alt=item.id;img.style.cssText='display:block;width:100%;height:130px;object-fit:contain;background:#050505;margin-top:6px;cursor:pointer';
      img.loading='lazy';img.decoding='async';img.src=item.uploaded_graphic||item.preview||'graphics_preview/'+item.id+'.png';img.onclick=()=>open(entry);
      if(isDone(item.status)){card.style.borderColor='#76be8f';label.textContent+=' · Gotowe';}
      card.append(check,label,img,graphicTextCheckbox(entry));grid.append(card);cards.push({check,entry});
    }
    all.onchange=()=>{for(const {check,entry} of cards){if(check.disabled)continue;check.checked=all.checked;all.checked?categorySelection.add(entry.id):categorySelection.delete(entry.id);}refreshSelection();};
    send.onclick=()=>{
      const jobs=entries.filter(entry=>eligible(entry)&&categorySelection.has(entry.id));
      let added=0,existing=0;const now=Date.now();
      for(const entry of jobs){const item=current(entry);if(item.hd_queue===true){existing++;continue;}
        edit[item.id]={...edit[item.id],hd_queue:true,hd_queue_state:'queued',hd_queue_method:wideMethod.value,hd_queue_order:now+added,hd_queue_error:'',hd_queue_prompt:prompt.value};added++;
      }
      if(added)saveProgress();categoryNotice='Dodano do kolejki: '+added+(existing?' · już w kolejce: '+existing:'');rebuild();
    };
    head.append(title,allLabel,send,state);categoryPreview.append(head,grid);
    refreshSelection();syncQueue();refreshAI();
  }
  let dismissZoom = null;
  function showZoom(image, name, event) {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    if (image.hidden || !image.complete || !image.naturalWidth) return;
    const source = image.currentSrc || image.src;
    if (!source) return;
    if (dismissZoom) dismissZoom();
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.94);display:flex;flex-direction:column;padding:16px;gap:12px';
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;align-items:center;gap:12px;flex-wrap:wrap';
    const caption = document.createElement('span'); caption.textContent = `${name} — ${selected?.id || ''} (${image.naturalWidth} × ${image.naturalHeight} px)`;
    const actual = document.createElement('button'); actual.type = 'button'; actual.textContent = '100% / Dopasuj';
    const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Zamknij ×';
    const viewport = document.createElement('div'); viewport.style.cssText = 'flex:1;min-height:0;overflow:auto;display:flex';
    const enlarged = document.createElement('img'); enlarged.src = source;
    let fitted = true;
    const resize = () => {
      const ratio=Math.min(viewport.clientWidth/image.naturalWidth,viewport.clientHeight/image.naturalHeight);
      enlarged.style.cssText='max-width:none;max-height:none;display:block;margin:auto;flex:none;object-fit:contain';
      enlarged.style.width=fitted&&ratio>0?Math.floor(image.naturalWidth*ratio)+'px':image.naturalWidth+'px';
      enlarged.style.height=fitted&&ratio>0?Math.floor(image.naturalHeight*ratio)+'px':image.naturalHeight+'px';
    };
    actual.onclick = () => { fitted = !fitted; resize(); };
    const onKey = event => { if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();dismissZoom?.();} };
    dismissZoom = () => {overlay.remove();document.removeEventListener('keydown', onKey, true);window.removeEventListener?.('resize',resize);dismissZoom = null;};
    close.onclick = () => dismissZoom?.();
    overlay.onclick = event => {
      if(event.target===enlarged || event.target===actual || event.target===close) return;
      dismissZoom?.();
    };
    document.addEventListener('keydown',onKey,true);
    bar.append(caption,actual,close); viewport.append(enlarged); overlay.append(bar,viewport); document.body.append(overlay);
    resize();window.addEventListener?.('resize',resize);
  }
  layoutPreview.onclick = event => showZoom(layoutPreview, 'Wynik 4K', event);
  resultZoom.onclick = event => showZoom(layoutPreview, 'Wynik 4K', event);
  layoutPreview.addEventListener('load', () => {resultZoom.disabled = layoutPreview.hidden || !layoutPreview.naturalWidth;});
  layoutPreview.addEventListener('error', () => {resultZoom.disabled = true;});
  versions4k.onchange = () => { if (versions4k.value) {resultZoom.disabled=true;layoutPreview.src = versions4k.value;layoutPreview.hidden=false;} syncApproval(); updateVersionMenu(); };
  const runningLayouts = new Set();
  let sourceUsable=false;
  let queueRunning = false, queueActive = null, queueMessage = '', stopRequested=false;
  const queueStages=new Map(),queueRows=new Map(),queueSelected=new Set();
  const graphicsItems = () => d.graphics_all||[];
  const wideKind=value=>value==='wide'?'wide':value==='wide_detail'?'wide_detail':value==='external_detail'?'external_detail':'wide_texture';
  const pendingQueue = () => graphicsItems().filter(x => current(x).hd_queue === true).sort((a,b)=>(current(a).hd_queue_order||0)-(current(b).hd_queue_order||0));
  const queueJobs=()=>graphicsItems().filter(x=>{const v=current(x);if(isDone(v.status))return false;return v.hd_queue||['running','error','queued'].includes(v.hd_queue_state)||runningLayouts.has(v.id)&&v.hd_queue_method;});
  const jobState=item=>runningLayouts.has(item.id)?'running':item.hd_queue?(item.hd_queue_state==='error'?'error':'queued'):item.hd_queue_state==='done'?'done':['error','running'].includes(item.hd_queue_state)?'error':'queued';
  const methodLabel=value=>({wide_texture:'Struktura',wide_detail:'AI dwuetapowy',wide:'AI szybki',element:'4K element',external:'API 16:9',external_detail:'API dwuetapowy'})[value]||'Struktura';
  function syncRetry(){
    const queuedRetry=mode==='graphics_queue'&&queueRunning&&selected&&selected.id!==queueActive&&!runningLayouts.has(selected.id);
    retry4k.disabled=!versions4k.value||(!queuedRetry&&(!sourceUsable||queueRunning||runningLayouts.size>0));
    retry4k.textContent=queuedRetry?'↻ Dodaj ponownie do kolejki':'↻ Generuj ponownie';
  }
  function enqueue(item,kind){
    if(!item||runningLayouts.has(item.id))return;
    updateEdit(item.id,{hd_queue:true,hd_queue_state:'queued',hd_queue_method:kind,hd_queue_order:Date.now(),hd_queue_error:'',hd_queue_prompt:prompt.value});
    rebuild();
  }
  function syncQueue() {
    const item = selected && mode.startsWith('graphics') ? current(selected) : null;
    const bulkView=mode==='graphics_all'&&!!categoryView;
    queueLabel.hidden=bulkView;runNow.hidden=bulkView;
    queueCheck.checked = !!item?.hd_queue;
    queueCheck.disabled = !item || queueActive === item.id;
    wideMethod.disabled = !bulkView&&(!item || queueActive === item.id || runningLayouts.has(item.id));
    if(bulkView)element4k.disabled=external4k.disabled=false;
    queueStart.disabled = queueRunning || runningLayouts.size > 0 || !pendingQueue().length;
    const waiting=pendingQueue().filter(x=>x.id!==queueActive).length;$('tabQueueCount').textContent=waiting+' w kolejce';
    queueStart.textContent = queueRunning ? `Kolejka pracuje (${waiting})` : `Uruchom kolejkę (${waiting})`;
    runNow.disabled = !item || queueRunning || runningLayouts.size>0 || !sourceUsable;
    runNow.style.outline=executeImmediately?'2px solid var(--accent)':'';
    runNow.title=executeImmediately?'Włączone: kliknięcie skalowania uruchamia pracę od razu.':'Wyłączone: kliknięcie skalowania tylko wybiera metodę do kolejki.';
    if (mode==='graphics_queue') {
      element4k.textContent='Wybierz PC - 4K';
      external4k.textContent='Wybierz API - 4K 16:9';
      const method=item?.hd_queue_method||wideMethod.value;
      element4k.classList.toggle('selected-method',method==='element');
      external4k.classList.toggle('selected-method',method==='external');
      element4k.style.outline=method==='element'?'2px solid var(--accent)':'';
      external4k.style.outline=method==='external'?'2px solid var(--accent)':'';
    } else {
      element4k.textContent='Doskaluj do 4K';
      element4k.classList.toggle('selected-method',wideMethod.value==='element');
      external4k.classList.toggle('selected-method',wideMethod.value==='external');
      element4k.style.outline=wideMethod.value==='element'?'2px solid var(--accent)':'';
      external4k.style.outline=wideMethod.value==='external'?'2px solid var(--accent)':'';
      updateExternalLabel();
    }
    queueStop.hidden=!queueRunning;queueStop.disabled=stopRequested;
    queueInfo.textContent = queueMessage;
    syncRetry();
  }
  queueStop.onclick=()=>{stopRequested=true;queueMessage='Kolejka zatrzyma się po bieżącym zadaniu.';syncQueue();};
  queueCheck.onchange = () => {
    if (!selected || !mode.startsWith('graphics') || queueActive === selected.id) return;
    if(queueCheck.checked){enqueue(current(selected),wideMethod.value);return;}
    updateEdit(selected.id, {hd_queue:false, hd_queue_state:current(selected).hd_queue_last_file?'done':'', hd_queue_error:''});
    rebuild(); syncQueue();
  };
  document.addEventListener('keydown',event=>{
    if(event.key.toLowerCase()!=='q'||event.ctrlKey||event.altKey||event.metaKey)return;
    const tag=event.target?.tagName?.toLowerCase();if(['input','textarea','select','button'].includes(tag))return;
    if(!selected||!mode.startsWith('graphics')||queueCheck.disabled)return;
    event.preventDefault();queueCheck.checked=!queueCheck.checked;queueCheck.onchange();
  });
  let executeImmediately=false;
  runNow.onclick = () => {
    executeImmediately=!executeImmediately;runNow.setAttribute('aria-pressed',String(executeImmediately));
    runNow.classList.toggle('active',executeImmediately);syncQueue();
  };
  wideMethod.onchange = () => {
    if(mode==='graphics_all'&&categoryView){syncQueue();return;}
    if (selected && mode.startsWith('graphics') && queueActive !== selected.id && !runningLayouts.has(selected.id)) {
      updateEdit(selected.id,{hd_queue_method:wideMethod.value,hd_method_preference:wideMethod.value}); rebuild();
    }
  };
  const selectQueueMethod=kind=>{
    if(mode!=='graphics_queue'||!selected||queueActive===selected.id||runningLayouts.has(selected.id))return false;
    updateEdit(selected.id,{hd_queue:true,hd_queue_state:'queued',hd_queue_method:kind,hd_queue_order:current(selected).hd_queue_order||Date.now(),hd_queue_error:''});
    rebuild();syncQueue();return true;
  };
  const rememberGraphicPrompt=()=>{
    if(mode==='graphics_all'&&categoryView){rememberedPrompt=prompt.value.trim()||defaultGraphicPrompt;try{localStorage.setItem(promptStorageKey,rememberedPrompt)}catch{}return;}
    if (!selected || !mode.startsWith('graphics') || queueActive===selected.id) return;
    rememberedPrompt=prompt.value.trim()||defaultGraphicPrompt;
    try{localStorage.setItem(promptStorageKey,rememberedPrompt)}catch{}
    updateEdit(selected.id,{hd_queue_prompt:rememberedPrompt});
  };
  prompt.addEventListener('input',rememberGraphicPrompt);
  prompt.addEventListener('change',rememberGraphicPrompt);
  function loadQueueImage(item) {
    const paths = [item.uploaded_graphic,item.preview,`graphics_preview/${item.id}.png`].filter(Boolean);
    return new Promise((resolve,reject) => {
      const img = document.createElement('img'); let index = 0;
      img.onload = () => resolve(img);
      img.onerror = () => { if(index < paths.length) img.src = paths[index++]; else reject(Error('Brak podglądu obrazu.')); };
      img.src = paths[index++];
    });
  }
  async function submitGraphic(kind,id,image,description) {
    const canvas = document.createElement('canvas'); canvas.width=image.naturalWidth; canvas.height=image.naturalHeight;
    const ctx = canvas.getContext('2d'); if (!ctx) throw Error('Brak możliwości utworzenia obrazu.');
    ctx.drawImage(image,0,0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
    if (!blob) throw Error('Nie udało się utworzyć PNG.');
    let active=true;
    const poll=async()=>{
      try {
        const response=await fetch('/api/graphic-progress?id='+encodeURIComponent(id),{cache:'no-store'});
        const data=await response.json();
        if(active && response.ok && data.stage) {
          queueStages.set(id,data.stage);refreshQueueRow(id);
          if(selected?.id===id && mode.startsWith('graphics')) {
            layoutInfo.textContent=data.stage; layoutProgress.hidden=false; layoutProgress.removeAttribute('value');
          }
        }
      } catch {}
    };
    const timer=setInterval(poll,1500);
    try {
      const response = await fetch('/api/graphic-ai?id='+encodeURIComponent(id)+'&mode='+kind+'&prompt='+encodeURIComponent(description||''),{method:'POST',headers:{'Content-Type':'image/png'},body:blob});
      const result = await response.json(); if (!response.ok) throw Error(result.error||'Nie udało się zapisać obrazu.');
      return result;
    } finally {active=false;clearInterval(timer);}
  }
  async function submitExternalGraphic(id,image,description) {
    graphicConfig={...graphicConfig,...JSON.parse(localStorage.getItem('neverhoodpl-graphic-ai-v1')||'{}')};
    migrateVertexSettings(); updateExternalLabel();
    const vertex=graphicConfig.provider==='vertex';
    if(vertex&&!graphicConfig.projectId)throw Error('Podaj Google Cloud Project ID w ustawieniach Grafik.');
    if(!vertex&&!graphicConfig.apiKey)throw Error('W ustawieniach Grafik zapisz token Replicate.');
    const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Nie można odczytać obrazu.');ctx.drawImage(image,0,0);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Nie można przygotować PNG.');
    const endpoint=vertex?'/api/graphic-vertex':'/api/graphic-external';
    const headers={'Content-Type':'image/png'};
    if(vertex){headers['X-Vertex-Project']=graphicConfig.projectId;headers['X-Vertex-Location']=graphicConfig.location||'eu';}
    else headers['X-Replicate-Token']=graphicConfig.apiKey;
    const response=await fetch(endpoint+'?id='+encodeURIComponent(id)+'&prompt='+encodeURIComponent(description||''),{method:'POST',headers,body:blob});
    let result;try{result=await response.json()}catch{throw Error('Serwer nie zwrócił JSON (HTTP '+response.status+').');}
    if(!response.ok||result.error||!result.file)throw Error(result.error||'Nie udało się wykonać zadania przez API.');
    return result;
  }
  queueStart.onclick = async () => {
    if (queueRunning || runningLayouts.size) return;
    if(!pendingQueue().length)return;
    if(mode!=='graphics_queue')changeMode('graphics_queue');
    queueRunning=true;stopRequested=false;setLayoutButtons(false);let finished=0;
    try {
      while(!stopRequested&&pendingQueue().length) {
        const item=current(pendingQueue()[0]);
        queueActive=item.id; runningLayouts.add(item.id);queueStages.set(item.id,'Wczytywanie oryginału');queueMessage=`Przetwarzanie: ${item.id}`;
        updateEdit(item.id,{hd_queue_state:'running',hd_queue_error:''}); rebuild(); syncQueue();
        try {
          const image=await loadQueueImage(item);
          const result=['external','external_detail'].includes(item.hd_queue_method)
            ? await submitExternalGraphic(item.id,image,item.hd_queue_prompt||rememberedPrompt)
            : await submitGraphic(item.hd_queue_method==='element'?'element':wideKind(item.hd_queue_method),item.id,image,item.hd_queue_prompt||rememberedPrompt);
          updateEdit(item.id,{hd_queue:false,hd_queue_state:'done',hd_queue_last_file:result.file,hd_queue_error:''}); finished++;
          if (selected?.id===item.id && mode.startsWith('graphics')) {layoutInfo.textContent=`Kolejka: zapisano ${result.width} × ${result.height} px.`; await showLayouts(item.id,result.file);}
        } catch(error) {
          updateEdit(item.id,{hd_queue:true,hd_queue_state:'error',hd_queue_error:error.message}); queueMessage=`Zatrzymano na ${item.id}: ${error.message}`; break;
        } finally { runningLayouts.delete(item.id);queueStages.delete(item.id); queueActive=null; if(selected?.id===item.id){layoutProgress.hidden=true;layoutProgress.value=0;} rebuild(); syncQueue(); }
      }
      if (!queueMessage.startsWith('Zatrzymano')) queueMessage=stopRequested?`Zatrzymano. Zakończono: ${finished}; oczekuje: ${pendingQueue().length}.`:`Kolejka zakończona: ${finished}.`;
    } finally { queueRunning=false; queueActive=null;stopRequested=false;syncQueue(); if(mode.startsWith('graphics')) setLayoutButtons(!originalImage.hidden && originalImage.complete); }
  };
  const setLayoutButtons = enabled => {
    sourceUsable=!!enabled;
    element4k.disabled = external4k.disabled = !(mode==='graphics_all'&&categoryView||enabled && !queueRunning && runningLayouts.size===0);
    syncRetry();
  };
  const kindOfVersion = file => file.includes('_wide_ai_texture_')?'wide_texture':file.includes('_wide_ai_detail_')?'wide_detail':file.includes('_wide_')?'wide':'element';
  const labelOfVersion = (file,index,total) => `Wersja ${total-index} · ${file.includes('_wide_ai_vertex_')?'Vertex AI · 16:9':file.includes('_wide_ai_replicate_')?'Replicate · 16:9':(file.includes('_ai_')?'AI':'własna / ręczna')+' · '+(kindOfVersion(file)==='wide_texture'?'16:9 struktura':kindOfVersion(file)==='wide_detail'?'16:9 dwuetapowy':kindOfVersion(file)==='wide'?'16:9 szybki':'element')}`;
  function versionFeedback(message,error=false){versionNotice.textContent=message;versionNotice.className='note graphic-version-notice'+(error?' error':'');}
  function updateVersionMenu() {
    versionList.replaceChildren();
    const options=Array.from(versions4k.options), active=versions4k.value;
    versionSummary.textContent=options.find(o=>o.value===active)?.textContent || 'Brak wersji';
    for (const option of options) {
      const row=document.createElement('div');row.className='graphic-version-row';
      const choose=document.createElement('button');choose.type='button';choose.textContent=(selected&&current(selected).hd_graphic===option.value?'✓ ':'')+option.textContent;
      if(option.value===active)choose.className='active';
      choose.onclick=()=>{versions4k.value=option.value;versions4k.onchange();versionMenu.open=false;};
      const discard=document.createElement('button');discard.type='button';discard.className='discard-version';discard.textContent='×';
      discard.title='Usuń tę wersję';discard.setAttribute('aria-label','Usuń '+option.textContent);
      discard.onclick=async event=>{
        event.preventDefault?.();event.stopPropagation(); if(!selected)return;
        const id=selected.id,file=option.value;
        discard.disabled=true;
        versionFeedback('Usuwanie wersji…');
        try {
          const response=await fetch('/api/graphic-discard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,file})});
          let data;try{data=await response.json();}catch{throw Error('Serwer nie obsługuje usuwania wersji. Zamknij wszystkie poprzednie instancje i uruchom start_review.bat.');}if(response.status===404)throw Error('Nieznany endpoint: prawdopodobnie działa starsza instancja. Zamknij wszystkie okna serwera Neverhood PL i uruchom start_review.bat.');if(!response.ok||data.ok!==true)throw Error(data.error||'Nie udało się usunąć wersji.');
          if(current({id}).hd_graphic===file){const old=current({id});updateEdit(id,{hd_graphic:'',approval_state:'reopened',...(old.status==='gotowe'?{status:'do_przegladu',no_change:'false'}:{})});if(selected?.id===id){$('status').value=current(selected).status;refreshAI();}}
          if(selected?.id===id && mode.startsWith('graphics')){
            const remaining=Array.isArray(data.files)?data.files:Array.from(versions4k.options).map(o=>o.value).filter(f=>f!==file);
            renderLayouts(id,remaining,versions4k.value===file?'':versions4k.value);
            if(current(selected).hd_queue_last_file===file)updateEdit(id,{hd_queue_last_file:remaining.find(f=>f.includes('_wide_'))||''});
            if(remaining && !remaining.some(f=>f.includes('_wide_')) && current(selected).hd_queue_state==='done') {updateEdit(id,{hd_queue_state:''});}
            rebuild();
            versionFeedback(data.moved===false?'Wersja ukryta (plik był używany).':'Wersja usunięta z listy.');
          }
        } catch(error) {if(selected?.id===id){versionMenu.open=false;versionFeedback(error.message,true);}discard.disabled=false;}
      };
      row.append(choose,discard);versionList.append(row);
    }
    if(!options.length)versionMenu.open=false;
  }
  function renderLayouts(id,files,preferred=''){
      if (selected?.id !== id || !mode.startsWith('graphics')) return;
      layoutResults.replaceChildren();
      versions4k.replaceChildren();
      for (const file of files) {
        const option = document.createElement('option'); option.value = file;
        option.textContent = labelOfVersion(file,versions4k.options.length,files.length);
        versions4k.append(option);
      }
      if (files.length) {
        const approved=current(selected).hd_graphic;
        const chosen=files.includes(preferred)?preferred:files.includes(approved)?approved:files[0];
        versions4k.value=chosen;
        resultZoom.disabled = true;
        layoutPreview.src = chosen + '?preview=' + Date.now();
        layoutPreview.hidden = false;
        versions4k.disabled = false;
        generatedLabel.textContent = 'Wygenerowana wersja 4K';
      } else {
        versions4k.disabled = true;versions4k.value='';layoutPreview.hidden=true;layoutPreview.removeAttribute('src');resultZoom.disabled=true;
        generatedLabel.textContent='Brak wygenerowanej wersji';
      }
      syncApproval();
      updateVersionMenu();
      return files;
  }
  const showLayouts = async (id,preferred='') => {
    try {
      const response = await fetch('/api/graphic-layout?id=' + encodeURIComponent(id), {cache:'no-store'});
      const result = await response.json();
      if (!response.ok)throw Error(result.error||'Nie udało się pobrać wersji.');
      return renderLayouts(id,result.files||[],preferred);
    } catch { /* Panel can still be viewed when opened as a local HTML file. */ }
  };
  async function createLayout(kind) {
    if (!selected || !mode.startsWith('graphics')) return;
    const item = current(selected), id = item.id, image = $('graphicImage');
    if (image.hidden || !image.complete || !image.naturalWidth || runningLayouts.size || queueRunning) return;
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
    const width = kind !== 'element' ? 3840 : Math.max(1, Math.round(sourceWidth * 4.5));
    const height = kind !== 'element' ? 2160 : Math.max(1, Math.round(sourceHeight * 4.5));
    if (width > 8192 || height > 8192 || width * height > 40000000) {
      layoutInfo.textContent = 'Za duży wynik PNG. Wybierz mniejszy obraz.'; return;
    }
    runningLayouts.add(id);if(kind!=='element'){updateEdit(id,{hd_queue_method:kind,hd_queue_state:'running',hd_queue_error:''});queueStages.set(id,'Przygotowanie');rebuild();}setLayoutButtons(false);
    syncQueue();
    layoutProgress.hidden = false; layoutProgress.removeAttribute('value');
    layoutInfo.textContent = kind==='wide_texture'?'Struktura: przygotowanie tekstury bez ComfyUI…':kind === 'wide_detail' ? 'Dwuetapowy: przygotowanie kompozycji panoramicznej...' : kind === 'wide' ? 'ComfyUI: generowanie krawędzi, następnie Real-ESRGAN…' : 'Real-ESRGAN: skalowanie AI…';
    try {
      const result = await submitGraphic(kind,id,image,kind!=='element'?(prompt.value.trim()||rememberedPrompt):'');
      if (kind!=='element'||mode==='graphics_queue') {updateEdit(id,{hd_queue:false,hd_queue_state:'done',hd_queue_method:kind,hd_queue_last_file:result.file}); rebuild();}
      if (selected?.id === id && mode.startsWith('graphics')) {
        layoutPreview.src = result.file + '?preview=' + Date.now();
        layoutPreview.hidden = false;
        layoutInfo.textContent = `Zapisano wynik AI: ${result.width} × ${result.height}. Oryginał zachowany.`;
        await showLayouts(id,result.file);
      }
    } catch (error) {
      if(kind!=='element'){updateEdit(id,{hd_queue_state:'error',hd_queue_error:error.message});rebuild();}
      if (selected?.id === id) layoutInfo.textContent = error.message || 'Uruchom lokalny serwer.';
    } finally {
      runningLayouts.delete(id);queueStages.delete(id);rebuild();
      syncQueue();
      if (mode.startsWith('graphics')) {if(selected?.id===id){layoutProgress.hidden = true; layoutProgress.value = 0;} setLayoutButtons(!image.hidden && image.complete);}
    }
  }
  element4k.onclick = () => {
    if(mode==='graphics_all'&&categoryView){wideMethod.value='element';syncQueue();return;}
    if(mode==='graphics_queue'){selectQueueMethod('element');return;}
    if(executeImmediately){createLayout('element');return;}
    wideMethod.value='element';syncQueue();
  };
  const externalMessages=new Map();
  external4k.onclick = async () => {
    if(mode==='graphics_all'&&categoryView){wideMethod.value='external';syncQueue();return;}
    if(mode==='graphics_queue'){selectQueueMethod('external');return;}
    if(!executeImmediately){wideMethod.value='external';syncQueue();return;}
    const item=selected,image=$('graphicImage');
    if(!item||!mode.startsWith('graphics')||!sourceUsable||image.hidden||!image.naturalWidth||runningLayouts.size||queueRunning){
      layoutInfo.textContent='Wybierz grafikę z podglądem i poczekaj na zakończenie bieżącego zadania.';return;
    }
    const id=item.id, description=prompt.value.trim()||rememberedPrompt;
    const visible=()=>selected?.id===id&&mode.startsWith('graphics');
    const report=message=>{externalMessages.set(id,message);if(visible())layoutInfo.textContent=message};
    runningLayouts.add(id);setLayoutButtons(false);syncQueue();
    layoutProgress.hidden=false;layoutProgress.removeAttribute('value');
    external4k.textContent='Trwa generowanie przez API…';
    report('Przygotowanie testu zewnętrznego API…');
    try{
      graphicConfig={...graphicConfig,...JSON.parse(localStorage.getItem('neverhoodpl-graphic-ai-v1')||'{}')};migrateVertexSettings();updateExternalLabel();
      const vertex=graphicConfig.provider==='vertex';
      const provider=vertex?'Google Vertex AI / Nano Banana 2':'Replicate / FLUX Fill';
      if(vertex&&!graphicConfig.projectId)throw Error('Podaj Google Cloud Project ID w ustawieniach Grafik.');
      if(!vertex&&!graphicConfig.apiKey)throw Error('W ustawieniach Grafik zapisz token Replicate.');
      const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      const ctx=canvas.getContext('2d');if(!ctx)throw Error('Nie można odczytać obrazu.');ctx.drawImage(image,0,0);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Nie można przygotować PNG.');
      const endpoint=vertex?'/api/graphic-vertex':'/api/graphic-external';
      const headers={'Content-Type':'image/png'};
      if(vertex){headers['X-Vertex-Project']=graphicConfig.projectId;headers['X-Vertex-Location']=graphicConfig.location||'eu'}else headers['X-Replicate-Token']=graphicConfig.apiKey;
      const stage=provider+': wysłano zadanie do lokalnego serwera. Oczekiwanie na wynik API i skalowanie 4K…';
      queueStages.set(id,stage);report(stage);
      const response=await fetch(endpoint+'?id='+encodeURIComponent(id)+'&prompt='+encodeURIComponent(description),{method:'POST',headers,body:blob});
      let result;try{result=await response.json()}catch{throw Error('Serwer nie zwrócił JSON (HTTP '+response.status+'). Sprawdź wersję serwera i jego konsolę.')}
      if(!response.ok||result.error||!result.file)throw Error(result.error||'Nie udało się wykonać testu zewnętrznego API.');
      if(visible()){await showLayouts(id,result.file);}
      report(provider+': zapisano '+result.width+' × '+result.height+' px. Oryginał zachowany.');
    }catch(error){report('Test zewnętrznego API — błąd: '+(error.message||String(error)))}
    finally{
      runningLayouts.delete(id);queueStages.delete(id);updateExternalLabel();
      if(visible()){layoutProgress.hidden=true;layoutProgress.value=0;}
      setLayoutButtons(mode.startsWith('graphics')&&!image.hidden&&image.complete&&!!image.naturalWidth);syncQueue();
    }
  };
  retry4k.onclick = () => {if(versions4k.value){const kind=kindOfVersion(versions4k.value)==='element'?'element':wideKind(wideMethod.value);if(mode==='graphics_queue'&&queueRunning)enqueue(current(selected),kind);else createLayout(kind);}};
  graphicUpload.onchange = async () => {
    const file=graphicUpload.files?.[0],item=selected;
    graphicUpload.value='';
    if(!file || !item || !mode.startsWith('graphics'))return;
    const id=item.id;
    try {
      const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Nie udało się odczytać obrazu.'));reader.readAsDataURL(file);});
      const image=await new Promise((resolve,reject)=>{const img=document.createElement('img');img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Niepoprawny plik graficzny.'));img.src=data;});
      const w=image.naturalWidth,h=image.naturalHeight;
      if(w>8192||h>8192||w*h>40000000||!w||!h)throw Error('Niepoprawny rozmiar obrazu.');
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');if(!ctx)throw Error('Nie można odczytać obrazu.');
      ctx.drawImage(image,0,0);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw Error('Nie można zapisać obrazu PNG.');
      const response=await fetch('/api/graphic-layout?id='+encodeURIComponent(id)+'&mode='+(w===3840&&h===2160?'wide':'element'),{method:'POST',headers:{'Content-Type':'image/png'},body:blob});
      const result=await response.json();if(!response.ok)throw Error(result.error||'Nie udało się wgrać grafiki.');
      if(selected?.id===id&&mode.startsWith('graphics')){await showLayouts(id,result.file);layoutInfo.textContent=`Wgrano własną wersję: ${w} × ${h} px. Oryginał zachowany.`;}
    }catch(error){if(selected?.id===id)layoutInfo.textContent=error.message;}
  };
  setLayoutButtons(false);
  for(const item of graphicsItems()){const v=current(item);if(v.hd_graphic&&!v.approval_state&&!isDone(v.status))updateEdit(v.id,{status:'gotowe',approval_state:'approved',no_change:'false'});}
  const updateProgress = () => {
    for(const [tab,kind] of [['tabText','texts'],['tabAudio','audio'],['tabGraphics','graphics_all'],['tabVideo','videos']]){
      const category=d[kind]||[],total=category.length,complete=category.filter(x=>isDone(current(x).status)).length;
      const ratio=total?complete*100/total:0,rounded=ratio===100?100:Math.floor(ratio*10)/10;
      $(tab+'Percent').textContent=(kind==='videos'&&!total&&!videoCatalogLoaded?'—':String(rounded)+'%');
      $(tab).style.backgroundImage='linear-gradient(to right, #30583e 0%, #30583e '+ratio+'%, transparent '+ratio+'%, transparent 100%)';
      $(tab).classList.toggle('complete',total>0&&complete===total);
      $(tab).title=complete+' / '+total+' ukończone';
    }
    const items = d[mode].map(current);
    const done = items.filter(item => isDone(item.status)).length;
    const unchanged = items.filter(item => item.status === 'gotowe_bez_zmian').length;
    const allItems = [...new Map([...d.texts, ...d.audio, ...(d.graphics_all || d.graphics_known), ...d.videos].map(x => [x.id, current(x)])).values()];
    const allDone = allItems.filter(item => isDone(item.status)).length;
    $('progress').textContent = mode==='graphics_queue'?`Kolejka: ${items.filter(x=>jobState(x)==='done').length} / ${items.length} wygenerowane · cały projekt ${allDone} / ${allItems.length}`:`${done} / ${items.length} gotowe · bez zmian ${unchanged} · cały projekt ${allDone} / ${allItems.length}`;
  };
  const jobLabels={queued:'Oczekuje',running:'Generowanie',done:'Wygenerowano',error:'Błąd'};
  function refreshQueueRow(id){
    const parts=queueRows.get(id);if(!parts)return;
    const item=current(parts.item),state=jobState(item);
    parts.row.className='queue-job '+state+(selected?.id===id?' active':'')+(item.status==='gotowe'?' row-done':item.status==='gotowe_bez_zmian'?' row-no-change':'');
    parts.state.textContent=isDone(item.status)?(item.status==='gotowe_bez_zmian'?'Bez zmian':'Zatwierdzone'):jobLabels[state];
    parts.method.textContent=methodLabel(item.hd_queue_method)+(item.width&&item.height?` · ${item.width} × ${item.height}`:'');
    parts.approval.textContent=item.hd_graphic?(item.hd_queue_last_file&&item.hd_queue_last_file!==item.hd_graphic?'✓ Zatwierdzono wcześniejszą wersję':'✓ Wersja zatwierdzona'):'';
    parts.approval.hidden=!item.hd_graphic;
    const stage=state==='running'?(queueStages.get(id)||'Przygotowanie…'):state==='error'?(item.hd_queue_error||'Poprzednie generowanie przerwane; można ponowić.'):state==='done'?'Gotowy do obejrzenia i zatwierdzenia':'Oczekuje na uruchomienie';
    parts.phase.textContent=isDone(item.status)&&state==='done'?'Gotowe do wykorzystania':stage;
    parts.progress.hidden=state!=='running';
    const match=stage.match(/^(\d+)\/(\d+)/);
    if(match){parts.progress.max=Number(match[2]);parts.progress.value=Math.max(0,Number(match[1])-1);}
    else parts.progress.removeAttribute('value');
  }
  function removeQueueItem(id){
    if(queueActive===id||runningLayouts.has(id))return false;
    updateEdit(id,{hd_queue:false,hd_queue_state:'',hd_queue_method:'',hd_queue_order:null,hd_queue_error:''});
    queueSelected.delete(id);rebuild();return true;
  }
  let queueFilterReady=false;
  function renderQueue(){
    const jobs=queueJobs();d.graphics_queue=jobs;
    const states=['running','queued','done','error'];
    const overview=$('queueOverview');overview.hidden=false;overview.replaceChildren();
    for(const state of states){
      const card=document.createElement('div');card.className='queue-stat';
      const count=document.createElement('strong');count.textContent=String(jobs.filter(x=>jobState(current(x))===state).length);
      const label=document.createElement('span');label.textContent=jobLabels[state];card.append(count,label);overview.append(card);
    }
    const bulk=document.createElement('div');bulk.className='queue-bulk-controls';
    const allLabel=document.createElement('label');
    const allCheck=document.createElement('input');allCheck.type='checkbox';allCheck.checked=jobs.length>0&&jobs.every(x=>queueSelected.has(x.id));
    allLabel.append(allCheck,document.createTextNode(' Zaznacz wszystkie'));bulk.append(allLabel);
    const bulkMethod=document.createElement('select');bulkMethod.setAttribute('aria-label','Metoda dla zaznaczonych pozycji');
    for(const [v,t] of [['wide_texture','Struktura'],['wide_detail','AI dwuetapowy'],['wide','AI szybki'],['element','PC - Real-ESRGAN 4K'],['external','API zewnętrzne 16:9'],['external_detail','API dwuetapowe: outpainting + 4K']]){const o=document.createElement('option');o.value=v;o.textContent=t;bulkMethod.append(o)}
    const bulkOutput=document.createElement('select');bulkOutput.setAttribute('aria-label','Format wyniku dla zaznaczonych pozycji');
    for(const [v,t] of [['wide','4K 16:9'],['element','zwykłe 4K']]){const o=document.createElement('option');o.value=v;o.textContent=t;bulkOutput.append(o)}
    const applyBulk=document.createElement('button');applyBulk.type='button';applyBulk.textContent='Zastosuj zaznaczonym';
    const removeBulk=document.createElement('button');removeBulk.type='button';removeBulk.textContent='Usuń zaznaczone';removeBulk.className='queue-remove';
    const bulkStatus=document.createElement('span');bulkStatus.className='note';
    allCheck.onchange=()=>{for(const item of jobs)(allCheck.checked?queueSelected.add(item.id):queueSelected.delete(item.id));renderQueue();};
    applyBulk.onclick=()=>{let kind=bulkOutput.value==='element'?'element':(bulkMethod.value==='element'?'wide':bulkMethod.value);if(bulkOutput.value==='wide'&&kind==='external_detail')kind='external_detail';const ids=[...queueSelected];if(!ids.length){bulkStatus.textContent='Najpierw zaznacz pozycje.';return;}for(const id of ids){const item=jobs.find(x=>x.id===id);if(item&&!runningLayouts.has(id))updateEdit(id,{hd_queue:true,hd_queue_state:'queued',hd_queue_method:kind,hd_queue_error:''});}bulkStatus.textContent=`Ustawiono: ${ids.length}`;rebuild();};
    removeBulk.onclick=()=>{const ids=[...queueSelected].filter(id=>queueActive!==id&&!runningLayouts.has(id));if(!ids.length){bulkStatus.textContent='Nie zaznaczono usuwalnych pozycji.';return;}for(const id of ids)removeQueueItem(id);queueSelected.clear();bulkStatus.textContent=`Usunięto z kolejki: ${ids.length}`;};
    bulk.append(bulkMethod,bulkOutput,applyBulk,removeBulk,bulkStatus);overview.append(bulk);
    if(!queueFilterReady){
      const filter=$('filter');filter.replaceChildren();
      for(const [value,label] of [['','Wszystkie zadania'],...states.map(s=>[s,jobLabels[s]]),['approved','Zatwierdzone']]){
        const o=document.createElement('option');o.value=value;o.textContent=label;filter.append(o);
      }
      filter.value='';queueFilterReady=true;
    }
    const q=$('search').value.toLowerCase(),f=$('filter').value;
    filtered=jobs.filter(item=>{const v=current(item);return(!f||(f==='approved'?!!v.hd_graphic:jobState(v)===f))&&[v.id,v.known_context,v.notes].some(x=>val(x).toLowerCase().includes(q));});
    const ranks={running:0,queued:1,error:2,done:3};
    filtered.sort((a,b)=>ranks[jobState(current(a))]-ranks[jobState(current(b))]||(current(a).hd_queue_order||0)-(current(b).hd_queue_order||0));
    $('list').replaceChildren();queueRows.clear();
    for(const item of filtered){
      const row=document.createElement('button');row.type='button';
      row.draggable=true;row.dataset.queueId=item.id;
      row.style.position='relative';row.style.paddingBottom='28px';
      const check=document.createElement('input');check.type='checkbox';check.checked=queueSelected.has(item.id);check.setAttribute('aria-label','Zaznacz '+item.id);
      check.onclick=event=>{event.stopPropagation();check.checked?queueSelected.add(item.id):queueSelected.delete(item.id);};
      const name=document.createElement('span');name.className='job-name';name.textContent=item.id;
      const state=document.createElement('span');state.className='job-status';
      const method=document.createElement('span');method.className='job-method';
      const phase=document.createElement('span');phase.className='job-phase';
      const progress=document.createElement('progress');progress.className='job-progress';
      const approval=document.createElement('span');approval.className='job-approval';
      const remove=document.createElement('span');remove.className='queue-remove-x';remove.textContent='×';remove.title='Usuń z kolejki';remove.setAttribute('role','button');remove.tabIndex=0;remove.style.cssText='position:absolute;right:8px;bottom:5px;color:#edaaa0;font-size:18px;font-weight:700;line-height:18px;cursor:pointer;padding:0 5px';
      remove.onclick=event=>{event.preventDefault();event.stopPropagation();removeQueueItem(item.id);};
      remove.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();removeQueueItem(item.id);}};
      row.append(check,name,state,method,phase,progress,approval,remove);row.onclick=()=>open(item);
      row.ondragstart=event=>{event.dataTransfer?.setData('text/plain',item.id);row.classList.add('dragging');};
      row.ondragend=()=>row.classList.remove('dragging');
      row.ondragover=event=>{event.preventDefault();row.classList.add('drag-over');};
      row.ondragleave=()=>row.classList.remove('drag-over');
      row.ondrop=event=>{
        event.preventDefault();row.classList.remove('drag-over');
        const from=event.dataTransfer?.getData('text/plain'),to=item.id;if(!from||from===to)return;
        const source=current(jobs.find(x=>x.id===from)),target=current(item);if(!source||!target)return;
        const a=Number(source.hd_queue_order||0),b=Number(target.hd_queue_order||0);
        updateEdit(from,{hd_queue_order:b-0.5});
        updateEdit(to,{hd_queue_order:a+0.5});
        rebuild();
      };
      queueRows.set(item.id,{item,row,state,method,phase,progress,approval});
      refreshQueueRow(item.id);$('list').append(row);
    }
    if(!filtered.length){const empty=document.createElement('div');empty.className='queue-empty';empty.textContent=jobs.length?'Brak zadań w tym filtrze.':'Kolejka jest pusta. Zaznacz grafiki w zakładce Grafiki.';$('list').append(empty);}
    if(!selected){$('graphicPanel').hidden=true;$('title').textContent='Kolejka';$('meta').textContent='Wybierz zadanie z listy, aby porównać wersje.';}
  }
  const originalRebuild = rebuild;
  const expandedGroups=new Set(['640x480']);
  function resolutionKey(item){
    const w=Number(item.width),h=Number(item.height);
    return Number.isInteger(w)&&w>0&&Number.isInteger(h)&&h>0?`${w}x${h}`:'unknown';
  }
  function groupSort(a,b){
    if(a==='640x480')return b==='640x480'?0:-1;if(b==='640x480')return 1;
    if(a==='unknown')return b==='unknown'?0:1;if(b==='unknown')return -1;
    const [aw,ah]=a.split('x').map(Number),[bw,bh]=b.split('x').map(Number);
    return bw*bh-aw*ah||bw-aw||bh-ah;
  }

  // Local video catalog: source clips are never uploaded.
  let videoGroups={},videoBusy=false,videoReady=false,videoActive='',videoRequest=0; let videoCatalogLoaded=false;
  try{videoGroups=JSON.parse(localStorage.getItem('neverhoodpl-video-groups-v1')||'{}')||{}}catch{}
  const videoExpanded=new Set();
  async function videoFetch(path,body){
    const res=await fetch(path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await res.json();if(!res.ok||data.error)throw Error(data.error||'Błąd serwera');return data;
  }
  async function loadVideos(){
    const data=await videoFetch('/api/video-index');
    d.videos=data.items||[];videoReady=data.ffmpeg;videoCatalogLoaded=true;
    for(const item of d.videos)ids.add(item.id);
  }
  $('tabVideo').onclick=async()=>{
    changeMode('videos');$('videoInfo').textContent='Odczyt katalogu SMK…';
    try{await loadVideos();if(mode!=='videos')return;rebuild();if(filtered.length)open(filtered[0]);else {$('title').textContent='Brak filmów';$('videoInfo').textContent='Uruchom extract_videos.bat, aby odczytać lokalne pliki SMK.'}}
    catch(e){$('videoInfo').textContent=e.message}
  };
  function renderVideos(){
    const q=$('search').value.toLowerCase(),f=$('filter').value,groups=new Map(),totals=new Map();
    for(const item of d.videos){const x=current(item);totals.set(x.prefix,(totals.get(x.prefix)||0)+1);if(f&&x.status!==f)continue;if(q&&![x.name,x.notes,videoGroups[x.prefix]].some(v=>String(v||'').toLowerCase().includes(q)))continue;if(!groups.has(x.prefix))groups.set(x.prefix,[]);groups.get(x.prefix).push(item)}
    $('list').replaceChildren();filtered=[];
    for(const [prefix,items] of groups){
      const group=document.createElement('details'),head=document.createElement('summary'),label=document.createElement('span'),name=document.createElement('input'),count=document.createElement('span'),body=document.createElement('div');
      group.className='resolution-group';body.className='resolution-items';
      label.textContent=prefix;name.className='video-group-name';name.placeholder='Nazwa robocza';name.value=videoGroups[prefix]||'';name.setAttribute('aria-label','Nazwa grupy '+prefix);name.onclick=e=>e.stopPropagation();name.onkeydown=e=>e.stopPropagation();name.oninput=()=>{videoGroups[prefix]=name.value;try{localStorage.setItem('neverhoodpl-video-groups-v1',JSON.stringify(videoGroups))}catch{}};
      count.textContent=items.length===totals.get(prefix)?String(items.length):items.length+' / '+totals.get(prefix);head.append(label,name,count);
      for(const item of items){const x=current(item),b=document.createElement('button');b.textContent=(isDone(x.status)?'✓ ':'')+x.name.replace(/[.]smk$/i,'')+' · '+x.duration_seconds+' s'+(isDone(x.status)?' | '+statusLabel(x.status):'');b.title=x.name;b.className=(selected?.id===x.id?'active ':'')+(x.status==='gotowe_bez_zmian'?'row-no-change':x.status==='gotowe'?'row-done':'');b.onclick=()=>open(item);body.append(b);filtered.push(item)}
      group.append(head,body);group.open=!!q||!!f||videoExpanded.has(prefix)||items.some(x=>x.id===selected?.id);group.ontoggle=()=>{if(group.isConnected!==false&&!q&&!f){if(group.open)videoExpanded.add(prefix);else videoExpanded.delete(prefix)}};$('list').append(group)
    }
  }
  function videoSetSrc(el,path){el.pause();if(path)el.src=path;else el.removeAttribute('src');el.load()}
  function openVideo(item,preferred=''){
    const x=d.videos.find(v=>v.id===item.id)||item;const approved=current(item).approved_video;
    $('title').textContent=x.name;$('meta').textContent=x.prefix+' · '+x.width+' × '+x.height+' px · '+x.duration_seconds+' s · '+x.fps.toFixed(2)+' fps · '+x.frames+' klatek';
    $('videoOriginalLabel').textContent='Oryginał ('+x.width+' × '+x.height+' px)';
    videoSetSrc($('videoOriginal'),x.preview);const sel=$('videoVersions');sel.replaceChildren();
    for(const [i,v] of [...(x.versions||[])].reverse().entries()){const o=document.createElement('option');o.value=v.file;o.textContent=(approved===v.file?'✓ ':'')+'Wersja '+(i+1)+' · '+v.label;sel.append(o)}
    sel.value=preferred||(x.versions?.some(v=>v.file===approved)?approved:x.versions?.[0]?.file||'');videoSetSrc($('videoResult'),sel.value);sel.disabled=!x.versions?.length;
    $('videoInfo').textContent=videoBusy?(videoActive===x.name?'Przetwarzanie…':'Inny film jest przetwarzany.'):(videoReady?(x.preview?'Gotowy podgląd.':'Przygotuj podgląd MP4, aby odtworzyć SMK.'):'Zainstaluj FFmpeg, aby odtwarzać i skalować filmy.');
    $('videoProgress').hidden=!videoBusy;for(const id of ['videoPrepare','videoWide','videoAI'])$(id).disabled=videoBusy||!videoReady;$('videoInstall').hidden=videoReady;$('videoInstall').disabled=videoBusy;syncVideoApproval();
  }
  function videoCompleteChoice(item,file){
    if(!item||!file)return false;
    const match=file.match(/-(full|[0-9]+)s-[a-f0-9]+[.]mp4$/i);
    return !!match&&(match[1]==='full'||Number(match[1])>=Number(item.duration_seconds));
  }
  function syncVideoApproval(){
    const item=mode==='videos'&&selected?current(selected):null,file=$('videoVersions').value;
    const approved=!!item&&item.status==='gotowe'&&item.approved_video===file&&!!file;
    const button=$('videoApprove');button.disabled=approved||videoBusy||!videoCompleteChoice(item,file);
    button.className='primary'+(approved?' is-done':'');
    button.textContent=approved?'✓ Zatwierdzono wideo':'Zatwierdź wersję';
    button.title=file&&!videoCompleteChoice(item,file)?'To tylko próbka. Aby zakończyć plik, zatwierdź wersję całego filmu.':'';$('videoApprovalNote').textContent=button.title;
    syncItemApproval();
  }
  $('videoApprove').onclick=()=>{
    if(mode!=='videos'||!selected||$('videoApprove').disabled)return;
    const file=$('videoVersions').value, item=selected;
    updateEdit(item.id,{approved_video:file,status:'gotowe',approval_state:'approved',no_change:'false',no_change_previous:null});
    $('status').value='gotowe';refreshAI();rebuild();openVideo(item,file);
  };
  $('videoVersions').onchange=()=>{videoSetSrc($('videoResult'),$('videoVersions').value);syncVideoApproval();};
  function syncItemApproval(){
    const button=$('approveItem'),item=selected&&current(selected);
    let target=mode.startsWith('graphics')?approve4k:mode==='videos'?$('videoApprove'):$('approveTranslation');
    const done=!!item&&isDone(item.status)&&!!target.disabled;
    button.disabled=!item||!!target.disabled;
    button.className='primary'+(done?' is-done':'');
    button.textContent=done?'✓ Gotowe':'Zatwierdź';
    button.title=mode==='videos'?$('videoApprove').title||'':'';
  }
  $('approveItem').onclick=()=>{if(!$('approveItem').disabled)(mode.startsWith('graphics')?approve4k:mode==='videos'?$('videoApprove'):$('approveTranslation')).onclick()};
  const originalRefreshAI=refreshAI;
  refreshAI=function(){originalRefreshAI();if(mode.startsWith('graphics')){const v=selected&&current(selected);const approved=v&&v.status==='gotowe'&&v.hd_graphic===versions4k.value&&versions4k.value;approve4k.disabled=!!approved||!versions4k.value;approve4k.className='primary'+(approved?' is-done':'');}else if(mode==='videos')syncVideoApproval();syncItemApproval();updateProgress();};
  async function runVideo(method){
    if(mode!=='videos'||!selected||videoBusy)return;
    const item=selected,req=++videoRequest;videoBusy=true;videoActive=item.name;openVideo(item);
    const poll=setInterval(async()=>{try{const d=await videoFetch('/api/video-progress?name='+encodeURIComponent(item.name));if(mode==='videos'&&selected?.id===item.id&&videoBusy&&req===videoRequest)$('videoInfo').textContent=d.stage||'Przygotowanie…'}catch{}},1200);
    let result,error;
    try{result=await videoFetch('/api/video-generate',{name:item.name,method,seconds:Number($('videoSeconds').value),resolution:Number($('videoResolution').value)});await loadVideos()}catch(e){error=e.message}finally{clearInterval(poll);videoBusy=false;videoActive='';if(mode==='videos'&&selected){openVideo(selected,selected.id===item.id&&method!=='preview'?result?.file:'');if(selected.id===item.id)$('videoInfo').textContent=error||'Gotowe — porównaj oba filmy.'}}
  }
  $('videoPrepare').onclick=()=>runVideo('preview');$('videoWide').onclick=()=>runVideo('wide');$('videoAI').onclick=()=>runVideo('wide_ai');
  $('videoInstall').onclick=async()=>{if(videoBusy)return;videoBusy=true;$('videoInstall').disabled=true;$('videoProgress').hidden=false;$('videoInfo').textContent='Instalowanie lokalnego FFmpeg w tools…';let error;try{await videoFetch('/api/video-install',{});await loadVideos()}catch(e){error=e.message}finally{videoBusy=false;$('videoProgress').hidden=true;$('videoInstall').disabled=false;if(mode==='videos'&&selected)openVideo(selected);if(error)$('videoInfo').textContent=error}};
  rebuild = function fixedRebuild() {
    if(categoryMaster){categoryMaster.parentNode?.remove();categoryMaster=null;}
    categoryChecks.clear();
    if(mode!=='graphics_all'){categoryView=null;categoryPreview.hidden=true;}
    if(mode==="videos"){$("queueOverview").hidden=true;renderVideos();updateProgress();syncQueue();return;}
    if(mode==='graphics_queue'){renderQueue();updateProgress();syncQueue();return;}
    $('queueOverview').hidden=true;queueRows.clear();queueFilterReady=false;categoryPreview.hidden=true;
    originalRebuild();
    if (mode.startsWith('graphics')) {
      const rows = Array.from($('list').children),groups=new Map(),allGroups=new Map();
      for(const item of graphicsItems()){const key=resolutionKey(item);if(!allGroups.has(key))allGroups.set(key,[]);allGroups.get(key).push(item);}
      filtered.forEach((item,index) => {
        const v=current(item), row=rows[index]; if(!row) return;
        const state=queueActive===v.id?'running':v.hd_queue?(v.hd_queue_state==='error'?'error':'queued'):v.hd_queue_state;
        const label=isDone(v.status)?'':({queued:' · 16:9 w kolejce',running:' · 16:9 trwa',error:' · 16:9 błąd',done:' · 16:9 wygenerowano'}[state]);
         if(label) {row.textContent+=label;row.style.borderLeft=`4px solid ${isDone(v.status)?'#76be8f':state==='done'?'#c6a066':state==='error'?'#d97575':'#c58ad9'}`;}
        if(v.graphic_needs_translation===true)row.textContent+=' · Do tłumaczenia';
        const key=resolutionKey(item);
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push({item,row});
      });
      $('list').replaceChildren();
      const categoryTop=document.createElement('label');categoryTop.className='category-select-all';categoryTop.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0 10px;color:#cbd0cc;font-weight:650';
      const categoryAll=document.createElement('input');categoryAll.type='checkbox';categoryAll.setAttribute('aria-label','Zaznacz wszystkie kategorie');
      categoryTop.append(categoryAll,document.createTextNode(' Zaznacz wszystkie kategorie'));$('list').before(categoryTop);categoryMaster=categoryAll;
      categoryAll.onchange=()=>selectCategories([...allGroups.keys()],categoryAll.checked);
      const ordered=[];
      const filtering=Boolean($('search').value||$('filter').value);
      for(const key of [...groups.keys()].sort(groupSort)){
        const entries=groups.get(key),allItems=allGroups.get(key)||[],group=document.createElement('details');
        group.className='resolution-group'+(key==='640x480'?' standard':'');
         const summary=document.createElement('summary'),label=document.createElement('span'),count=document.createElement('span');
         const categoryCheck=document.createElement('input');categoryCheck.type='checkbox';categoryCheck.setAttribute('aria-label','Zaznacz kategorię '+key);
         categoryCheck.onclick=event=>event.stopPropagation();
         categoryCheck.onchange=event=>{event.stopPropagation();selectCategories([key],categoryCheck.checked);};
         categoryChecks.set(key,categoryCheck);
        label.textContent=key==='unknown'?'Nieznana rozdzielczość':key.replace('x',' × ')+' px';
        count.textContent=entries.length===allItems.length?String(entries.length):`${entries.length} / ${allItems.length}`;
         const categoryAccepted=allItems.length>0&&allItems.every(item=>isDone(current(item).status));
         const categoryQueued=allItems.some(item=>{const value=current(item);return !isDone(value.status)&&(value.hd_queue===true||runningLayouts.has(value.id));});
         categoryCheck.checked=categoryAccepted||allItems.every(item=>categorySelection.has(item.id));
         categoryCheck.disabled=categoryAccepted;
         if(categoryAccepted)categoryCheck.style.accentColor='#76be8f';
         const acceptedMark=document.createElement('span');acceptedMark.className='category-accepted';acceptedMark.textContent=categoryAccepted?'✓':'';acceptedMark.title=categoryAccepted?'Wszystkie elementy kategorii zaakceptowane':'';acceptedMark.style.cssText='margin-left:10px;color:#76be8f;font-weight:800';
         summary.append(categoryCheck,label,count,acceptedMark);
         if(categoryAccepted)summary.classList.add('category-complete');
         if(categoryAccepted){summary.style.color='#76be8f';summary.style.borderLeft='4px solid #76be8f';}
         else if(categoryQueued){summary.style.color='#c58ad9';summary.style.borderLeft='4px solid #c58ad9';}
         else {summary.style.color='#9aa09b';summary.style.borderLeft='4px solid #777d79';}
         const categoryColor=categoryAccepted?'#76be8f':categoryQueued?'#c58ad9':'#777d79';
         group.style.setProperty('border-left',`4px solid ${categoryColor}`,'important');
         summary.style.setProperty('background',categoryAccepted?'rgba(118,190,143,.12)':categoryQueued?'rgba(197,138,217,.16)':'rgba(119,125,121,.08)','important');
        const contents=document.createElement('div');contents.className='resolution-items';
        for(const entry of entries){contents.append(entry.row);ordered.push(entry.item);}
         summary.onclick=()=>{if(selectedCategoryKeys.has(key)&&selectedCategoryKeys.size>1){categoryView={bulk:true};showCategoryPreview();}else showCategoryPreview(key);};
         group.append(summary,contents);group.open=filtering||expandedGroups.has(key);
        group.ontoggle=()=>{if(!filtering&&group.isConnected!==false){if(group.open)expandedGroups.add(key);else expandedGroups.delete(key);}};
        $('list').append(group);
      }
      filtered=ordered;
      syncCategoryChecks();
      if(categoryView)showCategoryPreview();
    }
    updateProgress();
    syncQueue();syncItemApproval();
  };
  $('search').oninput=rebuild;$('filter').onchange=rebuild;
  const originalOpen = open;
  open = function fixedOpen(item) {
    if (dismissZoom) dismissZoom();
    categoryView=null;$('status').disabled=false;$('notes').disabled=false;
    categoryPreview.hidden=true;
    compare.hidden=false;
    layoutInfo.hidden=false;
    if(mode==='graphics_all')expandedGroups.add(resolutionKey(item));
    originalOpen(item);
    if(mode==="videos"){openVideo(item);return;}
    if (!mode.startsWith('graphics')) return;
    singleTextFlag.replaceChildren(graphicTextCheckbox(item));singleTextFlag.hidden=false;
    const value = current(item);
    const queuedMethod=value.hd_queue_method||value.hd_method_preference||'wide_texture';
    wideMethod.value=Array.from(wideMethod.options).some(option=>option.value===queuedMethod)?queuedMethod:'wide_texture';
    versionFeedback('');
    prompt.value = value.hd_queue_prompt?.trim() || rememberedPrompt;
    syncQueue();
    originalLabel.textContent = 'Oryginał' + (value.width && value.height ? ` (${value.width} × ${value.height} px)` : '');
    generatedLabel.textContent = 'Wygenerowana wersja — pojawi się po zakończeniu';
    setLayoutButtons(false);
    layoutResults.replaceChildren();
    versions4k.replaceChildren(); versions4k.value=''; versions4k.disabled = true;
    versionMenu.open=false;updateVersionMenu();
    syncApproval();
    layoutPreview.hidden = true; layoutPreview.removeAttribute('src');
    resultZoom.disabled = true;
    layoutProgress.hidden = true; layoutProgress.value = 0;
    layoutInfo.textContent = runningLayouts.has(value.id) ? (queueStages.get(value.id)||'Trwa generowanie AI…') : (externalMessages.get(value.id)||'16:9: Struktura przedłuża materiał bez ComfyUI. Test zewnętrzny używa dostawcy z ustawień.');
    if (runningLayouts.has(value.id)) { layoutProgress.hidden=false; layoutProgress.removeAttribute('value'); }
    showLayouts(value.id,mode==='graphics_queue'?value.hd_queue_last_file||'':'');
    const image = $('graphicImage');
    const zoomButton = $('zoomGraphic');
    const empty = $('graphicEmpty');
    const sources = [value.uploaded_graphic, value.preview, `graphics_preview/${value.id}.png`].filter(Boolean);
    let index = 0;
    image.hidden = true;
    image.removeAttribute('src');
    image.style.cursor = 'zoom-in';
    const zoom = event => showZoom(image, 'Oryginał', event);
    image.onclick = zoom;
    if (zoomButton) { zoomButton.type = 'button'; zoomButton.textContent = '🔍 Powiększ oryginał'; zoomButton.onclick = zoom; zoomButton.disabled = true; }
    empty.hidden = false;
    empty.textContent = value.preview_error
      ? `Brak podglądu PNG: ${value.preview_error}. Zapis źródłowy: ${value.source || 'niedostępny'}.`
      : 'Brak podglądu PNG. Uruchom extract_graphics.py na obrazie płyty, aby wygenerować podglądy.';
    const tryNext = () => {
      if (index >= sources.length) return;
      image.onload = () => { if(selected?.id!==value.id||!mode.startsWith('graphics'))return;image.hidden = false; empty.hidden = true; originalLabel.textContent = `Oryginał (${image.naturalWidth} × ${image.naturalHeight} px)`; if (zoomButton) zoomButton.disabled = false; setLayoutButtons(true); };
      image.onerror = () => { if(selected?.id===value.id&&mode.startsWith('graphics'))tryNext(); };
      image.src = sources[index++];
    };
    tryNext();
  };
  changeMode(mode);
  updateProgress();
  fetch('/api/health', {cache: 'no-store'}).then(response => response.json()).then(info => {
    const version = document.querySelector('.version');
    if (version && info.version) version.textContent = info.version;
    if(info.ok===true)loadVideos().then(()=>{if(mode==='videos')rebuild();else updateProgress()}).catch(()=>{});
  }).catch(() => {});
})();
