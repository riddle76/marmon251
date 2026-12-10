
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
function fitEndTime(time,seconds){
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time||'')||!Number.isInteger(seconds)||seconds<=0||seconds>86400)return '—';
 const [h,m]=time.split(':').map(Number);
 const minutes=h*60+m+Math.round(seconds/60), wrap=minutes%1440;
 return '≈ '+String(Math.floor(wrap/60)).padStart(2,'0')+':'+String(wrap%60).padStart(2,'0')+(minutes>=1440?' (+1 ημέρα)':'');
}
function refreshFitEndPreview(){
 const f=fitForm().elements;
 $('#analysis-end-time').value=fitEndTime(f.namedItem('time').value,readFitDuration(f.namedItem('durationSeconds').value.trim()));
}
function readFitDuration(value){
 if(/^\d{1,4}$/.test(value))return Number(value)*60;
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


function parseFitPhoto(photo){
 const simplify=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
 const lines=(photo.lines||[]).filter(l=>l.b&&l.text).map(l=>({...l,t:simplify(l.text),cx:(l.b.x0+l.b.x1)/2,cy:(l.b.y0+l.b.y1)/2}));
 const width=Math.max(1,...lines.map(l=>l.b.x1));
 const text=photo.text||'';
 const r={};
 const headings=parseFitScreen(text);
 for(const k of ['date','time','type']) if(headings[k]!==undefined)r[k]=headings[k];
 if(!r.type&&/ενδυναμωση|strength training/.test(simplify(text)))r.type='Ενδυνάμωση';
 const near=(label,regex,{below=true,maxY=.16,maxX=.25,minConfidence=48}={})=>{
   const candidates=[];
   for(const l of lines.filter(x=>label.test(x.t))){
     for(const m of lines){
       const match=m.t.match(regex);if(!match||m.c<minConfidence)continue;
       if(m===l){candidates.push({match,score:0,line:m});continue;}
       const dx=below?Math.min(Math.abs(m.cx-l.cx),Math.abs(m.b.x0-l.b.x0)):m.b.x0-l.b.x1;
       const dy=below?m.b.y0-l.b.y1:Math.abs(m.cy-l.cy);
       if((below?dy<-.022*width:dx<-.02*width)||dy>maxY*width||dx>maxX*width)continue;
       candidates.push({match,score:Math.abs(dx)*(below?1.7:.045)+Math.abs(dy)*(below?1:3.5),line:m});
     }
   }
   candidates.sort((x,y)=>x.score-y.score);
   return candidates[0];
 };
 const put=(key,hit,fn=Number)=>{
   if(!hit)return;
   const val=fn(hit.match[1]),limits=fitDeviceMetrics[key];
   if(Number.isInteger(val)&&val>=limits[0]&&val<=limits[1])r[key]=val;
 };

 const kcalMark='[kκ][cс][aαа][liι1|]';
 const activeMark='(?:ενεργ[α-ω]*(?:\\s+θερμ[α-ω.]*)?|active\\s+calories)';
 const fatMark='(?:καυ[σc][ηn]\\s+λιπ[α-ω.]*|fat[ .-]burning)';
 const fatLabel=new RegExp(fatMark,'u');
 put('activeKcal',near(new RegExp('^'+activeMark+'(?:\\s|$)','u'),new RegExp('^(?:'+activeMark+'[ :·]+)?(\\d{1,5})\\s*'+kcalMark+'$','u'),{maxY:.13,maxX:.22}));
 function recoverLit(label,unit,max){
   const rows=text.split('\n').map(simplify).filter(Boolean);
   const hits=new Set();
   const same=new RegExp('^'+label+'[ :·]*(\\d{1,5})\\s*'+unit+'$','u');
   const reverse=new RegExp('^(\\d{1,5})\\s*'+unit+'[ :·]+'+label+'$','u');
   const single=new RegExp('^'+label+'[ :]?$','u'), val=new RegExp('^(\\d{1,5})\\s*'+unit+'$','u');
   rows.forEach((s,i)=>{
     const hit=s.match(same)||s.match(reverse)||(single.test(s)&&rows[i+1]?.match(val));
     if(hit&&+hit[1]<=max)hits.add(+hit[1]);
   });
   return hits.size===1?[...hits][0]:undefined;
 }
 if(r.activeKcal===undefined){
   const v=recoverLit(activeMark,kcalMark,20000);
   if(v!==undefined)r.activeKcal=v;
 }

 put('durationSeconds',near(/διαρκεια|duration/,/^(?:διαρκεια |duration )?(\d{1,4}:[0-5]\d(?::[0-5]\d)?)$/u,{maxY:.13,maxX:.22}),readFitDuration);
 put('avgHr',near(/μεσ[οη][ςι] (?:καρδιακο|παλμ)|average heart rate/,/^(?:μεσ[οη][ςι] .*? )?(\d{2,3})(?:\s*bpm)?$/u,{maxX:.20}));
 put('maxHr',near(/^μεγιστο(?:ς)?(?: |$)|^max(?:imum)? heart rate/,/^(?:μεγιστο(?:ς)? )?(\d{2,3})(?:\s*bpm)?$/u,{maxX:.20}));
 const load=near(/φορτος ασκησης|training load/,/^(\d(?:\s*\d){0,3})(?:\s+(χαμηλ[οη]ς?|μετρι[οη]ς?|υψηλ[οη]ς?|low|moderate|high))?$/u,{maxY:.11,maxX:.20});
 put('load',load,s=>Number(s.replace(/\s+/g,'')));
 if(load&&r.load!==undefined&&load.match[2]){
   const label=load.match[2];
   r.loadLabel=/^(χαμηλ|low)/.test(label)?'Χαμηλός':/^(μετρι|moderate)/.test(label)?'Μέτριος':'Υψηλός';
 }
 put('totalKcal',near(/συνολικες θερμιδες|total calories|συνολο/,/^(?:συνολικες θερμιδες |total calories |συνολο )?(\d{1,5})\s*kcal$/u,{maxY:.14,maxX:.22}));
 if(r.totalKcal===undefined&&r.activeKcal!==undefined){
   const active=lines.find(l=>/ενεργες θερμιδες|active calories/.test(l.t));
   const dateLine=lines.find(l=>/\b\d{1,2} +(?:ιαν|φεβ|μαρ|απρ|μαι|ιουν|ιουλ|αυγ|σεπ|οκτ|νοε|δεκ)[α-ω]*\.? +\d{4}\b/u.test(l.t));
   if(active){
     const boundary=lines.filter(l=>l.b.y0<active.b.y0&&/εχετε ηδη|καταναλωσει|this week|^μετρηση$|^measurement$/.test(l.t)).reduce((y,l)=>Math.min(y,l.b.y0),active.b.y0);
     const low=dateLine?dateLine.b.y1+.01*width:Math.max(.34*width,active.b.y0-.78*width);
     const top=lines.filter(l=>l.b.y0>=low&&l.b.y1<boundary&&l.c>=55&&l.b.y1-l.b.y0>=.04*width).map(l=>{
        const match=l.t.match(/^(\d{2,5})(?: *[.·,]{2,}| *[kκ][cс][aαа][lι1])?$/u);
        return match&&+match[1]>=r.activeKcal&&+match[1]<=20000?{match,rank:l.b.y1-l.b.y0}:null;
     }).filter(Boolean).sort((x,y)=>y.rank-x.rank);
     if(top.length===1||top.length>1&&top[0].rank>1.3*top[1].rank)put('totalKcal',top[0]);
   }
 }
 for(const [key,label] of Object.entries({warm:/ζεσταμα|warm.up/,fat:fatLabel,aerobic:/(?<!αν)αεροβια|(?<!an)aerobic/,anaerobic:/αναεροβια|ανερ\.?|anaerobic/,extreme:/ακραια|extreme/})){
   const hit=near(label,/^(\d{1,3})\s*(?:λεπτ?\.?|min\.?)$/u,{below:false,maxY:.027,maxX:.66,minConfidence:50});
   if(hit)put(key,hit);
   else {
     const zero=near(label,/^[0oο]{1,2}\s*(?:λεπτ?\.?|min\.?|aen\.)$/u,{below:false,maxY:.019,maxX:.66,minConfidence:35});
     if(zero)r[key]=0;
   }
 }
 if(r.fat===undefined){
   const v=recoverLit(fatMark,'(?:λεπτ?\\.?|min\\.?)',1440);
   if(v!==undefined)r.fat=v;
 }
 return r;
}
function mergeFitPhotos(texts){
 const list=texts.map(parseFitPhoto);
 if(new Set(list.map(r=>r.date).filter(Boolean)).size>1||new Set(list.map(r=>r.time).filter(Boolean)).size>1)return {error:'Οι εικόνες δείχνουν διαφορετικές ημερομηνίες ή ώρες. Διάλεξε εικόνες μίας προπόνησης.'};
 const record={}, ambiguous=new Set();
 for(const r of list)for(const [k,v] of Object.entries(r)){
   if(ambiguous.has(k))continue;
   if(Object.hasOwn(record,k)&&record[k]!==v){delete record[k];ambiguous.add(k);}
   else record[k]=v;
 }
 if(record.activeKcal>record.totalKcal){delete record.totalKcal;ambiguous.add('totalKcal');}
 if(record.avgHr>record.maxHr){delete record.maxHr;ambiguous.add('maxHr');}
 return {record,ambiguous:[...ambiguous]};
}
let fitAnalysisInit=false,fitAnalysisOpen=false,fitAnalysisPeriod='all',fitAnalysisUrls=[];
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
 return '<li><details class="exercise-fold"><summary><strong>'+safe(ex[id].name)+'</strong> · '+sets.length+' σετ</summary><p>'+safe(performed)+'</p><small>'+safe(comparison)+'</small>'+
 (pain?'<small>Καταγράφηκε ενόχληση. Μην αυξήσεις το φορτίο σε αυτή την κίνηση.</small>':
 feedback?.pain==='none'?'<small>Καταγράφηκε χωρίς ενόχληση.</small>':'')+'</details></li>';
}
function fitDeleteButton(source,key){
 return '<button type="button" class="fit-delete" data-delete-'+source+'="'+safe(key)+'">Διαγραφή προπόνησης</button>';
}
function fitLastFromHistory(history){
 const last={};
 for(const h of history)for(const [id,rs] of Object.entries(h.sets)){
   if(fitExerciseSets(rs).length)last[id]=rs.map(r=>({weight:r.weight,setup:h.feedback?.[id]?.setup||''}));
 }
 return last;
}
function fitDeleteSession(source,key){
 const isDevice=source==='device', rows=isDevice?(db.device||[]):db.history;
 const index=isDevice?rows.findIndex(r=>fitDeviceKey(r)===key):Number(key);
 const entry=key!==''&&Number.isInteger(index)?rows[index]:null;
 if(!entry||blocked)return false;
 const title=isDevice?(entry.type||'Μέτρηση ρολογιού'):days[entry.day].title;
 const date=fitDateLabel(entry.date)+(entry.time?' στις '+entry.time:'');
 if(!confirm('Να διαγραφεί μόνο αυτή η καταγραφή;\n\n'+title+' · '+date+'\n'+(isDevice?'Huawei Health':'Marmon Fit')+'\n\nΟι υπόλοιπες καταγραφές δεν θα αλλάξουν.'))return false;
 if(!snapshot(true)){
   toast('Δεν έγινε διαγραφή. Δεν μπόρεσε να δημιουργηθεί τοπικό αντίγραφο.');
   return false;
 }
 const current=db;
 const remaining=rows.filter((_,i)=>i!==index);
 const next=isDevice?{...db,device:remaining}:{...db,history:remaining,last:fitLastFromHistory(remaining)};
 if(!isDevice&&!remaining.some(h=>h.id===entry.id)){
   next.drafts={...db.drafts};
   for(const [k,d] of Object.entries(next.drafts))if(d.savedId===entry.id){
     const {savedId,...draftData}=d;
     next.drafts[k]=draftData;
   }
 }
 db=next;
 if(!save()){db=current;toast('Η διαγραφή δεν αποθηκεύτηκε. Δεν άλλαξε καμία καταγραφή.');return false;}
 return true;
}
function fitSessionCard(source,title,summary,body,deviceKey){
 return '<details class="card fit-session"'+(deviceKey===undefined?'':' data-fit-device="'+safe(deviceKey)+'"')+'><summary><span class="session-name"><small>'+safe(source)+'</small><strong>'+safe(title)+'</strong></span><span class="session-mini">'+safe(summary)+'</span></summary><div class="session-body">'+body+'</div></details>';
}
function refreshFitAnalysis(){
 if(!fitAnalysisInit||!fitAnalysisOpen)return;
 const all=db.device||[], full=db.history;
 const dayInput=$('#analysis-day'), d=fitValidDay(dayInput.value)?dayInput.value:dateKey();
 const recent=[...new Set([...full.map(h=>h.date),...all.map(r=>r.date)])].filter(fitValidDay).sort().reverse();
 const dayOptions=$('#analysis-days');
 dayOptions.innerHTML='<option value="">Διάλεξε καταγραφή</option>'+recent.slice(0,370).map(date=>'<option value="'+safe(date)+'">'+safe(fitDateLabel(date))+'</option>').join('');
 dayOptions.value=recent.includes(d)?d:'';
 const period=fitAnalysisPeriod, showAll=period==='all';
 $('#analysis-date-filter').hidden=showAll;
 const [start,end]=fitDateRange(d,period);
 const inRange=r=>fitValidDay(r.date)&&(showAll||(r.date>=start&&r.date<=end));
 const device=all.filter(inRange);
 const logged=full.filter(inRange);
 const title=showAll?'Όλες οι καταγραφές':period==='day'?fitDateLabel(d):fitDateLabel(start,true)+' έως '+fitDateLabel(end,true);
 let html='<div class="dayhead"><strong>'+safe(title)+'</strong></div>';
 if(!device.length&&!logged.length)html+='<p class="hint">'+(showAll?'Δεν υπάρχουν αποθηκευμένες προπονήσεις σε αυτή τη συσκευή.':'Δεν υπάρχουν καταγραφές για την επιλεγμένη περίοδο.')+'</p>';
 if(period==='week'||period==='month'){
   const sums=(key,format)=>{const vals=device.filter(r=>r[key]!==undefined);return vals.length?format(vals.reduce((n,r)=>n+r[key],0))+' ('+vals.length+'/'+device.length+' μετρήσεις)':'—';};
   const n=new Set([...device.map(r=>r.date),...logged.map(h=>h.date)]).size;
   const sets=logged.reduce((n,h)=>n+Object.values(h.sets).reduce((a,r)=>a+fitExerciseSets(r).length,0),0);
   html+='<div class="card"><h3>Σύνοψη περιόδου</h3>'+fitCards([['Ημέρες με καταγραφές',n],['Σετ Marmon Fit',sets],['Ενεργές θερμίδες ρολογιού',sums('activeKcal',n=>n+' kcal')],['Συνολικές θερμίδες ρολογιού',sums('totalKcal',n=>n+' kcal')],['Ζώνη «Καύση λίπους»',sums('fat',n=>n+'′')],['Διάρκεια από ρολόι',sums('durationSeconds',fitDurationLabel)]])+'<p class="hint">Τα σύνολα αφορούν μόνο τις διαθέσιμες μετρήσεις. Μία προπόνηση μπορεί να εμφανίζεται και στις δύο πηγές.</p></div>';

 }
 const sessions=[];
 for(const r of device){
   const data=[['Ώρα έναρξης',r.time||'—'],['Ώρα λήξης (υπολογισμός)',fitEndTime(r.time,r.durationSeconds)],['Διάρκεια',r.durationSeconds===undefined?'—':fitDurationLabel(r.durationSeconds)],['Ενεργές θερμίδες',r.activeKcal===undefined?'—':r.activeKcal+' kcal'],['Συνολικές θερμίδες',r.totalKcal===undefined?'—':r.totalKcal+' kcal'],['Ζώνη «Καύση λίπους»',r.fat===undefined?'—':r.fat+'′'],['Μέσοι / μέγιστοι παλμοί',(r.avgHr??'—')+' / '+(r.maxHr??'—')+' bpm'],['Φόρτος Huawei',(r.load??'—')+(r.loadLabel?' · '+r.loadLabel:'')]];
   const zones=Object.entries(fitZoneLabels).filter(([id])=>id!=='fat'&&r[id]!==undefined);

   const body=fitCards(data)+(zones.length?'<h4>Ζώνες παλμών</h4>'+fitCards(zones.map(([id,label])=>[label,r[id]+'′'])):'')+
   '<p class="hint">Οι θερμίδες είναι εκτίμηση της συνεδρίας. Η ζώνη «Καύση λίπους» δεν μετρά απώλεια λίπους ούτε θερμίδες ανά άσκηση.</p><button type="button" data-edit-device="'+safe(fitDeviceKey(r))+'">Επεξεργασία μέτρησης</button>'+fitDeleteButton('device',fitDeviceKey(r));
   const quick=[fitDateLabel(r.date,true),r.time,r.durationSeconds!==undefined?fitDurationLabel(r.durationSeconds):'',r.activeKcal!==undefined?r.activeKcal+' ενεργές kcal':''].filter(Boolean).join(' · ');
   sessions.push([fitDeviceKey(r),fitSessionCard('Huawei Health',r.type||'Μέτρηση ρολογιού',quick,body,fitDeviceKey(r))]);
 }
 for(const h of logged){
   const list=Object.entries(h.sets).filter(([,rs])=>fitExerciseSets(rs).length);
   const sets=list.reduce((n,[,rs])=>n+fitExerciseSets(rs).length,0);
   const body='<ul class="analysis-list">'+list.map(([id,rs])=>{
      const before=full.filter(p=>p.date<h.date&&fitExerciseSets(p.sets[id]).length).sort((a,b)=>b.date.localeCompare(a.date))[0];
      return fitShowExercise(id,fitExerciseSets(rs),fitExerciseSets(before?.sets[id]),h.feedback?.[id]);
   }).join('')+'</ul>'+(h.note?'<p>'+safe(h.note)+'</p>':'')+(h.followup?'<p class="hint">Επόμενη ημέρα: '+safe(h.followup)+'</p>':'');
   const quick=[fitDateLabel(h.date,true),sets+' σετ',h.elapsed>0?fitDurationLabel(Math.round(h.elapsed/1000)):''].filter(Boolean).join(' · ');
   sessions.push([h.date,fitSessionCard('Marmon Fit',days[h.day].title,quick,body+fitDeleteButton('history',full.indexOf(h)))]);
 }
 sessions.sort((x,y)=>y[0].localeCompare(x[0]));
 html+=sessions.map(([,card])=>card).join('');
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
 refreshFitEndPreview();
}
function initFitAnalysis(){
 fitAnalysisInit=true;
 $('#analysis-day').value=[...db.history,...(db.device||[])].map(r=>r.date).filter(fitValidDay).sort().at(-1)||dateKey();
 fitFillForm({date:dateKey()});

 initFitCharts();
 const view=page=>{
   fitAnalysisOpen=page==='analysis';
   for(const s of ['.intro','#tabs','#workout','#history'])$(s).hidden=page!=='workout';
   $('#analysis').hidden=page!=='analysis';
   $('#fit-charts').hidden=page!=='charts';
   for(const [id,on] of [['#fit-show-workout',page==='workout'],['#fit-show-analysis',page==='analysis'],['#fit-show-charts',page==='charts']]){
     $(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));
   }
   if(page==='analysis')refreshFitAnalysis();
   if(page==='charts')renderFitCharts();
 };
 const current=()=>location.hash==='#analysis'?'analysis':location.hash==='#charts'?'charts':'workout';
 const fromAddress=()=>view(current());
 const go=page=>{
   try{
     if(page!==current())history.pushState(null,'',page==='workout'?location.pathname+location.search:'#'+page);
   }catch{}
   view(page);
 };
 $('#fit-show-workout').onclick=()=>go('workout');
 $('#fit-show-analysis').onclick=()=>go('analysis');
 $('#fit-show-charts').onclick=()=>go('charts');
 window.addEventListener('popstate',fromAddress);
 window.addEventListener('hashchange',fromAddress);
 fromAddress();
 $('#analysis-period').onchange=e=>{fitAnalysisPeriod=e.target.value;refreshFitAnalysis()};
 const choose=d=>{if(fitValidDay(d)){ $('#analysis-day').value=d;fitForm().elements.namedItem('date').value=d;refreshFitAnalysis();}};
 $('#analysis-day').onchange=e=>choose(e.target.value);
 $('#analysis-days').onchange=e=>choose(e.target.value);
 let editingDeviceKey=null;
 $('#analysis-results').onclick=e=>{
   const del=e.target.closest('[data-delete-device],[data-delete-history]');
   if(del){
     const deviceKey=del.dataset.deleteDevice, isDevice=deviceKey!==undefined;
     if(!fitDeleteSession(isDevice?'device':'history',isDevice?deviceKey:del.dataset.deleteHistory))return;
     if(isDevice&&editingDeviceKey===deviceKey){
       editingDeviceKey=null;resetPhotos();
       fitFillForm({date:dateKey()},{clear:true});$('#analysis-details').open=false;fitMessage('');
     }
     render();
     $('#analysis-period').focus({preventScroll:true});
     toast('Η καταγραφή διαγράφηκε. Κρατήθηκε τοπικό αντίγραφο πριν τη διαγραφή.');
     return;
   }
   const key=e.target.closest('[data-edit-device]')?.dataset.editDevice;
   if(!key)return;
   const r=(db.device||[]).find(x=>fitDeviceKey(x)===key);
   if(r){editingDeviceKey=key;fitFillForm(r,{clear:true});$('#analysis-details').open=true;fitMessage('Επεξεργασία μέτρησης. Έλεγξε και αποθήκευσε.');$('#analysis-details').scrollIntoView();}
 };


 let photoRun=0, analyzing=false, photoBatch=[], photoFields={},photoConflict=false;
 const userFields=new Set();
 const inputPhotos=$('#analysis-images'), photoPreview=$('#analysis-images-preview'), photoClear=$('#analysis-clear-images');
 const saveButton=fitForm().querySelector('[type=submit]');
 fitForm().addEventListener('input',e=>{if(e.target.name)userFields.add(e.target.name);if(['time','durationSeconds'].includes(e.target.name))refreshFitEndPreview();});
 for(const id of ['#analysis-day','#analysis-days'])$(id).addEventListener('change',()=>userFields.add('date'));
 const status=s=>{$('#analysis-photo-status').textContent=s};
 const busy=v=>{analyzing=v;saveButton.disabled=v;inputPhotos.disabled=v;photoClear.disabled=v;};
 const resetPhotos=(clearValues=false)=>{
   ++photoRun;busy(false);
   fitAnalysisUrls.forEach(u=>URL.revokeObjectURL(u));fitAnalysisUrls=[];photoPreview.replaceChildren();
   if(clearValues)for(const k of Object.keys(photoFields))if(!userFields.has(k))fitForm().elements.namedItem(k).value='';
   photoFields={};photoBatch=[];photoConflict=false;userFields.clear();photoClear.hidden=true;inputPhotos.value='';status('');
   refreshFitEndPreview();
 };
 $('#analysis-results').addEventListener('click',e=>{if(e.target.closest('[data-edit-device]'))resetPhotos();});
 photoClear.onclick=()=>{resetPhotos(true);fitMessage('');status('Καθαρίστηκαν οι φωτογραφίες. Μπορείς να διαλέξεις εικόνες άλλης προπόνησης.');};
 inputPhotos.onchange=async e=>{
   if(analyzing)return;
   const files=[...e.target.files].filter(f=>/^(?:image\/(?:png|jpe?g|webp|heic|heif)|)$/i.test(f.type)&&f.size<=15000000);
   e.target.value='';
   if(!files.length){status('Διάλεξε μέχρι δύο screenshots έως 15 MB το καθένα.');return;}
   const additions=[];
   for(const f of files){
     const key=[f.name,f.size,f.lastModified].join('|');
     if(!photoBatch.some(x=>x.key===key)&&!additions.some(x=>x.key===key))additions.push({f,key});
   }
   if(photoBatch.length+additions.length>2){status('Έχεις ήδη εικόνες σε αυτή την προπόνηση. Για άλλη προπόνηση, πάτησε «Καθάρισμα φωτογραφιών» πρώτα.');return;}
   const fresh=photoBatch.length===0;
   for(const p of additions){
     const i=document.createElement('img');i.alt='Προεπισκόπηση screenshot';i.src=URL.createObjectURL(p.f);fitAnalysisUrls.push(i.src);photoPreview.append(i);
     photoBatch.push({key:p.key,img:i,result:null});
   }
   const run=++photoRun;
   fitMessage('');photoClear.hidden=false;busy(true);
   status(photoBatch.length+' εικόνες στη φόρμα. Ξεκινά η αυτόματη ανάγνωση…');
   try{
     const pending=photoBatch.filter(p=>!p.result);
     if(pending.length){
       const scans=await recognizeFitPhotos(pending.map(p=>p.img),s=>{if(run===photoRun)status(s);});
       if(run!==photoRun)return;
       pending.forEach((p,i)=>{p.result=scans[i]});
     }
     const merged=mergeFitPhotos(photoBatch.map(p=>p.result));
     photoConflict=!!merged.error;
     if(merged.error){status(merged.error+' Πάτησε «Καθάρισμα φωτογραφιών» πριν αποθηκεύσεις.');return;}
     const r=merged.record, count=Object.keys(fitDeviceMetrics).filter(k=>r[k]!==undefined).length;
     if(!count){status('Δεν διαβάστηκαν αριθμοί. Δοκίμασε καθαρό screenshot ή συμπλήρωσε όσα πεδία ξέρεις.');return;}
     for(const k of merged.ambiguous)if(!userFields.has(k)&&photoFields[k]!==undefined){
       fitForm().elements.namedItem(k).value='';delete photoFields[k];
     }
     if(fresh&&!r.date&&!userFields.has('date'))fitForm().elements.namedItem('date').value='';
     const apply=Object.fromEntries(Object.entries(r).filter(([k])=>!userFields.has(k)));
     fitFillForm(apply);
     Object.assign(photoFields,apply);
     const highlights=[];
     if(r.activeKcal!==undefined)highlights.push('ενεργές '+r.activeKcal+' kcal');
     if(r.fat!==undefined)highlights.push('ζώνη «Καύση λίπους» '+r.fat+'′');
     const missing=[];
     if(r.activeKcal===undefined||r.totalKcal===undefined)missing.push('«Λεπτομέρειες» για τις θερμίδες');
     if(r.fat===undefined)missing.push('«Διαγράμματα» για τα λεπτά της ζώνης');
     status(photoBatch.length+' εικόνες · '+count+' μετρήσεις'+(highlights.length?': '+highlights.join(', '):'')+'. '+(missing.length?(photoBatch.length<2?'Μπορείς να προσθέσεις '+missing.join(' και ')+'. ':'Ό,τι δεν διαβάστηκε καθαρά μένει για προαιρετική συμπλήρωση. '):'')+(!r.date&&!userFields.has('date')?'Διάλεξε ημερομηνία. ':'')+(merged.ambiguous.length?'Κάποιες ενδείξεις διέφεραν. ':'')+'Έλεγξε και αποθήκευσε.');
   }catch{
     if(run===photoRun)status('Δεν ολοκληρώθηκε η ανάγνωση. Διάλεξε ξανά την ίδια εικόνα για νέα δοκιμή ή συμπλήρωσε όσα πεδία ξέρεις. Δεν αποθηκεύτηκε τίποτα.');
   }finally{
     if(run===photoRun)busy(false);
   }
 };
 $('#analysis-import').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   try{
     if(f.size>64000)throw Error();
     const obj=JSON.parse(await f.text());
     if(obj.format!=='marmon-fit-workout'||obj.version!==1||!validFitDeviceRecord(obj.workout))throw Error();
     resetPhotos();fitFillForm(obj.workout,{clear:true});Object.keys(obj.workout).forEach(k=>userFields.add(k));fitMessage('Η μέτρηση είναι έτοιμη. Έλεγξε την ημερομηνία και πάτησε «Αποθήκευση μέτρησης».');
   }catch{fitMessage('Το αρχείο δεν είναι έγκυρη μέτρηση Marmon Fit. Δεν άλλαξε τίποτα.');}
   e.target.value='';
 };
 fitForm().onsubmit=e=>{
   e.preventDefault();
   const form=fitForm(), inputs=form.elements;
   const fail=(message,field)=>{
     fitMessage(message);
     const element=field&&inputs.namedItem(field);
     if(element){
       const section=element.closest('details');
       if(section)section.open=true;
       element.focus();
     }
   };
   if(analyzing)return fail('Η ανάγνωση των φωτογραφιών δεν έχει τελειώσει ακόμη.');
   if(photoConflict)return fail('Οι φωτογραφίες είναι από διαφορετικές προπονήσεις. Πάτησε «Καθάρισμα φωτογραφιών» και κράτησε μόνο όσες είναι από τη σωστή προπόνηση.');
   const f=new FormData(form), r={date:f.get('date'),time:f.get('time'),type:f.get('type').trim(),loadLabel:f.get('loadLabel').trim()};
   if(!fitValidDay(r.date))return fail('Συμπλήρωσε την ημερομηνία της προπόνησης. Δεν αποθηκεύτηκε ακόμη.', 'date');
   if(inputs.namedItem('time').validity.badInput||!/^(?:(?:[01]\d|2[0-3]):[0-5]\d)?$/.test(r.time))
     return fail('Έλεγξε την ώρα έναρξης ή άφησέ την κενή.', 'time');
   for(const [k,[min,max]] of Object.entries(fitDeviceMetrics)){
     const input=inputs.namedItem(k), v=f.get(k).trim();
     if(!v&&!input.validity.badInput)continue;
     const number=k==='durationSeconds'?readFitDuration(v):Number(v);
     if(input.validity.badInput||!Number.isInteger(number)||number<min||number>max){
       return fail(k==='durationSeconds'?'Έλεγξε τη διάρκεια: βάλε ολόκληρα λεπτά (π.χ. 45) ή λεπτά:δευτερόλεπτα (π.χ. 45:30), έως 24 ώρες.':
         'Έλεγξε το πεδίο «'+input.closest('label').textContent.trim()+'»: βάλε ακέραιο από '+min+' έως '+max+' ή άφησέ το κενό.', k);
     }
     r[k]=number;
   }
   if(r.activeKcal>r.totalKcal)return fail('Οι ενεργές θερμίδες δεν μπορούν να ξεπερνούν τις συνολικές. Έλεγξε και τις δύο τιμές.', 'totalKcal');
   if(r.avgHr>r.maxHr)return fail('Οι μέσοι παλμοί δεν μπορούν να ξεπερνούν τους μέγιστους. Έλεγξε και τις δύο τιμές.', 'maxHr');
   if(!validFitDeviceRecord(r))return fail('Συμπλήρωσε τουλάχιστον μία μέτρηση, όπως διάρκεια ή θερμίδες.');
   const prior=db.device,key=fitDeviceKey(r),rest=(prior||[]).filter(x=>fitDeviceKey(x)!==key);
   if(rest.length===(prior||[]).length&&rest.length>=3000)return fail('Συμπληρώθηκε το όριο των 3.000 μετρήσεων. Καμία δεν διαγράφηκε.');
   if(rest.length!==(prior||[]).length&&!confirm('Υπάρχει ήδη μέτρηση για '+fitDateLabel(r.date)+(r.time?' στις '+r.time:' χωρίς ώρα έναρξης')+'. Θέλεις να την ενημερώσεις;')){
     return fail('Δεν έγινε αλλαγή. Αν είναι άλλη προπόνηση την ίδια μέρα, βάλε τη δική της ώρα έναρξης.', 'time');
   }
   db.device=[...rest,r];
   if(!save()){
     if(prior===undefined)delete db.device;else db.device=prior;
     return fail(blocked?'Τα υπάρχοντα δεδομένα χρειάζονται έλεγχο. Δεν άλλαξε τίποτα.':'Η συσκευή δεν μπόρεσε να αποθηκεύσει τη μέτρηση. Τα στοιχεία παραμένουν στη φόρμα.');
   }
   editingDeviceKey=null;resetPhotos();fitFillForm({date:r.date},{clear:true});
   $('#analysis-day').value=r.date;refreshFitAnalysis();
   const card=[...$('#analysis-results').querySelectorAll('[data-fit-device]')].find(x=>x.dataset.fitDevice===key);
   if(card)card.open=true;
   fitMessage('Η μέτρηση αποθηκεύτηκε σε αυτή τη συσκευή.');
   toast('Αποθηκεύτηκε η μέτρηση: '+fitDateLabel(r.date,true)+(r.time?' · '+r.time:'')+'.');
   (card||$('#analysis-results')).scrollIntoView({block:'start'});
 };
}
