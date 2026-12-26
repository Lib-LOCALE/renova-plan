import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { blankProject } from '../src/lib/model/templates';
import { app } from '../src/lib/state/app.svelte';
import { APP_VERSION, updateAtLaunch, updater } from '../src/lib/state/update.svelte';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
vi.mock('../src/lib/state/platform', () => ({ isTauri: () => true }));

const calls = () => vi.mocked(invoke).mock.calls.map((c) => c[0]);
const answer = (download: () => Promise<string | null>) =>
  vi.mocked(invoke).mockImplementation((cmd) => (cmd === 'download_update' ? download() : Promise.resolve(null)));

beforeEach(() => {
  vi.useFakeTimers();
  updater.reset();
  app.adopt(blankProject());
  app.toast = null;
});
afterEach(() => {
  updater.reset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function launch() {
  const done = updateAtLaunch();
  await vi.advanceTimersByTimeAsync(2000);
  await done;
}

it('installe la nouvelle version au lancement', async () => {
  answer(async () => '99.1.1');
  await launch();
  expect(calls()).toEqual(['download_update', 'install_update']);
});

it('ne redémarre pas si le travail a commencé', async () => {
  answer(async () => {
    app.commit((p) => (p.name = 'En cours'));
    return '99.1.1';
  });
  await launch();
  expect(calls()).toEqual(['download_update']);
  expect(app.toast?.text).toContain('99.1.1');
});

it('garde la mise à jour prête quand le travail a commencé et installe sur demande', async () => {
  answer(async () => {
    app.commit((p) => (p.name = 'En cours'));
    return '99.1.1';
  });
  await launch();
  expect(updater.status).toBe('ready');
  expect(updater.available).toBe('99.1.1');

  vi.stubGlobal('window', { confirm: vi.fn(() => false) });
  await updater.installNow();
  expect(calls()).toEqual(['download_update']);

  vi.stubGlobal('window', { confirm: vi.fn(() => true) });
  await updater.installNow();
  expect(calls()).toEqual(['download_update', 'install_update']);
});

it('reste silencieux à jour ou hors ligne', async () => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  answer(async () => null);
  await launch();
  answer(() => Promise.reject('hors ligne'));
  await launch();
  expect(calls()).toEqual(['download_update', 'download_update']);
  expect(app.toast).toBeNull();
});

it('vérification manuelle signale que la version est à jour', async () => {
  answer(async () => null);
  await updater.check({ silent: false });
  expect(updater.status).toBe('up-to-date');
  expect(app.toast?.text).toContain(APP_VERSION);
  expect(app.toast?.text).toContain('à jour');
});

it('vérification manuelle affiche une erreur en cas d’échec réseau', async () => {
  answer(() => Promise.reject('hors ligne'));
  await updater.check({ silent: false });
  expect(updater.status).toBe('error');
  expect(app.toast?.kind).toBe('err');
  expect(app.toast?.text).toContain('hors ligne');
});
