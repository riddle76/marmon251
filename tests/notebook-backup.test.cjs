const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const neo = fs.readFileSync(path.join(__dirname, '../neo/app.js'), 'utf8');
const extract = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a) + a.length));
const photo = 'data:image/jpeg;base64,/9j/2Q==';
function oldApp({ denied = false, proceed = true } = {}) {
    const initial = [{ id: 'existing', title: 'Υπάρχουσα σημείωση' }];
    let stored = JSON.stringify(initial), writes = 0, renders = 0;
    const alerts = [], input = { style: {} };
    const c = vm.createContext({
        tasks: initial,
        localStorage: { setItem(key, next) {
            assert.equal(key, 'ios_tasks');
            if (denied) throw Object.assign(new Error('quota'), {name: 'QuotaExceededError'});
            stored = next; writes++;
        } },
        alert: s => alerts.push(s), confirm: () => proceed, updateAppBadge() {}, updateDaySummary() {},
        renderTasks: () => renders++,
        document: { getElementById: () => ({}), createElement: () => input, body: { appendChild() {} } },
        FileReader: class { readAsText(file) { this.onload({ target: { result: file.content } }); } }
    });
    vm.runInContext(extract(src, 'function saveTasks(', '// Day Summary Widget') +
        extract(src, '// Export & Import Logic', '// === QUICK-ADD BAR ==='), c);
    return {
        load: records => input.onchange({ target: { files: [{ content: JSON.stringify(records) }] } }),
        state: () => ({ active: c.tasks, saved: JSON.parse(stored), writes, renders, alerts }),
        initial
    };
}
const imported = [{ id: 'imported', title: 'Δοκιμή', image: photo }];
test('quota failure neither replaces active notes nor reports success', () => {
    const a = oldApp({ denied: true });
    a.load(imported);
    const s = a.state();
    assert.deepEqual(s.active, a.initial);
    assert.deepEqual(s.saved, a.initial);
    assert.equal(s.writes, 0);
    assert.equal(s.renders, 0);
    assert.equal(s.alerts.length, 1);
    assert.match(s.alerts[0], /γέμισε ο χώρος/);
});
test('successful import persists the note with its image before confirming success', () => {
    const a = oldApp();
    a.load(imported);
    const s = a.state();
    assert.deepEqual(s.saved, imported);
    assert.equal(s.active[0].image, photo);
    assert.equal(s.writes, 1);
    assert.equal(s.renders, 1);
    assert.match(s.alerts[0], /επιτυχία/);
});
test('declining import leaves the existing local list untouched', () => {
    const a = oldApp({ proceed: false });
    a.load(imported);
    assert.deepEqual(a.state().saved, a.initial);
    assert.equal(a.state().writes, 0);
});
function modernApp() {
    const c = vm.createContext({
        crypto: require('node:crypto').webcrypto, Blob, dateKey: () => '2026-12-07',
        uniqueLeaveDates: x => [...new Set(x)], parseLeaveDate: x => x, prettyDate: x => x,
        summarizeLeave: () => ({ used: 0, planned: 1 }), validOrganizerData: () => true,
        selectedYear: 2026, safe: x => String(x), button: () => '', setTimeout() {},
        URL: { createObjectURL(blob) { c.exported = blob; return 'blob:fake'; }, revokeObjectURL() {} },
        document: { createElement: () => ({ click() {}, remove() {} }), body: { append() {} } }
    });
    vm.runInContext(extract(neo, 'const emptyData', 'const screens') + 'let data;' +
        extract(neo, 'function validPhoto', 'function openLeave') +
        extract(neo, 'function validBackup', 'function backupEditor') +
        extract(neo, 'function backupDownload', 'const appearanceKey') +
        extract(neo, 'function renderLeave', 'const calendarShortcutName'), c);
    return c;
}
test('legacy leave photo is retained, displayed in its leave and included in re-export', async () => {
    const c = modernApp();
    c.legacy = [
        { title: 'Άδεια με φωτογραφία', category: 'leaves', leaveDates: ['2026-12-10', '2026-12-10'], image: photo },
        { title: 'Κανονική σημείωση', image: photo }
    ];
    vm.runInContext('data=legacyBackup(legacy); backupDownload()', c);
    const json = JSON.parse(await c.exported.text());
    assert.equal(json.leaves[0].photo, photo);
    assert.deepEqual(json.leaves[0].leaveDates, ['2026-12-10']);
    assert.equal(json.notes[0].photo, photo);
    assert.equal(c.validBackup(json), true);
    assert.match(c.renderLeave(), /Συνημμένη φωτογραφία/);
    assert.ok(c.renderLeave().includes(photo));
});
test('legacy leaves with no usable attachment are unchanged', () => {
    const c = modernApp();
    c.legacy = [{ title: 'Άδεια', category: 'leaves', leaveDates: ['2026-12-10'], image: 'not-an-image' }];
    vm.runInContext('data=legacyBackup(legacy);', c);
    assert.equal(vm.runInContext("Object.hasOwn(data.leaves[0], 'photo')", c), false);
    assert.doesNotMatch(c.renderLeave(), /Συνημμένη φωτογραφία/);
});
