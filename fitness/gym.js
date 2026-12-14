'use strict';
(() => {
  const panel = $('#gym-mode'), content = $('#gym-content'), title = $('#gym-title');
  let position = 0, clockTick = null;
  const exercises = () => [...ids(), ...optionalIds()];
  const completed = () => [...new Set(exercises())].some(id => activeRows(id).some(r => r.done));
  const buttons = (prev, next) => `<div class="gym-nav">
    <button type="button" data-gym="prev" ${prev?'':'disabled'}>‹ Προηγούμενη</button>
    ${next?'<button type="button" data-gym="next">Επόμενη άσκηση ›</button>':''}
  </div>`;
  function updateClock() {
    const rest = $('#gym-rest');
    if (!rest) return;
    rest.hidden = $('#timer').hidden;
    const value = $('#clock').textContent;
    if ($('#gym-clock').textContent !== value) $('#gym-clock').textContent = value;
  }
  function show(focus = true) {
    const list = exercises(), id = list[position], baseCount = ids().length;
    $('#gym-day').textContent = `${days[day].name} · ${editingDate.split('-').reverse().join('/')}`;
    if (!id) {
      title.textContent = 'Τέλος προγράμματος';
      content.innerHTML = `<p>Μπορείς να σταματήσεις εδώ, ακόμη κι αν δεν έκανες τις προαιρετικές ασκήσεις.</p>
        <button type="button" class="primary" data-gym="finish" ${completed()?'':'disabled'}>Ολοκλήρωση &amp; αποθήκευση</button>${buttons(position>0,false)}`;
    } else {
      const exercise = ex[id], sets = activeRows(id), index = sets.findIndex(r=>!r.done);
      const row = sets[index];
      title.textContent = exercise.name;
      const side = exercise.reps.includes('ανά χέρι') ? ' ανά χέρι' : exercise.reps.includes('ανά πλευρά') ? ' ανά πλευρά' : '';
      const state = index < 0
        ? `<p class="gym-set">✓ Έκανες ${sets.length} από ${sets.length} σετ</p>`
        : `<p class="gym-set">Σετ ${index+1} από ${sets.length}</p>
          <p class="gym-target">Στόχος: <strong>${sets.length} × ${target(id)}${side}</strong></p>
          ${exercise.gymStart?'<p class="gym-target">'+safe(exercise.gymStart)+'</p>':''}
          <div class="gym-fields">
            <label>${safe(exercise.unit)}<input name="gymWeight" inputmode="decimal" type="number" min="0" max="1000" step="any" value="${safe(row.weight)}" placeholder="κιλά" required></label>
            <label>Επαναλήψεις<input name="gymReps" inputmode="numeric" type="number" min="1" max="200" step="1" value="${safe(row.reps)}" placeholder="${target(id)}" required></label>
          </div>
          <button type="submit" class="primary">Έγινε το σετ</button>`;
      content.innerHTML = `<p class="gym-count">Άσκηση ${position+1} από ${list.length}${position>=baseCount?' · Προαιρετική':''}</p>
        <a class="gym-video" href="${safe(exercise.video)}" target="_blank" rel="noopener noreferrer">▶ Βίντεο άσκησης</a>
        ${fitCoreChooser(id)}
        <details class="gym-how"><summary>Πώς γίνεται</summary><p>${safe(exercise.hint)}</p></details>
        <form id="gym-set-form" novalidate>${state}<p id="gym-error" role="alert" hidden></p></form>
        ${buttons(position>0,true)}
        ${completed()?'<button type="button" class="gym-finish" data-gym="summary">Προς ολοκλήρωση προπόνησης</button>':''}`;
    }
    updateClock();
    if (focus) title.focus();
  }
  $('#gym-open').onclick = () => {
    const list = exercises();
    const unfinished = list.findIndex(id => activeRows(id).some(r => !r.done));
    position = unfinished < 0 ? list.length : unfinished;
    show(false);
    panel.showModal();
    panel.scrollTop = 0;
    title.focus();
    clockTick = setInterval(updateClock, 250);
  };
  panel.addEventListener('close', () => {
    clearInterval(clockTick);
    clockTick = null;
    $('#gym-open').focus({preventScroll:true});
  });
  panel.addEventListener('click', event => {
    const core = event.target.closest('button[data-fit-core]');
    if (core) {
      if(fitSelectCore(core.dataset.fitCore)){panel.scrollTop=0;show();}
      else {
        const message=core.closest('.core-chooser').querySelector('.core-choice-message');
        message.hidden=false;
        message.textContent='Δεν άλλαξε η άσκηση κοιλιακών.';
      }
      return;
    }
    const action = event.target.closest('button[data-gym]')?.dataset.gym;
    if (!action) return;
    if (action === 'close') { panel.close(); return; }
    if (action === 'finish') { panel.close(); finish(); return; }
    if (action === 'stop-rest') { $('#stop').click(); updateClock(); return; }
    if (action === 'summary') position = exercises().length;
    if (action === 'prev') position = Math.max(0,position-1);
    if (action === 'next') position = Math.min(exercises().length,position+1);
    panel.scrollTop = 0;
    show();
  });
  content.addEventListener('submit', event => {
    if (event.target.id !== 'gym-set-form') return;
    event.preventDefault();
    const id = exercises()[position], sets = id ? activeRows(id) : [];
    const row = sets.find(r => !r.done);
    if (!row) return;
    const fields = event.target.elements, weight = fields.gymWeight, reps = fields.gymReps;
    const error = $('#gym-error');
    const fail = (message, field) => {
      error.hidden = false;
      error.textContent = message;
      if (field) field.focus();
    };
    if (!weight.validity.valid || weight.value === '') {
      fail('Γράψε τα κιλά που χρησιμοποίησες. Χωρίς πρόσθετο βάρος, βάλε 0.', weight);
      return;
    }
    if (!reps.validity.valid || reps.value === '') {
      fail('Γράψε πόσες επαναλήψεις έκανες, από 1 έως 200.', reps);
      return;
    }
    const before = {...row};
    Object.assign(row,{weight:weight.value,reps:reps.value,done:true});
    if (!save()) {
      Object.assign(row,before);
      fail('Το σετ δεν αποθηκεύτηκε. Δοκίμασε ξανά χωρίς να κλείσεις την εφαρμογή.');
      return;
    }
    render();
    if (prefs.autoRest) startTimer(ex[id].rest);
    show();
  });
})();
