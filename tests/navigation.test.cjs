const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const os = require('node:os');

function fixture(registry = { a: { path: '/notes/Actual', ts: 1 }, b: { path: '/notes/Trabajo', ts: 2 } }) {
  const calls = [];
  class Component {
    load() { this.onload?.(); }
    unload() { this.onunload?.(); }
    registerEvent() {}
  }
  class Modal {
    constructor(app) {
      this.app = app;
      this.modalEl = { addClass() {}, setAttr() {}, focus: (options) => calls.push(['focus-modal', options.preventScroll]) };
      this.contentEl = { empty() {} };
    }
    setTitle(title) { this.title = title; }
    open() { this.onOpen(); }
    close() { this.onClose(); }
  }
  let cancellations = 0;
  const api = {
    Component, Modal, ItemView: Component, Plugin: class {}, PluginSettingTab: class {},
    TFile: class {
      constructor(extension, size) { this.extension = extension; this.stat = { size }; }
    },
    arrayBufferToBase64(bytes) { return Buffer.from(bytes).toString('base64'); },
    Platform: { isDesktopApp: true },
    debounce(fn) { fn.cancel = () => { cancellations++; }; return fn; }
  };
  const context = {
    require: () => api, module: { exports: {} }, console,
    window: { close: () => calls.push(['close']), open: () => {}, require: () => ({ ipcRenderer: ipc }) }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8') + '\nmodule.exports = { DashboardPlugin, DashboardView, DashboardModal, VaultBackend };', context);
  const app = { vault: { getName: () => 'Actual' } };
  let result = true;
  const ipc = { sendSync(channel, ...args) {
    calls.push([channel, ...args]);
    if (channel === 'vault') return { path: '/notes/Actual' };
    if (channel === 'vault-list') return registry;
    if (channel === 'vault-open') return result;
  } };
  const plugin = new context.module.exports.DashboardPlugin();
  plugin.app = app;
  plugin.settings = { closeOnVaultSwitch: true };
  plugin.backend = new context.module.exports.VaultBackend(app, ipc);
  plugin.saveData = async () => calls.push(['save']);
  return { ...context.module.exports, api, app, plugin, ipc, calls, setResult: (r) => result = r, cancellations: () => cancellations };
}

test('registered vaults sort current first and do not confuse equal names', () => {
  const f = fixture({ a: { path: '/notes/Actual', ts: 1 }, b: { path: '/one/Trabajo', ts: 2 }, c: { path: '/two/Trabajo', ts: 3 }, invalid: {} });
  assert.equal(f.plugin.backend.list().map(v => v.id).join(','), 'a,c,b');
  f.plugin.backend.open('b');
  assert.deepEqual(f.calls.at(-1), ['vault-open', '/one/Trabajo', false]);
});
test('saves before requesting a switch and closes only after acceptance', async () => {
  const f = fixture();
  await f.plugin.switchVault('b');
  assert.equal(f.calls[0][0], 'save');
  assert.deepEqual(f.calls.slice(-2), [['vault-open', '/notes/Trabajo', false], ['close']]);
  assert.equal(f.plugin.switching, false);
});
test('missing destination, rejection and IPC exceptions never close current window', async () => {
  for (const result of [false, 'folder not found', undefined]) {
    const f = fixture(); f.setResult(result);
    await assert.rejects(f.plugin.switchVault('b'));
    assert.equal(f.calls.some(c => c[0] === 'close'), false);
    assert.equal(f.plugin.switching, false);
  }
  const f = fixture();
  await assert.rejects(f.plugin.switchVault('missing'));
  f.ipc.sendSync = () => { throw new Error('unsupported'); };
  await assert.rejects(f.plugin.switchVault('b'));
  assert.equal(f.calls.some(c => c[0] === 'close'), false);
});
test('failed settings save prevents opening another vault', async () => {
  const f = fixture();
  f.plugin.saveData = async () => { throw new Error('disk full'); };
  await assert.rejects(f.plugin.switchVault('b'), /disk full/);
  assert.equal(f.calls.length, 0);
});
test('current vault is a no-op and keeping the previous window is supported', async () => {
  const f = fixture();
  await f.plugin.switchVault('a');
  assert.equal(f.calls.some(c => c[0] === 'vault-open' || c[0] === 'close'), false);
  f.plugin.settings.closeOnVaultSwitch = false;
  await f.plugin.switchVault('b');
  assert.equal(f.calls.some(c => c[0] === 'vault-open'), true);
  assert.equal(f.calls.some(c => c[0] === 'close'), false);
});
test('rapid repeated clicks only request one switch', async () => {
  const f = fixture();
  let finish;
  f.plugin.saveData = () => new Promise(resolve => { finish = resolve; });
  const first = f.plugin.switchVault('b');
  await f.plugin.switchVault('b');
  finish(); await first;
  assert.equal(f.calls.filter(c => c[0] === 'vault-open').length, 1);
});
test('mobile fallback lists only current vault without Electron', () => {
  const f = fixture();
  const backend = new f.VaultBackend(f.app, null);
  assert.equal(backend.list()[0].current, true);
  assert.equal(backend.open('current'), false);
  assert.throws(() => backend.open('b'));
});
test('invalid registry fails explicitly', () => {
  const f = fixture(null);
  assert.throws(() => f.plugin.backend.list());
});
test('fresh and upgraded installs open manually until the user opts in', async () => {
  const f = fixture();
  f.plugin.loadData = async () => null;
  await f.plugin.loadSettings();
  assert.equal(f.plugin.settings.showSelectorOnStartup, false);

  f.plugin.loadData = async () => ({ openOnStartup: true, floatingHubMigrated: true, recentCount: 25 });
  await f.plugin.loadSettings();
  assert.equal(f.plugin.settings.showSelectorOnStartup, false);
  assert.equal(f.plugin.settings.recentCount, 25);
  assert.deepEqual(f.calls, []);

  f.plugin.loadData = async () => ({ showSelectorOnStartup: true });
  await f.plugin.loadSettings();
  assert.equal(f.plugin.settings.showSelectorOnStartup, true);
});

test('startup cleans legacy tabs and leaves the selector closed until requested', async () => {
  for (const showSelectorOnStartup of [false, true]) {
    const f = fixture();
    let layoutReady;
    const commands = new Map();
    f.app.workspace = {
      onLayoutReady(callback) { layoutReady = callback; },
      getLeavesOfType(type) {
        assert.equal(type, 'dashboard-view');
        return [{ detach: () => f.calls.push(['detach']) }];
      },
    };
    f.plugin.loadData = async () => ({ showSelectorOnStartup });
    f.plugin.registerView = () => {};
    f.plugin.addSettingTab = () => {};
    f.plugin.addRibbonIcon = (_icon, _label, callback) => commands.set('ribbon', callback);
    f.plugin.addCommand = ({ id, callback }) => commands.set(id, callback);
    f.plugin.activateView = () => f.calls.push(['open']);

    await f.plugin.onload();
    layoutReady();
    assert.deepEqual(f.calls, showSelectorOnStartup ? [['detach'], ['open']] : [['detach']]);

    f.calls.length = 0;
    for (const command of ['ribbon', 'open', 'switch-vault']) commands.get(command)();
    assert.deepEqual(f.calls, [['open'], ['open'], ['open']]);
  }
});
test('modal is reused and closing stops renders, graph resources and event subscriptions', () => {
  const f = fixture();
  let releases = 0;
  f.DashboardView.prototype.onload = function () { this.cleanups.push(() => releases++); };
  f.plugin.activateView();
  const modal = f.plugin.modal;
  assert.equal(modal.hasInitialInputFocus, false);
  assert.deepEqual(f.calls, [['focus-modal', true]]);
  f.plugin.activateView();
  assert.equal(f.plugin.modal, modal);
  f.plugin.closeModal();
  assert.equal(f.plugin.modal, null);
  assert.equal(releases, 1);
  assert.equal(f.cancellations(), 1);
  f.plugin.activateView();
  assert.notEqual(f.plugin.modal, modal);
  f.plugin.onunload();
  assert.equal(f.plugin.modal, null);
  f.plugin.activateView();
  assert.equal(f.plugin.modal, null);
});

test('removes dashboard sections and preserves interactive backend internals', () => {
  const f = fixture();
  const src = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
  assert.equal(src.includes('recentSection'), false);
  assert.equal(src.includes('foldersSection'), false);
  assert.equal(src.includes('graphSection'), false);
  const internals = f.DashboardPlugin._internals;
  assert.deepEqual([...internals.TRANSITION_MODES], ['slide', 'fade', 'stack']);
  assert.deepEqual([...internals.VIEW_MODES], ['carousel', 'grid']);
});

test('sanitizes vault profiles, rejects unsafe images and filters by title/description', () => {
  const f = fixture();
  const { sanitizeSettings, sanitizeImageRef, filterVaults, nextIndex } = f.DashboardPlugin._internals;

  assert.equal(sanitizeImageRef('data:image/svg+xml;base64,PHN2Zz4='), '');
  assert.equal(sanitizeImageRef('javascript:alert(1)'), '');
  assert.equal(sanitizeImageRef('data:image/png;base64,iVBORw0KGgo='), 'data:image/png;base64,iVBORw0KGgo=');
  assert.equal(sanitizeImageRef('https://example.com/bg.webp'), 'https://example.com/bg.webp');

  const clean = sanitizeSettings({
    transitionMode: 'fade',
    viewMode: 'grid',
    bgBlur: 999,
    vaultProfiles: {
      b: { title: '<b>Trabajo</b>', description: 'Notas\nde arquitectura', tag: 'Pro', bgType: 'animated', bgAnim: 'mesh', accent: '#00e5ff' },
    },
  });
  assert.equal(clean.transitionMode, 'fade');
  assert.equal(clean.viewMode, 'grid');
  assert.equal(clean.bgBlur, 40);
  assert.equal(clean.vaultProfiles.b.title, 'bTrabajo/b');
  assert.equal(clean.vaultProfiles.b.description, 'Notas de arquitectura');
  assert.equal(clean.vaultProfiles.b.bgAnim, 'mesh');
  assert.equal(clean.vaultProfiles.b.accent, '#00e5ff');

  const vaults = [
    { id: 'a', name: 'Actual', current: true },
    { id: 'b', name: 'Personal', current: false },
    { id: 'c', name: 'Archivo', current: false },
  ];
  const hits = filterVaults(vaults, clean.vaultProfiles, 'arquitectura');
  assert.deepEqual(hits.map((v) => v.id), ['b']);
  assert.equal(nextIndex(0, -1, 3), 0);
  assert.equal(nextIndex(0, 1, 3), 1);
  assert.equal(nextIndex(2, 1, 3), 2);
});

test('keeps legacy tags and searches each independent tag in a saved profile', () => {
  const f = fixture();
  const { sanitizeSettings, sanitizeVaultProfile, filterVaults } = f.DashboardPlugin._internals;
  const clean = sanitizeSettings({
    vaultProfiles: {
      a: { tag: 'Investigación y desarrollo' },
      b: { tag: 'Anterior', tags: [' Personal ', 'Skill', 'personal', '', 3] },
      c: { tag: 'Borrada', tags: [] },
    },
  });
  assert.deepEqual([...clean.vaultProfiles.a.tags], ['Investigación y desarrollo']);
  assert.deepEqual([...clean.vaultProfiles.b.tags], ['Personal', 'Skill']);
  assert.deepEqual([...clean.vaultProfiles.c.tags], []);

  const vaults = [{ id: 'a', name: 'Actual' }, { id: 'b', name: 'Proyectos' }];
  assert.equal(filterVaults(vaults, clean.vaultProfiles, 'skill')[0].id, 'b');
  assert.equal(filterVaults(vaults, clean.vaultProfiles, 'desarrollo')[0].id, 'a');
  assert.equal(filterVaults(vaults, clean.vaultProfiles, 'anterior').length, 0);

  const tags = ['x'.repeat(35), ...Array.from({ length: 9 }, (_, index) => `Tag ${index}`)];
  const limited = sanitizeVaultProfile({ tags });
  assert.equal(limited.tags[0].length, 28);
  assert.equal(limited.tags.length, 8);
});

async function sharedWindow(directory, legacy) {
  const f = fixture();
  const { SharedSettingsStore } = f.DashboardPlugin._internals;
  f.plugin.sharedStore = new SharedSettingsStore(fs, path, directory);
  f.plugin.loadData = async () => legacy;
  await f.plugin.loadSettings();
  return f;
}

test('an existing and a newly opened vault see the same migrated and newly edited profiles', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mosaic-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const cover = 'data:image/png;base64,iVBORw0KGgo=';
  const first = await sharedWindow(directory, {
    accent: '#ab1230', showSelectorOnStartup: true,
    vaultProfiles: { b: { title: 'Compartido', tag: 'Personal', bgType: 'image', bgImage: cover } },
  });
  const second = await sharedWindow(directory, {
    accent: '#00abff', showSelectorOnStartup: false,
    vaultProfiles: { a: { description: 'Descripción local' }, b: { title: 'Versión anterior' } },
  });
  assert.equal(first.plugin.syncShared(), true);
  for (const window of [first, second]) {
    assert.equal(window.plugin.settings.accent, '#ab1230');
    assert.equal(window.plugin.settings.vaultProfiles.b.bgImage, cover);
    assert.equal(window.plugin.settings.vaultProfiles.b.tags[0], 'Personal');
    assert.equal(window.plugin.settings.vaultProfiles.a.description, 'Descripción local');
  }
  assert.equal(first.plugin.settings.showSelectorOnStartup, true);
  assert.equal(second.plugin.settings.showSelectorOnStartup, true);

  await second.plugin.saveProfile('b', { ...second.plugin.settings.vaultProfiles.b, title: 'Editado en Trabajo' });
  second.plugin.settings.showSelectorOnStartup = false;
  await second.plugin.saveSettings('showSelectorOnStartup');
  first.plugin.settings.viewMode = 'grid';
  await first.plugin.saveSettings('viewMode');
  assert.equal(first.plugin.settings.vaultProfiles.b.title, 'Editado en Trabajo');
  assert.equal(first.plugin.settings.showSelectorOnStartup, false);
  await second.plugin.saveProfile('a', { ...second.plugin.settings.vaultProfiles.a, tags: ['Skill'] });
  const reopened = await sharedWindow(directory, { showSelectorOnStartup: true });
  assert.equal(reopened.plugin.settings.vaultProfiles.a.tags[0], 'Skill');
  assert.equal(reopened.plugin.settings.vaultProfiles.b.title, 'Editado en Trabajo');
  assert.equal(reopened.plugin.settings.viewMode, 'grid');
  assert.equal(reopened.plugin.settings.showSelectorOnStartup, false);
});

