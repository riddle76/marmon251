// Defaults describe the recurring income plan, never a confirmed cash receipt.
if(!db.incomeDefaultsV1){
  if(!Number.isFinite(db.salary)||db.salary===0)db.salary=1000;
  if(!Number.isFinite(db.extra)||db.extra===0)db.extra=600;
  db.incomeDefaultsV1=true;
  try{localStorage.setItem(KEY,JSON.stringify(db))}catch{}
}
function renderIncome(){
  let panel=$('incomePanel');
  if(!panel){panel=document.createElement('section');panel.id='incomePanel';panel.className='income-panel';panel.setAttribute('aria-label','Σταθερά μηνιαία έσοδα');document.querySelector('aside').insertBefore(panel,document.querySelector('nav'));}
  const mobile=window.matchMedia('(max-width:650px)').matches,parent=document.querySelector(mobile?'main':'aside'),before=document.querySelector(mobile?'.toolbar':'nav');
  if(panel.parentElement!==parent||panel.nextElementSibling!==before)parent.insertBefore(panel,before);
  const signature=db.salary+':'+db.extra;
  if(panel.dataset.incomeSignature===signature)return;
  panel.dataset.incomeSignature=signature;
  panel.innerHTML=`<div class="income-heading">Σταθερά έσοδα</div><div class="income-values"><div><span>Μισθός</span><strong>${eur(db.salary)}</strong><small>5–6 κάθε μήνα</small></div><div><span>SEO</span><strong>${eur(db.extra)}</strong><small>20–26 κάθε μήνα</small></div></div><div class="income-total">Σύνολο / μήνα <b>${eur(db.salary+db.extra)}</b></div><button type="button" class="income-edit" onclick="editIncome()">✎ Αλλαγή ποσών</button>`;
}
function editIncome(){kind='income';editing=null;$('formTitle').textContent='Σταθερά μηνιαία έσοδα';$('formerror').textContent='';$('submit').hidden=false;$('fields').innerHTML=field('salary','Μισθός (€) · 5–6 κάθε μήνα','number',db.salary,'required min="0" max="10000000" step="0.01" inputmode="decimal"')+field('extra','SEO (€) · 20–26 κάθε μήνα','number',db.extra,'required min="0" max="10000000" step="0.01" inputmode="decimal"')+'<p class="sub">Τα ποσά μένουν αποθηκευμένα και χρησιμοποιούνται στον προγραμματισμό κάθε μήνα. Η αλλαγή τους δεν δημιουργεί έσοδο και δεν αλλάζει το πραγματικό σου υπόλοιπο. Πρόσθεσε την είσπραξη στις Κινήσεις όταν πληρωθείς.</p>';$('modal').showModal();}
$('form').addEventListener('submit',e=>{if(kind!=='income')return;e.preventDefault();e.stopImmediatePropagation();const values=Object.fromEntries(new FormData(e.target)),salary=Number(values.salary),extra=Number(values.extra);if(![salary,extra].every(n=>Number.isFinite(n)&&n>=0&&n<=10000000)){$('formerror').textContent='Συμπλήρωσε έγκυρα, μη αρνητικά ποσά.';return;}db.salary=money(cents(salary));db.extra=money(cents(extra));db.incomeDefaultsV1=true;save();closeMoneyDialog($('modal'));},true);
const renderBeforeIncome=render;render=function(){renderBeforeIncome();renderIncome();};
render();

// The keyboard changes height, not the responsive layout breakpoint.
const incomeLayoutQuery=window.matchMedia('(max-width:650px)');
incomeLayoutQuery.addEventListener('change',renderIncome);
