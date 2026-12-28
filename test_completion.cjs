const fs = require('fs'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync('extracted/review.html', 'utf8');
assert.equal((html.match(/id="noChange"/g)||[]).length, 1);
assert.equal((html.match(/id="zoomGraphic"/g)||[]).length, 1);
assert(html.indexOf('id="noChange"') < html.indexOf('id="graphicPanel"'));
assert(html.indexOf('id="status"') < html.indexOf('id="graphicPanel"'));
assert(html.includes('id="translationFields"'));
assert(html.includes('id="graphicToolbar"'));
const els = new Map(), storage = {};
class Element {
  constructor(){this.value='';this.textContent='';this.children=[];this.handlers={};this.style={};this.classList={toggle(){}}}
  replaceChildren(...v){this.children=v} append(...v){for(const node of v){if(node._parent)node._parent.children=node._parent.children.filter(x=>x!==node);node._parent=this;this.children.push(node)}}
  get parentNode(){return this._parent || (this._parent=new Element())} get options(){return this.children}
  insertBefore(el,before){if(el._parent)el._parent.children=el._parent.children.filter(x=>x!==el);el._parent=this;const i=this.children.indexOf(before);if(i<0)this.children.push(el);else this.children.splice(i,0,el)} setAttribute(){}
  remove(){if(this._parent)this._parent.children=this._parent.children.filter(x=>x!==this)}
  addEventListener(k,f){this.handlers[k]=f} pause(){} load(){} removeAttribute(){}
  showModal(){} close(){} click(){this.onclick?.()}
}
const texts=[{id:'one',english:'Original',polish:'',status:'do_tlumaczenia'},{id:'two',english:'Other',polish:'',status:'do_tlumaczenia'}];
const g={id:'graphic',status:'do_przegladu',width:'640',height:'480'};
const otherGraphic={id:'other',status:'do_przegladu',width:96,height:224};
let fail=false, healthy=true;
const body=new Element(), files=['graphics_4k/graphic_wide_ai_detail_aaaaaaaaaaaa.png','graphics_4k/graphic_element_ai_bbbbbbbbbbbb.png'];
const generationCalls=[], externalCalls=[];
const context={window:{NEVERHOOD_DATA:{texts,audio:[],graphics_known:[g],graphics_all:[g,otherGraphic]}},
  document:{getElementById:id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)},createElement:tag=>{const el=new Element();if(tag==='canvas'){el.getContext=()=>({drawImage(){}});el.toBlob=fn=>fn(new Blob(['test'],{type:'image/png'}))}if(tag==='img'){el.naturalWidth=640;el.naturalHeight=480;el.complete=true;Object.defineProperty(el,'src',{get(){return el._src},set(v){el._src=v;Promise.resolve().then(()=>el.onload?.());}})}return el},querySelector:()=>null,body,addEventListener(){},removeEventListener(){}},
  localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},location:{protocol:'http:',hostname:'127.0.0.1'},URL,Blob,TypeError,setInterval,clearInterval,
  fetch:async(url,settings)=>{if(url==='/api/health') {if(!healthy)throw TypeError('Failed to fetch');return {ok:true,json:async()=>({ok:true})}}if(fail)throw TypeError('Failed to fetch');if(url.startsWith('/api/graphic-vertex?')||url.startsWith('/api/graphic-external?')){externalCalls.push({url,settings});return{ok:false,json:async()=>({error:'Testowy błąd dostawcy'})}}if(url.startsWith('/api/graphic-layout?'))return{ok:true,json:async()=>({files:[...files]})};if(url.startsWith('/api/graphic-ai?')){generationCalls.push(url);const file='graphics_4k/graphic_element_ai_cccccccccccc.png';files.unshift(file);return{ok:true,json:async()=>({file,width:1440,height:1224})};}if(url==='/api/graphic-discard'){const {id,file}=JSON.parse(settings.body);assert.equal(id,'graphic');files.splice(files.indexOf(file),1);return{ok:true,json:async()=>({ok:true})};}return{ok:true,json:async()=>({translation:'Tłumaczenie',model:'test'})}}};