test('reset is shared and an old local profile cannot undo it on reopening', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mosaic-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const legacy = { vaultProfiles: { b: { title: 'Anterior' } } };
  const first = await sharedWindow(directory, legacy);
  await first.plugin.saveProfile('b', null);
  const second = await sharedWindow(directory, legacy);
  assert.equal(second.plugin.settings.vaultProfiles.b, undefined);
  assert.equal(fs.readFileSync(path.join(directory, 'vault-b.json'), 'utf8'), 'null');
});

test('copies a selected image from its origin so the other vault never needs the source path', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mosaic-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const first = await sharedWindow(directory, {});
  const source = 'Adjuntos/portada.png';
  const bytes = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
  const file = new first.api.TFile('png', bytes.length);
  first.app.vault.getAbstractFileByPath = name => name === source ? file : null;
  first.app.vault.readBinary = async requested => {
    assert.equal(requested, file);
    return bytes.buffer;
  };
  await first.plugin.saveProfile('b', { bgType: 'image', bgImage: source });
  const second = await sharedWindow(directory, {});
  assert.equal(second.plugin.settings.vaultProfiles.b.bgImage, 'data:image/png;base64,iVBORw0KGgo=');
  await assert.rejects(first.plugin.saveProfile('b', { bgType: 'image', bgImage: 'archivo.txt' }));
  assert.equal(second.plugin.syncShared(), false);
});

test('shared store notifies open vaults of an atomic profile update', { timeout: 3000 }, async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mosaic-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const first = await sharedWindow(directory, {});
  const second = await sharedWindow(directory, {});
  let watcher;
  try {
    const updated = new Promise(resolve => {
      watcher = second.plugin.sharedStore.watch(() => {
        second.plugin.syncShared();
        resolve(second.plugin.settings.vaultProfiles.b?.title);
      });
    });
    await first.plugin.saveProfile('b', { title: 'En vivo' });
    assert.equal(await updated, 'En vivo');
  } finally {
    watcher?.close();
  }
});
