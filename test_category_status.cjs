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
  append(...children) {this.children.push(...children)}
  replaceChildren(...children) {this.children=children}
  setAttribute() {}
  before() {}
}
const elements = new Map();
const sandbox = {
  $: id => {if(!elements.has(id))elements.set(id,new Element());return elements.get(id)},
  document: {createElement:()=>new Element(),createTextNode:text=>({textContent:text})},
  mode:'graphics_all', edit:{}, filtered:[], items:[],
  queueRows:new Map(), queueFilterReady:false, categoryPreview:{}, queueActive:null,
  runningLayouts:new Set(), queueSelected:new Set(), categorySelection:new Set(), expandedGroups:new Set(),
  graphicsItems:()=>sandbox.items, resolutionKey:item=>`${item.width}x${item.height}`, groupSort:(a,b)=>a.localeCompare(b),
  updateProgress(){},syncQueue(){},syncItemApproval(){},showCategoryPreview(){},
  originalRebuild(){sandbox.filtered=sandbox.items.filter(item=>!sandbox.visibleIds||sandbox.visibleIds.includes(item.id));sandbox.$('list').replaceChildren(...sandbox.filtered.map(()=>new Element()))}
};
vm.createContext(sandbox);
vm.runInContext(html.slice(html.indexOf('function current('),html.indexOf('function val(')),sandbox);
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
