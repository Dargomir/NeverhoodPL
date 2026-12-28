const fs = require('fs');
const vm = require('vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('extracted/review_fix.js', 'utf8');
const html = fs.readFileSync('extracted/review.html', 'utf8');

// Exercise the actual category rendering code with a lightweight DOM, using
// the same current()/isDone() implementation as the panel.
class Element {
  constructor() {
    this.children = []; this.value = ''; this.style = {setProperty(k,v){this[k]=v}};
    this.classList = {add: name => {this.className += ' ' + name}};
    this.className = ''; this.textContent = '';
  }
  append(...children) {for(const child of children){child.parentNode=this;this.children.push(child);}}
  replaceChildren(...children) {this.children=children}
  setAttribute() {}
  before() {}
  remove() {if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(child=>child!==this)}
}
const elements = new Map();
const sandbox = {
  $: id => {if(!elements.has(id))elements.set(id,new Element());return elements.get(id)},
  document: {createElement:()=>new Element(),createTextNode:text=>({textContent:text})},
  mode:'graphics_all', edit:{}, filtered:[], items:[],
  queueRows:new Map(), queueFilterReady:false, categoryPreview:{}, queueActive:null,
  runningLayouts:new Set(), queueSelected:new Set(), expandedGroups:new Set(),
  compare:{},singleTextFlag:{},prompt:{value:'test prompt'},layoutInfo:{},layoutProgress:{},wideMethod:{value:'external'},rememberedPrompt:'test prompt',
  saveCount:0,saveProgress(){sandbox.saveCount++},refreshAI(){},
  updateEdit(id,fields){sandbox.edit[id]={...sandbox.edit[id],...fields};sandbox.saveProgress()},
  graphicsItems:()=>sandbox.items, resolutionKey:item=>`${item.width}x${item.height}`, groupSort:(a,b)=>a.localeCompare(b),
  updateProgress(){},syncQueue(){},syncItemApproval(){},
  originalRebuild(){sandbox.filtered=sandbox.items.filter(item=>!sandbox.visibleIds||sandbox.visibleIds.includes(item.id));sandbox.$('list').replaceChildren(...sandbox.filtered.map(()=>new Element()))}
};
vm.createContext(sandbox);
vm.runInContext(html.slice(html.indexOf('function current('),html.indexOf('function val(')),sandbox);
vm.runInContext(source.slice(source.indexOf('  const categorySelection='),source.indexOf('  let dismissZoom')),sandbox);
vm.runInContext(source.slice(source.indexOf('  rebuild = function fixedRebuild()'),source.indexOf("  $('search').oninput=rebuild;",source.indexOf('  rebuild = function fixedRebuild()'))),sandbox);
const render=()=>{sandbox.rebuild();return sandbox.$('list').children[0]};
const color=group=>group.style['border-left'];
const checkbox=group=>group.children[0].children[0];
sandbox.items=[{id:'one',width:366,height:460,status:'do_przegladu'}];
sandbox.edit.one={status:'gotowe',hd_queue:true,hd_queue_method:'external'};
let group=render();
assert.equal(color(group),'4px solid #76be8f');
assert.equal(checkbox(group).checked,true);
assert.equal(checkbox(group).disabled,true);
sandbox.edit.one={status:'gotowe_bez_zmian'};
assert.equal(color(render()),'4px solid #76be8f');
sandbox.edit.one={hd_queue:true};
assert.equal(color(render()),'4px solid #c58ad9');
sandbox.edit.one={hd_queue:false,hd_queue_method:'external'};
assert.equal(color(render()),'4px solid #777d79');
sandbox.items.push({id:'two',width:366,height:460,status:'do_przegladu'});
sandbox.edit.one={status:'gotowe'};
sandbox.visibleIds=['one'];
assert.equal(color(render()),'4px solid #777d79','filter must not mark a partial category complete');
sandbox.edit.two={status:'gotowe'};
assert.equal(color(render()),'4px solid #76be8f');
console.log('PASS: singleton approved category, no-change, queued, stale method, and filtered category');

// Select two categories from the sidebar, keep the full preview on rebuild,
// uncheck one card, and submit all remaining eligible items in a single batch.
sandbox.visibleIds=null;
sandbox.items=[{id:'one',width:366,height:460,status:'do_przegladu'},{id:'two',width:366,height:460,status:'do_przegladu'},{id:'three',width:640,height:480,status:'do_przegladu'},{id:'four',width:640,height:480,status:'gotowe'}];
sandbox.edit={};sandbox.categoryPreview=new Element();
render();
const first=checkbox(sandbox.$('list').children[0]);first.checked=true;first.onchange({stopPropagation(){}});
let head=sandbox.categoryPreview.children[0],grid=sandbox.categoryPreview.children[1];
assert.equal(grid.children.length,2);assert(grid.children.every(card=>card.children[0].checked));
const second=checkbox(sandbox.$('list').children[1]);second.checked=true;second.onchange({stopPropagation(){}});
head=sandbox.categoryPreview.children[0];grid=sandbox.categoryPreview.children[1];
assert.equal(grid.children.length,4);assert(grid.children.every(card=>card.children[0].checked));
assert(head.children[0].textContent.includes('zaznaczone do kolejki: 3'));
grid.children[1].children[0].checked=false;grid.children[1].children[0].onchange();
assert(head.children[0].textContent.includes('zaznaczone do kolejki: 2'));
assert.equal(first.indeterminate,true);
head.children[2].onclick();
assert.equal(sandbox.edit.one.hd_queue,true);assert.equal(sandbox.edit.three.hd_queue,true);
assert.equal(sandbox.edit.two,undefined);assert.equal(sandbox.edit.four,undefined);assert.equal(sandbox.saveCount,1);
assert.equal(sandbox.categoryPreview.hidden,false);assert.equal(sandbox.categoryPreview.children[1].children.length,4);
assert(sandbox.categoryPreview.children[0].children[3].textContent.includes('Dodano do kolejki: 2'));
vm.runInContext('categoryMaster.checked=true;categoryMaster.onchange()',sandbox);
assert(sandbox.categoryPreview.children[1].children.every(card=>card.children[0].checked));
console.log('PASS: multi-category selection, individual deselection, total counter, batch queue and select-all');

let flag=sandbox.categoryPreview.children[1].children[1].children[3].children[0];
assert.equal(flag.checked,false);flag.checked=true;flag.onchange();
assert.equal(sandbox.edit.two.graphic_needs_translation,true);
assert.equal(sandbox.edit.two.hd_queue,undefined,'translation flag must not enqueue a graphic');
assert.equal(sandbox.categoryPreview.children[1].children[1].children[3].children[0].checked,true);
assert(sandbox.$('list').children[0].children[1].children[1].textContent.includes('Do tłumaczenia'));
flag=sandbox.categoryPreview.children[1].children[1].children[3].children[0];flag.checked=false;flag.onchange();
assert.equal(sandbox.edit.two.graphic_needs_translation,false);
assert.equal(sandbox.categoryPreview.children[1].children[1].children[3].children[0].checked,false);
assert(html.includes("'graphic_needs_translation'"));
console.log('PASS: translation flag is persistent, reversible, independent from queue and displayed in sidebar');
