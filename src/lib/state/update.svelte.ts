import { invoke } from '@tauri-apps/api/core';
import { app } from './app.svelte';
import { editor } from './editor.svelte';
import { t } from './i18n.svelte';
import { isTauri } from './platform';

export const APP_VERSION = __APP_VERSION__;

export type UpdateStatus = 'idle' | 'checking' | 'ready' | 'up-to-date' | 'error';

const NOTICE = 1500;
const AUTO_INTERVAL = 6 * 60 * 60 * 1000;

/** Dès que le travail a commencé, on ne redémarre plus l'application. */
const working = () => app.dirty || app.past.length > 0 || !!editor.placing || editor.busy || !!app.dialog;

class UpdaterState {
  status = $state<UpdateStatus>('idle');
  available = $state<string | null>(null);
  installing = $state(false);
  private timer: ReturnType<typeof setInterval> | null = null;

  reset() {
    this.status = 'idle';
    this.available = null;
    this.installing = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Vérifie et télécharge la dernière version signée si elle est plus récente. */
  async check(opts?: { silent?: boolean; autoInstall?: boolean }) {
    const silent = opts?.silent ?? false;
    if (!isTauri()) {
      if (!silent) app.notify(t('Les mises à jour automatiques fonctionnent dans l’application bureau.'));
      return;
    }
    if (this.status === 'checking' || this.installing) return;
    if (this.status === 'ready' && this.available) {
      if (!silent) app.notify(`${t('Mise à jour')} ${this.available} · ${t('prête à installer')}`);
      return;
    }
    this.status = 'checking';
    let version: string | null;
    try {
      version = await invoke<string | null>('download_update');
    } catch (e) {
      if (silent) {
        console.info('Mise à jour non vérifiée', e);
        this.status = 'idle';
        return;
      }
      this.status = 'error';
      app.notify(`${t('Vérification impossible')} : ${e}`, 'err');
      return;
    }
    if (!version) {
      this.status = 'up-to-date';
      if (!silent) app.notify(`RenovaPlan v${APP_VERSION} · ${t('à jour')}`);
      return;
    }
    this.available = version;
    this.status = 'ready';
    const name = `${t('Mise à jour')} ${version}`;
    if (opts?.autoInstall) {
      const later = () => app.notify(`${name} · ${t('elle s’installera au prochain lancement')}`);
      if (working()) return later();
      app.notify(`${name} · ${t('l’application redémarre')}`);
      await new Promise((done) => setTimeout(done, NOTICE));
      if (working()) return later();
      await this.runInstall();
      return;
    }
    app.notify(`${name} · ${t('prête à installer')}`);
  }

  /** Installe la version téléchargée après confirmation si le projet n'est pas enregistré. */
  async installNow() {
    if (!isTauri() || !this.available || this.installing) return;
    const confirmed =
      !app.dirty ||
      typeof window === 'undefined' ||
      typeof window.confirm !== 'function' ||
      window.confirm(t('Des modifications ne sont pas enregistrées. Redémarrer pour installer la mise à jour ?'));
    if (!confirmed) return;
    await this.runInstall();
  }

  private async runInstall() {
    this.installing = true;
    try {
      await invoke('install_update');
    } catch (e) {
      this.installing = false;
      app.notify(`${t('Mise à jour impossible')} : ${e}`, 'err');
    }
  }

  /** Vérifie au lancement puis toutes les 6 heures en arrière-plan. */
  startAuto() {
    void this.check({ silent: true, autoInstall: true });
    if (this.timer) return;
    this.timer = setInterval(() => {
      if (this.status !== 'ready') void this.check({ silent: true, autoInstall: false });
    }, AUTO_INTERVAL);
  }
}

export const updater = new UpdaterState();

export const updateAtLaunch = () => updater.check({ silent: true, autoInstall: true });
