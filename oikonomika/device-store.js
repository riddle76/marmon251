/* Keep the existing data key and validate every durable write. */
const DeviceStore={
 key:'marmon-money-v1',recovery:'marmon-money-recovery-v1',
 read(storage,validate){const raw=storage.getItem(this.key);if(raw===null)return null;try{const data=JSON.parse(raw);if(validate(data))return data;}catch{}const backup=storage.getItem(this.recovery);try{const data=JSON.parse(backup);if(validate(data))return data;}catch{}throw Error('Τα αποθηκευμένα στοιχεία δεν διαβάζονται. Δεν αντικαταστάθηκαν.');},
 write(storage,data,validate){if(!validate(data))throw Error('Έλεγξε τα στοιχεία: η αλλαγή δεν είναι έγκυρη.');const next=JSON.stringify(data),previous=storage.getItem(this.key);storage.setItem(this.key,next);if(storage.getItem(this.key)!==next)throw Error('Η εγγραφή δεν επιβεβαιώθηκε.');if(previous){try{if(validate(JSON.parse(previous)))storage.setItem(this.recovery,previous);}catch{}}return next;},
 duplicate(list,m){return list.some(x=>x.id!==m.id&&x.type===m.type&&x.date===m.date&&Math.round(x.amount*100)===Math.round(m.amount*100)&&(x.accountId||'bank')===(m.accountId||'bank')&&x.name.trim().toLocaleLowerCase('el')===m.name.trim().toLocaleLowerCase('el'));}
};
if(typeof module!=='undefined')module.exports=DeviceStore;
