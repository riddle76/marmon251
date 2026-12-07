const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const src = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const read = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
function setup(value, shared = true) {
    const field = { value }, add = {}, status = { textContent: '' };
    const env = vm.createContext({
        $: sel => ({ '#add': add, '#entry': field, '#entry-status': status })[sel],
        device: { connection: shared ? {} : null, local: [], favorites: [] },
        saveDevice: next => Object.assign(env.device, next),
        products: [], favorites: [], busy: false, error: '', render() {},
        refresh: async () => {}, crypto: require('node:crypto').webcrypto,
        splitShopping: s => s.split(/[,\n]+/).map(x => x.trim()).filter(Boolean)
    });
    vm.runInContext(read('async function changeItems(', 'async function connect(') +
        read('function remainingShoppingDraft(', "$('#products').onclick"), env);
    return { env, field, status, submit: () => add.onsubmit({ preventDefault() {} }) };
}
test('partial save keeps exactly the entries beyond the cap, and retry sends only those', async () => {
    const t = setup('Μήλα, Πορτοκάλια, Αχλάδια');
    t.env.api = async () => ({ requested: 3, added: 1 });
    await t.submit();
    assert.equal(t.field.value, 'Πορτοκάλια\nΑχλάδια');
    assert.match(t.status.textContent, /1 από 3/);
    t.env.api = async (_, { body }) => {
        assert.equal(body.items.map(i => i.title).join(','), 'Πορτοκάλια,Αχλάδια');
        return { requested: 2, added: 2 };
    };
    await t.submit();
    assert.equal(t.field.value, '');
});
test('successful delayed save does not erase a replacement draft', async () => {
    const t = setup('Μήλα');
    let finish;
    t.env.api = () => new Promise(resolve => { finish = resolve; });
    const saving = t.submit();
    t.field.value = 'Μπανάνες';
    finish({ requested: 1, added: 1 });
    await saving;
    assert.equal(t.field.value, 'Μπανάνες');
});
test('partial delayed save preserves both pending items and an appended draft', async () => {
    const t = setup('Μήλα, Αχλάδια');
    let finish;
    t.env.api = () => new Promise(resolve => { finish = resolve; });
    const saving = t.submit();
    t.field.value += '\nΑλεύρι';
    finish({ requested: 2, added: 1 });
    await saving;
    assert.equal(t.field.value, 'Αχλάδια\nΑλεύρι');
});
test('a full list retains every submitted entry', async () => {
    const t = setup('Αλεύρι, Σιμιγδάλι');
    t.env.api = async () => ({ requested: 2, added: 0 });
    await t.submit();
    assert.equal(t.field.value, 'Αλεύρι\nΣιμιγδάλι');
});
test('offline failure keeps the draft intact', async () => {
    const t = setup('Αλεύρι, Σιμιγδάλι');
    t.env.api = async () => { throw new TypeError('offline'); };
    await t.submit();
    assert.equal(t.field.value, 'Αλεύρι, Σιμιγδάλι');
    assert.match(t.status.textContent, /Δεν επιβεβαιώθηκε/);
});
test('local mode still saves and clears the submitted draft', async () => {
    const t = setup('Μήλα', false);
    await t.submit();
    assert.equal(t.env.device.local[0].title, 'Μήλα');
    assert.equal(t.field.value, '');
});
test('oversized product cannot be silently discarded', async () => {
    const t = setup('Αλεύρι, ' + 'Α'.repeat(145));
    t.env.api = async () => assert.fail('must retain draft without starting save');
    await t.submit();
    assert.match(t.status.textContent, /140/);
    assert.ok(t.field.value.startsWith('Αλεύρι, '));
});
