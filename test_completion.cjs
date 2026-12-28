const fs = require('fs'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync('extracted/review.html', 'utf8');
assert.equal((html.match(/id="noChange"/g)||[]).length, 1);
assert.equal((html.match(/id="zoomGraphic"/g)||[]).length, 1);
assert(html.indexOf('id="noChange"') < html.indexOf('id="graphicPanel"'));
const els = new Map(), storage = {};
class Element {
  constructor(){this.value='';this.textContent='';this.children=[];this.handlers={};this.style={};this.classList={toggle(){}}}
  replaceChildren(...v){this.children=v} append(...v){this.children.push(...v)}
  get parentNode(){return this._parent || (this._parent=new Element())} get options(){return this.children}
  insertBefore(el){this.children.push(el)} setAttribute(){}
  addEventListener(k,f){this.handlers[k]=f} pause(){} load(){} removeAttribute(){}
  showModal(){} close(){} click(){this.onclick?.()}
}
const texts=[{id:'one',english:'Original',polish:'',status:'do_tlumaczenia'},{id:'two',english:'Other',polish:'',status:'do_tlumaczenia'}];
const g={id:'graphic',status:'do_przegladu',width:320,height:272};
let fail=false, healthy=true;
const context={window:{NEVERHOOD_DATA:{texts,audio:[],graphics_known:[g],graphics_all:[g]}},
  document:{getElementById:id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)},createElement:()=>new Element(),querySelector:()=>null},
  localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},location:{protocol:'http:',hostname:'127.0.0.1'},URL,Blob,TypeError,
  fetch:async(url)=>{if(url==='/api/health') {if(!healthy)throw TypeError('Failed to fetch');return {ok:true,json:async()=>({ok:true})}}if(fail)throw TypeError('Failed to fetch');return{ok:true,json:async()=>({translation:'Tłumaczenie',model:'test'})}}};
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
  assert(els.get('progress').textContent.includes('cały projekt 2 / 3'));
  const queueRow=els.get('graphicPanel').children[1], check=queueRow.children[0].children[0], start=queueRow.children[1];
  check.checked=true;check.onchange();
  assert.equal(run('edit.graphic.hd_queue'),true);
  assert.equal(run('edit.graphic.hd_queue_state'),'queued');
  assert.equal(run('edit.graphic.hd_queue_method'),'wide_detail');
  assert(els.get('list').children[0].textContent.includes('16:9 w kolejce'));
  assert(start.textContent.includes('(1)')); // same ID in both graphics tabs
  assert(Object.values(storage).some(v=>v.includes('"hd_queue":true')));
  run("changeMode('graphics_known')");
  assert.equal(check.checked,true);
  check.checked=false;check.onchange();
  assert.equal(run('edit.graphic.hd_queue'),false);
  assert.equal(start.disabled,true);
  run("changeMode('texts');open(d.texts[1]);config.apiKey='TEST';storeConfig()");
  fail=true;healthy=false;
  await run('translate()');
  assert(els.get('aiStatus').textContent.includes('Brak połączenia z serwerem lokalnym'));
  assert.equal(run('pending.size'),0);
  fail=false;healthy=true;
  await run('translate()');
  assert.equal(run('edit.two.polish'),'Tłumaczenie');
  assert.equal(run('edit.two.status'),'w_toku');
  console.log('PASS: completion, queue marking/persistence and deduplication, reconnect after failed fetch');
})().catch(err=>{console.error(err);process.exitCode=1});
