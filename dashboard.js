'use strict';
const $=id=>document.getElementById(id);
const icons={
 overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 gear:'<circle cx="12" cy="12" r="3.5"/><path d="m10 2-.7 2.6-1.9.9-2.5-.8-2.2 3.5 1.9 2v3.6l-1.9 2 2.2 3.5 2.5-.8 1.9.9L10 22h4l.7-2.6 1.9-.9 2.5.8 2.2-3.5-1.9-2v-3.6l1.9-2-2.2-3.5-2.5.8-1.9-.9L14 2z"/>',
 shield:'<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8.5 12l2.5 2.5 5-5"/>',
 rupee:'<circle cx="12" cy="12" r="10"/><path d="M8.5 6.5h7m-7 3h7m-7-3h2q3.3 0 3.3 3t-3.3 3h-2l5.7 5"/>',
 car:'<path d="m4 10 2.3-5h11.4l2.3 5M3 11l1-1h16l1 1v7H3zM5 18v2m14-2v2M6 14h2m8 0h2"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 check:'<circle cx="12" cy="12" r="9.5"/><path d="m7.7 12.3 2.8 2.8 5.9-6.2"/>',
 alert:'<path d="M10.2 4 2.4 18q-.9 2 1.6 2h16q2.5 0 1.6-2L13.8 4q-1.8-3-3.6 0ZM12 9v4m0 3v.3"/>',
 percent:'<path d="M5 19 19 5"/><circle cx="7.5" cy="7.5" r="2.6"/><circle cx="16.5" cy="16.5" r="2.6"/>',
 reject:'<circle cx="12" cy="12" r="9.5"/><path d="m8.7 8.7 6.6 6.6m0-6.6-6.6 6.6"/>',
 speed:'<path d="M4 19a10 10 0 1 1 16 0zm8-5 5-6m-11 4h1m5-6v1"/><circle cx="12" cy="14" r="1"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
 box:'<path d="m12 2 9 5v10l-9 5-9-5V7zm0 20V12L3 7m9 5 9-5M8 4.5l9 5"/>',
 bolt:'<path d="m14 2-11 12h8l-1 8 11-12h-8z"/>',
 people:'<circle cx="10" cy="8" r="4"/><path d="M3 21v-2q0-4 4-4h6q4 0 4 4v2M17 4q5 4 0 8m2 3q3 1 3 5"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5m0 6v5h-5M9 20H4v-5"/>',
 down:'<path d="m6 9 6 6 6-6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 reset:'<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/>'
};
function icon(k){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>'}
const tiles={
 actual:['car',blue],target:['target',blue],attainment:['check','#058561'],defects:['alert','#d17d00'],
 defectRate:['percent','#d17d00'],rejected:['reject',red],oee:['speed',blue],availability:['gear',blue],
 performance:['speed',purple],quality:['shield','#058561'],down:['clock',red],run:['clock',teal],
 reworked:['reset',blue],rejection:['percent',red],cost:['rupee',purple],unitCost:['car',teal],
 material:['box',blue],labour:['people',blue],energy:['bolt','#d17d00'],rework:['reset',purple]
};
const states=pages.map(p=>({filters:Object.fromEntries(p.filters.map(k=>[k,new Set()])),selection:null}));
let page=0,report,openKey=null,expanded=null,showTable=false,resizeTimer;
const current=()=>states[page];
const modal=$('focus'),tip=$('tip');
function cards(){
 $('cards').innerHTML=pages[page].kpis.map(k=>{
  const v=report.totals[k],formatted=report.count?cardValue(k,v):'—';
  const att=interactive(names[k],[[report.count?'Value':'Records',report.count?precise(k,v):'0']],null,-1,'card'+(page===3?' money':''));
  return '<div '+att+' style="--tone:'+tiles[k][1]+'"><div class="caption">'+icon(tiles[k][0])+'<span>'+names[k].replace('₹ Cr','₹&nbsp;Cr')+'</span></div><strong>'+formatted+'</strong></div>';
 }).join('');
}
function buildFilters(){
 const html=pages[page].filters.map(k=>
  '<div class="slicer" id="s-'+k+'"><button class="field" type="button" data-field="'+k+'" aria-controls="o-'+k+'" aria-expanded="false"><span><small>'+names[k]+'</small><b>All</b></span>'+icon('down')+'</button>'+
  '<div class="options" id="o-'+k+'" role="group" aria-label="'+names[k]+'" hidden>'+
  ['All',...labels[k]].map((name,i)=>'<label><input type="checkbox" data-filter="'+k+'" value="'+(i-1)+'">'+esc(name)+'</label>').join('')+
  '</div></div>'
 ).join('');
 $('filters').innerHTML=html+'<button type="button" id="reset">'+icon('reset')+'Reset Filters</button>';
 $('reset').onclick=()=>{
  for(const set of Object.values(current().filters))set.clear();
  current().selection=null;closeList();refresh();
 };
}
function syncFilters(){
 for(const [k,set] of Object.entries(current().filters)){
  const node=$('s-'+k);
  node.classList.toggle('active',!!set.size);
  const text=set.size?[...set].map(id=>labels[k][id]).join(', '):'All';
  node.querySelector('b').textContent=set.size>1?set.size+' selected':text;
  node.querySelector('.field').title=names[k]+' · '+text;
  if(k===openKey){
   const available=new Set(matches(current().filters,k).map(i=>col[k][i]));
   node.querySelectorAll('input').forEach(input=>{
    const id=+input.value;
    input.checked=id===-1?!set.size:set.has(id);
    input.disabled=id!==-1&&!input.checked&&!available.has(id);
    input.parentElement.classList.toggle('unavailable',input.disabled);
   });
  }
 }
}
function closeList(focus=false){
 if(!openKey)return;
 const node=$('s-'+openKey),field=node.querySelector('.field');
 node.classList.remove('open');field.setAttribute('aria-expanded','false');
 $('o-'+openKey).hidden=true;openKey=null;
 if(focus)field.focus();
}
function toggleList(k){
 const old=openKey;closeList();
 if(k===old)return;
 openKey=k;syncFilters();
 $('s-'+k).classList.add('open');
 $('s-'+k).querySelector('button').setAttribute('aria-expanded','true');
 const options=$('o-'+k);
 options.hidden=false;
 options.scrollTop=0;
 if(options.getBoundingClientRect().bottom>innerHeight)options.scrollIntoView({block:'nearest'});
}
$('filters').addEventListener('click',e=>{
 const field=e.target.closest('[data-field]');
 if(field)toggleList(field.dataset.field);
});
$('filters').addEventListener('change',e=>{
 const input=e.target,k=input.dataset.filter;
 if(!k)return;
 const set=current().filters[k],id=+input.value;
 if(id===-1)set.clear();
 else if(input.checked)set.add(id);
 else set.delete(id);
 if(set.size===labels[k].length)set.clear();
 current().selection=null;refresh();
});
document.addEventListener('pointerdown',e=>{if(openKey&&!$('s-'+openKey).contains(e.target))closeList()});
document.addEventListener('focusin',e=>{if(openKey&&!$('s-'+openKey).contains(e.target))closeList()});
function buildPanels(){
 $('panels').dataset.page=page;
 $('nav').innerHTML=pages.map((p,i)=>'<a href="#'+p.slug+'" '+(i===page?'aria-current="page"':'')+'>'+icon(p.icon)+'<span>'+p.name+'</span></a>').join('');
 document.querySelectorAll('.panel').forEach(el=>el.remove());
 pages[page].charts.forEach((s,i)=>{
  $('panels').insertAdjacentHTML('beforeend','<article id="panel-'+i+'" class="panel '+s.type+'-panel" data-n="'+i+'" aria-labelledby="title-'+i+'"><header><h2 id="title-'+i+'">'+s.title+'</h2><button class="expand" data-expand="'+i+'" aria-label="Expand '+s.title+'" title="Expand chart">'+icon('expand')+'</button></header><div class="plot"></div></article>');
 });
}
function refresh(){
 tip.hidden=true;hits.clear();nextHit=0;
 const {filters,selection}=current();
 report=computeReport(pages[page],filters,selection);
 syncFilters();
 $('selection').hidden=!selection;
 if(selection){
  const text=Object.entries(selection.where).map(([k,id])=>names[k]+' · '+labels[k][id]).join(' / ');
  $('selection').innerHTML='<button type="button" title="Clear chart selection" aria-label="Clear chart selection, '+esc(text)+'">'+esc(text)+icon('close')+'</button>';
 }
 cards();
 for(const [i,m] of report.charts.entries()){
  const node=$('panel-'+i);
  node.classList.toggle('selected',selection?.chart===i);
  plot(node.querySelector('.plot'),m,i);
 }
 $('status').textContent=pages[page].name+', '+num(report.count)+' records.';
 if(modal.open)renderFocus();
}
function navigate(){
 if(modal.open)modal.close();
 closeList();
 page=Math.max(0,pages.findIndex(p=>'#'+p.slug===location.hash));
 document.title=pages[page].name+' | Automobile Analytics 2023–2025';
 $('heading').textContent=pages[page].title;
 buildFilters();buildPanels();refresh();
 window.scrollTo(0,0);
}
function renderFocus(){
 const m=report.charts[expanded];
 $('focus-title').textContent=m.title;
 $('toggleView').textContent=showTable?'View chart':'View data';
 $('csv').disabled=m.empty;
 $('toggleView').disabled=m.empty;
 const area=$('focus-body');
 if(showTable&&!m.empty){
  const [head,...rows]=reportTable(m);
  area.innerHTML='<div class="table-box"><table class="values"><thead><tr>'+head.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 }else{
  area.innerHTML='<div class="plot"></div>';
  plot(area.firstElementChild,m,expanded);
 }
}
$('panels').addEventListener('click',e=>{
 const b=e.target.closest('[data-expand]');
 if(!b)return;
 expanded=+b.dataset.expand;showTable=false;
 tip.hidden=true;modal.append(tip);modal.showModal();renderFocus();
});
$('close').innerHTML=icon('close');
$('close').onclick=()=>modal.close();
modal.addEventListener('close',()=>{tip.hidden=true;document.body.append(tip);expanded=null;$('focus-body').replaceChildren()});
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
$('toggleView').onclick=()=>{tip.hidden=true;showTable=!showTable;renderFocus()};
$('csv').onclick=()=>{
 const m=report.charts[expanded];
 const matrix=reportTable(m).map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff',matrix],{type:'text/csv;charset=utf-8;'}));
 const a=document.createElement('a');a.href=url;a.download=m.title.replace(/[^A-Za-z0-9]+/g,'_').replace(/_$/,'')+'.csv';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
};
function hit(node){return hits.get(+node.dataset.hit)}
function select(node){
 const data=hit(node);
 if(!data?.where)return;
 const {chart,where}=data,prev=current().selection;
 current().selection=prev?.chart===chart&&JSON.stringify(prev.where)===JSON.stringify(where)?null:{chart,where};
 refresh();
}
$('selection').onclick=()=>{current().selection=null;refresh()};
function tooltip(node,x,y){
 const data=hit(node);if(!data)return;
 tip.innerHTML='<strong>'+esc(data.title)+'</strong>'+data.pairs.map(([a,b])=>'<p><span>'+esc(a)+'</span><b>'+esc(b)+'</b></p>').join('');
 tip.hidden=false;
 const w=tip.offsetWidth,h=tip.offsetHeight;
 tip.style.left=Math.max(8,x+w+17>innerWidth?x-w-14:x+14)+'px';
 tip.style.top=Math.max(8,y+h+17>innerHeight?y-h-14:y+14)+'px';
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return;
 const node=e.target.closest('[data-hit]');
 if(node)tooltip(node,e.clientX,e.clientY);else tip.hidden=true;
});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)tip.hidden=true});
document.addEventListener('scroll',()=>tip.hidden=true,true);
document.addEventListener('click',e=>{
 const node=e.target.closest('[data-hit]');
 if(node&&hit(node)?.where)select(node);
 else if(node&&hit(node))tooltip(node,e.clientX,e.clientY);
 else tip.hidden=true;
});
document.addEventListener('focusin',e=>{
 const el=e.target.closest('[data-hit]');
 if(el&&el.matches(':focus-visible')){
  const r=el.getBoundingClientRect();tooltip(el,r.left+r.width/2,r.top+r.height/2);
 }
});
document.addEventListener('focusout',()=>tip.hidden=true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  tip.hidden=true;
  if(modal.open)return;
  if(openKey)closeList(true);
  else if(current().selection){current().selection=null;refresh()}
 }
 if(e.key==='Enter'||e.key===' '){
  const node=e.target.closest('[data-hit]');
  if(node&&hit(node)?.where){e.preventDefault();select(node)}
 }
 if(e.key==='ArrowDown'&&e.target.dataset.field){
  e.preventDefault();
  if(!openKey)toggleList(e.target.dataset.field);
  $('o-'+openKey).querySelector('input').focus();
 }
});
window.addEventListener('hashchange',navigate);
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(refresh,100)});
navigate();
