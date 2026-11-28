const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function fixture(registry = { a: { path: '/notes/Actual', ts: 1 }, b: { path: '/notes/Trabajo', ts: 2 } }) {
  const calls = [];
  class Component {
    load() { this.onload?.(); }
    unload() { this.onunload?.(); }
    registerEvent() {}
  }
  class Modal {
    constructor(app) { this.app = app; this.modalEl = { addClass() {}, setAttr() {} }; this.contentEl = { empty() {} }; }
    setTitle(title) { this.title = title; }
    open() { this.onOpen(); }
    close() { this.onClose(); }
  }
  let cancellations = 0;
  const api = {
    Component, Modal, ItemView: Component, Plugin: class {}, PluginSettingTab: class {},
    Platform: { isDesktopApp: true },
    debounce(fn) { fn.cancel = () => { cancellations++; }; return fn; }
  };
  const context = {
    require: () => api, module: { exports: {} }, console,
    window: { close: () => calls.push(['close']), open: () => {} }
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
  return { ...context.module.exports, app, plugin, ipc, calls, setResult: (r) => result = r, cancellations: () => cancellations };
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
test('migration enables startup once and subsequently respects a disabled preference', async () => {
  const f = fixture();
  f.plugin.loadData = async () => ({ openOnStartup: false, recentCount: 25 });
  await f.plugin.loadSettings();
  assert.equal(f.plugin.settings.openOnStartup, true);
  assert.equal(f.plugin.settings.recentCount, 25);
  f.plugin.loadData = async () => ({ openOnStartup: false, floatingHubMigrated: true });
  await f.plugin.loadSettings();
  assert.equal(f.plugin.settings.openOnStartup, false);
});
test('modal is reused and closing stops renders, graph resources and event subscriptions', () => {
  const f = fixture();
  let releases = 0;
  f.DashboardView.prototype.onload = function () { this.cleanups.push(() => releases++); };
  f.plugin.activateView();
  const modal = f.plugin.modal;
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
