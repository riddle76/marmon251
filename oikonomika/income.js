function renderIncome(){
  let panel=$('incomePanel');
  if(!panel){panel=document.createElement('section');panel.id='incomePanel';panel.className='income-panel';panel.setAttribute('aria-label','Σταθερά μηνιαία έσοδα');document.querySelector('aside').insertBefore(panel,document.querySelector('nav'));}
  const mobile=window.matchMedia('(max-width:650px)').matches,parent=document.querySelector(mobile?'main':'aside'),before=document.querySelector(mobile?'.toolbar':'nav');
  if(panel.parentElement!==parent||panel.nextElementSibling!==before)parent.insertBefore(panel,before);
  const signature=[db.salary,db.extra,db.salaryDay,db.extraDay].join(':');
  if(panel.dataset.incomeSignature===signature)return;
  panel.dataset.incomeSignature=signature;
  panel.innerHTML=`<div class="income-heading">Σταθερά έσοδα</div><div class="income-values"><div><span>Μισθός</span><strong>${eur(db.salary)}</strong><small>${Number.isInteger(db.salaryDay)&&db.salaryDay>=1&&db.salaryDay<=31 ? 'Ημέρα '+db.salaryDay : 'Χωρίς ημερομηνία'}</small></div><div><span>SEO</span><strong>${eur(db.extra)}</strong><small>${Number.isInteger(db.extraDay)&&db.extraDay>=1&&db.extraDay<=31 ? 'Ημέρα '+db.extraDay : 'Χωρίς ημερομηνία'}</small></div></div><div class="income-total">Σύνολο / μήνα <b>${eur(db.salary+db.extra)}</b></div><button type="button" class="income-edit" onclick="editIncome()">✎ Αλλαγή ποσών και ημερομηνιών</button>`;
}
function editIncome(){kind='income';editing=null;$('formTitle').textContent='Σταθερά μηνιαία έσοδα';$('formerror').textContent='';$('submit').hidden=false;$('fields').innerHTML=field('salary','Μισθός (€)','number',db.salary,'required min="0" max="10000000" step="0.01" inputmode="decimal"')+field('extra','SEO (€)','number',db.extra,'required min="0" max="10000000" step="0.01" inputmode="decimal"')+field('salaryDay','Ημέρα μισθού (προαιρετικό)','number',db.salaryDay??'','min="1" max="31" step="1" inputmode="numeric"')+field('extraDay','Ημέρα SEO (προαιρετικό)','number',db.extraDay??'','min="1" max="31" step="1" inputmode="numeric"')+'<p class="sub">Τα ποσά μένουν αποθηκευμένα και χρησιμοποιούνται στον προγραμματισμό κάθε μήνα. Η αλλαγή τους δεν δημιουργεί έσοδο και δεν αλλάζει το πραγματικό σου υπόλοιπο. Πρόσθεσε την είσπραξη στις Κινήσεις όταν πληρωθείς.</p>';$('modal').showModal();}
$('form').addEventListener('submit',e=>{if(kind!=='income')return;e.preventDefault();e.stopImmediatePropagation();const values=Object.fromEntries(new FormData(e.target)),salary=Number(values.salary),extra=Number(values.extra);if(![salary,extra].every(n=>Number.isFinite(n)&&n>=0&&n<=10000000)){$('formerror').textContent='Συμπλήρωσε έγκυρα, μη αρνητικά ποσά.';return;}const [salaryDay,extraDay]=[values.salaryDay,values.extraDay].map(v=>v===''?null:Number(v));if(![salaryDay,extraDay].every(n=>n===null||Number.isInteger(n)&&n>=1&&n<=31)){$('formerror').textContent='Βάλε ημέρα από 1 έως 31 ή άφησέ τη κενή.';return;}db.salary=money(cents(salary));db.extra=money(cents(extra));db.salaryDay=salaryDay;db.extraDay=extraDay;save();closeMoneyDialog($('modal'));},true);
const renderBeforeIncome=render;render=function(){renderBeforeIncome();renderIncome();};
render();

// The keyboard changes height, not the responsive layout breakpoint.
const incomeLayoutQuery=window.matchMedia('(max-width:650px)');
incomeLayoutQuery.addEventListener('change',renderIncome);