vm.createContext(context);
const run=s=>vm.runInContext(s,context);
run([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1]);
run(fs.readFileSync('extracted/review_fix.js','utf8'));
(async()=>{
  await new Promise(r=>setImmediate(r));
  run('markNoChange()');
  assert.equal(run('edit.one.status'),'gotowe_bez_zmian');
  assert.equal(run('edit.one.polish'),'Original');
  assert.equal(els.get('status').value,'gotowe_bez_zmian');
  assert(els.get('noChange').className.includes('is-done'));
  assert(els.get('progress').textContent.includes('1 / 2 gotowe'));
  run("changeMode('graphics_all');markNoChange()");
  assert.equal(run('edit.graphic.status'),'gotowe_bez_zmian');
  assert.equal(els.get('status').value,'gotowe_bez_zmian');
  assert(els.get('progress').textContent.includes('cały projekt 2 / 4'));
  assert.equal(els.get('translationFields').hidden,true);
  run('markNoChange()');
  assert.equal(run('edit.graphic.status'),'do_przegladu');
  assert(!els.get('noChange').className.includes('is-done'));
  const check=els.get('graphicToolbar').children.find(e=>e.id==='graphicQueueLabel').children[0], start=els.get('queueHeader').children[0];
  check.checked=true;check.onchange();
  assert.equal(run('edit.graphic.hd_queue'),true);
  assert.equal(run('edit.graphic.hd_queue_state'),'queued');
  assert.equal(run('edit.graphic.hd_queue_method'),'wide_texture');
  const groups=els.get('list').children;
  assert.equal(groups.length,2);
  assert.equal(groups[0].children[0].children[0].textContent,'640 × 480 px');
  assert.equal(groups[0].children[0].children[1].textContent,'1');
  assert(groups[0].children[1].children[0].textContent.includes('16:9 w kolejce'));
  assert.equal(groups[1].open,false);
  assert(start.textContent.includes('(1)')); // same ID in both graphics tabs
  assert(Object.values(storage).some(v=>v.includes('"hd_queue":true')));
  run("changeMode('graphics_known')");
  assert.equal(check.checked,true);
  check.checked=false;check.onchange();
  assert.equal(run('edit.graphic.hd_queue'),false);
  assert.equal(start.disabled,true);
  await new Promise(r=>setImmediate(r));
  const compare=els.get('graphicPanel').children[3],original=compare.children[0],right=compare.children[1],actions=right.children[2];
  const graphicPrompt=els.get('graphicPanel').children[0];
  assert(graphicPrompt.value.includes('outpainting only the masked side areas'));
  graphicPrompt.value='Continue only the clay texture';graphicPrompt.handlers.input();
  assert.equal(storage['neverhoodpl-graphic-prompt-v1'],graphicPrompt.value);
  assert.equal(run('edit.graphic.hd_queue_prompt'),graphicPrompt.value);
  run("open(d.graphics_all[1])");
  assert.equal(graphicPrompt.value,'Continue only the clay texture');
  run("open(d.graphics_all[0])");
  await new Promise(r=>setImmediate(r));
  const menu=actions.children[1],retry=actions.children[2],approve=actions.children[3];
  assert.equal(retry.textContent,'↻ Generuj ponownie');
  assert.equal(original.children[0].children[1],els.get('zoomGraphic'));
  assert.equal(actions.children[4],els.get('uploadGraphic'));
  assert.equal(menu.children[1].children.length,2);
  approve.onclick();assert.equal(run('edit.graphic.hd_graphic'),files[0]);assert.equal(run('edit.graphic.status'),'gotowe');assert.equal(els.get('tabGraphicsPercent').textContent,'50%');assert(els.get('list').children[0].children[1].children[0].className.includes('row-done'));
  const image=els.get('graphicImage');
  image.complete=true;image.naturalWidth=320;image.naturalHeight=272;image.src='graphics_preview/graphic.png';image.onload();
  const external=els.get('graphicToolbar').children.find(e=>e.textContent.includes('Przeskaluj pod 4K 16:9'));
  storage['neverhoodpl-graphic-ai-v1']=JSON.stringify({provider:'vertex',projectId:'test-project',location:'europe-west4',apiKey:''});
  const pendingExternal=external.onclick();
  assert.equal(external.disabled,true);
  assert(external.textContent.includes('Przeskaluj pod 4K 16:9') || external.textContent==='Trwa generowanie przez API…');
  await pendingExternal;
  assert.equal(externalCalls.length,1);
  assert(externalCalls[0].url.startsWith('/api/graphic-vertex?id=graphic'));
  assert(externalCalls[0].url.includes(encodeURIComponent('Continue only the clay texture')));
  assert.equal(externalCalls[0].settings.headers['X-Vertex-Project'],'test-project');
  assert.equal(externalCalls[0].settings.headers['X-Vertex-Location'],'eu');
  assert.equal(JSON.parse(storage['neverhoodpl-graphic-ai-v1']).model,'gemini-3.1-flash-image');
  assert.equal(external.disabled,false);
  assert(external.textContent.includes('Przeskaluj pod 4K 16:9'));
  storage['neverhoodpl-graphic-ai-v1']=JSON.stringify({provider:'replicate',apiKey:'test-token'});
  await external.onclick();
  assert(externalCalls[1].url.startsWith('/api/graphic-external?id=graphic'));
  assert.equal(externalCalls[1].settings.headers['X-Replicate-Token'],'test-token');
  assert.equal(retry.disabled,false);
  els.get('zoomGraphic').onclick({preventDefault(){},stopPropagation(){}});
  assert.equal(body.children.length,1);
  const overlay=body.children[0],viewport=overlay.children[1],zoomed=viewport.children[0];
  overlay.onclick({target:zoomed});assert.equal(body.children.length,1);
  overlay.onclick({target:viewport});assert.equal(body.children.length,0);
  await menu.children[1].children[0].children[1].onclick({stopPropagation(){}});
  assert.equal(files.length,1);assert.equal(run('edit.graphic.hd_graphic'),'');assert.equal(run('edit.graphic.status'),'do_przegladu');assert.equal(els.get('tabGraphicsPercent').textContent,'0%');
  assert.equal(menu.children[1].children.length,1);
  retry.onclick();
  await new Promise(r=>setImmediate(r));
  assert.equal(generationCalls.length,1);
  assert(generationCalls[0].includes('mode=element'));
  assert.equal(files.length,2);
  assert.equal(menu.children[1].children.length,2);
  run("updateEdit('graphic',{hd_queue:true,hd_queue_state:'queued',hd_queue_method:'wide_texture'});updateEdit('other',{hd_queue:false,hd_queue_state:'done',hd_queue_method:'wide_detail',hd_graphic:'graphics_4k/other_wide_ai_detail_aaaaaaaaaaaa.png'});changeMode('graphics_queue')");
  assert.equal(els.get('queueOverview').hidden,false);
  assert.equal(els.get('queueOverview').children[1].children[0].textContent,'1'); // queued
  assert.equal(els.get('queueOverview').children[2].children[0].textContent,'1'); // generated
  assert.equal(els.get('list').children.length,2);
  assert.equal(els.get('list').children[0].children[1].textContent,'Oczekuje');
  assert.equal(els.get('list').children[1].children[1].textContent,'Wygenerowano');
  const processing=start.onclick();
  assert.equal(els.get('list').children[0].children[1].textContent,'Generowanie');
  await processing;
  assert.equal(run('edit.graphic.hd_queue_state'),'done');
  assert.equal(run('edit.graphic.hd_queue'),false);
  assert(generationCalls[1].includes('mode=wide_texture'));
  assert.equal(els.get('queueOverview').children[2].children[0].textContent,'2');
  els.get('list').children.find(row=>row.children[0].textContent==='other').onclick();
  assert.equal(run('selected.id'),'other');
  await new Promise(r=>setImmediate(r));
  assert(menu.children[1].children.length>=2);
  els.get('filter').value='done';els.get('filter').onchange();
  assert.equal(els.get('list').children.length,2);
  run("changeMode('texts');open(d.texts[1]);config.apiKey='TEST';storeConfig()");
  assert.equal(els.get('queueOverview').hidden,true);
  assert.equal(els.get('translationFields').hidden,false);
  fail=true;healthy=false;
  await run('translate()');
  assert(els.get('aiStatus').textContent.includes('Brak połączenia z serwerem lokalnym'));
  assert.equal(run('pending.size'),0);
  fail=false;healthy=true;
  await run('translate()');
  assert.equal(run('edit.two.polish'),'Tłumaczenie');
  assert.equal(run('edit.two.status'),'w_toku');
  els.get('approveItem').onclick();
  assert.equal(run('edit.two.status'),'gotowe');
  assert.equal(els.get('tabTextPercent').textContent,'100%');
  run("$('filter').value='';d.audio.push({id:'aud',english:'Original',polish:'Polski',status:'w_toku'});changeMode('audio')");
  els.get('approveItem').onclick();
  assert.equal(run('edit.aud.status'),'gotowe');
  assert.equal(els.get('tabAudioPercent').textContent,'100%');
  run("d.videos=[{id:'video:TEST.smk',name:'TEST.smk',prefix:'C',width:640,height:480,fps:10,frames:200,duration_seconds:20,status:'do_przegladu',versions:[{file:'video_4k/TEST--wide-2160p-5s-aaaaaaaa.mp4',label:'sample'},{file:'video_4k/TEST--wide-2160p-fulls-bbbbbbbb.mp4',label:'full'}]}];changeMode('videos')");
  assert.equal(els.get('videoApprove').disabled,true);
  els.get('videoVersions').value='video_4k/TEST--wide-2160p-fulls-bbbbbbbb.mp4';
  els.get('videoVersions').onchange();
  assert.equal(els.get('videoApprove').disabled,false);
  els.get('approveItem').onclick();
  assert.equal(run("edit['video:TEST.smk'].status"),'gotowe');
  assert.equal(els.get('tabVideoPercent').textContent,'100%');
  assert(els.get('list').children[0].children[1].children[0].className.includes('row-done'));
  console.log('PASS: completion toggle, graphics-only UI, queue, zoom backdrop, discard, retry and reconnect');
})().catch(err=>{console.error(err);process.exitCode=1});
