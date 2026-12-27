'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dot=c=>'<i class="dot" style="--color:'+c+'"></i>';
const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function monthLabel(s,full=true){return monthNames[+s.slice(5)-1]+(full?' '+s.slice(0,4):' ’'+s.slice(2,4))}
function labelText(m,it){return m.dim==='month'?monthLabel(it.label):it.label}
function tableText(key,v){
 if(v==null)return '—';
 if(costKeys.has(key))return num(v,2);
 if(['down','run','kwh'].includes(key))return num(v,2);
 return precise(key,v);
}
function reportTable(m){
 if(m.empty)return [];
 const k=m.series[0];
 if(m.type==='ring'){
  const value=m.dim?'Total Production':m.sort?'Defect Count':'Cost (₹ Cr)';
  return [[m.dim?names[m.dim]:m.sort?'Defect Category':'Cost Category',value,'Share'],
   ...m.slices.map(s=>[s.label,tableText(s.key,s.v),num(divide(s.v,m.sum)*100,2)+'%'])];
 }
 if(m.by){
  const values=g=>[g.label,...m.columns.map(c=>tableText(k,g.sub[c.id]?.[k])),tableText(k,g.values[k])];
  return [[names[m.dim],...m.columns.map(c=>c.label),'Total'],...m.items.map(values),
    ['Total',...m.columns.map(c=>tableText(k,c.values[k])),tableText(k,m.total[k])]];
 }
 const keys=[...m.series,...(m.extra||[])];
 return [[names[m.dim],...keys.map(k=>names[k])],...m.items.map(g=>[g.label,...keys.map(k=>tableText(k,g.values[k]))])];
}
// Tooltip and filter metadata stays out of the visible SVG text.
const hits=new Map();
let nextHit=0;
function interactive(title,pairs,where=null,chart=-1,style='',keyboard=true){
 const id=nextHit++;
 hits.set(id,{title,pairs,where,chart});
 const sel=current().selection;
 let dim=where && sel?.chart===chart && Object.keys(sel.where).some(k=>where[k]!==sel.where[k]);
 const desc=[title,...pairs.map(([n,v])=>n+' '+v)].join(', ');
 return 'data-hit="'+id+'" class="'+style+(where?' selectable':'')+(dim?' dim':'')+'" '+
  (keyboard?'tabindex="0" ':'')+'role="'+(where?'button':'img')+'" aria-label="'+esc(desc)+'"';
}
function mark(m,g,index){
 return interactive(labelText(m,g),[...m.series,...(m.extra||[])].map(k=>[names[k],precise(k,g.values[k])]),{[m.dim]:g.id},index);
}
function legend(list){
 return '<div class="legend">'+list.map(([label,c])=>'<span>'+dot(c)+esc(label)+'</span>').join('')+'</div>';
}
function t(x,y,s,anchor='middle',cls='',rot=0,other=''){
 return '<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'"'+
 (rot?' transform="rotate('+rot+' '+x+' '+y+')"':'')+' '+other+'>'+esc(s)+'</text>';
}
function rect(x,y,w,h,fill,rad=0,cls=''){
 return '<rect class="'+cls+'" x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" rx="'+rad+'" fill="'+fill+'"/>';
}
function line(x1,y1,x2,y2,color,dash=''){
 return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-dasharray="'+dash+'"/>';
}
function svg(w,h,body){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+body+'</svg>';
}
function axisLimits(lo,hi,count,zero=false){
 if(zero)lo=0;
 if(hi===lo){hi+=Math.abs(hi)*.1||1;if(!zero)lo=Math.max(0,lo-(Math.abs(lo)*.1||1))}
 const raw=(hi-lo)/count;
 const factor=Math.pow(10,Math.floor(Math.log10(raw)));
 const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*factor>=raw-1e-12)*factor;
 const bottom=Math.floor(lo/step+1e-8)*step,top=Math.ceil(hi/step-1e-8)*step;
 const ticks=Array.from({length:Math.round((top-bottom)/step)+1},(_,i)=>bottom+i*step);
 return {top,bottom,step,ticks};
}
function tickLabel(k,v,step){
 const rate=rateKeys.has(k);
 const unit=rate?.01:(k==='cost'||k==='kwh')?1:Math.abs(v)>=1e6?1e6:Math.abs(v)>=1e3?1e3:1;
 const suffix=rate?'%':unit===1e6?'M':unit===1e3?'K':'';
 let digits=0;
 while(digits<4 && Math.abs(step/unit*10**digits-Math.round(step/unit*10**digits))>1e-7)digits++;
 return num(v/unit,digits).replace(/\.0+$/,'')+suffix;
}
function axes(m,scale,w,h,left,right,top,bottom,grid){
 const key=m.series[0],y=v=>top+(scale.top-v)/(scale.top-scale.bottom)*(h-bottom-top);
 let s='';
 for(const v of scale.ticks){
  const yy=y(v);
  if(grid||v===scale.bottom)s+=line(left,yy,w-right,yy,v===scale.bottom?'#cdd7e4':'#e1e7ef',grid==='dash'?'4 4':'');
  s+=t(left-8,yy+4,tickLabel(key,v,scale.step),'end');
 }
 return {y,s};
}
function drawLine(m,index,w,h,font){
 const n=m.items.length,keys=m.series,k=keys[0];
 const v=m.items.flatMap(g=>keys.map(k=>g.values[k]));
 let lo=Math.min(...v),hi=Math.max(...v);
 const scale=axisLimits(Math.max(0,lo-(hi-lo)*.04),hi+(hi-lo)*.03,Math.min(6,Math.max(3,Math.floor((h-30)/36))));
 const nChars=Math.max(...scale.ticks.map(v=>tickLabel(k,v,scale.step).length));
 const left=Math.ceil(nChars*font*.58)+12, right=9, top=10, bottom=26;
 let {s,y}=axes(m,scale,w,h,left,right,top,bottom,k==='target'?'dash':k==='cost');
 const step=(w-left-right)/Math.max(n-1,1),x=i=>n===1?(left+w-right)/2:left+i*step;
 const tickN=Math.min(n,Math.max(2,Math.floor((w-left-right)/(font*4.8))));
 for(let j=0;j<tickN;j++){
  const i=Math.round(j*(n-1)/Math.max(1,tickN-1));
  const tx=Math.min(w-font*1.94,Math.max(font*2,x(i)));
  s+=t(tx,h-5,monthLabel(m.items[i].label,false),'middle','',0,k==='target'?'style="fill:#2563eb"':'');
 }
 keys.forEach((key,j)=>{
  const path=m.items.map((g,i)=>x(i)+','+y(g.values[key])).join(' ');
  s+='<polyline points="'+path+'" stroke="'+m.colors[j]+'" stroke-width="'+Math.max(2.3,font*.195)+'" stroke-linejoin="round" stroke-linecap="round" fill="none"/>';
  if(m.markers||n<=3)m.items.forEach((g,i)=>{
   s+='<circle cx="'+x(i)+'" cy="'+y(g.values[key])+'" r="'+Math.min(font*.22,step*.32)+'" fill="'+m.colors[j]+'"/>';
  });
 });
 for(const [i,g] of m.items.entries()){
  const l=i?x(i)-step/2:left-4,r=i===n-1?w-1:x(i)+step/2;
  const selected=current().selection;
  const pin=selected?.chart===index&&selected.where.month===g.id;
  s+='<g '+mark(m,g,index)+'>'+rect(l,0,r-l,h,'transparent')+'<g class="'+(pin?'':'hover-zone')+'" pointer-events="none">'+line(x(i),top,x(i),h-bottom,'#7486a3','3 3');
  keys.forEach((key,j)=>s+='<circle cx="'+x(i)+'" cy="'+y(g.values[key])+'" r="4.2" fill="'+m.colors[j]+'" stroke="white" stroke-width="1.5"/>');
  s+='</g></g>';
 }
 return svg(w,h,s);
}
function drawBar(m,index,w,h,font){
 const k=m.series[0],items=m.items,step=h/items.length,max=Math.max(...items.map(g=>g.values[k]))||1;
 const values=items.map(g=>{
  const v=g.values[k];
  if(k==='unitCost')return '₹'+compact(v);
  if(k==='down')return v>=1000?compact(v):num(v,2);
  return k==='actual'?compact(v):precise(k,v);
 });
 const left=Math.ceil(Math.max(...items.map(g=>g.label.length))*font*.57)+8;
 const right=Math.ceil(Math.max(...values.map(v=>v.length))*font*.61)+12;
 const barHeight=Math.min(font*2.35,step*.61);
 let s='';
 items.forEach((g,i)=>{
  const y=(i+.5)*step,len=Math.max(0,w-left-right)*g.values[k]/max;
  s+='<g '+mark(m,g,index)+'>'+rect(0,i*step,w,step,'transparent')+t(left-9,y+font*.34,g.label,'end');
  s+=rect(left,y-barHeight/2,len,barHeight,m.colors[0],2,'mark')+t(left+len+7,y+font*.34,values[i],'start','data-text')+'</g>';
 });
 return svg(w,h,s);
}
function drawColumns(m,index,w,h,font){
 const items=m.items,n=items.length,stack=m.type==='stack',keys=m.series,first=keys[0];
 const max=Math.max(...items.flatMap(g=>keys.map(k=>g.values[k])));
 const scale=axisLimits(0,max,Math.max(3,Math.min(6,Math.round((h-62)/43))),true);
 const longest=Math.max(...scale.ticks.map(v=>tickLabel(first,v,scale.step).length));
 const left=longest*font*.56+12,right=4,slot=(w-left-right)/n;
 const angle=slot<font*.59*Math.max(...items.map(g=>g.label.length))+4;
 const narrowStack=stack && angle && slot<62;
 const bottom=narrowStack?Math.min(99,h*.44):angle?(stack?36:font*3.9+6):font*1.92;
 const gap=keys.length>1?Math.max(3,slot*.035):0;
 const bw=Math.min(font*(stack?5:6.3),Math.max(3,(slot*(keys.length>1?.78:.72)-gap)/keys.length));
 const dist=bw+gap;
 const block=bw*keys.length+gap*(keys.length-1);
 const textValue=(v,small=false)=>{
  if(first==='kwh')return num(v,1);
  if(stack)return v>=1e3?compact(v):num(v,1);
  if(m.dim==='shift')return compact(v,v>=1e6?(small?2:3):(small?1:2));
  return compact(v,small?(v<1e4?1:0):v>=1e6?2:1);
 };
 const values=items.flatMap(g=>keys.map(k=>g.values[k]));
 const room=keys.length>1?dist:slot;
 const short=room<font*3.45;
 const vlen=Math.max(...values.map(v=>textValue(v,short).length));
 const fs=short?12:font;
 const rotateVal=room<vlen*fs*.56+2;
 const top=rotateVal?Math.min(63,vlen*fs*.57+10):font+7;
 let {s,y}=axes(m,scale,w,h,left,right,top,bottom,stack);
 const dataLabel=(xx,yy,v)=>t(xx,yy-6,textValue(v,short),rotateVal?'start':'middle','data-text'+(short?' tiny':''),rotateVal?-68:0);
 items.forEach((g,i)=>{
  const xx=left+slot*(i+.5);
  if(stack){
   let val=0;
   m.columns.forEach(c=>{
    const v=g.sub[c.id]?.[first]||0;
    if(v<=0)return;
    const attr=interactive(g.label,[['Reason',c.label],['Downtime',precise('down',v)],['Machine total',precise('down',g.values.down)]],{machine:g.id,reason:c.id},index);
    s+='<g '+attr+'>'+rect(xx-bw/2,y(val+v),bw,y(val)-y(val+v),PBI[c.id],0,'mark')+'</g>';
    val+=v;
   });
   s+=dataLabel(xx,y(val),val);
  }else{
   s+='<g '+mark(m,g,index)+'>'+rect(xx-slot/2,0,slot,h,'transparent');
   keys.forEach((key,j)=>{
    const cx=xx-block/2+bw/2+j*dist,v=g.values[key];
    s+=rect(cx-bw/2,y(v),bw,y(0)-y(v),m.colors[j],2,'mark')+dataLabel(cx,y(v),v);
   });
   s+='</g>';
  }
  if(narrowStack){
   s+=t(xx+4,h-bottom+10,g.label,'end','tiny',-57);
  }else if(stack && angle){
   const words=g.label.split(' ');
   words.forEach((word,j)=>s+=t(xx,h-bottom+(j+1)*(font+2),word,'middle','tiny'));
  }else s+=t(xx+(angle?2:0),h-bottom+font+3,g.label,angle?'end':'middle','',angle?-49:0);
 });
 return svg(w,h,s);
}
function drawRing(m,index,w,h){
 if(!m.sum)return '<p class="empty">No values in this selection</p>';
 const total=m.sum, r=83,c=2*Math.PI*r;
 let offset=0,arcs='',list='';
 for(const s of m.slices){
  const proportion=s.v/total,len=proportion*c,separator=proportion===1?0:Math.min(2,len*.12);
  const pct=num(proportion*100,m.sort?2:1)+'%';
  const field=m.dim?'Production':m.sort?'Defect count':'Cost';
  const meta=[s.label,[[field,precise(s.key,s.v)],['Share',pct]],m.dim?{fuel:s.id}:null,index];
  if(len>0)arcs+='<circle '+interactive(...meta,'mark',false)+' cx="100" cy="100" r="'+r+'" fill="none" stroke="'+s.color+'" stroke-width="30" stroke-dasharray="'+(len-separator)+' '+(c-len+separator)+'" stroke-dashoffset="'+(-offset-separator/2)+'" transform="rotate(-90 100 100)"/>';
  offset+=len;
  list+='<div '+interactive(...meta,'slice-item')+'>'+dot(s.color)+'<span>'+esc(s.label)+'</span><b>'+pct+'</b></div>';
 }
 if(m.dim||m.sort){
  arcs+='<g text-anchor="middle" fill="#12233e" pointer-events="none"><text x="100" y="99" font-weight="700" font-size="25">'+compact(total,2)+'</text><text x="100" y="119" font-size="14" fill="#536279">'+(m.dim?'Vehicles':'Defects')+'</text></g>';
 }
 const width=Math.min(Math.floor(w*.425),h-3,430);
 return '<div class="ring-wrap"><svg width="'+width+'" height="'+width+'" viewBox="0 0 200 200">'+arcs+'</svg><div class="ring-list">'+list+'</div></div>';
}
function heatColor(x){
 const stops=[[134,239,172],[253,230,138],[252,165,165]];
 const j=x>=.5?1:0,t=x*2-j;
 return 'rgb('+stops[j].map((a,i)=>Math.round(a+(stops[j+1][i]-a)*t)).join(',')+')';
}
function drawMatrix(m,index){
 const k=m.series[0],cost=k==='unitCost';
 const fmt=v=>cost?'₹'+compact(v):precise(k,v);
 const vs=m.items.flatMap(g=>Object.values(g.sub).map(a=>a[k]));
 const lo=Math.min(...vs),hi=Math.max(...vs);
 let out='<div class="table-box"><table class="matrix '+(m.items.length>6?'dense':'')+'"><thead><tr><th scope="col">'+(m.dim==='city'?'Plant':'Model')+'</th>';
 for(const c of m.columns)out+='<th scope="col">'+esc(c.label)+'</th>';
 out+='<th scope="col">Total</th></tr></thead><tbody>';
 for(const g of m.items){
  out+='<tr><th scope="row">'+esc(g.label)+'</th>';
  for(const c of m.columns){
   const v=g.sub[c.id]?.[k];
   if(v==null){out+='<td>—</td>'; continue}
   const percent=hi===lo?.5:(v-lo)/(hi-lo);
   const att=interactive(g.label+' · '+c.label,[[names[k],precise(k,v)]],{[m.dim]:g.id,[m.by]:c.id},index);
   out+='<td '+att+' style="background:'+heatColor(k==='oee'?1-percent:percent)+'">'+fmt(v)+'</td>';
  }
  out+='<td class="total">'+fmt(g.values[k])+'</td></tr>';
 }
 return out+'</tbody><tfoot><tr><th scope="row">Total</th>'+m.columns.map(c=>'<th>'+fmt(c.values[k])+'</th>').join('')+'<th>'+fmt(m.total[k])+'</th></tr></tfoot></table></div>';
}
function plot(el,m,index){
 if(m.empty){el.innerHTML='<p class="empty">No data for these filters</p>';return}
 if(m.type==='matrix'){el.innerHTML=drawMatrix(m,index);return}
 if(m.type==='ring'){el.innerHTML=drawRing(m,index,el.clientWidth,el.clientHeight);return}
 let key='';
 if(m.series.length>1)key=legend(m.series.map((k,i)=>[names[k],m.colors[i]]));
 if(m.type==='stack')key=legend(m.columns.map(c=>[c.label,PBI[c.id]]));
 el.innerHTML=key+'<div class="graph"></div>';
 const graph=el.lastElementChild,w=graph.clientWidth,h=graph.clientHeight;
 const font=Math.min(18,Math.max(12,window.innerWidth*(el.closest('dialog')?.01:.0078)));
 const draw=m.type==='line'?drawLine:m.type==='bar'?drawBar:drawColumns;
 graph.innerHTML=draw(m,index,w,h,font);
}
