
'use strict';
const fitDeviceMetrics={durationSeconds:[1,86400],activeKcal:[0,20000],totalKcal:[0,20000],avgHr:[20,250],maxHr:[20,250],load:[0,10000],warm:[0,1440],fat:[0,1440],aerobic:[0,1440],anaerobic:[0,1440],extreme:[0,1440]};
const fitZoneLabels={warm:'Ζέσταμα',fat:'«Καύση λίπους»',aerobic:'Αερόβια',anaerobic:'Αναερόβια',extreme:'Ακραία'};
const fitMonths=['ιαν','φεβ','μαρ','απρ','μαι','ιουν','ιουλ','αυγ','σεπ','οκτ','νοε','δεκ'];
const fitDayObj=d=>new Date(d+'T12:00:00');
const fitDateLabel=(d,short=false)=>new Intl.DateTimeFormat('el-GR',short?{day:'numeric',month:'short'}:{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(fitDayObj(d));
const fitValidDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(+fitDayObj(d))&&dateKey(fitDayObj(d))===d;
function validFitDeviceRecord(r){
 if(!r||typeof r!=='object'||Array.isArray(r)||!fitValidDay(r.date)||typeof r.time!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$|^$/.test(r.time))return false;
 if(typeof r.type!=='string'||r.type.length>80||typeof r.loadLabel!=='string'||r.loadLabel.length>40)return false;
 const keys=Object.keys(fitDeviceMetrics);
 return Object.keys(r).every(k=>keys.includes(k)||['date','time','type','loadLabel'].includes(k))
 &&keys.some(k=>r[k]!==undefined)
 &&keys.every(k=>r[k]===undefined||Number.isInteger(r[k])&&r[k]>=fitDeviceMetrics[k][0]&&r[k]<=fitDeviceMetrics[k][1])
 &&!(r.activeKcal>r.totalKcal)&&!(r.avgHr>r.maxHr);
}
const fitDeviceKey=r=>r.date+'T'+r.time;
function validDeviceRecords(rows){
 return rows===undefined||Array.isArray(rows)&&rows.length<=3000&&rows.every(validFitDeviceRecord)&&new Set(rows.map(fitDeviceKey)).size===rows.length;
}
function fitDurationLabel(s){
 const m=Math.floor(s/60),sec=s%60;
 return m+'′'+String(sec).padStart(2,'0')+'″';
}
function readFitDuration(value){
 if(!/^\d{1,4}:[0-5]\d(?::[0-5]\d)?$/.test(value))return NaN;
 return value.split(':').reduce((n,k)=>n*60+Number(k),0);
}
function parseFitScreen(raw){
 const s=raw.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\r/g,'').replace(/[ \t]+/g,' ').slice(0,12000);
 const out={};
 const number='(\\d{1,5})';
 const read=(key,label,unit='',allowBefore=false)=>{
   const sep='[ :·|\\n]{0,8}';
   const suffix=unit?'\\s*(?:'+unit+')':'(?!\\d)';
   const hit=s.match(new RegExp('(?:'+label+')'+sep+number+suffix,'u'))||
      (allowBefore&&s.match(new RegExp(number+suffix+sep+'(?:'+label+')','u')));
   if(hit){const n=Number(hit[1]),limits=fitDeviceMetrics[key];if(n>=limits[0]&&n<=limits[1])out[key]=n;}
 };
 read('activeKcal','ενεργες θερμιδες|active calories','kcal');
 read('totalKcal','συνολικες θερμιδες|total calories|συνολο','kcal',true);
 if(out.totalKcal===undefined&&out.activeKcal!==undefined){
   const lines=s.split('\n'),active=lines.findIndex(l=>/ενεργες θερμιδες|active calories/.test(l));
   const top=active>0?lines.slice(0,active).join('\n').match(/(?:^|\n)\s*(\d{1,5})[ \n]*kcal[ \t]*(?=\n|$)/u):null;
   if(top&&+top[1]>=out.activeKcal&&+top[1]<=20000)out.totalKcal=+top[1];
 }
 read('avgHr','μεσος καρδιακοι παλμοι|μεσοι καρδιακοι παλμοι|μεσος παλμος|average heart rate');
 read('maxHr','μεγιστο(?:ς)?(?: καρδιακοι παλμοι| παλμος)?|max(?:imum)? heart rate');
 read('load','φορτος ασκησης|training load');
 for(const [key,label] of Object.entries({warm:'ζεσταμα|warm.up',fat:'καυση λιπους|fat.burning',aerobic:'(?<!αν)αεροβια|(?<!an)aerobic',anaerobic:'αναεροβια|ανερ\\.?|anaerobic',extreme:'ακραια|extreme'})) read(key,label,'λεπτ?\\.?|min\\.?',true);
 const duration=s.match(/(?:διαρκεια|duration)[ :\n]*(\d{1,4}:[0-5]\d(?::[0-5]\d)?)/u);
 if(duration){const n=readFitDuration(duration[1]);if(n>=1&&n<=86400)out.durationSeconds=n;}
 const date=s.match(/(?:^|[\s,])(\d{1,2}) +([α-ω]+)\.? +(\d{4})(?:[ ,]+([012]?\d:[0-5]\d))?/u);
 if(date){
   const month=fitMonths.findIndex(x=>date[2].startsWith(x))+1;
   const candidate=date[3]+'-'+String(month).padStart(2,'0')+'-'+date[1].padStart(2,'0');
   if(month&&fitValidDay(candidate)){out.date=candidate;if(date[4]&&Number(date[4].split(':')[0])<24)out.time=date[4].padStart(5,'0');}
 }
 if(/ενδυναμωση|strength training/.test(s))out.type='Ενδυνάμωση';
 if(out.load!==undefined&&/χαμηλος|χαμηλη|\blow\b/.test(s))out.loadLabel='Χαμηλός';
 return out;
}
let fitAnalysisInit=false,fitAnalysisOpen=false,fitAnalysisPeriod='day',fitAnalysisUrls=[];
const fitForm=()=>$('#analysis-form');
const fitMessage=s=>{$('#analysis-message').textContent=s};
function fitDateRange(d,period){
 const first=fitDayObj(d),last=fitDayObj(d);
 if(period==='week'){
   first.setDate(first.getDate()-((first.getDay()+6)%7));
   last.setTime(first.getTime());last.setDate(last.getDate()+6);
 }else if(period==='month'){
   first.setDate(1);last.setMonth(last.getMonth()+1,0);
 }
 return [dateKey(first),dateKey(last)];
}
function fitCards(metrics){
 return '<div class="analysis-metrics">'+metrics.map(([label,value])=>'<div><small>'+safe(label)+'</small><strong>'+safe(value)+'</strong></div>').join('')+'</div>';
}
const fitExerciseSets=rows=>(rows||[]).filter(r=>r.done);
function fitShowExercise(id,sets,older,feedback){
 const performed=sets.map(r=>(+r.weight>0?r.weight+' kg × ':'')+r.reps).join(' · ');
 const pain=feedback?.pain&&feedback.pain!=='none';
 let comparison='Δεν υπάρχει προηγούμενη καταγραφή για σύγκριση.';
 if(older.length){
   const prev=older.map(r=>(+r.weight>0?r.weight+' kg × ':'')+r.reps).join(' · ');
   const current=sets.filter(r=>+r.weight>0).sort((a,b)=>+b.weight-+a.weight||+b.reps-+a.reps)[0];
   const earlier=older.find(r=>current&&+r.reps===+current.reps);
   comparison='Πριν: '+prev+(earlier&&+current.weight>+earlier.weight?' · Μεγαλύτερο βάρος σε ίδιες επαναλήψεις.':'');
 }
 return '<li><strong>'+safe(ex[id].name)+'</strong><br>'+safe(performed)+'<small>'+safe(comparison)+'</small>'+
 (pain?'<small>Καταγράφηκε ενόχληση. Μην αυξήσεις το φορτίο σε αυτή την κίνηση.</small>':
 feedback?.pain==='none'?'<small>Καταγράφηκε χωρίς ενόχληση.</small>':'')+'</li>';
}
function refreshFitAnalysis(){
 if(!fitAnalysisInit||!fitAnalysisOpen)return;
 const all=db.device||[], full=db.history;
 const dayInput=$('#analysis-day'), d=fitValidDay(dayInput.value)?dayInput.value:dateKey();
 const recent=[...new Set([...full.map(h=>h.date),...all.map(r=>r.date)])].filter(fitValidDay).sort().reverse();
 const dayOptions=$('#analysis-days');
 dayOptions.innerHTML='<option value="">Διάλεξε καταγραφή</option>'+recent.slice(0,370).map(date=>'<option value="'+safe(date)+'">'+safe(fitDateLabel(date))+'</option>').join('');
 dayOptions.value=recent.includes(d)?d:'';
 const [start,end]=fitDateRange(d,fitAnalysisPeriod);
 const inRange=r=>r.date>=start&&r.date<=end;
 const device=all.filter(inRange).sort((a,b)=>fitDeviceKey(a).localeCompare(fitDeviceKey(b)));
 const logged=full.filter(inRange).slice().sort((a,b)=>a.date.localeCompare(b.date));
 const period=fitAnalysisPeriod;
 let html='<div class="dayhead"><strong>'+safe(period==='day'?fitDateLabel(d):fitDateLabel(start,true)+' έως '+fitDateLabel(end,true))+'</strong></div>';
 if(!device.length&&!logged.length)html+='<p class="hint">Δεν υπάρχουν καταγραφές για την περίοδο. Αυτό δεν σημαίνει ότι δεν προπονήθηκες.</p>';
 if(period!=='day'){
   const sums=(key,format)=>{const vals=device.filter(r=>r[key]!==undefined);return vals.length?format(vals.reduce((n,r)=>n+r[key],0))+' ('+vals.length+'/'+device.length+' μετρήσεις)':'—';};
   const n=new Set([...device.map(r=>r.date),...logged.map(h=>h.date)]).size;
   const sets=logged.reduce((n,h)=>n+Object.values(h.sets).reduce((a,r)=>a+fitExerciseSets(r).length,0),0);
   html+='<div class="card"><h3>Σύνοψη περιόδου</h3>'+fitCards([['Ημέρες με καταγραφές',n],['Σετ Marmon Fit',sets],['Ενεργές θερμίδες ρολογιού',sums('activeKcal',n=>n+' kcal')],['Διάρκεια από ρολόι',sums('durationSeconds',fitDurationLabel)]])+'<p class="hint">Τα σύνολα αφορούν μόνο τις διαθέσιμες μετρήσεις. Μία προπόνηση μπορεί να εμφανίζεται και στις δύο πηγές.</p></div>';
   const counts=new Map();
   for(const h of logged)for(const [id,rs] of Object.entries(h.sets)){const n=fitExerciseSets(rs).length;if(n)counts.set(id,(counts.get(id)||0)+n);}
   if(counts.size)html+='<div class="card"><h3>Ασκήσεις της περιόδου</h3><ul class="analysis-list">'+[...counts].sort((a,b)=>b[1]-a[1]).map(([id,n])=>'<li>'+safe(ex[id].name)+' · '+n+' σετ</li>').join('')+'</ul></div>';
 }
 for(const r of device){
   const data=[['Διάρκεια',r.durationSeconds===undefined?'—':fitDurationLabel(r.durationSeconds)],['Ενεργές θερμίδες',r.activeKcal===undefined?'—':r.activeKcal+' kcal'],['Συνολικές θερμίδες',r.totalKcal===undefined?'—':r.totalKcal+' kcal'],['Μέσοι / μέγιστοι παλμοί',(r.avgHr??'—')+' / '+(r.maxHr??'—')+' bpm'],['Φόρτος Huawei',(r.load??'—')+(r.loadLabel?' · '+r.loadLabel:'')]];
   const zones=Object.entries(fitZoneLabels).filter(([id])=>r[id]!==undefined);
   html+='<article class="card"><span class="eyebrow">HUAWEI HEALTH · '+safe(fitDateLabel(r.date,true)+(r.time?' · '+r.time:''))+'</span><h3>'+safe(r.type||'Μέτρηση ρολογιού')+'</h3>'+fitCards(data)+
   (zones.length?'<h4>Ζώνες παλμών</h4>'+fitCards(zones.map(([id,label])=>[label,r[id]+'′'])):'')+
   '<p class="hint">Οι θερμίδες είναι εκτίμηση της συνεδρίας. Η ζώνη «Καύση λίπους» δεν μετρά απώλεια λίπους ούτε θερμίδες ανά άσκηση.</p><button type="button" data-edit-device="'+safe(fitDeviceKey(r))+'">Επεξεργασία μέτρησης</button></article>';
 }
 for(const h of logged){
   const list=Object.entries(h.sets).filter(([,rs])=>fitExerciseSets(rs).length);
   html+='<article class="card"><span class="eyebrow">MARMON FIT · '+safe(fitDateLabel(h.date,true))+'</span><h3>'+safe(days[h.day].title)+'</h3><ul class="analysis-list">'+list.map(([id,rs])=>{
      const before=full.filter(p=>p.date<h.date&&fitExerciseSets(p.sets[id]).length).sort((a,b)=>b.date.localeCompare(a.date))[0];
      return fitShowExercise(id,fitExerciseSets(rs),fitExerciseSets(before?.sets[id]),h.feedback?.[id]);
   }).join('')+'</ul>'+(h.note?'<p>'+safe(h.note)+'</p>':'')+(h.followup?'<p class="hint">Επόμενη ημέρα: '+safe(h.followup)+'</p>':'')+'</article>';
 }
 if(device.length&&!logged.length)html+='<p class="hint">Δεν υπάρχουν σετ από το Marmon Fit για αυτή την περίοδο. Από το ρολόι μόνο δεν βγαίνει σύγκριση ανά άσκηση.</p>';
 $('#analysis-results').innerHTML=html;
}
function fitFillForm(data,{clear=false}={}){
 const form=fitForm();
 if(clear)form.reset();
 for(const [key,val] of Object.entries(data)){
   const input=form.elements.namedItem(key);
   if(input)input.value=key==='durationSeconds'?Math.floor(val/60)+':'+String(val%60).padStart(2,'0'):val;
 }
}
function initFitAnalysis(){
 fitAnalysisInit=true;$('#analysis-day').value=dateKey();fitFillForm({date:dateKey()});
 const view=open=>{
   fitAnalysisOpen=open;
   for(const s of ['.intro','#tabs','#workout','#history'])$(s).hidden=open;
   $('#analysis').hidden=!open;
   for(const [id,on] of [['#fit-show-workout',!open],['#fit-show-analysis',open]]){
     $(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));
   }
   refreshFitAnalysis();
 };
 const fromAddress=()=>view(location.hash==='#analysis');
 const go=open=>{
   try{
     if(open!==(location.hash==='#analysis'))history.pushState(null,'',open?'#analysis':location.pathname+location.search);
   }catch{}
   view(open);
 };
 $('#fit-show-workout').onclick=()=>go(false);
 $('#fit-show-analysis').onclick=()=>go(true);
 window.addEventListener('popstate',fromAddress);
 window.addEventListener('hashchange',fromAddress);
 fromAddress();
 $('#analysis-period').onchange=e=>{fitAnalysisPeriod=e.target.value;refreshFitAnalysis()};
 const choose=d=>{if(fitValidDay(d)){ $('#analysis-day').value=d;fitForm().elements.namedItem('date').value=d;refreshFitAnalysis();}};
 $('#analysis-day').onchange=e=>choose(e.target.value);
 $('#analysis-days').onchange=e=>choose(e.target.value);
 $('#analysis-results').onclick=e=>{
   const key=e.target.closest('[data-edit-device]')?.dataset.editDevice;
   if(!key)return;
   const r=(db.device||[]).find(x=>fitDeviceKey(x)===key);
   if(r){fitFillForm(r,{clear:true});$('#analysis-details').open=true;fitMessage('Επεξεργασία μέτρησης. Έλεγξε και αποθήκευσε.');$('#analysis-details').scrollIntoView();}
 };
 const interpret=raw=>{
   const parsed=parseFitScreen(raw);
   fitFillForm(parsed);
   fitMessage(Object.keys(fitDeviceMetrics).some(k=>parsed[k]!==undefined)?'Συμπληρώθηκαν όσες ενδείξεις αναγνωρίστηκαν. Έλεγξε ημερομηνία και αριθμούς.':'Δεν αναγνωρίστηκαν ενδείξεις. Συμπλήρωσε τα πεδία από το screenshot.');
 };
 $('#analysis-read').onclick=()=>interpret($('#analysis-text').value);
 $('#analysis-images').onchange=async e=>{
   const target=$('#analysis-images-preview');
   fitAnalysisUrls.forEach(u=>URL.revokeObjectURL(u));fitAnalysisUrls=[];target.replaceChildren();
   const files=[...e.target.files].slice(0,3).filter(f=>(f.type.startsWith('image/')||/\.(png|jpe?g|webp|heic)$/i.test(f.name))&&f.size<=15000000);
   for(const f of files){const i=document.createElement('img');i.alt='Προεπισκόπηση screenshot';i.src=URL.createObjectURL(f);fitAnalysisUrls.push(i.src);target.append(i);}
   if(!files.length){fitMessage('Διάλεξε μια εικόνα έως 15 MB.');return;}
   if(typeof TextDetector!=='function'){fitMessage('Στο iPhone, αντέγραψε το κείμενο από τις Φωτογραφίες με «Ζωντανό κείμενο» ή γράψε τις ενδείξεις.');return;}
   try{
     const detector=new TextDetector(), data=[];
     for(const i of target.querySelectorAll('img')){await i.decode();data.push((await detector.detect(i)).map(t=>t.rawValue).join('\n'));}
     $('#analysis-text').value=data.join('\n');interpret($('#analysis-text').value);
   }catch{fitMessage('Δεν διαβάστηκε αυτόματα το screenshot. Χρησιμοποίησε επικόλληση κειμένου ή συμπλήρωσε τα πεδία.');}
 };
 $('#analysis-import').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   try{
     if(f.size>64000)throw Error();
     const obj=JSON.parse(await f.text());
     if(obj.format!=='marmon-fit-workout'||obj.version!==1||!validFitDeviceRecord(obj.workout))throw Error();
     fitFillForm(obj.workout,{clear:true});fitMessage('Η μέτρηση είναι έτοιμη. Έλεγξε την ημερομηνία και πάτησε «Αποθήκευση μέτρησης».');
   }catch{fitMessage('Το αρχείο δεν είναι έγκυρη μέτρηση Marmon Fit. Δεν άλλαξε τίποτα.');}
   e.target.value='';
 };
 fitForm().onsubmit=e=>{
   e.preventDefault();
   const f=new FormData(fitForm()), r={date:f.get('date'),time:f.get('time'),type:f.get('type').trim(),loadLabel:f.get('loadLabel').trim()};
   for(const k of Object.keys(fitDeviceMetrics)){const v=f.get(k).trim();if(v)r[k]=k==='durationSeconds'?readFitDuration(v):Number(v);}
   if(!validFitDeviceRecord(r)){fitMessage('Βάλε τουλάχιστον μία έγκυρη μέτρηση. Έλεγξε διάρκεια, παλμούς και ότι οι ενεργές θερμίδες δεν ξεπερνούν τις συνολικές.');return;}
   const prior=db.device,rest=(prior||[]).filter(x=>fitDeviceKey(x)!==fitDeviceKey(r));
   if(rest.length===(prior||[]).length&&rest.length>=3000){fitMessage('Συμπληρώθηκε το όριο των 3.000 μετρήσεων. Καμία δεν διαγράφηκε.');return;}
   if(rest.length!==(prior||[]).length&&!confirm('Να ενημερωθεί η μέτρηση Huawei με την ίδια ημερομηνία και ώρα; Τα σετ δεν αλλάζουν.'))return;
   db.device=[...rest,r];
   if(!save()){if(prior===undefined)delete db.device;else db.device=prior;fitMessage('Η μέτρηση δεν αποθηκεύτηκε.');return;}
   $('#analysis-day').value=r.date;fitAnalysisPeriod='day';$('#analysis-period').value='day';refreshFitAnalysis();fitMessage('Η μέτρηση αποθηκεύτηκε σε αυτή τη συσκευή.');
   $('#analysis-results').scrollIntoView({block:'start'});
 };
}
