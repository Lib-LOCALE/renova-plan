import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { blankProject } from '../src/lib/model/templates';
import { app } from '../src/lib/state/app.svelte';
import { updateAtLaunch } from '../src/lib/state/update';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
vi.mock('../src/lib/state/platform', () => ({ isTauri: () => true }));

const calls = () => vi.mocked(invoke).mock.calls.map((c) => c[0]);
const answer = (download: () => Promise<string | null>) => vi.mocked(invoke).mockImplementation((cmd) => (cmd === 'download_update' ? download() : Promise.resolve(null)));

beforeEach(() => {
  vi.useFakeTimers();
  app.adopt(blankProject());
  app.toast = null;
});
afterEach(() => {
  vi.useRealTimers();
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

it('reste silencieux à jour ou hors ligne', async () => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  answer(async () => null);
  await launch();
  answer(() => Promise.reject('hors ligne'));
  await launch();
  expect(calls()).toEqual(['download_update', 'download_update']);
  expect(app.toast).toBeNull();
});
