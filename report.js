/* Report definitions and calculations. All filters are page-local. */
'use strict';
const {labels,columns:col} = AUTO_DATA;
const names = {
 city:'Plant City', year:'Year', shift:'Shift', model:'Vehicle Model', line:'Line Number', lineId:'Line ID',
 fuel:'Fuel Type', month:'Month', reason:'Downtime Reason', machine:'Machine Type',
 actual:'Total Production', target:'Target Production', attainment:'Target Achievement %',
 defects:'Total Defective Units', defectRate:'Defect Rate %', rejected:'Total Rejected Units',
 oee:'OEE %', availability:'Machine Availability %', performance:'Performance Rate %', quality:'Quality Rate %',
 down:'Total Downtime Hours', run:'Total Running Hours', reworked:'Total Reworked Units', rejection:'Rejection Rate %',
 cost:'Total Production Cost (₹ Cr)', unitCost:'Cost per Vehicle', material:'Material Cost (₹ Cr)',
 labour:'Labour Cost (₹ Cr)', energy:'Energy Cost (₹ Cr)', rework:'Rework Cost (₹ Cr)', overhead:'Overhead Cost (₹ Cr)',
 kwh:'Energy per Vehicle (kWh)', paint:'Paint', fitment:'Fitment', electrical:'Electrical', other:'Other'
};
const PBI=['#118DFF','#12239E','#E66C37','#6B007B','#E044A7','#744EC2','#D9B300','#D64550'];
const blue='#2563EB', amber='#F59E0B', red='#EF4444', green='#10B981', purple='#7C3AED', teal='#0D9488';
const fuels={Petrol:blue, Diesel:amber, Hybrid:'#8B5CF6', CNG:green, Electric:'#06B6D4'};
const pages = [
 {
  name:'Production Overview', slug:'production', icon:'overview',
  title:'Automobile Manufacturing & Production Analytics',
  filters:['city','year','shift','model','line'],
  kpis:['actual','target','attainment','defects','defectRate','rejected'],
  charts:[
   {type:'line',title:'Actual vs Target Production Trend',dim:'month',series:['target','actual'],colors:[PBI[0],amber]},
   {type:'bar',title:'Plant-wise Production Analysis',dim:'city',series:['actual'],extra:['attainment'],colors:[PBI[0]]},
   {type:'column',title:'Production by Vehicle Model',dim:'model',series:['actual'],extra:['attainment'],colors:[PBI[0]]},
   {type:'ring',title:'Production by Fuel Type',dim:'fuel',series:['actual']},
   {type:'column',title:'Shift-wise Production Analysis',dim:'shift',series:['actual','target'],extra:['attainment'],colors:[amber,blue]}
  ]
 },
 {
  name:'Machine Performance', slug:'machines', icon:'gear',
  title:'Machine Performance & Downtime Analysis',
  filters:['city','year','lineId','shift','model'],
  kpis:['oee','availability','performance','quality','down','run'],
  charts:[
   {type:'line',title:'Monthly Downtime Trend',dim:'month',series:['down'],extra:['availability','oee'],colors:[red]},
   {type:'bar',title:'Downtime by Reason',dim:'reason',series:['down'],colors:[amber]},
   {type:'stack',title:'Downtime by Machine Type',dim:'machine',by:'reason',series:['down']},
   {type:'bar',title:'Plant-wise OEE Analysis',dim:'city',series:['oee'],extra:['performance','quality'],colors:[green]},
   {type:'matrix',title:'Production Line Efficiency Heatmap',dim:'city',by:'line',series:['oee']}
  ]
 },
 {
  name:'Quality Control',slug:'quality',icon:'shield',
  title:'Quality Control & Defect Analysis',
  filters:['city','year','model','shift','line'],
  kpis:['reworked','actual','defectRate','rejection','defects','rejected'],
  charts:[
   {type:'line',title:'Monthly Defect Rate Trend',dim:'month',series:['defectRate'],extra:['rejection','defects'],colors:[red],markers:true},
   {type:'ring',title:'Defect Category Distribution',series:['paint','fitment','electrical','other'],sort:true},
   {type:'bar',title:'Plant-wise Defect Rate',dim:'city',series:['defectRate'],extra:['rejection','defects'],colors:[red]},
   {type:'column',title:'Reworked vs Rejected Units by Shift',dim:'shift',series:['rejected','reworked'],extra:['rejection'],colors:[red,blue]},
   {type:'matrix',title:'Vehicle Model Defect Rate Heatmap',dim:'model',by:'shift',series:['defectRate']}
  ]
 },
 {
  name:'Cost Analysis',slug:'cost',icon:'rupee',
  title:'Production Cost & Efficiency Analysis',
  filters:['shift','year','city','model','line'],
  kpis:['cost','unitCost','material','labour','energy','rework'],
  charts:[
   {type:'line',title:'Monthly Production Cost Trend (₹ Cr)',dim:'month',series:['cost'],extra:['unitCost','actual'],colors:[purple],markers:true},
   {type:'bar',title:'Cost per Vehicle by Plant',dim:'city',series:['unitCost'],extra:['actual','cost'],colors:[teal]},
   {type:'ring',title:'Non-Material Cost Breakdown',series:['energy','rework','labour','overhead']},
   {type:'column',title:'Energy Consumption per Vehicle (kWh)',dim:'model',series:['kwh'],extra:['unitCost','actual'],colors:[amber]},
   {type:'matrix',title:'Plant-wise Cost per Vehicle Heatmap',dim:'city',by:'shift',series:['unitCost']}
  ]
 }
];
const allRows=Array.from({length:col.Actual_Units.length},(_,i)=>i);
const rateKeys=new Set(['attainment','defectRate','oee','availability','performance','quality','rejection']);
const costKeys=new Set(['cost','material','labour','energy','rework','overhead']);
function matches(filters, skip) {
 const tests = Object.entries(filters).filter(([k,set])=>k!==skip && set.size).map(([k,set])=>[col[k],set]);
 if(!tests.length) return allRows;
 return allRows.filter(i=>tests.every(([values,set])=>set.has(values[i])));
}
function selectedRows(rows,selection){
 if(!selection) return rows;
 const tests=Object.entries(selection.where);
 return rows.filter(i=>tests.every(([key,id])=>col[key][i]===id));
}
function divide(a,b){return b?a/b:0}
function measure(rows){
 // Accumulate the source quantities so every ratio (including totals) is weighted correctly.
 let actual=0,target=0,defects=0,rejected=0,reworked=0,good=0,planned=0,running=0,stopped=0;
 let goodSeconds=0,actualSeconds=0,paint=0,fitment=0,electrical=0,other=0;
 let total=0,material=0,labour=0,energy=0,rework=0,overhead=0,kwh=0;
 for(const i of rows){
  actual+=col.Actual_Units[i]; target+=col.Target_Units[i]; defects+=col.Defective_Units[i];
  rejected+=col.Rejected_Units[i]; reworked+=col.Reworked_Units[i]; good+=col.First_Pass_Good_Units[i];
  planned+=col.Planned_Production_Minutes[i]; running+=col.Run_Time_Minutes[i]; stopped+=col.Downtime_Minutes[i];
  goodSeconds+=col.First_Pass_Good_Units[i]*col.Ideal_Cycle_Seconds[i];
  actualSeconds+=col.Actual_Units[i]*col.Ideal_Cycle_Seconds[i];
  paint+=col.Paint_Defects[i]; fitment+=col.Fitment_Defects[i]; electrical+=col.Electrical_Defects[i]; other+=col.Other_Defects[i];
  total+=col.Total_Production_Cost_INR[i]; material+=col.Material_Cost_INR[i]; labour+=col.Labour_Cost_INR[i];
  energy+=col.Energy_Cost_INR[i]; rework+=col.Rework_Cost_INR[i]; overhead+=col.Overhead_Cost_INR[i]; kwh+=col.Energy_kWh[i];
 }
 const cr=10000000;
 return {actual,target,defects,rejected,reworked,paint,fitment,electrical,other,
  attainment:divide(actual,target),defectRate:divide(defects,actual),rejection:divide(rejected,actual),
  oee:divide(goodSeconds,planned*60),availability:divide(running,planned),performance:divide(actualSeconds,running*60),
  quality:divide(good,actual),down:stopped/60, run:running/60, cost:total/cr, material:material/cr,
  labour:labour/cr, energy:energy/cr, rework:rework/cr, overhead:overhead/cr, unitCost:divide(total,actual), kwh:divide(kwh,actual)};
}
function groups(rows,key,by){
 const buckets=labels[key].map(()=>[]);
 for(const i of rows) buckets[col[key][i]].push(i);
 return buckets.flatMap((bucket,id)=>{
  if(!bucket.length)return [];
  const sub=by?Object.fromEntries(groups(bucket,by).map(g=>[g.id,g.values])):null;
  return [{id,label:labels[key][id],values:measure(bucket),sub}];
 });
}
function chartModel(spec,rows){
 const m={...spec,empty:!rows.length};
 if(m.empty)return m;
 const key=spec.series[0];
 if(spec.dim){
  m.items=groups(rows,spec.dim,spec.by);
  if(!['line','matrix'].includes(spec.type)) m.items.sort((a,b)=>b.values[key]-a.values[key]);
 }
 if(spec.by){m.columns=groups(rows,spec.by);m.total=measure(rows)}
 if(spec.type==='ring'){
  if(spec.dim) m.slices=m.items.map(g=>({label:g.label,id:g.id,v:g.values[key],color:fuels[g.label],key}));
  else{
   const v=measure(rows);
   m.slices=spec.series.map((k,i)=>({label:names[k].replace(' Cost (₹ Cr)',''),key:k,v:v[k],color:PBI[i]}));
   if(spec.sort) m.slices.sort((a,b)=>b.v-a.v).forEach((s,i)=>s.color=PBI[i]);
  }
  m.sum=m.slices.reduce((s,x)=>s+x.v,0);
 }
 return m;
}
function computeReport(page,filters,selection){
 const base=matches(filters),rows=selectedRows(base,selection);
 return {count:rows.length,totals:measure(rows),charts:page.charts.map((spec,index)=>chartModel(spec,selection?.chart===index?base:rows))};
}
const numberFormats=Array.from({length:5},(_,d)=>new Intl.NumberFormat('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}));
function num(v,d=0){return numberFormats[d].format(v)}
function precise(key,v){
 if(v==null)return '—';
 if(rateKeys.has(key))return num(v*100,2)+'%';
 if(costKeys.has(key))return '₹'+num(v,2)+' Cr';
 if(key==='unitCost')return '₹'+num(v,2);
 if(key==='kwh')return num(v,2)+' kWh';
 if(key==='down'||key==='run') return num(v,2)+' h';
 return num(v);
}
function compact(v,d=2){
 if(v>=1e6)return num(v/1e6,d)+'M';
 if(v>=1e3)return num(v/1e3,d)+'K';
 return num(v,Number.isInteger(v)?0:d);
}
function cardValue(k,v){
 if(rateKeys.has(k)||k==='unitCost')return precise(k,v);
 if(costKeys.has(k))return num(v,2);
 return compact(v);
}
