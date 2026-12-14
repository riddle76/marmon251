
'use strict';
const fitGroups={
 chest:'Στήθος',cable:'Πλάτη',row:'Πλάτη',pulldown:'Πλάτη',
 curl:'Δικέφαλοι',hammer:'Δικέφαλοι',tri:'Τρικέφαλοι',tridb:'Τρικέφαλοι',lateral:'Ώμοι',
 press:'Πόδια & γλουτοί',legcurl:'Πόδια & γλουτοί',ext:'Πόδια & γλουτοί',bridge:'Πόδια & γλουτοί',calf:'Πόδια & γλουτοί',squat:'Πόδια & γλουτοί',
 dead:'Κορμός',crunch:'Κορμός',bird:'Κορμός'
};
function fitChartDates(start,end){
 const dates=[], cursor=fitDayObj(start);
 for(let i=0;i<31&&dateKey(cursor)<=end;i++,cursor.setDate(cursor.getDate()+1))dates.push(dateKey(cursor));
 return dates;
}
function fitPeriodData(d,period){
 const [start,end]=fitDateRange(d,period);
 const days=fitChartDates(start,end), inside=r=>r.date>=start&&r.date<=end;
 return {start,end,days,device:(db.device||[]).filter(inside),logged:db.history.filter(inside)};
}
function fitChartDayValues(dateList,rows,key){
 const sums=new Map();
 for(const r of rows)if(Number.isFinite(r[key]))sums.set(r.date,(sums.get(r.date)||0)+r[key]);
 return dateList.map(date=>({date,value:sums.get(date)}));
}
function fitBarChart(title,source,points,format,variant=''){
 const actual=points.filter(p=>Number.isFinite(p.value));
 if(!actual.length)return '<p class="hint">Δεν υπάρχουν μετρήσεις για '+safe(title.toLowerCase())+' σε αυτή την περίοδο.</p>';
 const max=Math.max(1,...actual.map(p=>p.value));
 const compact=points.length>10;
 return '<section class="card '+safe(variant)+'"><span class="eyebrow">'+safe(source)+'</span><h3>'+safe(title)+'</h3>'+
 '<div class="chart-bars" style="--slots:'+points.length+'" aria-hidden="true">'+points.map((p,i)=>{
    const seen=Number.isFinite(p.value);
    const label=compact&&i!==0&&i!==points.length-1&&(i+1)%5!==0?'':String(Number(p.date.slice(-2)));
    return '<div class="chart-col" title="'+safe(fitDateLabel(p.date,true)+': '+(seen?format(p.value):'χωρίς μέτρηση'))+'"><div class="chart-track">'+
      (seen?'<span class="chart-bar" style="--height:'+(p.value/max*100).toFixed(2)+'%"></span>':'')+'</div><span class="chart-dim">'+label+'</span></div>';
 }).join('')+'</div>'+
 '<details><summary>Τιμές ανά ημέρα</summary><ul class="chart-reading">'+actual.map(p=>'<li>'+safe(fitDateLabel(p.date,true))+': <strong>'+safe(format(p.value))+'</strong></li>').join('')+'</ul></details></section>';
}
function renderFitExerciseChart(data,id){
 const display=$('#chart-exercise-results');
 if(!id){display.innerHTML='<p class="hint">Δεν υπάρχουν ολοκληρωμένα σετ Marmon Fit στην περίοδο για σύγκριση.</p>';return;}
 const sessions=data.logged.filter(h=>fitExerciseSets(h.sets[id]).length).sort((a,b)=>a.date.localeCompare(b.date));
 if(!sessions.length){display.innerHTML='<p class="hint">Δεν υπάρχουν ολοκληρωμένα σετ για αυτή την άσκηση στην περίοδο.</p>';return;}
 const weighted=sessions.some(h=>fitExerciseSets(h.sets[id]).some(r=>+r.weight>0));
 const points=sessions.map(h=>{
   const sets=fitExerciseSets(h.sets[id]);
   const best=[...sets].sort((a,b)=>weighted?(+b.weight-+a.weight||+b.reps-+a.reps):+b.reps-+a.reps)[0];
   return {date:h.date,sets,best,value:weighted?+best.weight:+best.reps,pain:h.feedback?.[id]?.pain};
 });
 const highest=new Map();
 for(const p of points)highest.set(p.date,Math.max(highest.get(p.date)??0,p.value));
 const chartPoints=data.days.map(date=>({date,value:highest.get(date)}));
 display.innerHTML='<p class="hint">'+(points.length<2?'Μία καταγραφή στην περίοδο. Χρειάζεται δεύτερη για να δεις τάση.':'Σύγκρινε κιλά μαζί με επαναλήψεις και τεχνική, όχι μόνο το ύψος της μπάρας.')+'</p>'+
 fitBarChart(weighted?'Μεγαλύτερο βάρος ανά ημέρα':'Περισσότερες επαναλήψεις σε ένα σετ','MARMON FIT',chartPoints,v=>v+(weighted?' kg':' επαναλ.'))+
 '<ul class="chart-note-list">'+points.slice().reverse().map(p=>'<li><strong>'+safe(fitDateLabel(p.date,true))+'</strong> · '+p.sets.length+' σετ<small>'+
 safe(p.sets.map(r=>(+r.weight>0?r.weight+' kg × ':'')+r.reps+' επαναλ.').join(' · '))+'</small>'+
 (p.pain&&p.pain!=='none'?'<small>Καταγράφηκε ενόχληση σε αυτή την άσκηση.</small>':p.pain==='none'?'<small>Χωρίς καταγεγραμμένη ενόχληση.</small>':'')+'</li>').join('')+'</ul>';
}
function fitDetailedReadings(rows){
 if(!rows.length)return '';
 const fmt=(r,k,unit)=>Number.isFinite(r[k])?r[k]+unit:'—';
 const entries=[...rows].sort((a,b)=>fitDeviceKey(b).localeCompare(fitDeviceKey(a)));
 const items=entries.map(r=>{
   const metrics=[
     ['Διάρκεια',r.durationSeconds===undefined?'—':fitDurationLabel(r.durationSeconds)],
     ['Ενεργές θερμίδες',fmt(r,'activeKcal',' kcal')],['Συνολικές θερμίδες',fmt(r,'totalKcal',' kcal')],
     ['Μέσοι παλμοί',fmt(r,'avgHr',' bpm')],['Μέγιστοι παλμοί',fmt(r,'maxHr',' bpm')],
     ['Ζώνη «Καύση λίπους»',fmt(r,'fat','′')]
   ];
   return '<li><strong>'+safe([fitDateLabel(r.date,true),r.time,r.type].filter(Boolean).join(' · '))+'</strong>'+fitCards(metrics)+'</li>';
 });
 return '<details class="card chart-extra"><summary><strong>Μετρήσεις Huawei ανά προπόνηση</strong> · '+rows.length+'</summary>'+
 '<p class="hint">Η παύλα σημαίνει ότι το ρολόι δεν έχει διαθέσιμη μέτρηση.</p><ul class="chart-note-list">'+items.join('')+'</ul></details>';
}
function fitChartComparison(data,period){
 const previousDay=fitDayObj(data.start);
 previousDay.setDate(previousDay.getDate()-1);
 const prev=fitPeriodData(dateKey(previousDay),period);
 const label=p=>fitDateLabel(p.start,true)+' – '+fitDateLabel(p.end,true);
 const days=p=>new Set([...p.device,...p.logged].map(r=>r.date)).size;
 const sets=p=>p.logged.reduce((n,h)=>n+Object.values(h.sets).reduce((k,rs)=>k+fitExerciseSets(rs).length,0),0);
 const total=(p,k,format)=>{
   const known=p.device.filter(r=>Number.isFinite(r[k]));
   return known.length?format(known.reduce((n,r)=>n+r[k],0))+' ('+known.length+'/'+p.device.length+')':'—';
 };
 const values=[
   ['Ημέρες με καταγραφές',days(data),days(prev)],
   ['Ολοκληρωμένα σετ Marmon Fit',data.logged.length?sets(data):'—',prev.logged.length?sets(prev):'—'],
   ['Ενεργές θερμίδες Huawei',total(data,'activeKcal',n=>n+' kcal'),total(prev,'activeKcal',n=>n+' kcal')],
   ['Διάρκεια Huawei',total(data,'durationSeconds',fitDurationLabel),total(prev,'durationSeconds',fitDurationLabel)]
 ];
 if(!days(data)&&!days(prev))return '';
 return '<details class="card chart-extra"><summary><strong>Σύγκριση με '+(period==='month'?'τον προηγούμενο μήνα':'την προηγούμενη εβδομάδα')+'</strong></summary>'+
 '<p class="hint">Ακολουθούν μόνο οι αποθηκευμένες μετρήσεις. Μια περίοδος που δεν έχει ολοκληρωθεί μπορεί να έχει λιγότερες καταγραφές. Στην παρένθεση φαίνεται πόσες μετρήσεις είχαν τιμή.</p>'+
 '<table class="chart-compare"><thead><tr><th scope="col">Μέτρηση</th><th scope="col">'+safe(label(data))+'</th><th scope="col">'+safe(label(prev))+'</th></tr></thead><tbody>'+
 values.map(([name,now,then])=>'<tr><th scope="row">'+safe(name)+'</th><td>'+safe(now)+'</td><td>'+safe(then)+'</td></tr>').join('')+'</tbody></table></details>';
}
function renderFitCharts(){
 const formDate=$('#chart-date'), period=$('#chart-period').value==='month'?'month':'week';
 const selected=fitValidDay(formDate.value)?formDate.value:dateKey();
 const data=fitPeriodData(selected,period);
 $('#chart-range').textContent=fitDateLabel(data.start,true)+' έως '+fitDateLabel(data.end,true)+' '+data.end.slice(0,4);
 const days=new Set([...data.device,...data.logged].map(r=>r.date)).size;
 const sets=data.logged.reduce((n,h)=>n+Object.values(h.sets).reduce((k,rs)=>k+fitExerciseSets(rs).length,0),0);
 const coverage=(k,format)=>{
   const known=data.device.filter(r=>Number.isFinite(r[k]));
   return known.length?format(known.reduce((n,r)=>n+r[k],0))+' ('+known.length+'/'+data.device.length+' μετρήσεις)':'—';
 };
 $('#chart-trends').innerHTML='<div class="card"><h3>Σύνολο περιόδου</h3>'+fitCards([['Ημέρες με καταγραφές',days],['Ολοκληρωμένα σετ',sets],['Ενεργές θερμίδες Huawei',coverage('activeKcal',n=>n+' kcal')],['Συνολικές θερμίδες Huawei',coverage('totalKcal',n=>n+' kcal')],['Διάρκεια Huawei',coverage('durationSeconds',fitDurationLabel)],['Ζώνη «Καύση λίπους» Huawei',coverage('fat',n=>n+'′')]])+
 '<p class="hint">Οι θερμίδες είναι εκτίμηση. Τα λεπτά ζώνης παλμών δεν μετρούν λίπος που έχασες. Κενή μπάρα σημαίνει ότι δεν υπάρχει μέτρηση, όχι ότι δεν γυμνάστηκες.</p></div>'+
 fitBarChart('Ενεργές θερμίδες ανά ημέρα','HUAWEI HEALTH',fitChartDayValues(data.days,data.device,'activeKcal'),n=>n+' kcal')+
 fitBarChart('Διάρκεια προπόνησης ανά ημέρα','HUAWEI HEALTH',fitChartDayValues(data.days,data.device,'durationSeconds'),fitDurationLabel,'chart-time')+
 fitChartComparison(data,period)+fitDetailedReadings(data.device);
 const muscle=new Map(), exercised=new Set();
 for(const h of data.logged)for(const [id,rs] of Object.entries(h.sets)){
   const n=fitExerciseSets(rs).length;
   if(!n)continue;
   exercised.add(id);
   const name=fitGroups[id]||'Άλλη ομάδα';
   muscle.set(name,(muscle.get(name)||0)+n);
 }
 const biggest=Math.max(1,...muscle.values());
 $('#chart-groups').innerHTML='<section class="card"><span class="eyebrow">MARMON FIT</span><h3>Σετ ανά μυϊκή ομάδα</h3>'+
 (muscle.size?[...muscle].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'el')).map(([name,n])=>'<div class="chart-line"><span>'+safe(name)+'</span><span aria-hidden="true"><i style="--width:'+(n/biggest*100).toFixed(1)+'%"></i></span><b>'+n+' σετ</b></div>').join('')+
 '<p class="hint">Κάθε ολοκληρωμένο σετ μετρά μία φορά, στην κύρια ομάδα της άσκησης. Δεν είναι μέτρηση μυϊκής μάζας.</p>':
 '<p class="hint">Δεν υπάρχουν καταχωρισμένα σετ για την περίοδο. Τα screenshots του Huawei δεν αρκούν για κατανομή ανά μυϊκή ομάδα.</p>')+'</section>';
 const picker=$('#chart-exercise'), prior=picker.value;
 picker.innerHTML=exercised.size?[...exercised].sort((a,b)=>ex[a].name.localeCompare(ex[b].name,'el')).map(id=>'<option value="'+safe(id)+'">'+safe(ex[id].name)+'</option>').join(''):'<option value="">Καμία άσκηση στην περίοδο</option>';
 picker.disabled=!exercised.size;
 if(exercised.has(prior))picker.value=prior;
 renderFitExerciseChart(data,picker.value);
}
function initFitCharts(){
 const d=$('#chart-date'),period=$('#chart-period');
 const last=[...db.history,...(db.device||[])].map(r=>r.date).filter(k=>fitValidDay(k)&&k<=dateKey()).sort().at(-1);
 d.value=last||dateKey();
 d.onchange=period.onchange=renderFitCharts;
 $('#chart-exercise').onchange=()=>{
   const date=fitValidDay(d.value)?d.value:dateKey();
   renderFitExerciseChart(fitPeriodData(date,period.value==='month'?'month':'week'),$('#chart-exercise').value);
 };
 const shift=step=>{
   const selected=fitValidDay(d.value)?d.value:dateKey(), mode=period.value;
   const [start]=fitDateRange(selected,mode);
   const date=fitDayObj(start);
   if(mode==='month')date.setMonth(date.getMonth()+step);
   else date.setDate(date.getDate()+step*7);
   d.value=dateKey(date);renderFitCharts();
 };
 $('#chart-prev').onclick=()=>shift(-1);
 $('#chart-next').onclick=()=>shift(1);
}
